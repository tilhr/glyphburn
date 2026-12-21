// Shared by the ranked game and server. Retain this exact engine for versioned seasons.
(function(root){
'use strict';
const version='cartridge-ranked-1',step=1/60,maxTicks=108000,maxActions=12000;
const modes=Object.freeze(['cadet','arcade','ace']), boosts=Object.freeze(['repair','shield','stasis']);
const validMode=x=>modes.includes(x);
function rng(seed){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new Error('Invalid seed');
 let u=seed>>>0;
 return ()=>{
  u=(u+0x6d2b79f5)>>>0;
  let t=Math.imul(u^(u>>>15),u|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
function start(E,mode,seed){
 if(!validMode(mode))throw new Error('Invalid mode');
 const s=E.make(mode,rng(seed));
 s.state='run';E.spawn(s);s.spawnIn=2.15*s.config.rate;
 return s;
}
function apply(E,s,op,value){
 if(op==='key'&&typeof value==='string'&&/^[a-z]$/.test(value)&&s.state==='run')return E.key(s,value);
 if(op==='attack'&&['q','e'].includes(value)&&s.state==='run')return E.attack(s,value);
 if(op==='gravity'&&value===null&&s.state==='run')return E.ultimate(s);
 if(op==='buy'&&boosts.includes(value)&&s.state==='dock')return E.buy(s,value);
 if(op==='depart'&&value===null&&s.state==='dock')return E.depart(s);
 throw new Error('Invalid replay action');
}
function replay(E,{mode,seed},{ticks,actions}){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>maxTicks||!Array.isArray(actions)||actions.length>maxActions)throw new Error('Replay exceeds limits');
 const s=start(E,mode,seed);
 let index=0,last=-1,within=0;
 for(let i=0;i<=ticks;i++){
  if(i<ticks&&s.state==='over')throw new Error('Simulation ended before declared final tick');
  while(index<actions.length){
   const row=actions[index];
   if(!Array.isArray(row)||row.length!==3||!Number.isSafeInteger(row[0])||row[0]<i||row[0]>ticks)throw new Error('Invalid action tick');
   if(row[0]!==i)break;
   if(last!==i){last=i;within=0;}
   if(++within>4)throw new Error('Too many actions on one tick');
   const result=apply(E,s,row[1],row[2]);
   if(result===false||result?.ok===false)throw new Error('Action could not execute');
   index++;
  }
  if(i===ticks)break;
  if(s.state!=='run')throw new Error('Replay clock advanced while docked');
  E.advance(s,step);
 }
 if(index!==actions.length||s.state!=='over'||s.score<1)throw new Error('Expected a completed scoring run');
 return {score:s.score,wave:s.wave,ticks,accuracy:s.keys?E.accuracy(s):null,interceptions:s.kills,bestStreak:s.bestCombo};
}
root.GlyphReplay={version,step,maxTicks,maxActions,modes,validMode,start,apply,replay};
})(typeof module==='object'?module.exports:window);
