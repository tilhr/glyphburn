const test=require('node:test');
const assert=require('node:assert/strict');
const {GlyphDebris}=require('./dist/debris.js');
function draw(w=320,h=600,wave=1,elapsed=4.7,theme='cartridge',reduced=false){
 const trace=[];
 const ctx=new Proxy({},{
  get:(_,key)=>(...args)=>{
   assert.ok(args.every(Number.isFinite),key);trace.push([key,...args]);
  },
  set:(_,key,value)=>{
   if(key==='globalAlpha')assert.ok(value>=0&&value<.34);
   trace.push([key,value]);return true;
  }
 });
 GlyphDebris.draw(ctx,w,h,wave,elapsed,theme,reduced);
 return trace;
}
test('visual-only flow is deterministic on pause and wraps after 30 destinations',()=>{
 const first=draw(),next=draw(320,600,1,5.3);
 assert.deepEqual(first,draw());
 assert.deepEqual(first,draw(320,600,31));
 assert.notDeepEqual(first,next);
 assert.notDeepEqual(first,draw(320,600,2));
 assert.ok(first.filter(x=>x[0]==='globalAlpha').length>=5);
});
test('guarded geometry, bounded work and no drawing or randomness in reduced motion',()=>{
 assert.deepEqual(draw(320,600,20,44,'silent',true),[]);
 assert.deepEqual(draw(Infinity,600),[]);
 assert.deepEqual(draw(320,0),[]);
 const real=Math.random;
 try{
  Math.random=()=>{throw Error('gameplay/shared RNG used');};
  for(const [w,h] of [[270,260],[390,600],[1440,810]])for(const theme of ['cartridge','blackbox','silent','parallax','constructor'])for(const elapsed of [-1,Infinity,0,50,5e300]){
   const frame=draw(w,h,undefined,elapsed,theme);
   assert.equal(frame[0][0],'save');
   assert.equal(frame.at(-1)[0],'restore');
   assert.ok(frame.length<245);
  }
 }finally{Math.random=real;}
});
