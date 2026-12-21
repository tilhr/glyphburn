const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('./dist/score.js').GlyphScore;

test('score waits for opt-in, crossfades by scene, and resumes the same audio after pause', async()=>{
 const tracks=[];let reports=[], clock=0, nextFrame=0; const frames=new Map();
 const sandbox={
  Audio: class {
   constructor(){tracks.push(this);this.paused=true;this.currentTime=0;}
   play(){this.paused=false;return Promise.resolve();}
   pause(){this.paused=true;}
   addEventListener(){}
   removeAttribute(key){delete this[key];}
   load(){}
  },
  performance:{now:()=>clock},
  requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame},
  cancelAnimationFrame:id=>frames.delete(id)
 };
 const vm=require('node:vm'), fs=require('node:fs');
 sandbox.module={exports:{}};vm.createContext(sandbox);
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'dist/score.js'),'utf8'),sandbox);
 const player=sandbox.module.exports.GlyphScore.create({onStatus:x=>reports.push(x)});
 assert.equal(tracks.length,0);player.setScene('flight');assert.equal(tracks.length,0);
 assert.equal(await player.setEnabled(true),true);assert.equal(tracks[0].src,'score/flight.mp3');
 const step=ms=>{clock+=ms;const todo=[...frames.values()];frames.clear();todo.forEach(fn=>fn());};
 step(660);assert.ok(tracks[0].volume>0);
 tracks[0].currentTime=5.25;
 player.setScene('surge');await new Promise(setImmediate);assert.equal(tracks.length,2);
 step(320);assert.ok(tracks[0].volume>0&&tracks[1].volume>0);
 step(340);assert.equal(tracks[0].paused,true);assert.equal(tracks[1].paused,false);
 tracks[1].currentTime=3.75;player.setScene('pause');
 assert.ok(tracks.every(t=>t.paused));assert.equal(reports.at(-1).playing,false);
 player.setScene('surge');await new Promise(setImmediate);step(670);
 assert.equal(tracks.length,2);assert.equal(tracks[1].currentTime,3.75);assert.equal(tracks[1].paused,false);
 const off=player.setEnabled(false);await off;assert.ok(tracks.every(t=>t.paused));
 player.setScene('dock');assert.equal(tracks.length,2);
 await player.setEnabled(true);assert.equal(tracks[2].src,'score/dock.mp3');
 player.setScene('title');await new Promise(setImmediate);step(660);assert.equal(tracks[3].src,'score/gravity-well.mp3');assert.equal(reports.at(-1).label,'Gravity Well');
 player.dispose();assert.ok(tracks.every(t=>t.paused));
});

test('all five cue assets are present and use their authored names',()=>{
 const fs=require('node:fs'), path=require('node:path');
 assert.equal(typeof create,'function');
 for(const [file,title] of Object.entries({title:'Gravity Well',flight:'Through the Drift',surge:'Beyond the Last Beacon',dock:'Berth Lights',coda:'Light Still Travels'})){
  const bytes=fs.readFileSync(path.join(__dirname,'dist','score',(file==='title'?'gravity-well':file)+'.mp3'));
  assert.ok(bytes.length>250000); assert.equal(bytes.toString('ascii',0,3),'ID3');assert.ok(bytes.subarray(0,512).includes(Buffer.from(title)));
 }
});
