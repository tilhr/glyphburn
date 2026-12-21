(function(root){
'use strict';
const G=32, LEFT=16, TOP=16;
const list=Object.freeze([
 Object.freeze({id:'kite',name:'Solar Kite',role:'Delta-wing courier'}),
 Object.freeze({id:'needle',name:'Glass Needle',role:'Twin-boom scout'}),
 Object.freeze({id:'anvil',name:'Lunar Anvil',role:'Heavy utility shuttle'}),
 Object.freeze({id:'manta',name:'Night Manta',role:'Crescent survey craft'})
]);
const themes={
 parallax:{body:'#777aa9',shadow:'#414477',highlight:'#c5c8e5',accent:'#d8a8ff',lit:'#f5d5ad',glass:'#7655ba',glassLight:'#d8c7ff',heat:'#e7a8ff',hot:'#fff3d8'},
 blackbox:{body:'#87977a',shadow:'#404f3e',highlight:'#d2d0a0',accent:'#f6b959',lit:'#fff0b0',glass:'#697e57',glassLight:'#c9ec97',heat:'#f77d51',hot:'#fff3b9'},
 silent:{body:'#749ca8',shadow:'#35586d',highlight:'#c9ebec',accent:'#86ebd8',lit:'#f1d5a0',glass:'#387b87',glassLight:'#aef5ee',heat:'#71d9fe',hot:'#effeed'},
 cartridge:{body:'#8f78a7',shadow:'#4b3d67',highlight:'#e6cda9',accent:'#ff8271',lit:'#f8edab',glass:'#258983',glassLight:'#75efc1',heat:'#ff935f',hot:'#f8edab'}
};
const fixed={outline:'#0b1127',deep:'#222b52',dark:'#30385e',bezel:'#182844',vent:'#202640',nav:'#f07b64',port:'#95e7c2'};
function paint(id){
 const pixels=Array.from({length:G},()=>Array(G).fill(''));
 function rect(x,y,w,h,key){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<G&&j>=0&&j<G)pixels[j][i]=key;}
 function polygon(key,pts){
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){
   const x=i+.5,y=j+.5;let inside=false;
   for(let a=0,b=pts.length-1;a<pts.length;b=a++){
    const [ax,ay]=pts[a],[bx,by]=pts[b];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
   }
   if(inside)pixels[j][i]=key;
  }
 }
 let ports;
 if(id==='kite'){
  // Broad swept delta, bright center spar and vented stabilizers.
  polygon('shadow',[[15,2],[17,2],[20,8],[21,13],[28,20],[30,25],[28,27],[21,25],[20,28],[12,28],[11,25],[4,27],[2,25],[4,20],[11,13],[12,8]]);
  polygon('body',[[15,3],[17,3],[19,8],[20,14],[28,22],[28,25],[20,23],[19,20],[13,20],[12,23],[4,25],[4,22],[12,14],[13,8]]);
  polygon('highlight',[[15,4],[17,4],[19,11],[18,22],[14,22],[13,11]]);
  rect(15,4,2,5,'lit');rect(14,11,4,5,'bezel');rect(15,11,2,4,'glass');rect(15,11,1,2,'glassLight');
  rect(14,18,4,2,'accent');rect(14,21,4,2,'shadow');rect(13,24,6,3,'vent');rect(14,26,4,1,'lit');
  for(const d of [0,1]){const x=d?21:7;rect(x,20,4,1,'accent');rect(x+(d?2:0),22,2,1,'highlight');rect(d?26:5,24,1,1,d?'nav':'port');}
  ports=[16];
 }else if(id==='needle'){
  // Three tall prongs, visible voids between pods and an extremely narrow nose.
  polygon('shadow',[[15,2],[17,2],[19,8],[20,16],[22,18],[22,9],[24,5],[26,8],[27,20],[26,27],[22,28],[20,25],[19,28],[13,28],[12,25],[10,28],[6,27],[5,20],[6,8],[8,5],[10,9],[10,18],[12,16],[13,8]]);
  polygon('body',[[15,3],[17,3],[18,8],[19,16],[19,25],[13,25],[13,16],[14,8]]);
  rect(15,5,2,18,'highlight');rect(14,12,4,6,'bezel');rect(15,13,2,4,'glass');rect(15,13,1,2,'glassLight');rect(15,20,2,1,'accent');
  for(const d of [0,1]){const x=d?23:7;rect(x,9,2,11,'highlight');rect(x,11,2,5,'accent');rect(x-1,21,4,5,'dark');rect(x,25,2,2,'lit');rect(x,18,2,1,d?'nav':'port');}
  ports=[8,24];
 }else if(id==='anvil'){
  // Thick squared shoulder nacelles, chamfered bow and three rear ports.
  polygon('shadow',[[11,4],[21,4],[24,8],[24,11],[28,11],[30,14],[30,24],[27,27],[24,27],[24,29],[8,29],[8,27],[5,27],[2,24],[2,14],[4,11],[8,11],[8,8]]);
  polygon('body',[[12,5],[20,5],[23,9],[23,22],[21,26],[11,26],[9,22],[9,9]]);
  polygon('highlight',[[12,5],[20,5],[22,9],[20,11],[12,11],[10,9]]);
  rect(11,12,10,4,'bezel');rect(12,12,8,2,'glass');rect(13,12,5,1,'glassLight');rect(13,18,6,2,'accent');rect(12,21,8,2,'dark');rect(14,26,4,2,'lit');
  for(const d of [0,1]){const x=d?24:4;rect(x,13,4,9,'body');rect(x,14,4,2,'highlight');rect(x+1,17,2,4,'vent');rect(x,24,4,2,'dark');rect(x+1,25,2,1,'lit');rect(d?28:3,22,1,1,d?'nav':'port');}
  ports=[6,16,26];
 }else{
  // Reverse crescent wing, narrow center keel and crescent cutouts aft.
  polygon('shadow',[[2,5],[4,4],[8,7],[12,12],[14,7],[16,3],[18,7],[20,12],[24,7],[28,4],[30,5],[29,14],[27,20],[23,23],[20,22],[19,27],[17,28],[15,28],[13,27],[12,22],[9,23],[5,20],[3,14]]);
  polygon('body',[[3,6],[5,7],[11,14],[15,12],[16,7],[17,12],[21,14],[27,7],[29,6],[28,14],[24,19],[20,19],[18,24],[14,24],[12,19],[8,19],[4,14]]);
  polygon('highlight',[[4,7],[7,9],[12,15],[12,17],[8,16],[5,13]]);polygon('highlight',[[28,7],[25,9],[20,15],[20,17],[24,16],[27,13]]);
  polygon('accent',[[4,8],[6,10],[9,14],[8,15],[5,12]]);polygon('accent',[[28,8],[26,10],[23,14],[24,15],[27,12]]);
  rect(15,9,2,13,'highlight');rect(14,13,4,5,'bezel');rect(15,13,2,3,'glassLight');rect(14,19,4,2,'glass');
  rect(14,23,4,4,'vent');rect(15,26,2,1,'lit');rect(6,15,1,1,'port');rect(25,15,1,1,'nav');
  ports=[16];
 }
 const bordered=pixels.map(row=>row.slice());
 for(let y=0;y<G;y++)for(let x=0;x<G;x++)if(!pixels[y][x]&&[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([xx,yy])=>pixels[yy]?.[xx]))bordered[y][x]='outline';
 const runs=[];
 for(let y=0;y<G;y++)for(let x=0;x<G;){
  const key=bordered[y][x];if(!key){x++;continue;}
  let w=1;while(bordered[y][x+w]===key)w++;
  runs.push([x,y,w,key]);x+=w;
 }
 return {runs,ports,tail:id==='anvil'?28:id==='needle'?27:27};
}
const sprites=new Map(list.map(({id})=>[id,paint(id)]));
function draw(c,x,y,halfSize,id='kite',themeId='parallax',opts={}){
 if(!c||![x,y,halfSize].every(Number.isFinite)||halfSize<=0)return;
 const a=sprites.get(id)||sprites.get('kite');
 const palette=Object.hasOwn(themes,themeId)?themes[themeId]:themes.parallax;
 const u=halfSize/16, heading=Number.isFinite(opts?.heading)?opts.heading:0;
 c.save();
 try{
  // Heading is measured clockwise from screen-up. Default pose is nose-up.
  c.translate(heading?x:Math.round(x),heading?y:Math.round(y));
  if(heading)c.rotate(heading);
  c.scale(u,u);c.translate(-LEFT,-TOP);
  const thrust=opts?.thrust===true?1:Math.max(0,Math.min(1,Number(opts?.thrust)||0));
  if(thrust&&!opts?.reduced&&!opts?.docked){
   const d=Math.max(2,Math.round(2+6*thrust));
   for(const port of a.ports){
    c.fillStyle=palette.heat;c.fillRect(port-1,a.tail,2,d);c.fillRect(port,a.tail+d,1,1);
    c.fillStyle=palette.hot;c.fillRect(port-1,a.tail,2,Math.max(1,d-3));
   }
  }
  for(const [xx,yy,w,key] of a.runs){c.fillStyle=palette[key]||fixed[key];c.fillRect(xx,yy,w,1);}
 }finally{c.restore();}
}
root.GlyphHulls=Object.freeze({list,draw});
})(typeof module==='object' ? module.exports : window);
