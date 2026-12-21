(function(root,doc){
'use strict';
if(!root||!doc)return;
const MIN=500,FONT_LIMIT=260,EXIT_LIMIT=190,DEADLINE=1850;
const now=()=>root.performance?.now?.()??Date.now();
let mounted=false,painted=false,fonts='pending',skip=false,finished=false,leaving=false;
let started=0,minimum,hardLimit,fontLimit,exitLimit,screen,stage,meter,skipButton;
const reduced=()=>Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const api={ready(){painted=true;if(mounted)advance();}};
Object.defineProperty(api,'done',{get:()=>finished});
root.GlyphBoot=api;
function show(n,text){if(meter)meter.value=n;if(stage&&stage.textContent!==text)stage.textContent=text;}
function complete(reason){
 if(finished)return;
 finished=true;
 clearTimeout(minimum);clearTimeout(hardLimit);clearTimeout(fontLimit);clearTimeout(exitLimit);
 skipButton?.removeEventListener('click',onSkip);
 screen?.removeEventListener('transitionend',onExit);
 if(screen){screen.hidden=true;screen.dataset.phase='done';}
 const event=new root.CustomEvent('glyphburn:boot-done',{bubbles:true,detail:{reason,painted,fonts,elapsedMs:Math.max(0,Math.round(now()-started))}});
 doc.dispatchEvent(event);
}
function onExit(e){if(e.target===screen&&e.propertyName==='opacity')complete('ready');}
function leave(){
 if(finished||leaving)return;
 show(3,fonts==='ready'?'Cockpit and display ready':'Cockpit ready');
 if(skip||reduced())return complete(skip?'skipped':'ready');
 leaving=true;screen.dataset.phase='leaving';
 screen.addEventListener('transitionend',onExit);
 exitLimit=setTimeout(()=>complete('ready'),EXIT_LIMIT);
}
function advance(){
 if(finished||leaving||!mounted)return;
 if(!painted){
  show(1,skip?'Waiting for cockpit':'Flight scripts ready · waiting for cockpit');
  return;
 }
 if(!skip&&!reduced()&&fonts==='pending'){
  show(2,'Cockpit drawn · checking display fonts');
  return;
 }
 if(skip||reduced())return leave();
 show(3,fonts==='ready'?'Cockpit and display ready':'Cockpit ready · display check finished');
 const remaining=MIN-(now()-started);
 if(remaining<=0)leave();
 else if(minimum===undefined)minimum=setTimeout(leave,remaining);
}
function onSkip(){skip=true;advance();}
function setFonts(value){
 if(fonts!=='pending'||finished)return;
 fonts=value;clearTimeout(fontLimit);advance();
}
function mount(){
 if(mounted)return;
 mounted=true;started=now();screen=doc.getElementById('bootScreen');stage=doc.getElementById('bootStage');
 meter=doc.getElementById('bootProgress');skipButton=doc.getElementById('bootSkip');
 if(!screen||screen.hidden){setTimeout(()=>complete('no-screen'),0);return;}
 skipButton?.addEventListener('click',onSkip);
 hardLimit=setTimeout(()=>complete('timeout'),DEADLINE);
 if(doc.fonts?.ready){
  if(doc.fonts.status==='loaded')fonts='ready';
  else {
   fontLimit=setTimeout(()=>setFonts('fallback'),FONT_LIMIT);
   Promise.resolve(doc.fonts.ready).then(()=>setFonts('ready'),()=>setFonts('fallback'));
  }
 }else fonts='unavailable';
 advance();
}
// A deferred script has a parsed document by construction; don't wait for load
// resources just to wire the escape path or accept game's first draw signal.
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='object'?window:null,typeof document==='object'?document:null);
