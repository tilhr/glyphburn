const {test}=require('node:test');
const assert=require('node:assert/strict');
const {GlyphUltFx}=require('./dist/ultimate-fx.js');
function frame(w,h,state){
 const calls=[];let depth=0;
 const ctx=new Proxy({}, {get:(_,type)=>(...args)=>{
  for(const x of args.filter(x=>typeof x==='number'))assert.ok(Number.isFinite(x));
  calls.push([type,...args]);
  if(type==='save')depth++;
  if(type==='restore')assert.equal(--depth,0);
  if(type==='arc')assert.ok(args[2]>0);
  if(type==='createRadialGradient')return {addColorStop(){}}; 
 }});
 GlyphUltFx.draw(ctx,w,h,state);
 assert.equal(depth,0);
 return calls;
}
test('normal pulse grows toward the canvas corners with a bounded segmented loop',()=>{
 for(const [w,h] of [[320,600],[1300,620]]) {
  let previous=0;
  for(const progress of [.09,.17,.35,.52,.72,.93]){
   const calls=frame(w,h,{x:.75,y:.83,progress,color:'not css'});
   const arcs=calls.filter(c=>c[0]==='arc');
   assert.ok(arcs.length>=35 && arcs.length<43);
   assert.ok(arcs[0][3]>previous);
   assert.equal(arcs[0][1],w*.75);
   assert.equal(arcs[0][2],h*.83);
   previous=arcs[0][3];
  }
  assert.deepEqual(frame(w,h,{progress:1}),[]);
 }
});
test('reduced mode has a stationary halo, no fan, no radial gradient',()=>{
 const a=frame(640,400,{reduced:true,progress:.04}),b=frame(640,400,{reduced:true,progress:.91});
 assert.deepEqual(a,b);
 assert.equal(a.filter(c=>c[0]==='arc').length,9);
 assert.ok(!a.some(c=>c[0]==='createRadialGradient'));
 assert.deepEqual(frame(640,400,{reduced:true,progress:1}),[]);
});
