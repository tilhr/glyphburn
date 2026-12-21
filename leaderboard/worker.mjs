// Bundle from a dedicated staging directory only. Exact season source beside this module:
//   cp <approved-build>/dist/engine.js ./engine.js
// Cloudflare D1 bindings: SCORE_DB; var GAME_ORIGIN (exact origin); no credential in source.
import E from './engine.js';
import Replay from './replay.js';
const R=Replay.GlyphReplay, engine=E.Intercept, ttl=5400000, limit=300000;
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
export default {async fetch(req,env){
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
