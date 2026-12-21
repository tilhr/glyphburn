(function(root){
'use strict';
const lessons=Object.freeze([
 ['Acquire a target','Type the first letter of an incoming word. Your ship tracks that contact. Finish the word before it reaches the canopy.'],
 ['Weapons and helm','Press Q for Burst Fire or E for Pulse Grenade. While typing a word, hold Alt or tap a weapon. Space activates Gravity Breaker: three charges per run. Arrow keys steer; Esc pauses.'],
 ['Resupply and refit','Every third wave ends in a dock. Spend credits on upgrades or swap your ship design for free. Undock when you’re ready.']
]);
const clear=['Ready for launch','The brief is complete. You can launch now or preview the hangar first.'];
function create({doc=root.document,reduced=root.matchMedia('(prefers-reduced-motion: reduce)'),onLaunch,onHangar,onMode,onTheme,onSound,onMusic,onNavigate,themeChoices=[]}={}){
 const get=id=>doc.getElementById(id),dialog=get('commandDeck');
 if(!dialog)return null;
 const copy=get('guideText'),readout=get('guideReadout'),title=get('guideTitle'),index=get('guideIndex'),cursor=get('guideCursor');
 const back=get('guideBack'),next=get('guideNext'),skip=get('guideSkip'),launch=get('commandLaunch'),themeSelect=get('commandTheme');
 let step=0,timer=0,current='',opened=false,canAnimate=true;
 for(const [id,label] of themeChoices){
  const option=doc.createElement('option');option.value=id;option.textContent=label;themeSelect.append(option);
 }
 function stop(){if(timer)root.clearTimeout(timer);timer=0;cursor.hidden=true;}
 function render(animate=true){
  stop();
  const done=step===lessons.length,[heading,line]=done?clear:lessons[step];
  title.textContent=heading;index.textContent=done?'COMPLETE':String(step+1).padStart(2,'0')+' / '+String(lessons.length).padStart(2,'0');
  readout.textContent=heading+'. '+line;current=line;
  back.disabled=step===0;next.textContent=done?'Read again':step===lessons.length-1?'Finish brief':'Next';skip.hidden=done;
  if(!animate||!canAnimate||reduced.matches){copy.textContent=line;return;}
  copy.textContent='';cursor.hidden=false;let n=0;
  const tick=()=>{
   if(!opened){stop();return;}
   n+=3;copy.textContent=line.slice(0,n);
   if(n<line.length)timer=root.setTimeout(tick,27);else stop();
  };
  tick();
 }
 function set(stepIndex,animate=true){step=stepIndex;render(animate);}
 function sync({mode,theme,sound,music,track}={}){
  if(mode)for(const el of dialog.querySelectorAll('[data-brief-mode]'))el.setAttribute('aria-pressed',String(el.dataset.briefMode===mode));
  if(theme)themeSelect.value=theme;
  for(const [id,on,label] of [['commandSound',sound,'Sound'],['commandMusic',music,'Music']]){
   if(typeof on!=='boolean')continue;const button=get(id);button.textContent=label+(on?' on':' off');button.setAttribute('aria-pressed',String(on));
  }
  if(typeof track==='string'){
   const status=get('commandTrack');status.hidden=!track;if(status.textContent!==track)status.textContent=track;
  }
 }
 function show(options){
  sync(options);if(opened)return;
  opened=true;try{dialog.showModal();}catch{dialog.open=true;}
  render(options?.animate!==false);
 }
 function hide(){
  if(!opened)return;
  opened=false;stop();if(typeof dialog.close==='function')dialog.close();else dialog.open=false;
 }
 get('commandLaunch').addEventListener('click',()=>onLaunch?.());
 get('commandHangar').addEventListener('click',()=>onHangar?.());
 get('commandSound').addEventListener('click',()=>onSound?.());
 get('commandMusic').addEventListener('click',()=>onMusic?.());
 themeSelect.addEventListener('change',()=>onTheme?.(themeSelect.value));
 for(const b of dialog.querySelectorAll('[data-brief-mode]'))b.addEventListener('click',()=>onMode?.(b.dataset.briefMode));
 back.addEventListener('click',()=>{onNavigate?.();set(Math.max(0,step-1));});
 next.addEventListener('click',()=>{onNavigate?.();set(step===lessons.length?0:step+1);});
 skip.addEventListener('click',()=>{onNavigate?.();set(lessons.length,false);launch.focus({preventScroll:true});});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(step<lessons.length){set(lessons.length,false);launch.focus({preventScroll:true});}});
 reduced.addEventListener?.('change',()=>{if(reduced.matches){stop();copy.textContent=current;}});
 return {show,hide,sync,skipMotion(){canAnimate=false;if(opened){stop();copy.textContent=current;}}};
}
root.GlyphCommand={create};
})(typeof module==='object'?module.exports:window);
