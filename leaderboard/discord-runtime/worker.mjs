// Generated from the versioned Glyphburn engine, replay and Worker.
(function(root){
'use strict';
const pack=s=>s.split(' ');
const banks={
 asteroid:pack('ice ore ash zip ion jet ray arc pit fog gem wax hex mud gas sun bow elm cup ruby rock dust grit salt spark'),
 scout:pack('scan ping echo nova flux pulse comet drift relay orbit flare scope burst shift ghost trace phase array clock stack cache byte node vega dusk lens prism frost spark moon mars star beam dock helm core turn ring warp wave trek loop'),
 raider:pack('signal vector beacon render kernel packet eject plasma photon radar quasar zenith lunar current cipher arcade sensor docking turbine nebula shield spindle monitor syntax anchor memory intake fossil'),
 heavy:pack('checksum capacitor telemetry frequency spectrum velocity amplifier propulsion trajectory timescale magnetar bootstrap oscillator thrusters terminal resonance perimeter altitude orbitals satellite redshift deflector waveform vacuum entropy invariant protocol'),
 skimmer:pack('skate slip glide flash shunt streak vapor drift plume slipway driftwood slipstream sparrow friction horizon'),
 warden:pack('bulkhead ballast manifold fortress bastion reactor conduit chassis harmonic mainframe isolator plenum interlock'),
 core:pack('apex burn coil dive ember forge grid halo iris jade kilo lume mesh nexus oxide pylon quartz rift shard titan ultra vault wisp xeno yoke zinc')
};
const modes={cadet:{rate:1.22,speed:.8,hull:4},arcade:{rate:1,speed:1,hull:3},ace:{rate:.8,speed:1.24,hull:2}};
const sectors=[
 {name:'Outer Beacon',brief:'Scouts and stray meteors',weights:{scout:.82,asteroid:.18},interval:2.05,quota:5},
 {name:'Perseid Run',brief:'Unpredictable short-word asteroid bursts',weights:{scout:.25,asteroid:.55,raider:.2},interval:1.58,quota:8},
 {name:'Brass Convoy',brief:'Armored carriers require two words',weights:{raider:.53,heavy:.28,asteroid:.19},interval:1.84,quota:7,guaranteed:'heavy'},
 {name:'Static Corridor',brief:'Weaving raiders break formation',weights:{raider:.64,scout:.21,asteroid:.15},interval:1.57,quota:9,guaranteed:'raider'},
 {name:'Gravel Tide',brief:'Fast debris mixed with heavy carriers',weights:{asteroid:.58,heavy:.28,raider:.14},interval:1.35,quota:10,guaranteed:'asteroid'},
 {name:'The Gatekeeper',brief:'A three-stage command ship guards the exit',weights:{asteroid:.24,raider:.56,heavy:.2},interval:1.66,quota:9,guaranteed:'boss'}
];
const specs={
 scout:{v:.069,reward:12,armor:0,color:'#8debd5',label:'Scout'},
 asteroid:{v:.135,reward:10,armor:0,color:'#ffc27d',label:'Asteroid'},
 raider:{v:.082,reward:15,armor:0,color:'#8fb6ff',label:'Raider'},
 heavy:{v:.058,reward:23,armor:1,color:'#f8ad9b',label:'Carrier'},
 skimmer:{v:.103,reward:16,armor:0,color:'#ef9edd',label:'Skimmer'},
 warden:{v:.064,reward:29,armor:1,color:'#90e3ff',label:'Warden'},
 boss:{v:.052,reward:42,armor:2,color:'#d7afff',label:'Command ship'}
};
const attacks={q:{name:'Burst fire',cooldown:9},e:{name:'Pulse grenade',cooldown:14,radius:.24}};
const gravity=Object.freeze({charges:3,duration:1.6,speedFactor:.42});
const boosts={
 repair:{cost:36,name:'Hull patch',note:'Restore one hull point.'},
 shield:{cost:62,name:'Deflector',note:'Absorb the next breach.'},
 stasis:{cost:72,name:'Stasis field',note:'Enemies move 20% slower for the next wave.'}
};
const fronts=[
 {name:'Slipstream Pack',brief:'Skimmers make fast lateral cuts',weights:{skimmer:.58,scout:.23,asteroid:.19},interval:1.7,quota:7,guaranteed:'skimmer'},
 {name:'Warden Screen',brief:'Armored wardens shift position after entry',weights:{warden:.42,scout:.24,raider:.21,skimmer:.13},interval:1.86,quota:8,guaranteed:'warden'},
 {name:'Crossing Lanes',brief:'Light craft cross between debris lanes',weights:{skimmer:.37,asteroid:.34,warden:.15,raider:.14},interval:1.59,quota:8,guaranteed:'asteroid'},
 {name:'Convoy Break',brief:'Carriers advance behind a moving screen',weights:{heavy:.26,warden:.32,raider:.24,skimmer:.18},interval:1.76,quota:9,guaranteed:'heavy'},
 {name:'Rapid Transit',brief:'Alternating fast skimmers and short-word debris',weights:{skimmer:.50,asteroid:.32,scout:.18},interval:1.42,quota:9,guaranteed:'skimmer'},
 {name:'Command Intercept',brief:'Three-stage command ship and armored escort',weights:{warden:.35,raider:.35,skimmer:.30},interval:1.68,quota:9,guaranteed:'boss'}
];
const sector=s=>s.wave<=sectors.length?sectors[s.wave-1]:fronts[(s.wave-sectors.length-1)%fronts.length];
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
function make(mode='arcade',rng=Math.random){
 if(!Object.hasOwn(modes,mode))mode='arcade';
 return {mode,rng,config:modes[mode],state:'ready',hull:modes[mode].hull,wave:1,time:0,score:0,credits:0,shield:0,stasisWave:0,bestCombo:0,pilot:{x:.5,vx:0,aim:null,leadUntil:0},combo:0,hits:0,keys:0,kills:0,escaped:0,targets:[],lock:null,pos:0,spawnIn:.36,spawned:0,quota:sectors[0].quota,gap:0,id:0,clean:true,lastDock:0,readyAt:{q:0,e:0},abilityKills:0,ultimateCharges:gravity.charges,ultimateUntil:0};
}
function nextKind(s){
 if(s.spawned===0)return sector(s).guaranteed||'scout';
 let roll=s.rng();
 for(const [name,weight] of Object.entries(sector(s).weights)){roll-=weight;if(roll<0)return name;}
 return 'scout';
}
function chooseWord(s,bank){
 const held=new Set(s.targets.flatMap(t=>[t.word,...t.reserve]).map(w=>w[0]));
 let pool=banks[bank].filter(w=>!held.has(w[0])&&!attacks[w[0]]);
 if(!pool.length&&bank!=='asteroid')pool=banks.core.filter(w=>!held.has(w[0])&&!attacks[w[0]]);
 return pool.length?pick(pool,s.rng):null;
}
function spawn(s,forced){
 const kind=forced||nextKind(s), spec=specs[kind];
 const lane=[.13,.31,.5,.69,.87].filter(x=>!s.targets.some(e=>Math.abs(e.x-x)<.08&&e.y<.26));
 if(!lane.length)return null;
 const word=chooseWord(s,kind==='boss'?'heavy':kind);if(!word)return null;
 const speed=kind==='asteroid'?.84+s.rng()*.65:.93+s.rng()*.22;
 const e={id:++s.id,word,kind,x:pick(lane,s.rng),y:-.052,age:0,seed:s.rng()*6.28,v:spec.v*speed*s.config.speed*(1+Math.min(12,Math.floor((s.wave-1)/2))*.047),reserve:[]};
 s.targets.push(e);
 for(let j=0;j<spec.armor;j++){
  const w=chooseWord(s,'core');
  if(!w){s.targets.pop();return null;}
  e.reserve.push(w);
 }
 s.spawned++;return e;
}
function next(s){
 s.wave++;s.spawned=0;s.gap=0;s.quota=sector(s).quota+Math.min(4,Math.floor((s.wave-1)/6));s.spawnIn=.32;s.clean=true;
}
function canBuy(s,id){
 if(s.state!=='dock'||!Object.hasOwn(boosts,id)||s.credits<boosts[id].cost)return false;
 if(id==='repair')return s.hull<s.config.hull;
 if(id==='shield')return !s.shield;
 return s.stasisWave!==s.wave+1;
}
function buy(s,id){
 if(!canBuy(s,id))return false;s.credits-=boosts[id].cost;
 if(id==='repair')s.hull++;
 if(id==='shield')s.shield=1;
 if(id==='stasis')s.stasisWave=s.wave+1;
 return true;
}
function depart(s){if(s.state!=='dock')return false;next(s);s.state='run';return true;}
function advance(s,dt){
 if(s.state!=='run')return [];
 dt=Math.min(.09,Math.max(0,dt));s.time+=dt;
 const ev=[];
 const drift=(s.stasisWave===s.wave?.8:1)*(s.time<s.ultimateUntil?gravity.speedFactor:1);
 for(const e of s.targets){e.age+=dt;e.y+=e.v*dt*drift;}
 for(const e of s.targets.filter(e=>e.y>=.94)){
  s.targets=s.targets.filter(a=>a.id!==e.id);
  if(s.lock===e.id){s.lock=null;s.pos=0;}
  s.escaped++;s.clean=false;s.combo=0;
  if(s.shield){s.shield--;ev.push({type:'shield',e});continue;}
  s.hull=Math.max(0,s.hull-1);ev.push({type:'breach',e});
  if(s.hull===0){s.state='over';return ev;}
 }
 if(s.spawned>=s.quota && s.targets.length===0){
  s.gap+=dt;
  if(s.gap>=1.06){
   s.credits+=s.clean?24:12;
   if(s.wave%3===0&&s.lastDock!==s.wave){s.lastDock=s.wave;s.state='dock';ev.push({type:'dock'});}
   else{next(s);ev.push({type:'wave'});}
  }
 }else if(s.spawned<s.quota){
  s.spawnIn-=dt;
  if(s.spawnIn<=0 && s.targets.length<Math.min(7,3+s.wave)){
   if(spawn(s))s.spawnIn=Math.max(.7,sector(s).interval-Math.floor((s.wave-1)/6)*.13)*s.config.rate;
   else s.spawnIn=.17;
  }
 }
 return ev;
}
function key(s,k){
 if(s.state!=='run'||!/^[a-zA-Z]$/.test(k))return null;
 k=k.toLowerCase();s.keys++;
 let e=s.targets.find(a=>a.id===s.lock) || s.targets.filter(a=>a.word[0]===k).sort((a,b)=>b.y-a.y)[0];
 if(!e||e.word[s.pos]!==k){s.combo=0;return {type:'miss'};}
 s.lock=e.id;s.pos++;s.hits++;aimAt(s,e);
 if(s.pos<e.word.length)return {type:'hit',e};
 const points=e.word.length*10+Math.min(20,s.combo)*5;
 s.score+=points;s.lock=null;s.pos=0;
 if(e.reserve.length){
  e.word=e.reserve.shift();return {type:'armor',e,points};
 }
 s.kills++;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.credits+=specs[e.kind].reward;
 s.targets=s.targets.filter(a=>a.id!==e.id);
 return {type:'kill',e,points};
}
function remaining(s,id){return Object.hasOwn(attacks,id)?Math.max(0,s.readyAt[id]-s.time):Infinity;}
function attack(s,id){
 if(s.state!=='run'||!Object.hasOwn(attacks,id))return {ok:false,reason:'offline'};
 if(remaining(s,id)>0)return {ok:false,reason:'recharging'};
 if(!s.targets.length)return {ok:false,reason:'no target'};
 const nearest=[...s.targets].sort((a,b)=>b.y-a.y), anchor=nearest.find(e=>e.id===s.lock)||nearest[0];
 const center={...anchor};aimAt(s,anchor);
 const targets=id==='q'?[anchor,...nearest.filter(e=>e.id!==anchor.id)].slice(0,3):
 nearest.filter(e=>Math.hypot(e.x-anchor.x,(e.y-anchor.y)*1.22)<=attacks.e.radius);
 const results=[];
 for(const e of targets){
  const before={...e};
  if(s.lock===e.id){s.lock=null;s.pos=0;}
  if(e.reserve.length){e.word=e.reserve.shift();results.push({e:before,type:'armor'});}
  else {s.score+=15;s.credits+=4;s.kills++;s.abilityKills++;s.targets=s.targets.filter(x=>x.id!==e.id);results.push({e:before,type:'kill'});}
 }
 s.readyAt[id]=s.time+attacks[id].cooldown;
 return {ok:true,id,center,results};
}
function ultimate(s){
 if(s.state!=='run')return {ok:false,reason:'offline'};
 if(s.ultimateCharges<=0)return {ok:false,reason:'empty'};
 if(s.time<s.ultimateUntil)return {ok:false,reason:'active'};
 if(!s.targets.length)return {ok:false,reason:'no target'};
 s.ultimateCharges--;s.ultimateUntil=s.time+gravity.duration;
 let cleared=0,stripped=0;const surviving=[];
 for(const e of s.targets){
  if(e.reserve.length){e.word=e.reserve.shift();stripped++;surviving.push(e);}
  else {cleared++;s.score+=15;s.credits+=4;s.kills++;s.abilityKills++;}
 }
 s.targets=surviving;s.lock=null;s.pos=0;
 return {ok:true,cleared,stripped,charges:s.ultimateCharges};
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function aimAt(s,e){
 s.pilot.aim=project(e,1,1).x;
 s.pilot.leadUntil=s.time+.55;
}
function helm(s,dt,manual=0,reduced=false){
 const p=s.pilot;
 if(reduced){p.x=.5;p.vx=0;return p;}
 if(s.state!=='run')return p;
 dt=clamp(dt,0,.05);
 const lock=s.targets.find(e=>e.id===s.lock);
 const aim=lock?project(lock,1,1).x:s.time<p.leadUntil&&p.aim!==null?p.aim:.5;
 const wanted=manual?clamp(manual,-1,1)*.69:clamp((aim-p.x)*3.9,-.72,.72);
 p.vx+=(wanted-p.vx)*(1-Math.exp(-dt*(manual?9:7)));
 p.x=clamp(p.x+p.vx*dt,.12,.88);
 if((p.x<=.12&&p.vx<0)||(p.x>=.88&&p.vx>0))p.vx=0;
 return p;
}
function pilotX(s,reduced=false){return reduced?.5:s.pilot.x;}
function accuracy(s){return s.keys?Math.round(s.hits/s.keys*100):100;}
function wpm(s){return s.time>=5?Math.round(s.hits*12/s.time):0;}
function project(e,w,h,reduced=false){
 const p=clamp((e.y+.052)/.992,0,1), scale=.29/(1-.68*p);
 const wave=Math.sin(e.age*(e.kind==='skimmer'?3.1:2.8)+e.seed);
 let sway=0;
 if(!reduced){
  if(e.kind==='raider')sway=wave*.041*(.4+p);
  else if(e.kind==='skimmer')sway=wave*.075*(.44+p*.56);
  else if(e.kind==='warden')sway=(Math.tanh(wave*1.75))*.032*(.4+p);
 }
 return {x:w*clamp(.5+(e.x-.5)*(.55+.45*scale)+sway,.065,.935),y:h*(.185+.675*(p*.65+p*p*.35)),size:Math.min(w<600?19:26,w*.066)*scale*(e.kind==='boss'?1.58:(e.kind==='heavy'||e.kind==='warden')?1.27:1),p};
}
root.Intercept={make,spawn,advance,key,accuracy,wpm,modes,sectors,sector,specs,boosts,canBuy,buy,depart,project,attacks,remaining,attack,ultimate,gravity,pilotX,helm};
})(globalThis);
// Shared by the ranked game and server. Retain this exact engine for versioned seasons.
(function(root){
'use strict';
const version='cartridge-ranked-1',step=1/60,maxTicks=108000,maxActions=12000;
const modes=Object.freeze(['cadet','arcade','ace']), boosts=Object.freeze(['repair','shield','stasis']);
const validMode=x=>modes.includes(x);
function rng(seed){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new Error('Invalid seed');
 let u=seed>>>0;
 return ()=>{
  u=(u+0x6d2b79f5)>>>0;
  let t=Math.imul(u^(u>>>15),u|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
function start(E,mode,seed){
 if(!validMode(mode))throw new Error('Invalid mode');
 const s=E.make(mode,rng(seed));
 s.state='run';E.spawn(s);s.spawnIn=2.15*s.config.rate;
 return s;
}
function apply(E,s,op,value){
 if(op==='key'&&typeof value==='string'&&/^[a-z]$/.test(value)&&s.state==='run')return E.key(s,value);
 if(op==='attack'&&['q','e'].includes(value)&&s.state==='run')return E.attack(s,value);
 if(op==='gravity'&&value===null&&s.state==='run')return E.ultimate(s);
 if(op==='buy'&&boosts.includes(value)&&s.state==='dock')return E.buy(s,value);
 if(op==='depart'&&value===null&&s.state==='dock')return E.depart(s);
 throw new Error('Invalid replay action');
}
function replay(E,{mode,seed},{ticks,actions}){
 if(!Number.isSafeInteger(ticks)||ticks<1||ticks>maxTicks||!Array.isArray(actions)||actions.length>maxActions)throw new Error('Replay exceeds limits');
 const s=start(E,mode,seed);
 let index=0,last=-1,within=0;
 for(let i=0;i<=ticks;i++){
  if(i<ticks&&s.state==='over')throw new Error('Simulation ended before declared final tick');
  while(index<actions.length){
   const row=actions[index];
   if(!Array.isArray(row)||row.length!==3||!Number.isSafeInteger(row[0])||row[0]<i||row[0]>ticks)throw new Error('Invalid action tick');
   if(row[0]!==i)break;
   if(last!==i){last=i;within=0;}
   if(++within>4)throw new Error('Too many actions on one tick');
   const result=apply(E,s,row[1],row[2]);
   if(result===false||result?.ok===false)throw new Error('Action could not execute');
   index++;
  }
  if(i===ticks)break;
  if(s.state!=='run')throw new Error('Replay clock advanced while docked');
  E.advance(s,step);
 }
 if(index!==actions.length||s.state!=='over'||s.score<1)throw new Error('Expected a completed scoring run');
 return {score:s.score,wave:s.wave,ticks,accuracy:s.keys?E.accuracy(s):null,interceptions:s.kills,bestStreak:s.bestCombo};
}
root.GlyphReplay={version,step,maxTicks,maxActions,modes,validMode,start,apply,replay};
})(globalThis);
// Bundle from a dedicated staging directory only. Exact season source beside this module:
//   cp <approved-build>/dist/engine.js ./engine.js
// Cloudflare D1 bindings: SCORE_DB; var GAME_ORIGIN (exact origin); no credential in source.
const R=globalThis.GlyphReplay, engine=globalThis.Intercept, ttl=5400000, limit=300000;
const exact=(o,fields)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(f=>Object.hasOwn(o,f));
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const ordering='ORDER BY score DESC,wave DESC,ticks ASC,recorded_at ASC,id ASC';
async function body(req){
 const stream=req.body?.getReader();
 if(!stream)return {status:400};
 const decoder=new TextDecoder();let n=0,text='';
 try{
  while(true){
   const part=await stream.read();if(part.done)break;
   n+=part.value.byteLength;
   if(n>limit){await stream.cancel();return {status:413};}
   text+=decoder.decode(part.value,{stream:true});
  }
  text+=decoder.decode();
  return {data:JSON.parse(text)};
 }catch{return {status:400};}
}
const browserWorker = {async fetch(req,env){
 const url=new URL(req.url),method=req.method, path=url.pathname, origin=req.headers.get('Origin');
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 const allowed=origin&&origin===(env.GAME_ORIGIN||'https://tilhr.github.io');
 if(allowed)headers['Access-Control-Allow-Origin']=origin;
 const send=(status,data)=>new Response(data===undefined?null:JSON.stringify(data)+'\n',{status,headers});
 const error=(status,text)=>send(status,{error:text});
 if(method==='OPTIONS'&&allowed&&['/runs','/scores','/leaderboard'].includes(path)){
  headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS'; headers['Access-Control-Allow-Headers']='Content-Type';
  return send(204);
 }
 if(method==='POST'&&!allowed)return error(403,'Origin not allowed');
 try{
  const db=env.SCORE_DB, time=Date.now();
  if(method==='GET'&&path==='/leaderboard'){
   const mode=url.searchParams.get('mode')||'arcade';
   if(!R.validMode(mode))return error(400,'Invalid mode');
   const {results:records}=await db.prepare('SELECT initials,score,wave,ticks,recorded_at AS recordedAt,accuracy,interceptions,best_streak AS bestStreak FROM scores WHERE mode = ? '+ordering+' LIMIT 20').bind(mode).all();
   return send(200,{version:R.version,mode,records});
  }
  if(method!=='POST'||!['/runs','/scores'].includes(path))return error(404,'Not found');
  // Keep client IPs out of D1 and use Cloudflare's ephemeral edge limiter.
  // Origin checks only isolate browsers; they are not anti-bot authentication.
  const client=req.headers.get('CF-Connecting-IP');
  if(!client||!env.RANK_LIMIT?.limit)return error(503,'Ranked writes unavailable');
  const allowance=await env.RANK_LIMIT.limit({key:'glyphburn:'+client});
  if(!allowance.success)return error(429,'Too many ranked requests. Try again in a minute.');
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return error(415,'Content-Type must be application/json');
  if(Number(req.headers.get('Content-Length'))>limit)return error(413,'Payload too large');
  const {status,data}=await body(req);
  if(status)return error(status,status===413?'Payload too large':'Invalid JSON request');
  if(path==='/runs'){
   if(!exact(data,['version','mode'])||data.version!==R.version||!R.validMode(data.mode))return error(400,'Invalid ranked season or difficulty');
   const ticket=hex(crypto.getRandomValues(new Uint8Array(24))),seed=crypto.getRandomValues(new Uint32Array(1))[0];
   const [,r]=await db.batch([
    db.prepare('DELETE FROM runs WHERE expires_at <= ?').bind(time),
    db.prepare('INSERT INTO runs (ticket,mode,seed,issued,expires_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM runs)<512').bind(ticket,data.mode,seed,time,time+ttl)
   ]);
   if(r.meta.changes!==1)return error(429,'Ranked runs are busy');
   return send(201,{ticket,seed,mode:data.mode,version:R.version,expiresAt:time+ttl});
  }
  if(!exact(data,['ticket','initials','ticks','actions'])||typeof data.ticket!=='string'||!/^[a-f0-9]{48}$/.test(data.ticket)||typeof data.initials!=='string'||!/^[A-Z]{3}$/.test(data.initials))return error(400,'Use exactly three A–Z initials');
  const run=await db.prepare('SELECT mode,seed,issued FROM runs WHERE ticket = ? AND expires_at > ?').bind(data.ticket,time).first();
  if(!run)return error(410,'Ranked run expired or was already used');
  if(!Number.isSafeInteger(data.ticks)||data.ticks*1000/60>time-run.issued+750)return error(400,'Invalid run clock');
  const consumed=await db.prepare('DELETE FROM runs WHERE ticket = ?').bind(data.ticket).run();
  if(consumed.meta.changes!==1)return error(410,'Ranked run expired or was already used');
  let actual;try{actual=R.replay(engine,run,data);}catch{return error(422,'Replay could not be verified');}
  const [insert,list]=await db.batch([
   db.prepare('INSERT INTO scores (initials,mode,score,wave,ticks,recorded_at,accuracy,interceptions,best_streak) VALUES (?,?,?,?,?,?,?,?,?)').bind(data.initials,run.mode,actual.score,actual.wave,actual.ticks,time,actual.accuracy,actual.interceptions,actual.bestStreak),
   db.prepare('SELECT id FROM scores WHERE mode = ? '+ordering+' LIMIT 20').bind(run.mode),
   db.prepare('DELETE FROM scores WHERE mode = ? AND id NOT IN (SELECT id FROM scores WHERE mode = ? '+ordering+' LIMIT 20)').bind(run.mode,run.mode)
  ]);
  return send(201,{score:actual.score,wave:actual.wave,accuracy:actual.accuracy,interceptions:actual.interceptions,bestStreak:actual.bestStreak,placement:list.results.findIndex(x=>x.id===insert.meta.last_row_id)+1||null});
 }catch{return error(503,'Score service unavailable');}
}};

// Discord signed proxy verification using the app's official Portal public key.
const snowflake=x=>typeof x==='string'&&/^\d{16,22}$/.test(x);
const base64=(v,n)=>{
 if(typeof v!=='string'||!v.length||v.length>n||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))return null;
 return Uint8Array.from(atob(v),c=>c.charCodeAt(0));
};
function configuredApp(env){
 const appId=env.DISCORD_APP_ID,pk=env.DISCORD_PROXY_PUBLIC_KEY_HEX;
 if(!snowflake(appId)||typeof pk!=='string'||!/^[a-f0-9]{64}$/i.test(pk))return null;
 return {appId,pk,origin:'https://'+appId+'.discordsays.com'};
}
async function verifiedUser(request,{appId,pk},now=Math.floor(Date.now()/1000)){
 try{
  const payload=base64(request.headers.get('X-Discord-Proxy-Payload'),4096);
  const signature=base64(request.headers.get('X-Signature-Ed25519'),88);
  if(!payload||signature?.length!==64)return null;
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(pk.match(/../g),s=>parseInt(s,16)),'Ed25519',false,['verify']);
  if(!await crypto.subtle.verify('Ed25519',key,signature,payload))return null;
  const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload));
  if(!p||p.application_id!==appId||!snowflake(p.user_id)||
   !Number.isSafeInteger(p.created_at)||String(p.created_at)!==request.headers.get('X-Signature-Timestamp')||
   !Number.isSafeInteger(p.expires_at)||p.created_at>now+60||p.expires_at<=now||
   p.expires_at<=p.created_at||p.expires_at-p.created_at>43200)return null;
  // Raw ID is only in memory until the rate bucket is derived; never produced as a public value.
  return p.user_id;
 }catch{return null;}
}
async function accountBucket(secret,appId,userId){
 if(typeof secret!=='string'||!/^[a-f0-9]{64}$/i.test(secret))throw Error('Limiter unavailable');
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),s=>parseInt(s,16)),
  {name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('glyphburn.discord.rate.v1:'+appId+':'+userId));
 return 'discord:v1:'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}

const API_PATHS=new Set(['/leaderboard','/runs','/scores']);
const PREFIXES=['/.proxy/rank-api','/rank-api'];
function sharedWorker(browserWorker){
 return {async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('Origin');
  const prefix=PREFIXES.find(x=>url.pathname.startsWith(x+'/'));
  const browserOrigin=env.GAME_ORIGIN||'https://tilhr.github.io';
  // Existing browser POST/OPTIONS and public mirror GET take the exact previous path and bindings.
  if(!prefix&&origin===browserOrigin)return browserWorker.fetch(request,env);
  const app=configuredApp(env);
  const fromDiscord=typeof origin==='string'&&origin===app?.origin;
  const hasProxyHeader=request.headers.has('X-Discord-Proxy-Payload');
  if(!prefix&&!fromDiscord&&!hasProxyHeader)return browserWorker.fetch(request,env);
  const error=(status,message)=>new Response(JSON.stringify({error:message})+'\n',{status,headers:{
   'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
  }});
  if(!app||env.DISCORD_RANK_ENABLED!=='on'||!env.SCORE_DB||!env.DISCORD_RANK_LIMIT?.limit)
   return error(503,'Discord ranking unavailable');
  if(!['GET','HEAD','POST','OPTIONS'].includes(request.method))return error(405,'Method not allowed');
  if((origin!==null&&!fromDiscord)||((request.method==='POST'||request.method==='OPTIONS')&&!fromDiscord))
   return error(403,'Origin not allowed');
  url.pathname=prefix?url.pathname.slice(prefix.length):url.pathname;
  if(!API_PATHS.has(url.pathname))return error(404,'Not found');
  const user=await verifiedUser(request,app);
  if(!user)return error(401,'Discord Activity verification required');
  let limiter=env.DISCORD_RANK_LIMIT;
  if(request.method==='POST'){
   let bucket;
   try{bucket=await accountBucket(env.DISCORD_RANK_HMAC_KEY_HEX,app.appId,user);}
   catch{return error(503,'Discord ranking unavailable');}
   // Keep the underlying edge-IP presence requirement; only Discord uses a separate binding and
   // fixed verified account bucket, rather than counting unrelated Discord proxy users together.
   limiter={limit:()=>env.DISCORD_RANK_LIMIT.limit({key:bucket})};
  }
  const headers=new Headers(request.headers);
  for(const name of ['X-Discord-Proxy-Payload','X-Signature-Ed25519','X-Signature-Timestamp'])headers.delete(name);
  try{return await browserWorker.fetch(new Request(new Request(url,request),{headers}),
   {GAME_ORIGIN:app.origin,SCORE_DB:env.SCORE_DB,RANK_LIMIT:limiter});}
  catch{return error(503,'Score service unavailable');}
 }};
}

export default sharedWorker(browserWorker);
