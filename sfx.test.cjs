const {test}=require('node:test');
const assert=require('node:assert/strict');
const {GlyphSfx}=require('./dist/sfx');
function param(){return {value:0,calls:[],setValueAtTime(...a){this.calls.push(['set',...a]);},linearRampToValueAtTime(...a){this.calls.push(['linear',...a]);},exponentialRampToValueAtTime(...a){this.calls.push(['exp',...a]);},cancelScheduledValues(...a){this.calls.push(['cancel',...a]);}};}
function context(){
 const instances=[];
 class AudioContext{
  constructor(){this.sources=[];this.gains=[];this.filters=[];this.bufferCalls=0;this.state='suspended';this.currentTime=0;this.sampleRate=24000;this.destination={};instances.push(this);}
  node(kind){return {kind,targets:[],connect(x){this.targets.push(x);},disconnect(){this.disconnected=true;}};}
  resume(){this.state='running';return Promise.resolve();}
  close(){this.state='closed';return Promise.resolve();}
  createGain(){const n={...this.node('gain'),gain:param()};this.gains.push(n);return n;}
  createDynamicsCompressor(){return {...this.node('compressor'),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};}
  createBiquadFilter(){const n={...this.node('filter'),frequency:param(),Q:param()};this.filters.push(n);return n;}
  createBuffer(n,length,sampleRate){this.bufferCalls++;const words=new Float32Array(length);return {length,sampleRate,getChannelData(){return words;}};}
  source(shape){const n={...this.node(shape),starts:[],stops:[],start(t){this.starts.push(t);},stop(t){this.stops.push(t);}};this.sources.push(n);return n;}
  createOscillator(){return Object.assign(this.source('oscillator'),{frequency:param()});}
  createBufferSource(){return this.source('noise');}
 }
 return {AudioContext,instances};
}
test('no audio context, oscillator, or sample before user opt-in; mute and dispose stop effects',()=>{
 const {AudioContext,instances}=context(), api=GlyphSfx.create({AudioContext});
 assert.equal(api.play('hit'),false);assert.equal(instances.length,0);
 assert.equal(api.setEnabled(true),true);const ctx=instances[0];assert.equal(ctx.state,'running');
 assert.equal(ctx.sources.length,0);assert.equal(ctx.bufferCalls,0);
 assert.equal(api.play('hit'),true);
 const pre=ctx.sources.slice();assert.equal(api.setEnabled(false),false);assert.equal(api.enabled,false);
 assert.ok(pre.every(n=>n.disconnected&&n.onended===null&&n.stops.at(-1)===undefined));
 assert.equal(api.play('hit'),false);
 api.setEnabled(true);assert.equal(instances.length,1);api.play('hit');
 api.dispose();assert.equal(ctx.state,'closed');assert.equal(api.setEnabled(true),false);
 assert.equal(api.play('hit'),false);
});
test('all engine and UI earcons have distinct scheduled voices and safe finite envelopes',()=>{
 const {AudioContext,instances}=context(),api=GlyphSfx.create({AudioContext});api.setEnabled(true);const ctx=instances[0];
 const events=['hit','kill','miss','breach','wave','dock','armor','shield','buy','burst','grenade','navigate','select','open','pause','resume','launch','hull','denied','end','victory','repair','stasis','back','ultimate','shotRail','shotPlasma','shotMissile','shotIon','theme'];
 assert.deepEqual(GlyphSfx.types,events);
 const fingerprints=new Set();
 for(const event of events){
  ctx.currentTime+=1;
  const offset=ctx.sources.length;assert.equal(api.play(event),true);
  const notes=ctx.sources.slice(offset);assert.ok(notes.length>=2);
  const fp=notes.map(n=>{
   assert.ok(n.starts[0]>=ctx.currentTime&&n.stops[0]>n.starts[0]);
   const g=n.kind==='noise'?n.targets[0].targets[0]:n.targets[0];
   assert.equal(g.gain.calls[0][1],.0001);
   assert.ok(g.gain.calls[1][1]<=.4);
   assert.ok(g.gain.calls[2][2]>g.gain.calls[0][2]);
   return [n.kind,n.type,Math.round((n.starts[0]-ctx.currentTime)*1000),Math.round((n.stops[0]-n.starts[0])*1000),n.frequency?.calls[0][1]??n.targets[0].frequency.calls[0][1]];
  });
  assert.ok(!fingerprints.has(JSON.stringify(fp)),event);fingerprints.add(JSON.stringify(fp));
  notes.forEach(n=>n.onended());
 }
 assert.equal(ctx.bufferCalls,1);assert.equal(api.play('unknown'),false);
});
test('typing spam throttles, overlapping SFX remain capped, and ending voices disconnect',()=>{
 const {AudioContext,instances}=context(),api=GlyphSfx.create({AudioContext});api.setEnabled(true);const ctx=instances[0];
 assert.equal(api.play('hit'),true);assert.equal(api.play('hit'),false);
 ctx.currentTime=.042;assert.equal(api.play('hit'),true);
 for(let i=0;i<80;i++){ctx.currentTime+=.044;api.play(i%2?'burst':'grenade');}
 assert.ok(ctx.sources.filter(x=>!x.disconnected).length<=24);
 const alive=ctx.sources.filter(x=>!x.disconnected);alive.at(-1).onended();assert.equal(alive.at(-1).disconnected,true);
 api.silence();assert.ok(ctx.sources.every(x=>x.disconnected));assert.equal(api.enabled,true);
});
test('unsupported or broken sound backend fails quietly',()=>{
 class Unsupported {constructor(){throw Error('Not supported');}}
 const api=GlyphSfx.create({AudioContext:Unsupported});
 assert.equal(api.setEnabled(true),false);assert.equal(api.play('launch'),false);assert.doesNotThrow(()=>api.dispose());
});
test('intentional projectile audition does not unmute gameplay, and replaces a prior preview',()=>{
 const {AudioContext,instances}=context(),api=GlyphSfx.create({AudioContext});
 assert.equal(api.audition('wave'),false);assert.equal(instances.length,0);
 assert.equal(api.audition('shotRail'),true);
 const c=instances[0],first=c.sources.slice();
 assert.equal(api.enabled,false);assert.equal(api.play('shotRail'),false);
 assert.equal(api.audition('shotPlasma'),true);
 assert.ok(first.every(n=>n.disconnected));
 assert.ok(c.sources.slice(first.length).some(n=>!n.disconnected));
 api.setEnabled(false);assert.ok(c.sources.every(n=>n.disconnected));
});
