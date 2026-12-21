const test=require('node:test'), assert=require('node:assert/strict'), E=require('./dist/engine.js').Intercept;
const live=(m='arcade',rng=()=>0)=>{const s=E.make(m,rng);s.state='run';return s};
const steps=(s,n)=>Array.from({length:n},()=>E.advance(s,.08)).flat();
const type=(s,w)=>[...w].map(c=>E.key(s,c)).at(-1);
test('typing locks, fires, earns score and credits',()=>{const s=live(),e=E.spawn(s);assert.equal(E.key(s,'S').type,'hit');assert.equal(s.lock,e.id);assert.equal(type(s,'can').type,'kill');assert.equal(s.score,40);assert.equal(s.credits,12);assert.equal(s.targets.length,0);assert.equal(s.lock,null)});
test('miss resets streak, not target lock',()=>{const s=live();let e=E.spawn(s);s.combo=4;E.key(s,'s');assert.equal(E.key(s,'x').type,'miss');assert.equal(s.lock,e.id);assert.equal(s.pos,1);assert.equal(s.combo,0);assert.equal(E.accuracy(s),50)});
test('variable asteroid pace, short words, and no shared starts',()=>{let s=live(),a=E.spawn(s,'asteroid'), b=E.spawn(live('arcade',()=>.98),'asteroid');assert.ok(b.v>a.v*1.6);assert.ok(a.word.length<=5&&b.word.length<=5);E.spawn(s,'raider');E.spawn(s,'heavy');assert.equal(new Set(s.targets.flatMap(x=>[x.word,...x.reserve]).map(w=>w[0])).size,4)});
test('a carrier takes two words and the command ship takes three',()=>{for(const [kind,count] of [['heavy',2],['boss',3]]){const s=live(),e=E.spawn(s,kind);for(let i=0;i<count;i++)assert.equal(type(s,e.word).type,i===count-1?'kill':'armor');assert.equal(s.kills,1);assert.equal(s.targets.length,0)}});
test('breach clears lock and ends run at zero hull',()=>{const s=live('ace');let e=E.spawn(s);E.key(s,e.word[0]);e.y=.939;E.advance(s,.08);assert.equal(s.lock,null);assert.equal(s.hull,1);e=E.spawn(s);e.y=.939;E.advance(s,.08);assert.equal(s.state,'over');assert.equal(s.hull,0)});
test('dock follows third wave, awards credits, and waits indefinitely',()=>{const s=live();s.wave=3;s.spawned=s.quota;assert.equal(steps(s,15).at(-1).type,'dock');const t=s.time;steps(s,1000);assert.equal(s.state,'dock');assert.equal(s.wave,3);assert.equal(s.time,t);assert.equal(s.credits,24);assert.equal(type(s,'scan'),null);assert.ok(E.depart(s));assert.equal(s.wave,4);assert.equal(s.state,'run');assert.equal(E.depart(s),false)});
test('shop prices, caps, one-hit shield and no purchases mid-flight',()=>{const s=live();s.credits=70;assert.equal(E.buy(s,'shield'),false);s.state='dock';assert.equal(E.buy(s,'repair'),false);assert.ok(E.buy(s,'shield'));assert.equal(s.credits,8);assert.equal(E.buy(s,'shield'),false);s.credits=40;s.hull=2;assert.ok(E.buy(s,'repair'));assert.equal(s.hull,3);assert.equal(s.credits,4);E.depart(s);const e=E.spawn(s);e.y=.939;assert.equal(E.advance(s,.08).at(0).type,'shield');assert.equal(s.shield,0);assert.equal(s.hull,3)});
test('stasis applies only to the first wave after docking',()=>{const s=live();s.state='dock';s.credits=200;s.wave=3;assert.ok(E.buy(s,'stasis'));assert.equal(E.buy(s,'stasis'),false);E.depart(s);const e=E.spawn(s,'asteroid'), y=e.y;e.v=.1;E.advance(s,.08);assert.ok(Math.abs(e.y-y-.0064)<1e-9);s.wave++;const z=e.y;E.advance(s,.08);assert.ok(Math.abs(e.y-z-.008)<1e-9)});
test('perspective increases size and separation safely',()=>{const s=live();const e=E.spawn(s,'raider');e.y=.015;const far=E.project(e,390,400,true);e.y=.93;const near=E.project(e,390,400,true);assert.ok(near.size>far.size*2);assert.ok(Math.abs(near.x-195)>Math.abs(far.x-195));assert.ok(near.y>far.y&&near.y<400)});
test('a complete 30-zone circuit remains playable through ten manual docks',()=>{const s=live('arcade',require('./dist/voyage.js').Voyage.rng(17711));let seen=new Set(),docks=[];for(let i=0;i<80000&&s.wave<31;i++){E.advance(s,.08);if(s.state==='dock'){docks.push(s.wave);E.depart(s);}for(const e of [...s.targets]){seen.add(e.kind);while(s.targets.includes(e))type(s,e.word)}}assert.deepEqual(docks,[3,6,9,12,15,18,21,24,27,30]);assert.equal(seen.size,7);assert.equal(s.wave,31);assert.equal(s.hull,3);assert.equal(E.accuracy(s),100);assert.ok(s.credits>2400)});
test('burst hits up to three contacts and cooldown uses active time',()=>{
 const s=live();for(let i=0;i<5;i++)E.spawn(s);const k=s.keys;
 const hit=E.attack(s,'q');assert.equal(hit.results.length,3);assert.equal(s.targets.length,2);assert.equal(s.keys,k);
 assert.equal(E.attack(s,'q').reason,'recharging');s.state='pause';const remain=E.remaining(s,'q');steps(s,100);assert.equal(E.remaining(s,'q'),remain);assert.equal(E.attack(s,'q').reason,'offline');
});
test('pulse only hits contacts within its radius and leaves distant ones',()=>{
 const s=live();const close=E.spawn(s,'heavy'),neighbor=E.spawn(s,'asteroid'), far=E.spawn(s,'raider');close.x=.45;close.y=.7;neighbor.x=.65;neighbor.y=.65;far.x=.91;far.y=.3;
 const hit=E.attack(s,'e');assert.equal(hit.results.length,2);assert.equal(hit.center.id,close.id);assert.ok(s.targets.includes(close)&&s.targets.includes(far));assert.equal(close.reserve.length,0);assert.equal(s.targets.length,2);
});
test('weapons do not absorb typing letters or spend charge on no contact',()=>{const s=live();assert.equal(E.attack(s,'e').reason,'no target');assert.equal(E.remaining(s,'e'),0);const e=E.spawn(s);e.word='que';assert.equal(type(s,e.word).type,'kill');assert.equal(E.accuracy(s),100)});
test('initial-letter allocation reserves weapon shortcuts',()=>{for(let i=0;i<100;i++){const r=()=>((i*.187+Math.random()*.07)%1),s=live('arcade',r);for(const kind of ['scout','raider','heavy','boss','asteroid']){const a=E.spawn(s,kind);if(a)assert.ok([a.word,...a.reserve].every(w=>!/[qe]/.test(w[0])))}}});
test('pilot tracks the locked contact without teleporting, respects manual input, and recenters without a target',()=>{
 const s=live(), e=E.spawn(s);e.x=.87;E.key(s,e.word[0]);
 assert.equal(E.pilotX(s),.5);E.helm(s,.016);assert.ok(E.pilotX(s)>.5&&E.pilotX(s)<.52);
 for(let i=0;i<125;i++)E.helm(s,.016);
 assert.ok(Math.abs(E.pilotX(s)-E.project(e,1,1).x)<.03);
 for(let i=0;i<200;i++)E.helm(s,.016,-1);
 assert.equal(E.pilotX(s),.12);
 s.lock=null;s.time=1;for(let i=0;i<180;i++)E.helm(s,.016);
 assert.ok(Math.abs(E.pilotX(s)-.5)<.02);
 s.state='pause';const x=E.pilotX(s);E.helm(s,.05,1);assert.equal(E.pilotX(s),x);
 E.helm(s,.016,1,true);assert.equal(E.pilotX(s),.5);
});
test('opening contacts enter near the upper fifth without reducing the reaction window',()=>{
 const s=live(),e=E.spawn(s);const entry=E.project(e,390,346);
 assert.ok(e.y<0&&entry.y<346*.20&&entry.y>50);
 assert.ok(E.project({...e,y:.94},390,346).y>entry.y+200);
 for(let i=0;i<60;i++)E.advance(s,.08);
 assert.ok(s.targets.includes(e),'first scout still has not breached');
});
const V=require('./dist/voyage.js').Voyage;
test('original six visual zones lead into 24 unique destinations',()=>{
 assert.deepEqual(Object.values(V.themes).map(t=>t.label),['Parallax Bridge','Blackbox Console','Silent Running','Cartridge 87']);
 assert.deepEqual(Array.from({length:6},(_,i)=>V.route(i+1).name),['Lyran Terminator','Perseid Ring','Brasswake Nebula','Pelagic Reach','Shepherd Spiral','Kestrel Relay']);
 assert.equal(new Set(Array.from({length:30},(_,i)=>V.route(i+1).name)).size,30);
 assert.equal(V.route(31),V.route(1));assert.equal(V.circuit(30),1);assert.equal(V.circuit(31),2);
});
test('ambient traffic belongs to destination and travels independently',()=>{
 const s=live(), e=E.spawn(s), st={targets:s.targets.length,word:e.word,credits:s.credits,score:s.score};
 const r=V.rng(719264), designs=new Set();
 for(let wave=1;wave<13;wave++){const v=V.event(wave,r);designs.add(v.kind);assert.ok(V.route(wave).traffic.includes(v.kind));
 assert.equal(V.position(v).alpha,0);v.t=v.duration/2;assert.ok(Math.abs(V.position(v).x-.5)<1e-9);assert.equal(V.position(v).alpha,1);
 const rr=V.position(v,true).x;v.t*=1.2;assert.equal(V.position(v,true).x,rr);}
 assert.ok(designs.size>=4);
 assert.deepEqual({targets:s.targets.length,word:e.word,credits:s.credits,score:s.score},st);
});
test('ambient craft nose follows its path in both directions',()=>{
 const r=V.rng(901), dirs=new Set();
 for(let i=0;i<120;i++){
  const e=V.event(1+i%30,r);
  dirs.add(e.dir);
  for(const progress of [.12,.38,.64,.88]){
   e.t=progress*e.duration;const a=V.position(e);
   e.t+=e.duration*.00001;const b=V.position(e);
   assert.equal(Math.sign(b.x-a.x),e.dir);
   assert.ok(Math.abs((b.x-a.x)/.00001-a.dx)<.00003);
   assert.ok(Math.abs((b.y-a.y)/.00001-a.dy)<.00003);
  }
 }
 assert.equal(dirs.size,2);
});

test('dock scenes and upgrade effects stay finite and distinct across widths and themes',()=>{
 const {draw}=require('./dist/dock.js').GlyphDock;
 function sample(w,h,theme,service,reduced){
  let depth=0;const events=[];
  const c=new Proxy({}, {
   get(_,key){
    if(key==='createLinearGradient')return ()=>({addColorStop(...a){events.push(a)}});
    return (...args)=>{assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)));
     if(key==='save')depth++;
     if(key==='restore')assert.ok(--depth>=0);
     events.push([key,...args]);
    };
   },
   set(_,key,value){if(typeof value==='number')assert.ok(Number.isFinite(value));if(typeof value==='string')events.push([key,value]);return true;}
  });
  draw(c,w,h,theme,null,reduced,service);assert.equal(depth,0);
  return JSON.stringify(events);
 }
 for(const [w,h] of [[305,533],[375,560],[1024,610]]){
  const base=Object.keys(V.themes).map(theme=>sample(w,h,theme,null,false));
  assert.equal(new Set(base).size,Object.keys(V.themes).length);
  for(const theme of Object.keys(V.themes)){
   const scripts=['repair','shield','stasis'].map(id=>sample(w,h,theme,{id,progress:.5},false));
   assert.equal(new Set(scripts).size,3);
   assert.ok(scripts.every(s=>s!==sample(w,h,theme,null,false)));
   assert.equal(sample(w,h,theme,{id:'repair',progress:.3},true),sample(w,h,theme,{id:'repair',progress:.72},true));
  }
 }
});

test('four distinct cosmetic hulls render in all cockpit themes without touching run stats',()=>{
 const {list,draw}=require('./dist/hulls.js').GlyphHulls;
 assert.equal(list.length,4);
 const s=live(),before={...s};
 for(const theme of Object.keys(V.themes)){
  const results=new Set();
  for(const h of list){
   let depth=0,cells=[];const ctx={save(){depth++},restore(){depth--},translate(){},rotate(){},scale(){},
    fillRect(...rect){assert.ok(rect.every(Number.isFinite));cells.push([this.fillStyle,...rect]);}};
   draw(ctx,90,40,27,h.id,theme,{docked:true,reduced:true});
   assert.equal(depth,0);assert.ok(cells.length>24);results.add(JSON.stringify(cells));
  }
  assert.equal(results.size,4);
 }
 assert.deepEqual(s,before);
});
