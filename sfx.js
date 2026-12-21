(function(root){
'use strict';
// Each earcon is a short sequence/layer of original, synthesized tones:
// [waveform, start Hz, end Hz, start seconds, duration seconds, gain].
const cues=Object.freeze({
 hit:[['triangle',1090,660,0,.052,.28],['square',535,421,.006,.027,.07]],
 kill:[['square',330,486,0,.042,.16],['triangle',659,783,.04,.053,.25],['triangle',989,1050,.086,.125,.22],['noise',1400,650,0,.074,.12]],
 miss:[['triangle',184,143,0,.069,.23],['square',157,138,.013,.049,.063]],
 breach:[['noise',2200,210,0,.19,.33],['triangle',171,54,0,.245,.36],['sawtooth',118,61,.019,.109,.097]],
 wave:[['triangle',392,392,0,.16,.18],['triangle',494,494,.105,.14,.20],['square',587,587,.21,.13,.12],['triangle',784,784,.22,.28,.19]],
 dock:[['triangle',685,550,0,.19,.21],['noise',540,220,.055,.10,.16],['triangle',330,330,.15,.19,.22],['square',165,165,.16,.09,.075]],
 armor:[['square',265,202,0,.085,.16],['noise',5900,760,.006,.056,.20],['triangle',568,710,.048,.108,.19]],
 shield:[['sine',390,890,0,.21,.29],['triangle',780,1350,.02,.18,.10],['sine',560,440,.112,.23,.14]],
 buy:[['triangle',523,523,0,.082,.24],['square',784,784,.076,.062,.12],['triangle',1047,1047,.134,.21,.21]],
 burst:[['square',1240,515,0,.10,.15],['square',921,435,.031,.11,.13],['noise',3600,720,.022,.103,.16]],
 grenade:[['sine',1140,234,0,.158,.26],['noise',1100,126,.114,.195,.25],['triangle',125,48,.12,.258,.33]],
 navigate:[['triangle',487,585,0,.063,.16],['square',243,252,.007,.026,.042]],
 select:[['triangle',587,660,0,.068,.24],['square',880,880,.052,.086,.088]],
 open:[['triangle',247,300,0,.102,.20],['triangle',370,494,.042,.145,.19],['triangle',742,742,.13,.17,.109]],
 pause:[['triangle',659,659,0,.084,.22],['triangle',440,440,.083,.134,.22]],
 resume:[['triangle',440,440,0,.074,.22],['triangle',659,659,.075,.147,.23]],
 launch:[['sine',105,310,0,.305,.23],['noise',180,680,0,.32,.14],['triangle',377,452,.119,.134,.17],['square',659,880,.228,.197,.112]],
 hull:[['noise',2150,577,0,.078,.12],['square',220,198,0,.076,.15],['triangle',496,660,.046,.125,.18]],
 denied:[['triangle',212,194,0,.12,.24],['square',142,123,.136,.12,.13],['triangle',175,142,.146,.15,.17]],
 end:[['triangle',494,494,0,.19,.18],['triangle',392,392,.15,.21,.21],['triangle',294,294,.31,.28,.22],['sine',147,98,.34,.43,.19]],
 victory:[['triangle',392,392,0,.08,.22],['square',523,523,.078,.092,.12],['triangle',659,659,.155,.14,.22],['triangle',784,784,.268,.22,.22],['sine',523,523,.277,.32,.21]],
 repair:[['noise',3100,890,0,.063,.10],['triangle',247,414,.012,.172,.20],['noise',3500,1220,.083,.109,.085],['sine',622,784,.147,.218,.18]],
 stasis:[['sine',395,197,0,.23,.23],['triangle',790,395,.013,.28,.13],['sine',198,241,.18,.29,.18]],
 back:[['triangle',556,421,0,.09,.19],['sine',280,245,.055,.15,.12]],
 ultimate:[['sine',49,84,0,.32,.26],['sine',106,41,.16,.47,.28],['noise',580,2300,.10,.23,.12],['triangle',311,466,.22,.21,.16],['triangle',466,932,.30,.26,.12]],
 shotRail:[['noise',5600,2400,0,.047,.18],['triangle',930,340,.008,.062,.16]],
 shotPlasma:[['sine',920,410,0,.112,.21],['triangle',1380,620,.012,.095,.095],['noise',2700,1600,.014,.075,.075]],
 shotMissile:[['noise',1450,350,0,.182,.18],['sawtooth',190,305,.008,.124,.105],['triangle',183,96,.06,.135,.12]],
 shotIon:[['triangle',1790,760,0,.094,.17],['sine',2450,1010,.016,.091,.09],['noise',4900,2100,.025,.061,.077]],
 theme:[['sine',393,494,0,.105,.20],['triangle',655,742,.07,.15,.15],['sine',988,988,.15,.18,.12]]
});
const PREVIEW_TYPES=new Set(['shotRail','shotPlasma','shotMissile','shotIon']);
const MIN_GAIN=.0001, MAX_VOICES=24;
const cooldown=Object.freeze({hit:.040,miss:.095,navigate:.052,kill:.034,armor:.04,hull:.063,shotRail:.067,shotPlasma:.083,shotMissile:.105,shotIon:.070});
function create(options={}){
 const Context=options.AudioContext||globalThis.AudioContext||globalThis.webkitAudioContext;
 let ac=null,output=null,noise=null,enabled=false,disposed=false;
 const voices=new Set(), last=new Map();
 function prepare(){
  if(ac)return true;
  if(typeof Context!=='function')return false;
  try{
   ac=new Context();
   output=ac.createGain();output.gain.value=.22;
   if(typeof ac.createDynamicsCompressor==='function'){
    const limit=ac.createDynamicsCompressor();
    limit.threshold.value=-18;limit.knee.value=14;limit.ratio.value=8;limit.attack.value=.004;limit.release.value=.14;
    output.connect(limit);limit.connect(ac.destination);
   }else output.connect(ac.destination);
   return true;
  }catch{
   try{void Promise.resolve(ac?.close()).catch(()=>{});}catch{}
   ac=null;output=null;return false;
  }
 }
 function disconnect(item){
  voices.delete(item);
  try{item.source.disconnect();item.filter?.disconnect();item.envelope.disconnect();}catch{}
 }
 function stop(item){
  item.source.onended=null;
  try{item.envelope.gain.cancelScheduledValues(ac.currentTime);item.envelope.gain.setValueAtTime(0,ac.currentTime);item.source.stop();}catch{}
  disconnect(item);
 }
 function silence(){for(const v of voices)stop(v);last.clear();}
 function setEnabled(flag){
  if(disposed)return false;
  if(!flag){enabled=false;silence();return false;}
  enabled=prepare();
  if(enabled&&ac.state!=='running')try{void Promise.resolve(ac.resume()).catch(()=>{});}catch{}
  return enabled;
 }
 function getNoise(){
  if(noise)return noise;
  const count=Math.ceil(ac.sampleRate*.32);
  noise=ac.createBuffer(1,count,ac.sampleRate);
  const samples=noise.getChannelData(0);
  // Fixed pseudo-random noise only; no external files, synthesis seed or network.
  let x=0x6f027dee;
  for(let i=0;i<count;i++){
   x^=x<<13;x^=x>>>17;x^=x<<5;samples[i]=(x>>>0)/2147483648-1;
  }
  return noise;
 }
 function voice(note,t,preview=false){
  const [shape,start,end,delay,length,level]=note,p=t+delay,d=p+length;
  let source,filter=null,envelope;
  try{
   envelope=ac.createGain();
   if(shape==='noise'){
    source=ac.createBufferSource();source.buffer=getNoise();
    filter=ac.createBiquadFilter();filter.type='bandpass';
    filter.Q.value=.74;filter.frequency.setValueAtTime(start,p);filter.frequency.exponentialRampToValueAtTime(end,d);
    source.connect(filter);filter.connect(envelope);
   }else{
    source=ac.createOscillator();source.type=shape;
    source.frequency.setValueAtTime(start,p);
    if(start!==end)source.frequency.exponentialRampToValueAtTime(end,d);
    source.connect(envelope);
   }
   const attack=Math.min(.014,length*.22);
   envelope.gain.value=MIN_GAIN;
   envelope.gain.setValueAtTime(MIN_GAIN,p);
   envelope.gain.linearRampToValueAtTime(level,p+attack);
   envelope.gain.exponentialRampToValueAtTime(MIN_GAIN,d);
   envelope.connect(output);
   const item={source,filter,envelope,preview};
   while(voices.size>=MAX_VOICES)stop(voices.values().next().value);
   voices.add(item);source.onended=()=>disconnect(item);
   try{source.start(p);source.stop(d+.012);}catch(error){disconnect(item);throw error;}
   return true;
  }catch{
   try{source?.disconnect();filter?.disconnect();envelope?.disconnect();}catch{}
   return false;
  }
 }
 function play(type){
  if(!enabled||disposed||!Object.hasOwn(cues,type)||!ac||ac.state==='closed')return false;
  const time=ac.currentTime;
  if(last.has(type)&&time-last.get(type)<(cooldown[type]??.034))return false;
  let fired=false;
  for(const note of cues[type])fired=voice(note,time)||fired;
  if(fired)last.set(type,time);
  return fired;
 }
 function audition(type){
  if(disposed||!PREVIEW_TYPES.has(type)||!prepare()||ac.state==='closed')return false;
  if(ac.state!=='running')try{void Promise.resolve(ac.resume()).catch(()=>{});}catch{}
  for(const v of voices)if(v.preview)stop(v);
  let fired=false;
  for(const note of cues[type])fired=voice(note,ac.currentTime,true)||fired;
  return fired;
 }
 function dispose(){
  if(disposed)return;setEnabled(false);disposed=true;noise=null;
  if(ac&&ac.state!=='closed')try{void Promise.resolve(ac.close()).catch(()=>{});}catch{}
  ac=null;output=null;
 }
 return {setEnabled,play,audition,silence,dispose,get enabled(){return enabled;}};
}
root.GlyphSfx=Object.freeze({create,types:Object.freeze(Object.keys(cues))});
})(typeof module==='object'?module.exports:window);
