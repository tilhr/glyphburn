'use strict';
const V=window.Voyage,E=window.Intercept,Hulls=window.GlyphHulls,Armory=window.GlyphArmory,$=id=>document.getElementById(id), canvas=$('sky'),ctx=canvas.getContext('2d'), input=$('keys');
let dockNotice='', service=null, redraw=true, s=E.make(), W=0,H=0, ratio=1, fx=[], grenades=[], particles=[], notice='',wrong=0, previous=0, audio=false;
let ranked=null, rankedGeneration=0, rankedPending=false;
const rankedReady=$('rankedReady'), rankedResult=$('rankedResult');
const rankedButtons=[$('commandRanked'),$('rankedAgain')];
let rankedClient=null;
try{
 const setting=document.querySelector('meta[name="glyphburn-score-origin"]')?.content.trim();
 if(setting&&window.GlyphRankedUI)rankedClient=window.GlyphRanked?.create(E,setting);
}catch{}
function rankedMessage(message){
 for(const id of ['rankedLaunchStatus','rankedRetryStatus'])lineText(id,message);
}
function cancelRankedLaunch(){
 rankedGeneration++;rankedPending=false;
 rankedButtons.forEach(button=>button.disabled=false);
 rankedMessage('');
}
function rankedButtonsReady(){
 for(const b of rankedButtons)b.disabled=rankedPending;
}
function clearRankedRun(){
 cancelRankedLaunch();ranked=null;rankedResult.replaceChildren();
 for(const id of ['commandRecordBoard','afterRecordBoard'])window.GlyphRankedUI?.clear($(id));
}
async function beginRanked(){
 if(!rankedClient||rankedPending||document.hidden||!['ready','over'].includes(s.state))return;
 const token=++rankedGeneration,mode=s.mode,original=s;
 rankedPending=true;rankedButtonsReady();rankedMessage('Connecting to world records…');
 try{
  const next=await rankedClient.begin(mode);
  if(token!==rankedGeneration||s!==original||document.hidden||!['ready','over'].includes(s.state))return;
  reset(mode);ranked=next;s=next.state;notice=E.sector(s).brief;
  typingHandoff=handheld||touch.matches;
  if(typingHandoff)s.state='pause';
  sound('launch');panel();previous=performance.now();
  if(typingHandoff)$('launch').focus({preventScroll:true});else focusKeys();
 }catch{
  if(token===rankedGeneration)rankedMessage('Ranked flight unavailable. Practice is still available.');
 }finally{
  if(token===rankedGeneration){rankedPending=false;rankedButtonsReady();}
 }
}
rankedButtons.forEach(b=>b.addEventListener('click',beginRanked));
function loadRankedBoard(button,board){
 button.addEventListener('click',()=>{if(rankedClient)window.GlyphRankedUI.display(board,rankedClient,s.mode);});
}
loadRankedBoard($('commandRecords'),$('commandRecordBoard'));
loadRankedBoard($('afterRecords'),$('afterRecordBoard'));
if(rankedClient)$('commandRankedControls').hidden=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const reticle=window.GlyphReticle;
const field=$('field'),viewport=$('canopyView'),overlay=$('overlay'),sectorBoard=$('sectorBoard'),berthPanel=overlay.querySelector('.panel'), scoreboard=viewport.querySelector('.rack'), lockHud=$('lockOverlay');
const sfx=window.GlyphSfx?.create();
let typingHandoff=false, inspection='', pulseFx=null,departure=null,undockQueued=false,departureStage=0;
let loadout=Armory.sanitize(null);
try{loadout=Armory.sanitize(JSON.parse(localStorage.getItem('glyphburn-armory')));}catch{}
let command=null,booted=false,bootPainted=false,menuSkyTime=0;
let currentHull=Hulls.list[0].id,hudBounds=[],themeId='cartridge',traffic=null,trafficNext=4,trafficWave=0,trafficCount=0,sceneSerial='',skyLayer=null,oldLayer=null,fade=0;
const steerKeys=new Set();
const steerAxis=()=>Number(steerKeys.has('ArrowRight'))-Number(steerKeys.has('ArrowLeft'));
let flightSeed=(Math.random()*4294967296)>>>0, ambientRng=V.rng(flightSeed);
function selectTheme(id){
 if(!Object.hasOwn(V.themes,id))id='cartridge';
 themeId=id;redraw=true;document.documentElement.dataset.theme=id;$('theme').value=id;
 try{localStorage.setItem('glyphburn-theme',id);}catch{}
}
try{selectTheme(localStorage.getItem('glyphburn-theme')||'cartridge');const chosen=localStorage.getItem('glyphburn-hull');if(Hulls.list.some(x=>x.id===chosen))currentHull=chosen;}catch{selectTheme('cartridge');}
$('theme').addEventListener('change',e=>{selectTheme(e.target.value);drawRefit();syncCommand();sound('theme');});
const atBerth=()=>s.state==='dock'||s.state==='hangar';
function skyBackdrop(){
 const serial=[s.wave,themeId,canvas.width,canvas.height].join(':');
 if(sceneSerial!==serial){
  oldLayer=skyLayer&&skyLayer.width===canvas.width&&skyLayer.height===canvas.height&&!reduced.matches?skyLayer:null;
  skyLayer=document.createElement('canvas');skyLayer.width=canvas.width;skyLayer.height=canvas.height;
  const b=skyLayer.getContext('2d',{alpha:false});b.setTransform(ratio,0,0,ratio,0,0);
  V.celestial(b,W,H,s.wave,themeId);fade=oldLayer?0:1;sceneSerial=serial;
 }
 if(oldLayer&&fade<1){ctx.drawImage(oldLayer,0,0,W,H);ctx.globalAlpha=fade;ctx.drawImage(skyLayer,0,0,W,H);ctx.globalAlpha=1;}
 else{ctx.drawImage(skyLayer,0,0,W,H);oldLayer=null;}
}
function updateTraffic(dt){
 if(trafficWave!==s.wave){trafficWave=s.wave;traffic=null;trafficCount=0;trafficNext=1.9+ambientRng()*6.1;}
 if(traffic){traffic.t+=dt;if(traffic.t>=traffic.duration){trafficNext=traffic.next;traffic=null;}}
 else{trafficNext-=dt;if(trafficNext<=0){traffic=V.event(s.wave,ambientRng);trafficCount++;}}
}
const stars=Array.from({length:145},(_,i)=>({x:(i*.61803398)%1,y:(i*.41421356)%1,r:i%13===0?1.28:.55,a:.16+(i%9)*.065}));
const storage={get(mode){try{return Math.max(0,Number(localStorage.getItem('signal-intercept-v2-best-'+mode))||0)}catch{return 0}},set(mode,n){try{localStorage.setItem('signal-intercept-v2-best-'+mode,String(n))}catch{}}};
function sound(type){if(!document.hidden)sfx?.play(type);}
function lineText(id,v){const el=$(id);if(el.textContent!==v)el.textContent=v;}
// Separate opt-in music transport. No load or autoplay on page entry.
const musicButton=$('music'), scoreCue=$('scoreCue');
let wantsScore=false, currentMood='';
const score=window.GlyphScore?.create({onStatus:st=>{
 musicButton.setAttribute('aria-pressed',String(st.enabled));
 musicButton.textContent=st.enabled?'Music on':'Music off';
 const label=st.error||(!st.enabled?'':currentMood==='pause'?'Score paused':st.playing?'Playing: '+st.label:'Loading score…');
 scoreCue.hidden=!label;scoreCue.textContent=label;syncCommand();
}});
if(!score)musicButton.disabled=true;
function updateScore(){
 const id=document.hidden||s.state==='pause'?'pause':atBerth()||s.state==='departing'?'dock':s.state==='over'?'coda':s.state!=='run'?'title':s.wave%3===0?'surge':'flight';
 if(id!==currentMood){currentMood=id;score?.setScene(id);}
}
musicButton.addEventListener('click',e=>{
 wantsScore=!wantsScore;updateScore();void score?.setEnabled(wantsScore);
 if(s.state==='run'&&e.detail>0)focusKeys();
});
function commandState(){return {mode:s.mode,theme:themeId,sound:audio,music:wantsScore,track:scoreCue.hidden?'':scoreCue.textContent};}
function syncCommand(){if(command)command.sync(commandState());}
function reset(mode){clearRankedRun();steerKeys.clear();s=E.make(mode);flightSeed=(Math.random()*4294967296)>>>0;ambientRng=V.rng(flightSeed);traffic=null;trafficWave=0;trafficNext=4;fx=[];grenades=[];particles=[];wrong=0;notice='';dockNotice='';service=null;pulseFx=null;}
const gunButtons={q:$('weaponQ'),e:$('weaponE')},ultButton=$('ultimate'),pips=[...ultButton.querySelectorAll('.ultimate-pips i')];
const touch=matchMedia('(any-pointer: coarse)');
const handheld=isHandheld(navigator,q=>matchMedia(q).matches);
document.documentElement.toggleAttribute('data-handheld',handheld);
const mobileNotice=$('mobileNotice'),flightStage=$('flightStage'),typeButton=$('typeMobile');
let mobileBriefAccepted=!handheld,keyboardHome=null,keyboardShrank=false;
$('mobileContinue').addEventListener('click',()=>{
 mobileBriefAccepted=true;
 if(typeof mobileNotice.close==='function')mobileNotice.close();else mobileNotice.open=false;
 panel();
});
mobileNotice.addEventListener('cancel',e=>{e.preventDefault();$('mobileContinue').click();});
function showReady(){
 if(!booted)return;
 if(mobileBriefAccepted){command?.show(commandState());return;}
 if(!mobileNotice.open){try{mobileNotice.showModal();}catch{mobileNotice.open=true;}}
}
function isHandheld(nav,query){
 return Boolean(nav.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(nav.userAgent||'')||
  (/^Mac/.test(nav.platform||'')&&nav.maxTouchPoints>1)||
  (query('(pointer: coarse)')&&query('(hover: none)')));
}
function cockpitRect(v,w){
 const metric=(n,f)=>Number.isFinite(n)&&n>0?n:f;
 return {top:Math.max(0,v?.offsetTop||0),left:Math.max(0,v?.offsetLeft||0),
  width:metric(v?.width,w.innerWidth),height:metric(v?.height,w.innerHeight)};
}
function fitMobileCockpit(){
 if(!keyboardHome)return;
 const r=cockpitRect(window.visualViewport,window);
 const sameWidth=Math.abs(r.width-keyboardHome.width)<24;
 if(sameWidth&&keyboardHome.height-r.height>88)keyboardShrank=true;
 if(sameWidth&&keyboardShrank&&keyboardHome.height-r.height<32){input.blur();return;}
 if(!sameWidth){keyboardHome=r;keyboardShrank=false;}
 for(const key of ['top','left','width','height'])field.style.setProperty('--typing-'+key,r[key]+'px');
 field.toggleAttribute('data-keyboard-tight',r.height<240);
}
function pinMobileCockpit(){
 if(keyboardHome)return;
 keyboardHome=cockpitRect(window.visualViewport,window);keyboardShrank=false;
 flightStage.style.minHeight=field.offsetHeight+'px';
 fitMobileCockpit();
 field.setAttribute('data-mobile-typing','');
 typeButton.firstChild.textContent='Hide keyboard ';
}
function unpinMobileCockpit(){
 if(!keyboardHome)return;
 keyboardHome=null;keyboardShrank=false;field.removeAttribute('data-mobile-typing');
 field.removeAttribute('data-keyboard-tight');flightStage.style.minHeight='';
 typeButton.firstChild.textContent=typingHandoff?'Type & resume ':'Type ';
}
window.visualViewport?.addEventListener('resize',fitMobileCockpit);
window.visualViewport?.addEventListener('scroll',fitMobileCockpit);
window.addEventListener('resize',fitMobileCockpit);
input.addEventListener('focus',()=>{if(handheld&&s.state==='run')pinMobileCockpit();});
input.addEventListener('blur',unpinMobileCockpit);
field.addEventListener('pointerdown',e=>{
 if(keyboardHome&&e.target.closest('#typeMobile,#weaponQ,#weaponE,#ultimate'))e.preventDefault();
},true);
function gravityBreaker(){
 if(s.state!=='run')return;
 const a=ranked?ranked.action('gravity',null):E.ultimate(s);
 if(!a.ok){
  notice=a.reason==='no target'?'Gravity Breaker needs a contact':a.reason==='empty'?'Gravity Breaker depleted':'Gravity field already active';
  sound('denied');hud();return;
 }
 pulseFx={started:s.time,x:E.pilotX(s,reduced.matches),y:.90};
 const parts=[a.cleared?a.cleared+' cleared':'',a.stripped?a.stripped+' armor stripped':''].filter(Boolean);
 notice='Gravity Breaker · '+parts.join(' / ');sound('ultimate');hud();
}
ultButton.addEventListener('click',e=>{gravityBreaker();if(s.state==='run'&&e.detail>0&&!touch.matches)focusKeys();});
typeButton.addEventListener('click',()=>{if(keyboardHome){input.blur();return;}if(typingHandoff)launch();else focusKeys();});
function updateWeapons(){
 const count=s.ultimateCharges, active=s.time<s.ultimateUntil;
 ultButton.disabled=s.state!=='run'||count===0||active;
 ultButton.classList.toggle('field-active',s.state==='run'&&active);
 lineText('ultimateCount',count+'/'+E.gravity.charges);
 for(const [i,p] of pips.entries())p.classList.toggle('spent',i>=count);
 const status=count+' of '+E.gravity.charges+' charges'+(active?', field active':'');
 if(ultButton.getAttribute('aria-label')!=='Gravity Breaker, '+status)ultButton.setAttribute('aria-label','Gravity Breaker, '+status);
 for(const id of ['q','e']){
  const t=E.remaining(s,id), b=gunButtons[id], blocked=s.state!=='run'||t>0;
  if(b.disabled!==blocked)b.disabled=blocked;
  lineText(id+'Charge',s.state!=='run'?'Standby':t>0?Math.ceil(t)+'s':'Ready');
 }
}
function fire(id){
 const a=ranked?ranked.action('attack',id):E.attack(s,id);
 if(!a.ok){if(a.reason==='no target')notice='No contact in range';else if(a.reason==='recharging')notice=E.attacks[id].name+' recharging';sound('denied');hud();return;}
 sound(Armory.sounds[loadout.frame]);sound(id==='q'?'burst':'grenade');
 const orig=E.pilotX(s,reduced.matches);
 if(id==='e'){
  const p=E.project(a.center,W,H,reduced.matches);
  if(!reduced.matches)grenades.push({x:p.x/W,y:p.y/H,from:orig,t:0,look:loadout});
 }
 for(const [i,r] of a.results.entries()){
  const p=E.project(r.e,W,H,reduced.matches),e={x:p.x/W,y:p.y/H};
  if(id==='q'&&!reduced.matches){
   tracer(e,orig,true,i*.055);
   tracer(e,orig,true,i*.055+.045);
  }
 }
 notice=E.attacks[id].name+' · '+a.results.length+' hit'+(a.results.length===1?'':'s');
 hud();
}
for(const id of ['q','e'])gunButtons[id].addEventListener('click',()=>{fire(id);if(s.state==='run')focusKeys();});
function hud(){
 updateScore();updateWeapons();
 lineText('contactCount',s.targets.length+' active');
 lineText('score',String(s.score).padStart(6,'0'));lineText('wave',String(s.wave).padStart(2,'0'));
 lineText('credits',String(s.credits));lineText('routeName',V.route(s.wave).name.toUpperCase()+(V.circuit(s.wave)>1?' · LEG '+V.circuit(s.wave):''));lineText('trafficName',traffic&&V.position(traffic,reduced.matches).alpha>.35?'CIVILIAN · '+traffic.label.toUpperCase():'');lineText('sectorName',E.sector(s).name.toUpperCase());lineText('boostStatus',[s.shield?'DEFLECTOR ARMED':'',s.stasisWave===s.wave&&s.wave>0?'STASIS ACTIVE':''].filter(Boolean).join(' · '));lineText('hull',s.hull+' / '+s.config.hull);lineText('accuracy',E.accuracy(s)+'%');lineText('wpm',s.time>=5?String(E.wpm(s)):'–');
 lineText('steerMode',reduced.matches?'STEADY VIEW':steerAxis()?'MANUAL HELM':s.lock?'TRACKING CONTACT':'TRACKING ASSIST');
 lineText('flightStatus',s.state==='run'&&ranked?.timingInterrupted?'UNRANKED · LOCAL ONLY':s.state==='run'?(s.gap>0?'WAVE CLEAR':s.combo>1?s.combo+'× STREAK':'LIVE INTERCEPT'):s.state==='pause'?'HOLD':s.state==='over'?'SIGNAL LOST':s.state==='dock'?'DOCKED':s.state==='departing'?'DEPARTING':s.state==='hangar'?'HANGAR':'STANDBY');
 const t=s.targets.find(e=>e.id===s.lock), word=$('targetWord'); const key=t?t.word+'|'+s.pos:s.state+'|'+notice;
 if(word.dataset.key!==key){
  word.dataset.key=key;word.replaceChildren();
  if(t){const done=document.createElement('span');done.textContent=t.word.slice(0,s.pos);done.style.color='#9cead57a';word.append(done,t.word.slice(s.pos));}
  else word.textContent=notice||(s.state==='run'?'Pick an incoming word':s.state==='pause'?'Paused':s.state==='over'?'Run complete':s.state==='dock'?'Resupply dock':'Awaiting launch');
 }
}
function activeInspection(){return inspection&&$(inspection).open?inspection:'';}
function panel(){
 const mode=s.state,berth=atBerth(),view=mode==='pause'?activeInspection():'';redraw=true;overlay.hidden=Boolean(view)||mode==='run'||mode==='departing'||(mode==='ready'&&Boolean(command));overlay.dataset.scene=berth?'dock':mode;field.dataset.scene=berth?'dock':mode;$('nextDestination').hidden=mode!=='dock';$('hangarBack').hidden=mode!=='hangar';$('launch').hidden=berth;$('undock').hidden=mode!=='dock';$('departureReadout').hidden=mode!=='departing';overlay.querySelector('.panel').classList.toggle('docking',berth);$('shopWrap').hidden=!berth;$('refit').hidden=!berth;$('hangarDemo').hidden=mode!=='ready';if(berth){drawShop();drawRefit();}input.disabled=mode!=='run';$('typeMobile').hidden=Boolean(view);$('typeMobile').disabled=Boolean(view)||(mode!=='run'&&!typingHandoff);typeButton.firstChild.textContent=keyboardHome?'Hide keyboard ':typingHandoff?'Type & resume ':'Type ';$('pause').hidden=Boolean(view);$('pause').disabled=Boolean(view)||(mode!=='run'&&mode!=='pause');lineText('pause',mode==='pause'?'Resume':'Pause');$('modeList').hidden=mode==='pause'||berth;
 lineText('record','LOCAL BEST · '+storage.get(s.mode).toLocaleString());
 if(mode==='dock'){
  lineText('signal','BERTH '+String(s.wave/3).padStart(2,'0')+' / CLAMPS LOCKED');
  lineText('headline','Refit hangar');
  lineText('instruction','Restock, or choose a new hull for free.');
  lineText('nextDestination','WAVE '+String(s.wave+1).padStart(2,'0')+' · '+V.route(s.wave+1).name);
 }
 else if(mode==='hangar'){
  lineText('signal','HANGAR DEMO / CLAMPS LOCKED');lineText('headline','Refit hangar');
  lineText('instruction','Try hulls and weapon looks here. Paid upgrades unlock when you dock during a run.');
 } else if(mode==='pause'){
  const elapsed=Math.floor(s.time), clock=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  lineText('signal','FLIGHT CLOCK '+clock);lineText('headline','Time stopped');
  lineText('instruction',typingHandoff?(ranked&&s.wave===1?'Tap to open the keyboard and start ranked flight.':'Tap to open the keyboard and start the next wave.'):inspection?'Flight is paused. Resume when you’re ready.':'Press Esc or resume.');lineText('launch',typingHandoff?'Type & resume':'Resume flight');
 }
 else if(mode==='over'){
  lineText('signal',(ranked?'RANKED':'PRACTICE')+' / AFTER-ACTION REPORT');lineText('headline','Signal lost.');
  $('instruction').replaceChildren(...[
   [s.score.toLocaleString(),'Score'],[s.wave,'Wave'],[s.kills,'Intercepted'],[E.accuracy(s)+'%','Accuracy'],[s.bestCombo,'Best streak']
  ].map(([value,label])=>{
   const stat=document.createElement('span'), number=document.createElement('strong'), caption=document.createElement('small');
   number.textContent=value;caption.textContent=label;stat.append(number,caption);return stat;
  }));lineText('launch','Practice again');
 }
 else if(mode==='ready'){lineText('signal','INCOMING TRANSMISSION');$('headline').replaceChildren('Type to defend',document.createElement('br'),'the relay.');lineText('instruction','Type an approaching word to lock on and steer toward it. Finish it before it reaches the canopy. Dock after every third wave.');lineText('launch','Launch');}
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===s.mode)));hud();
 $('resumeAtlas').hidden=view!=='flightAtlas';$('resumeContacts').hidden=view!=='flightContacts';
 if(!berth)$('armory').open=false;
 if(!berth)berthPanel.scrollTop=0;
 rankedReady.hidden=!rankedClient||mode!=='over';
 rankedResult.hidden=mode!=='over'||!ranked;
 if(mode!=='over')$('afterRecordBoard').replaceChildren();
 if(mode==='ready')showReady();else command?.hide();
}
function auditionShot(){
 if(!atBerth()||document.hidden)return;
 const cue=Armory.sounds[loadout.frame];
 const played=sfx?.audition(cue);
 lineText('shotPreviewStatus',played?Armory.frames[loadout.frame]+' sound preview.':'Sound preview unavailable in this browser.');
}
$('previewShot').addEventListener('click',auditionShot);
function armoryPreview(){
 const c=$('armoryPreview'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
 for(const [i,x] of [72,144,216].entries())Armory.draw(g,x,c.height/2,0,loadout,i===2);
 lineText('armorySummary',Armory.frames[loadout.frame]);
}
for(const [key,id,choices] of [['frame','armoryFrame',Armory.frames],['color','armoryColor',Armory.colors],['trail','armoryTrail',Armory.trails]]){
 const select=$(id);for(const [value,entry] of Object.entries(choices)){const opt=document.createElement('option');opt.value=value;opt.textContent=typeof entry==='string'?entry:entry.name;select.append(opt);}
 select.value=loadout[key];select.addEventListener('change',()=>{if(!atBerth())return;loadout=Armory.sanitize({...loadout,[key]:select.value});try{localStorage.setItem('glyphburn-armory',JSON.stringify(loadout));}catch{}armoryPreview();if(key==='frame')auditionShot();else sound('hull');});
}
$('armory').addEventListener('toggle',()=>{
 if($('armory').open&&atBerth())berthPanel.scrollTop=0;
});
function drawRefit(){
 const rack=$('hullOptions');
 if(!rack.children.length){
  for(const hull of Hulls.list){
   const b=document.createElement('button'), c=document.createElement('canvas'), name=document.createElement('span'), detail=document.createElement('small');
   b.type='button';b.dataset.hull=hull.id;
   c.width=80;c.height=58;c.setAttribute('aria-hidden','true');
   name.textContent=hull.name;detail.textContent=hull.role;
   b.append(c,name,detail);rack.append(b);
  }
 }
 for(const b of rack.children){
  const c=b.querySelector('canvas'), x=c.getContext('2d');
  x.clearRect(0,0,c.width,c.height);
  Hulls.draw(x,c.width/2,c.height/2,23,b.dataset.hull,themeId,{docked:true,reduced:true});
  b.setAttribute('aria-pressed',String(b.dataset.hull===currentHull));
 }
 $('armory').hidden=!atBerth();if(atBerth())armoryPreview();
 lineText('hullStatus',(Hulls.list.find(x=>x.id===currentHull)?.name||'Hull')+' fitted');
}
$('hullOptions').addEventListener('click',e=>{
 const id=e.target.closest('[data-hull]')?.dataset.hull;
 if(!atBerth()||serviceBusy()||id===currentHull||!Hulls.list.some(x=>x.id===id))return;
 currentHull=id;try{localStorage.setItem('glyphburn-hull',id);}catch{}
 service=reduced.matches?null:{id:'refit',progress:0};redraw=true;
 drawRefit();sound('hull');
});
function enterHangar(){
 cancelRankedLaunch();
 if(s.state==='ready'){s.state='hangar';service=null;sound('open');panel();$('hangarBack').focus({preventScroll:true});}
}
$('hangarDemo').addEventListener('click',enterHangar);
function focusKeys(){if(handheld&&s.state==='run')pinMobileCockpit();try{input.focus({preventScroll:true});}catch{input.focus()}if(handheld&&document.activeElement!==input)unpinMobileCockpit();}
const STATIONS={
 repair:{bay:'01 / WELD',stages:['Moving the weld arm','Sealing the hull patch','Parking the weld arm'],mark:'M10 24h9v-7h14v7h9v12h-9v7H19v-7h-9z M23 22v16 M18 30h12 M36 16l5-5 M43 20l6-1 M33 14l1-5'},
 shield:{bay:'02 / FIELD',stages:['Aligning the twin emitters','Charging the deflector','Parking the emitters'],mark:'M9 35V25h8v10z M38 35V25h8v10z M22 19q10-8 18 0 M18 40q13 13 26 0 M27 23q-9 8 0 16 M30 23q9 8 0 16'},
 stasis:{bay:'03 / SCAN',stages:['Lowering the scanner head','Calibrating the stasis field','Retracting the scanner'],mark:'M26 7h7v15h-7z M20 22h19v7H20z M13 38a17 6 0 1 0 34 0a17 6 0 1 0-34 0 M18 34l4-5 M42 34l-5-5'}
};
const serviceBusy=()=>Boolean(service&&Object.hasOwn(STATIONS,service.id));
function serviceIcon(id){
 const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','station-glyph');
 shape.setAttribute('d',STATIONS[id].mark);svg.append(shape);return svg;
}
function updateService(){
 const current=serviceBusy()?service:null,ribbon=$('serviceRibbon');
 ribbon.classList.toggle('servicing',Boolean(current));
 if(current)ribbon.dataset.station=current.id;else delete ribbon.dataset.station;
 ribbon.style.setProperty('--progress',current?String(reduced.matches?.6:current.progress):'0');
 $('undock').firstChild.textContent=undockQueued?'Undocking… ':'Undock ';
 const phase=current?.progress<.28?0:current?.progress<.72?1:2;
 lineText('serviceState',current?STATIONS[current.id].stages[phase]:(s.state==='hangar'?'Flight upgrades are preview only':dockNotice||'Berth secured'));
}
function drawShop(){
 const offers=$('offers'),demo=s.state==='hangar';
 if(!offers.children.length){
  for(const [id,b] of Object.entries(E.boosts)){
   const button=document.createElement('button'), title=document.createElement('b'), note=document.createElement('span'), cost=document.createElement('small'), bay=document.createElement('span');
   button.type='button';button.dataset.boost=id;bay.className='station-bay';bay.textContent=STATIONS[id].bay;
   title.textContent=b.name;note.className='station-note';note.textContent=b.note;cost.textContent=b.cost+' CR';
   button.append(bay,serviceIcon(id),title,note,cost);offers.append(button);
  }
 }
 for(const button of offers.children){
  const id=button.dataset.boost;button.disabled=demo||(!E.canBuy(s,id)&&service?.id!==id);
  const busy=serviceBusy();button.setAttribute('aria-disabled',String(busy||button.disabled));button.classList.toggle('working',busy&&service.id===id);
  const why=id==='repair'&&s.hull===s.config.hull?'Hull full':id==='shield'&&s.shield?'Already armed':id==='stasis'&&s.stasisWave===s.wave+1?'Already queued':s.credits<E.boosts[id].cost?'Not enough credits':'';
  button.title=demo?'Available in a run after docking':why||E.boosts[id].note;button.querySelector('small').textContent=demo?E.boosts[id].cost+' CR':busy&&service.id===id?'In service':why||E.boosts[id].cost+' CR';
  button.classList.toggle('fitted',id==='shield'&&Boolean(s.shield)||id==='stasis'&&s.stasisWave===s.wave+1);
 }
 lineText('dockWallet',demo?'DEMO':s.credits+' CR');
 updateService();
}
$('offers').addEventListener('click',e=>{
 const b=e.target.closest('[data-boost]');if(s.state!=='dock'||!b||serviceBusy())return;
 const id=b.dataset.boost;if(!(ranked?ranked.action('buy',id):E.buy(s,id)))return;
 dockNotice=E.boosts[id].name+' installed';service={id,progress:0};redraw=true;
 lineText('shopFeed',(service?'Service started: '+E.boosts[id].name:dockNotice)+'. '+s.credits+' credits remaining.');
 sound(id==='repair'?'repair':id==='shield'?'shield':id==='stasis'?'stasis':'buy');drawShop();hud();
 if(b.disabled){
  const next=$('offers').querySelector('button:not(:disabled)');(next||$('undock')).focus({preventScroll:true});
 }
});
function leaveHangar(){if(s.state!=='hangar')return;service=null;s.state='ready';sound('back');panel();($(command?'commandHangar':'hangarDemo')).focus({preventScroll:true});}
$('hangarBack').addEventListener('click',leaveHangar);
function completeDeparture(){
 if(document.hidden)return;
 departure=null;s.state='dock';if(ranked)ranked.action('depart',null);else E.depart(s);notice=E.sector(s).brief;
 // Mobile browsers may reject focus after an asynchronous animation.
 // Hold the next wave until a fresh gesture can open the keyboard.
 typingHandoff=handheld||touch.matches;s.state=typingHandoff?'pause':'run';panel();
 if(typingHandoff)$('launch').focus({preventScroll:true});else focusKeys();previous=performance.now();
}
function undock(){
 if(s.state!=='dock')return;
 if(serviceBusy()){undockQueued=true;updateService();lineText('shopFeed','Undocking once the service tools park.');return;}
 undockQueued=false;service=null;sound('launch');
 steerKeys.clear();departureStage=berthStage();departure=0;s.state='departing';panel();
 if(reduced.matches)completeDeparture();
}
$('undock').addEventListener('click',undock);
function launch(){
 if(s.state==='departing'||s.state==='dock'||s.state==='hangar')return;
 const returning=Boolean(inspection);
 if(returning){$('flightAtlas').open=false;$('flightContacts').open=false;inspection='';if(!handheld)field.scrollIntoView({block:'nearest'});}
 typingHandoff=false;
 sound(s.state==='pause'?'resume':'launch');
 if(s.state!=='pause'){reset(s.mode);E.spawn(s);s.spawnIn=2.15*s.config.rate;notice=E.sector(s).brief;}
 s.state='run';panel();focusKeys();previous=performance.now();
}
function trapBerthTab(e){
 if(e.key!=='Tab'||!atBerth())return;
 const stops=[...berthPanel.querySelectorAll('button,select,input,a[href],summary,[tabindex]')]
  .filter(el=>!el.matches(':disabled')&&el.tabIndex>=0&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
 if(!stops.length)return;
 const i=stops.indexOf(document.activeElement);
 if(i<0||(e.shiftKey?i===0:i===stops.length-1)){e.preventDefault();stops[e.shiftKey?stops.length-1:0].focus();}
}
function holdFlight(focus=true){if(s.state!=='run')return;s.state='pause';sfx?.silence();sound('pause');steerKeys.clear();input.blur();panel();if(focus)$('launch').focus({preventScroll:true});}
function pause(){if(s.state==='pause'){launch();return;}holdFlight();}
function inspectFlight(id){
 const other=id==='flightAtlas'?'flightContacts':'flightAtlas';$(other).open=false;
 if(s.state==='run'||s.state==='pause'){inspection=id;holdFlight(false);panel();}
}
function end(){sound('end');storage.set(s.mode,Math.max(s.score,storage.get(s.mode)));panel();
 if(ranked?.timingInterrupted)rankedResult.textContent='The browser stalled during flight. This score is saved locally and can’t be posted to world records.';
 else if(ranked&&s.score>0)window.GlyphRankedUI.entry(rankedResult,ranked);
 else if(ranked)rankedResult.textContent='Ranked score not eligible: intercept a contact to post a record.';
 const headline=$('headline');headline.tabIndex=-1;headline.focus({preventScroll:true});}
$('launch').addEventListener('click',launch);$('pause').addEventListener('click',pause);
$('modeList').addEventListener('click',e=>{const mode=e.target.dataset.mode;if(mode&&(s.state==='ready'||s.state==='over')){reset(mode);sound('select');panel();}});
$('audio').addEventListener('click',()=>{
 if(!sfx)return;
 audio=sfx.setEnabled(!audio);
 $('audio').setAttribute('aria-pressed',String(audio));lineText('audio',audio?'Sound on':'Sound off');syncCommand();if(audio)sound('select');if(s.state==='run')focusKeys();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){sfx?.silence();if(s.state==='run')holdFlight(false);}updateScore();});
document.addEventListener('keydown',e=>{
 trapBerthTab(e);
 if(!e.repeat&&e.key==='Escape'&&s.state==='hangar'){e.preventDefault();leaveHangar();return;}
 if(!e.repeat&&e.key==='Escape'&&inspection&&$(inspection).open){e.preventDefault();const view=$(inspection);view.open=false;panel();view.querySelector('summary').focus({preventScroll:true});return;}
 if(!e.repeat&&e.key==='Escape'&&(s.state==='run'||s.state==='pause')){e.preventDefault();pause();return;}
 if(s.state!=='run'||e.target.closest?.('select,.atlas-disclosure,.control-guide, a')||e.ctrlKey||e.metaKey||e.isComposing)return;
 if(!e.altKey&&(e.code==='Space'||e.key===' '||e.key==='Spacebar')){
  if(e.target.closest?.('button'))return;
  e.preventDefault();if(!e.repeat)gravityBreaker();return;
 }
 if(!e.altKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();steerKeys.add(e.key);return;}
 if(e.repeat)return;
 const k=e.altKey&&/^Key[QE]$/.test(e.code)?e.code.slice(-1).toLowerCase():e.key.toLowerCase(), weapon=Object.hasOwn(E.attacks,k);
 if(weapon&&(!s.lock||e.altKey)){e.preventDefault();fire(k);return;}
 if(e.target===input||e.altKey)return;
 if(/^[a-z]$/.test(k)){e.preventDefault();consume(k);}
});
document.addEventListener('keyup',e=>steerKeys.delete(e.key));
window.addEventListener('blur',()=>steerKeys.clear());
input.addEventListener('keydown',e=>{if(e.repeat||e.key==='Enter'){e.preventDefault();if(e.key==='Enter'&&keyboardHome)input.blur();}});
input.addEventListener('paste',e=>e.preventDefault());input.addEventListener('drop',e=>e.preventDefault());
input.addEventListener('input',e=>{
 if(e.isComposing)return;let c=(e.data??input.value).toLowerCase();input.value='';
 if((e.inputType==='insertText'||!e.inputType)&&c===' '){gravityBreaker();return;}
 if((e.inputType==='insertText'||!e.inputType)&&/^[a-z]$/.test(c)){
  if(!s.lock&&Object.hasOwn(E.attacks,c))fire(c);else consume(c);
 }
});
input.addEventListener('compositionend',()=>{input.value='';});
field.addEventListener('pointerdown',e=>{if(!handheld&&s.state==='run'&&!e.target.closest('button,input,a,summary,select,label'))focusKeys();});
function consume(c){const hit=ranked?ranked.action('key',c):E.key(s,c);if(!hit)return;notice='';event(hit);hud();}
function burst(e,big){if(reduced.matches)return;const count=big?17:5;
 for(let i=0;i<count;i++){let angle=Math.random()*6.283,v=.03+Math.random()*.21;particles.push({x:e.x,y:e.y,dx:Math.cos(angle)*v,dy:Math.sin(angle)*v,a:.21+Math.random()*.38,c:big?'#ffc782':'#8debd5'});}if(particles.length>160)particles.splice(0,particles.length-160);
}
function tracer(point,from,heavy=false,delay=0,impact=true){
 if(reduced.matches)return;
 const distance=Math.hypot(point.x-from,(point.y-.9)*H/Math.max(W,1));
 const duration=Math.max(.11,Math.min(.28,.1+distance*.29));
 fx.push({...point,from,heavy,t:-delay,duration,impact,look:loadout});
 if(fx.length>64)fx.splice(0,fx.length-64);
}
function event(o){if(o.type==='hit'||o.type==='kill'||o.type==='armor')sound(Armory.sounds[loadout.frame]);if(o.type!=='hit')sound(o.type);if(o.type==='miss'){wrong=.19;return;}if(o.type==='wave'){notice=E.sector(s).brief;return;}if(o.type==='dock'){dockNotice='';service=null;lineText('shopFeed','');input.blur();panel();$('undock').focus({preventScroll:true});return;}
 if(o.type==='hit'||o.type==='kill'||o.type==='armor'){const p=E.project(o.e,W,H,reduced.matches),e={x:p.x/W,y:p.y/H};tracer(e,E.pilotX(s,reduced.matches),false,0,o.type!=='hit');if(o.type==='armor')notice='Armor broken · '+o.e.word+' exposed';}
 if(o.type==='shield'){notice='Deflector absorbed the breach';}if(o.type==='breach'){wrong=.37;notice='Hull hit · target reached canopy';burst({x:o.e.x,y:.87},true);}
}
function measureBoard(){
 const height=scoreboard.offsetTop+scoreboard.offsetHeight;
 const prop=height+'px';if(viewport.style.getPropertyValue('--scoreboard-bottom')!==prop)viewport.style.setProperty('--scoreboard-bottom',prop);
 hudBounds=[scoreboard,lockHud,sectorBoard].filter(el=>el.offsetWidth>0&&el.offsetHeight>0)
  .map(el=>({x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}));
}
function resize(){redraw=true;measureBoard();const r=viewport.getBoundingClientRect();W=r.width;H=r.height;ratio=Math.min(2,devicePixelRatio||1);canvas.width=Math.floor(W*ratio);canvas.height=Math.floor(H*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);}
new ResizeObserver(resize).observe(viewport);new ResizeObserver(()=>{if(atBerth())redraw=true;}).observe(berthPanel);new ResizeObserver(measureBoard).observe(sectorBoard);new ResizeObserver(measureBoard).observe(lockHud);new ResizeObserver(measureBoard).observe(scoreboard);resize();
reduced.addEventListener('change',()=>{redraw=true;if(s.state==='departing'&&reduced.matches)completeDeparture();if(atBerth()&&reduced.matches){redraw=true;if(s.state==='dock')drawShop();}});
function form(points,fill,stroke,w=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}}
function ship(x,y,size,kind,lit){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 if(kind==='player'){
  form([[0,-1],[-.34,-.26],[-1,.44],[-.81,.76],[-.28,.55],[0,.75],[.28,.55],[.81,.76],[1,.44],[.34,-.26]],'#183b43','#95e4d6',.071);
  form([[0,-.7],[-.2,-.13],[0,.13],[.2,-.13]],'#ffc782');form([[-.42,.69],[-.27,1.1],[-.12,.69],[.12,.69],[.27,1.1],[.42,.69]],'#51d3c1');
 }else{
  const c=lit?V.themes[themeId].trim:V.themes[themeId].glow;
  form([[-1,-.4],[-.65,-.66],[-.37,-.31],[0,-.54],[.37,-.31],[.65,-.66],[1,-.4],[.8,.28],[.38,.08],[0,.48],[-.38,.08],[-.8,.28]],lit?'#493726':'#223747',c,.09);
  ctx.fillStyle=c;ctx.fillRect(-.22,-.16,.44,.17);
 }
 ctx.restore();
}
function drawRadar(){
 const r=Math.min(39,W*.092), cx=W-r-24, cy=H-r-47, t=reduced.matches?1.15:s.time*1.6;
 const art=V.themes[themeId];ctx.fillStyle=art.scope+'e8';ctx.strokeStyle=art.edge;ctx.lineWidth=1;
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#365d613d';for(const a of [.36,.68]){ctx.beginPath();ctx.arc(cx,cy,r*a,0,Math.PI*2);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
 ctx.strokeStyle=art.ring+'96';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(t)*r,cy+Math.sin(t)*r);ctx.stroke();
 for(const e of s.targets){const a=(e.x-.5)*2.45-Math.PI/2, l=r*(1-e.y*.83);ctx.fillStyle=E.specs[e.kind].color;ctx.fillRect(cx+Math.cos(a)*l-1.4,cy+Math.sin(a)*l-1.4,3,3);}
}
function model(e,p,lit){
 const angle=reduced.matches?e.seed:e.kind==='asteroid'?e.age*2.8+e.seed:Math.sin(e.age*2.1+e.seed)*.22;
 const color=E.specs[e.kind].color;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
 const sz=Math.max(4,p.size);
 ctx.scale(sz,sz);
 if(e.kind==='skimmer'){
  form([[0,-.93],[-.29,-.23],[-.98,.52],[-.58,.59],[-.2,.25],[0,.73],[.2,.25],[.58,.59],[.98,.52],[.29,-.23]],'#533759',color,.09);
  form([[0,-.72],[-.18,-.16],[0,.07],[.18,-.16]],'#ffe4f4');
 }else if(e.kind==='warden'){
  form([[-.87,-.39],[-.39,-.73],[.39,-.73],[.87,-.39],[.93,.19],[.44,.55],[-.44,.55],[-.93,.19]],'#253f59',color,.08);
  form([[-.62,-.34],[.62,-.34],[.36,.26],[-.36,.26]],'#446484');
  ctx.fillStyle=color;ctx.fillRect(-.18,-.09,.36,.15);
 }else if(e.kind==='asteroid'){
  const a=[[-.74,-.43],[-.29,-.89],[.32,-.75],[.88,-.42],[.93,.22],[.42,.74],[-.19,.88],[-.86,.53],[-1,-.04]];
  form(a,'#473328',color,.085);
  const shades=['#775139','#a17049','#5d4639','#382a2d','#715039','#a57754','#63463a','#5c3b30','#855836'];
  a.forEach((v,i)=>form([v,a[(i+1)%a.length],[.13,-.11]],shades[i]));
  form([[-.4,-.27],[-.25,-.45],[.07,-.37],[-.02,-.17]],'#392b29');
 }else if(e.kind==='heavy'||e.kind==='boss'){
  form([[-1,-.37],[-.77,-.66],[.77,-.66],[1,-.37],[.85,.27],[.47,.49],[-.47,.49],[-.85,.27]],'#3c314b',color,.07);
  form([[-.85,-.38],[-.65,-.54],[.65,-.54],[.85,-.38],[.65,-.14],[-.65,-.14]],'#715b7b');
  form([[-.65,-.14],[.65,-.14],[.48,.32],[-.48,.32]],'#26363d');
  for(let i=0;i<=e.reserve.length;i++){ctx.fillStyle=color;ctx.fillRect((i-e.reserve.length/2)*.25-.06,.04,.12,.16);}
 }else if(e.kind==='raider'){
  form([[-1,-.48],[-.72,.43],[-.42,.22],[0,.72],[.42,.22],[.72,.43],[1,-.48],[.36,-.22],[0,-.62],[-.36,-.22]],'#264462',color,.08);
  form([[0,-.54],[-.29,-.03],[0,.62],[.29,-.03]],'#426e96');form([[0,-.32],[-.16,-.01],[0,.09],[.16,-.01]],'#d2e4ff');
 }else{
  form([[-1,-.4],[-.65,-.66],[-.37,-.31],[0,-.54],[.37,-.31],[.65,-.66],[1,-.4],[.8,.28],[.38,.08],[0,.48],[-.38,.08],[-.8,.28]],'#223747',color,.09);
  form([[-.37,-.31],[0,-.54],[.37,-.31],[0,.48]],'#356463');ctx.fillStyle=color;ctx.fillRect(-.22,-.16,.44,.17);
 }
 if(lit){ctx.strokeStyle='#ffe1a7';ctx.lineWidth=.075;ctx.beginPath();ctx.arc(0,0,1.23,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
function berthStage(){return Math.min(H,Math.max(265,berthPanel.offsetTop/(W<630?.54:.58)));}
function paint(){
 if(!W||!H)return;
 if((atBerth()||s.state==='departing')&&window.GlyphDock){
  const stage=departure===null?berthStage():Math.min(H,departureStage);
  window.GlyphDock.draw(ctx,W,H,themeId,(c,x,y,k,pose)=>Hulls.draw(c,x,y,k,currentHull,themeId,{docked:true,reduced:reduced.matches,...pose}),reduced.matches,service,departure,stage);
  if(departure!==null&&departure>.84){ctx.fillStyle='rgba(7,11,24,'+Math.min(.9,(departure-.84)*6)+')';ctx.fillRect(0,0,W,H);}
  return;
 }
 const cx=W*.5, cy=H*.247;
 const art=V.themes[themeId], visualTime=s.state==='ready'?menuSkyTime:s.time;
 skyBackdrop();
 window.GlyphDebris?.draw(ctx,W,H,s.wave,visualTime,themeId,reduced.matches);
 // A small layer of near stars and ambient traffic never enters the combat engine.
 for(const star of stars.slice(0,themeId==='cartridge'?49:70)){
  const h=((star.r+.5)*visualTime*.041+star.a)%1,k=reduced.matches?1:.51+h*.91;
  ctx.globalAlpha=star.a*.59;ctx.fillStyle=star.r>1?art.trim:art.ink;const x=cx+(star.x-.5)*W*k,y=cy+(star.y-.24)*H*k;
  if(themeId==='cartridge'){const u=star.r>1?3:1;ctx.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,u,u);}
  else ctx.fillRect(x,y,star.r*(.7+.47*h),star.r);
 }
 ctx.globalAlpha=1;
 if(traffic&&s.state!=='ready')V.drawTraffic(ctx,traffic,W,H,reduced.matches);
 V.frame(ctx,W,H,themeId);
 ctx.strokeStyle=wrong?'#ffc394':art.edge;ctx.beginPath();for(const x of [.145,.855]){ctx.moveTo(W*x-13,H*.87);ctx.lineTo(W*x+13,H*.87);}ctx.stroke();
 const pilotSize=Math.min(35,Math.max(23,W*.064)),headY=Math.min(H*.900,H-pilotSize-6),pilot=E.pilotX(s,reduced.matches),muzzleY=headY-pilotSize*.67;
 drawRadar();
 if(!reduced.matches){
  for(const f of fx){
   if(f.t<0)continue;
   const q=Math.min(1,f.t/f.duration), x=W*(f.from+(f.x-f.from)*q), y=muzzleY+(H*f.y-muzzleY)*q;
   const heading=Math.atan2(H*f.y-muzzleY,W*(f.x-f.from));
   Armory.draw(ctx,x,y,heading,f.look,f.heavy);
  }
  for(const shot of grenades){
   const t=shot.t, x=W*shot.x, y=H*shot.y;
   if(t<.28){
    const q=t/.28;
    const from=W*shot.from;Armory.draw(ctx,from+(x-from)*q,muzzleY+(y-muzzleY)*q,Math.atan2(y-muzzleY,x-from),shot.look,true);
   }else{
    const q=(t-.28)/.44, ring=Math.max(0,1-q);
    ctx.globalAlpha=.83*ring;ctx.strokeStyle=Armory.colors[Armory.sanitize(shot.look).color].hex;ctx.lineWidth=2.4;
    ctx.beginPath();ctx.ellipse(x,y,Math.max(6,W*.19*q),Math.max(6,H*.155*q),0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=.38*ring;ctx.strokeStyle='#fff3d4';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(x,y,Math.max(3,W*.133*q),Math.max(3,H*.11*q),0,0,Math.PI*2);ctx.stroke();
   }
  }
 }
 ctx.globalAlpha=1;
 Hulls.draw(ctx,W*pilot,headY,pilotSize,currentHull,themeId,{heading:s.pilot.vx*.22,thrust:s.state==='run'?(Math.floor(s.time*12)%3+1)/3:(s.state==='ready'&&!reduced.matches?0.2+(Math.floor(visualTime*5)%3)*.16:0),reduced:reduced.matches});
 
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.a*2);ctx.fillStyle=p.c;ctx.fillRect(p.x*W,p.y*H,2,2);}
 ctx.globalAlpha=1;
 if(pulseFx){
  const progress=(s.time-pulseFx.started)/(reduced.matches?.44:.95);
  if(progress<1)window.GlyphUltFx?.draw(ctx,W,H,{progress,x:pulseFx.x,y:pulseFx.y,reduced:reduced.matches});
  else pulseFx=null;
 }
 const narrow=W<550,font=narrow?Math.max(12,Math.min(15,W*.038)):17;
 ctx.font='700 '+font+'px ui-monospace,monospace';
 const occupied=hudBounds.slice();
 const targets=s.targets.map(e=>({e,p:E.project(e,W,H,reduced.matches)})).sort((a,b)=>b.p.p-a.p.p);
 for(const {e,p} of [...targets].reverse())model(e,p,s.lock===e.id);
 reticle?.draw(ctx,W,H,targets.find(({e})=>e.id===s.lock)?.p,art.glow);
 for(const {e,p} of targets){
  const live=s.lock===e.id,label=e.word, color=E.specs[e.kind].color;
  const tw=ctx.measureText(label).width,pad=7,bw=tw+pad*2,bh=font+8;
  const px=Math.max(bw/2+5,Math.min(W-bw/2-5,p.x)),left=px-bw/2;
  const start=p.y+Math.max(8,p.size*.72),step=bh+5;
  const place=y=>Math.min(H-bh-5,Math.max(5,y));
  const overlaps=(y,r)=>left<r.x+r.w+4&&left+bw>r.x-4&&y<r.y+r.h+3&&y+bh>r.y-3;
  let yy=place(live?Math.max(start,p.y+Math.min(35,p.size*1.18+5)+6):start);
  if(occupied.some(r=>overlaps(yy,r))){
   const choices=[];for(let i=1;i<=12;i++)choices.push(place(start-i*step),place(start+i*step));
   yy=choices.find(y=>!occupied.some(r=>overlaps(y,r)))??yy;
  }
  occupied.push({x:left,w:bw,y:yy,h:bh});
  ctx.strokeStyle=color+'85';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(px,yy+(yy<p.y?bh:0));ctx.stroke();
  ctx.fillStyle=live?'#282020fa':art.tag+'f4';ctx.strokeStyle=live?art.trim:color+(themeId==='silent'?'9c':'ed');ctx.lineWidth=live?1.5:1;
  ctx.beginPath();if(ctx.roundRect&&themeId!=='cartridge')ctx.roundRect(left,yy,bw,bh,themeId==='parallax'?7:themeId==='blackbox'?2:4);else ctx.rect(left,yy,bw,bh);ctx.fill();ctx.stroke();
  const done=live?label.slice(0,s.pos):'',rest=label.slice(done.length),tY=yy+bh/2+.7;ctx.textBaseline='middle';ctx.fillStyle='#96aaa2';if(done)ctx.fillText(done,left+pad,tY);
  ctx.fillStyle=live?art.trim:art.ink;ctx.fillText(rest,left+pad+ctx.measureText(done).width,tY);
 }
}
function tick(now){const elapsed=previous?Math.max(0,(now-previous)/1000):0,dt=Math.min(.05,elapsed);previous=now;
 if(s.state==='ready'&&!reduced.matches)menuSkyTime+=dt;
 if(s.state!=='pause'&&fade<1)fade=Math.min(1,fade+dt*(reduced.matches?50:1.55));
 if(s.state==='departing'&&!document.hidden){departure=reduced.matches?1:Math.min(1,departure+dt/1.55);redraw=true;if(departure>=1)completeDeparture();}
 else if(s.state==='run'){
  for(const e of (ranked?ranked.advance(elapsed):E.advance(s,dt)))event(e);
  if(s.state==='run'){E.helm(s,dt,steerAxis(),reduced.matches);updateTraffic(dt);}
  if(s.state==='over')end();
  fx=fx.filter(f=>{f.t+=dt;if(f.t<f.duration)return true;burst(f,f.heavy||f.impact);return false;});
  grenades=grenades.filter(g=>{const before=g.t;g.t+=dt;if(before<.28&&g.t>=.28)burst(g,true);return g.t<.72;});
  particles=particles.filter(p=>{p.x+=p.dx*dt;p.y+=p.dy*dt;p.a-=dt;return p.a>0;});
  wrong=Math.max(0,wrong-dt);hud();
 }
 if(atBerth()&&service){
  service.progress=Math.min(1,service.progress+dt/(serviceBusy()?(reduced.matches?.68:2.05):.83));redraw=true;
  if(serviceBusy())updateService();
  if(service.progress===1){
   const paid=serviceBusy();service=null;
   if(s.state==='dock'){
    const focused=document.activeElement,wasUpgrade=focused?.matches('[data-boost]');
    drawShop();
    if(wasUpgrade&&focused.disabled)$('undock').focus({preventScroll:true});
    if(paid)lineText('shopFeed',dockNotice+'. Tools parked.');
    if(paid&&undockQueued)undock();
   }
  }
 }
 if((s.state!=='pause'&&!atBerth())||redraw){paint();redraw=false;
  if(!bootPainted&&W>0&&H>0){bootPainted=true;window.GlyphBoot?.ready();}
 }
 requestAnimationFrame(tick);
}
function setupAtlas(){
 const atlas=$('flightAtlas'), selector=$('atlasZone'), prev=$('atlasPrev'), next=$('atlasNext'), chart=$('atlas'), art=chart.getContext('2d');
 const count=30;
 for(let w=1;w<=count;w++){
  const opt=document.createElement('option');opt.value=String(w);opt.textContent=String(w).padStart(2,'0')+' · '+V.route(w).name;selector.append(opt);
 }
 function render(){
  const w=Number(selector.value);
  if(!atlas.open||!w)return;
  V.celestial(art,chart.width,chart.height,w,themeId);
  lineText('atlasReadout',String(w).padStart(2,'0')+' / '+count+' · '+V.route(w).name);
  prev.disabled=w===1;next.disabled=w===count;
 }
 function step(dir){selector.value=String(Math.max(1,Math.min(count,Number(selector.value)+dir)));render();}
 prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
 selector.addEventListener('change',render);$('theme').addEventListener('change',render);atlas.addEventListener('toggle',()=>{if(atlas.open){inspectFlight(atlas.id);render();}else if(s.state==='pause')panel();});
 $('resumeAtlas').addEventListener('click',()=>{if(s.state==='pause'){inspection=atlas.id;launch();}});
}
function setupContacts(){
 const list=$('contactList'),empty=$('contactEmpty'),contacts=$('flightContacts');
 contacts.addEventListener('toggle',()=>{
  if(!contacts.open){if(s.state==='pause')panel();return;}
  inspectFlight(contacts.id);
  const rows=window.GlyphFlightTools.contactRows(s.targets,s.lock,s.pos);
  list.replaceChildren();empty.hidden=rows.length>0;
  for(const row of rows){
   const item=document.createElement('li'), word=document.createElement('strong'), detail=document.createElement('span');
   word.textContent=row.word;detail.textContent=[row.proximity,row.armor?row.armor+' armor '+(row.armor===1?'layer':'layers'):'Unarmored',row.locked?'Locked: '+row.typed+' typed':''].filter(Boolean).join(' · ');
   item.append(word,' ',detail);list.append(item);
  }
 });
 $('resumeContacts').addEventListener('click',()=>{if(s.state==='pause'){inspection=contacts.id;launch();}});
}
command=window.GlyphCommand?.create({
 themeChoices:Object.entries(V.themes).map(([id,t])=>[id,t.label]).sort(([a],[b])=>a==='cartridge'?-1:b==='cartridge'?1:0),
 onLaunch:()=>{if(s.state==='ready')launch();},onHangar:enterHangar,
 onMode:mode=>{if(s.state==='ready'&&Object.hasOwn(E.modes,mode)){reset(mode);sound('select');panel();}},
 onTheme:id=>{$('theme').value=id;$('theme').dispatchEvent(new Event('change'));},
 onSound:()=>$('audio').click(),onMusic:()=>$('music').click(),onNavigate:()=>sound('navigate')
});
function finishBoot(event){
 if(booted)return;booted=true;
 if(event?.detail?.reason==='skipped')command?.skipMotion();
 panel();
}
document.addEventListener('glyphburn:boot-done',finishBoot,{once:true});
setupAtlas();setupContacts();panel();
if(!window.GlyphBoot||$('bootScreen').hidden){$('bootScreen').hidden=true;finishBoot();}
requestAnimationFrame(tick);
