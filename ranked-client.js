(function(root){
'use strict';
const R=root.GlyphReplay;
function create(engine,api,fetcher=root.fetch.bind(root)){
 const base=new URL(api,location.href);
 if(base.username||base.password||base.search||base.hash||
    !(base.protocol==='https:'||(base.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(base.hostname))))throw new Error('Invalid score service');
 const request=async(path,body)=>{
  const url=new URL(path.replace(/^\//,''),base.href.replace(/\/?$/,'/'));
  const options={credentials:'omit',redirect:'error'};
  if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')options.signal=AbortSignal.timeout(10000);
  if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const timeout=new AbortController(), timer=setTimeout(()=>timeout.abort(),8000);
  try{
   const result=await fetcher(url,{...options,signal:timeout.signal}),data=await result.json();
   if(!result.ok)throw new Error(typeof data.error==='string'?data.error:'Score service unavailable');
   return data;
  }catch(error){if(timeout.signal.aborted)throw new Error('Score service timed out');throw error;}
  finally{clearTimeout(timer);}
 };
 async function begin(mode){
  const run=await request('/runs',{version:R.version,mode});
  if(run.version!==R.version||run.mode!==mode||typeof run.ticket!=='string'||!/^[a-f0-9]{48}$/.test(run.ticket))throw new Error('Invalid ranked response');
  const state=R.start(engine,mode,run.seed), actions=[];
  let accum=0,ticks=0,lastTick=-1,within=0,invalid=false,timingInterrupted=false,submitting=false,submitted=false;
  return {state,get timingInterrupted(){return timingInterrupted;},advance(dt){
   if(state.state!=='run'||!Number.isFinite(dt)||dt<0)return [];
   // Catch up through brief stalls without dropping elapsed ranked time.
   // A long stall preserves local play but makes this run ineligible.
   if(dt>.25)timingInterrupted=true;
   accum+=timingInterrupted?Math.min(.05,dt):dt;
   const out=[];
   while(accum>=R.step&&state.state==='run'){
    accum-=R.step;ticks++;
    if(ticks>R.maxTicks)invalid=true;
    out.push(...engine.advance(state,R.step));
   }
   if(state.state!=='run')accum=0;
   return out;
  }, action(op,value){
   const result=R.apply(engine,state,op,value);
   if(result===false||result?.ok===false)return result;
   if(lastTick!==ticks){lastTick=ticks;within=0;}
   if(++within>4||actions.length>=R.maxActions)invalid=true;
   if(!invalid&&!timingInterrupted)actions.push([ticks,op,value]);
   return result;
  },async submit(initials){
   if(timingInterrupted)throw new Error('Browser timing was interrupted; this result is local only');
   if(state.state!=='over'||invalid||submitting||submitted)throw new Error('Ranked run unavailable');
   if(!/^[A-Z]{3}$/.test(initials))throw new Error('Use exactly three A–Z initials');
   submitting=true;
   try{
    const receipt=await request('/scores',{ticket:run.ticket,initials,ticks,actions});
    submitted=true;
    return receipt;
   }finally{submitting=false;}
  }};
 }
 return {begin,leaderboard(mode){if(!R.validMode(mode))throw new Error('Invalid difficulty');return request('/leaderboard?mode='+mode);}};
}
root.GlyphRanked={create};
})(typeof module==='object'?module.exports:window);
