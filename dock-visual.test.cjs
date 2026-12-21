const {test}=require('node:test');
const assert=require('node:assert/strict');
const {GlyphDock}=require('./dist/dock.js');
function canvas(){
 const calls=[];let depth=0;
 const ctx=new Proxy({}, {get(_t,key){
  if(key==='fillStyle'||key==='strokeStyle')return _t[key];
  return (...params)=>{
   assert.ok(params.filter(v=>typeof v==='number').every(Number.isFinite),key);
   if(key==='save')depth++;
   if(key==='restore')assert.ok(--depth>=0,'context restore underflow');
   calls.push([key,...params]);
   if(key.endsWith('Gradient'))return {addColorStop(...p){calls.push(['stop',...p]);}};
  };
 }});
 return {ctx,calls,depth:()=>depth};
}
function frame(w,h,theme,reduced,departure,service){
 const c=canvas();let pose;
 GlyphDock.draw(c.ctx,w,h,theme,(ctx,x,y,s,opts)=>{assert.equal(ctx,c.ctx);pose={x,y,s,...opts};},reduced,service,departure);
 assert.equal(c.depth(),0);
 assert.ok(c.calls.some(x=>x[0]==='clip'));
 assert.equal(c.calls.filter(x=>x[0]==='fillRect'&&x[3]===w&&x[4]===h).length,1);
 return {...c,pose};
}
test('parked berth and service draw at phone, desktop and fallback theme sizes',()=>{
 for(const [w,h] of [[320,440],[630,820],[1440,810]])for(const theme of ['cartridge','parallax','blackbox','silent','unknown']){
  const idle=frame(w,h,theme,false,null,null);
  assert.equal(idle.pose.docked,true);assert.equal(idle.pose.departure,null);
  for(const id of ['refit','repair','shield','stasis']){
   const served=frame(w,h,theme,false,null,{id,progress:.5});
   assert.deepEqual(idle.pose,served.pose);assert.ok(served.calls.length>idle.calls.length);
  }
 }
});
test('undock opens a view onto space and shrinks hull monotonically on the route to the gate',()=>{
 for(const [w,h] of [[320,540],[1440,810]]){
  const frames=[0,.1,.2,.36,.52,.76,1].map(t=>frame(w,h,'cartridge',false,t,null));
  assert.equal(frames[0].pose.docked,false);
  for(let i=1;i<frames.length;i++){
   assert.ok(frames[i].pose.y<=frames[i-1].pose.y);
   assert.ok(frames[i].pose.s<=frames[i-1].pose.s);
  }
  const p=frames.at(-1).pose;assert.ok(p.s<frames[0].pose.s*.2);assert.ok(p.y<frames[0].pose.y);
  assert.ok(frames[3].calls.some(x=>x[0]==='createRadialGradient'));
  assert.ok(!frames.at(-1).calls.some(x=>x[0]==='createRadialGradient'));
  assert.ok(new Set(frames.map(f=>JSON.stringify(f.calls.slice(25,98)))).size>1);
 }
});
test('reduced-motion departure has no glide exhaust or highlight animation; legacy fallback draws',()=>{
 const p=frame(400,600,'silent',true,.6,null).pose;
 assert.equal(p.thrust,0);
 assert.equal(frame(400,600,'silent',true,.6,null).calls.some(x=>x[0]==='createRadialGradient'),false);
 const safe=canvas();GlyphDock.draw(safe.ctx,400,600,'silent');assert.equal(safe.depth(),0);
});
test('parked tooling stays installed; three tools use distinct work strokes and return to identical geometry',()=>{
 const args=[800,600,'cartridge',false,null];
 const idle=frame(...args,null).calls;
 for(const label of ['01 / WELD','02 / FIELD','03 / SCAN'])
  assert.ok(idle.some(([op,text])=>op==='fillText'&&text===label));
 const geom=f=>f.calls.filter(([op])=>op!=='fillText');
 const work=[];
 for(const id of ['repair','shield','stasis']){
  const f=p=>frame(...args,{id,progress:p});
  assert.deepEqual(geom(f(0)),geom(f(1)),id);
  assert.notDeepEqual(geom(f(.14)),geom(f(.90)),id);
  const a=geom(f(.39)),b=geom(f(.63));
  assert.notDeepEqual(a,b,id);
  work.push(JSON.stringify(a));
  const fixed=p=>frame(800,600,'cartridge',true,null,{id,progress:p});
  assert.deepEqual(geom(fixed(.1)),geom(fixed(.94)),id);
 }
 assert.equal(new Set(work).size,3);
});
test('runway reaches the full canvas bottom while the ship uses the independent stage height',()=>{
 const c=canvas();let pose;
 GlyphDock.draw(c.ctx,1060,805,'cartridge',(_c,x,y,s)=>{pose={x,y,s};},false,null,null,485);
 assert.deepEqual(pose,{x:530,y:485*.362,s:485*.103});
 assert.ok(c.calls.some(([op,x,y,w,h])=>op==='fillRect'&&x===0&&y===0&&w===1060&&h===805));
 assert.ok(c.calls.some(([op,,y])=>op==='lineTo'&&y===804));
 assert.ok(c.calls.some(([op,,y])=>op==='lineTo'&&y===805));
});
