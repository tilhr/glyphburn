'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {Intercept:e}=require('./dist/engine.js');
const run=()=>Object.assign(e.make('arcade',()=>.4),{state:'run',spawnIn:40});
test('Gravity Breaker clears light contacts and strips one armor layer without altering typing stats',()=>{
 const s=run();
 const base={y:.45,age:0,seed:.2,v:.15,x:.4};
 s.targets=[{...base,id:1,kind:'scout',word:'orbit',reserve:[]},{...base,id:2,kind:'boss',word:'forge',reserve:['hinge','ion']}];
 s.lock=2;s.pos=2;s.hits=2;s.keys=3;s.combo=4;
 assert.deepEqual(e.ultimate(s),{ok:true,cleared:1,stripped:1,charges:2});
 assert.equal(s.targets[0].word,'hinge');assert.deepEqual(s.targets[0].reserve,['ion']);assert.equal(s.lock,null);assert.equal(s.pos,0);
 assert.deepEqual([s.hits,s.keys,s.combo,s.credits,s.score],[2,3,4,4,15]);assert.equal(s.abilityKills,1);
 const y=s.targets[0].y;e.advance(s,.05);
 assert.ok(Math.abs(s.targets[0].y-y-.15*.05*e.gravity.speedFactor)<1e-8);
 assert.equal(e.ultimate(s).reason,'active');assert.equal(s.ultimateCharges,2);
});
test('three total charges, no spend on empty flight or outside flight, no reset at dock',()=>{
 const s=run();
 assert.equal(e.ultimate(s).reason,'no target');assert.equal(s.ultimateCharges,3);
 s.state='dock';assert.equal(e.ultimate(s).reason,'offline');assert.equal(e.depart(s),true);
 for(let i=0;i<3;i++){
  s.targets=[{id:i,kind:'scout',reserve:[]}];s.time=s.ultimateUntil;
  assert.equal(e.ultimate(s).ok,true);assert.equal(s.ultimateCharges,2-i);
 }
 assert.equal(e.ultimate(s).reason,'empty');assert.equal(e.make().ultimateCharges,3);
});
