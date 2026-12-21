(function(root){
'use strict';
const LABELS=Object.freeze({title:'Gravity Well',flight:'Through the Drift',surge:'Beyond the Last Beacon',dock:'Berth Lights',coda:'Light Still Travels'});
const TARGET=.43, FADE=650;
const valid=id=>Object.prototype.hasOwnProperty.call(LABELS,id);
function create({onStatus}={}){
 const entries=new Map();
 let enabled=false,scene='title',lastMood='title',playing=false,error='',dead=false;
 let generation=0,pending=null,active=null,scheduled=null,statusKey='',audioContext=null;
 const now=()=>typeof globalThis.performance?.now==='function'?globalThis.performance.now():Date.now();
 const frame=fn=>typeof globalThis.requestAnimationFrame==='function'?globalThis.requestAnimationFrame(fn):setTimeout(fn,32);
 const cancel=id=>typeof globalThis.cancelAnimationFrame==='function'?globalThis.cancelAnimationFrame(id):clearTimeout(id);
 function report(){
  const label=active?.label ?? LABELS[lastMood], key=JSON.stringify([enabled,playing,label,error]);
  if(key===statusKey)return;
  statusKey=key;
  if(typeof onStatus==='function')onStatus({enabled,playing,label,error:error||null});
 }
 function gain(e,value){
  e.level=Math.max(0,Math.min(1,value));
  if(e.node)e.node.gain.value=e.level;
  else e.audio.volume=e.level;
 }
 function stop(e){
  gain(e,0);
  e.audio.pause();
 }
 function haltFade(){
  if(scheduled!==null){cancel(scheduled);scheduled=null;}
 }
 function quietOthers(keep){
  for(const e of entries.values())if(e!==keep)stop(e);
 }
 function unlock(){
  if(!audioContext){
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(typeof Context==='function')try{audioContext=new Context();}catch{}
  }
  if(audioContext&&audioContext.state!=='running'){
   try{const p=audioContext.resume();if(p?.catch)p.catch(()=>{});}catch{}
  }
 }
 function make(id){
  if(entries.has(id))return entries.get(id);
  const audio=new globalThis.Audio();
  audio.preload='none';audio.loop=true;audio.volume=0;
  const e={id,label:LABELS[id],audio,node:null,source:null,level:0};
  audio.addEventListener('error',()=>{
   if(enabled&&!dead&&scene===id&&active===e&&pending===null){
    stop(e);playing=false;error='Score could not load. Toggle music to retry.';report();
   }
  });
  if(audioContext){
   try{
    const out=audioContext.createGain();
    out.gain.value=0;
    const source=audioContext.createMediaElementSource(audio);
    source.connect(out);out.connect(audioContext.destination);
    audio.volume=1;e.node=out;e.source=source;
   }catch{}
  }
  audio.src='score/'+(id==='title'?'gravity-well':id)+'.mp3';
  entries.set(id,e);
  return e;
 }
 function fade(from,to,ticket){
  const start=now(), inLevel=to.level, outLevel=from&&from!==to?from.level:0;
  function tick(){
   scheduled=null;
   if(ticket!==generation||dead||!enabled||scene==='pause')return;
   const t=Math.min(1,(now()-start)/FADE);
   // A shallow crossfade leaves room for speech/SFX and avoids volume spikes.
   gain(to,inLevel+(TARGET-inLevel)*t);
   if(from&&from!==to)gain(from,outLevel*(1-t));
   if(t<1)scheduled=frame(tick);
   else if(from&&from!==to)stop(from);
  }
  scheduled=frame(tick);
 }
 function silence(){
  generation++;pending=null;haltFade();quietOthers(null);playing=false;
 }
 async function sync(){
  if(dead||!enabled||scene==='pause'){report();return false;}
  if(pending?.id===scene)return pending.promise;
  if(active?.id===scene&&!active.audio.paused&&playing){
   if(pending){generation++;pending=null;haltFade();quietOthers(active);gain(active,TARGET);}
   error='';report();return true;
  }
  const ticket=++generation;
  haltFade();
  const from=playing&&active&&!active.audio.paused?active:null;
  quietOthers(from);
  // If another mood interrupted a fade, keep the audible predecessor steady
  // while this one buffers. Nothing else continues in the background.
  if(from)gain(from,TARGET);
  error='';
  let e, request;
  try{
   e=make(scene);
   if(e!==from)gain(e,0);
   // Synchronous call inside setEnabled, before the first await: the browser
   // can use the actual click/tap activation on first opt-in.
   request=e.audio.play();
  }catch(problem){request=Promise.reject(problem);}
  const id=scene;
  const promise=Promise.resolve(request).then(()=>{
   if(ticket!==generation||dead||!enabled||scene!==id){
    if(e&&!(enabled&&!dead&&scene!=='pause'&&(pending?.entry===e||(playing&&active===e))))stop(e);
    return false;
   }
   pending=null;active=e;playing=true;
   fade(from,e,ticket);report();return true;
  },problem=>{
   if(ticket!==generation||dead||!enabled||scene!==id)return false;
   pending=null;
   if(e&&e!==from)stop(e);
   if(from&&!from.audio.paused){active=from;playing=true;gain(from,TARGET);}
   else playing=false;
   error=problem?.name==='NotAllowedError'?'Playback was blocked. Toggle music to try again.':'Score could not load. Toggle music to retry.';
   report();return false;
  });
  pending={id,entry:e,promise};
  report();
  return promise;
 }
 async function setEnabled(next){
  if(dead)return false;
  next=Boolean(next);
  if(!next){enabled=false;error='';silence();report();return false;}
  enabled=true;unlock();
  return sync();
 }
 function setScene(next){
  if(dead||(!valid(next)&&next!=='pause')||scene===next)return;
  scene=next;if(valid(next))lastMood=next;
  if(next==='pause'){silence();report();return;}
  if(enabled)void sync();else{active=null;report();}
 }
 function dispose(){
  if(dead)return;
  dead=true;enabled=false;silence();
  for(const e of entries.values()){
   e.source?.disconnect();e.node?.disconnect();
   e.audio.removeAttribute('src');e.audio.load();
  }
  entries.clear();
  if(audioContext&&audioContext.state!=='closed')try{const p=audioContext.close();if(p?.catch)p.catch(()=>{});}catch{}
  active=null;error='';report();
 }
 report();
 return {setEnabled,setScene,dispose};
}
root.GlyphScore={create};
})(typeof module==='object'?module.exports:window);
