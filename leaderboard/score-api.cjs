// Local candidate, Node only. Do not point an Internet-facing listener at this file without review.
'use strict';
const {createServer}=require('node:http');
const {randomBytes}=require('node:crypto');
const {readFileSync,writeFileSync,renameSync}=require('node:fs');
const {join}=require('node:path');
const {GlyphReplay:R}=require('./replay.js');
const ttl=90*60_000,requestLimit=300_000,ticketLimit=512,listLimit=20;
const exact=(obj,fields)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===fields.length&&fields.every(f=>Object.hasOwn(obj,f));
const rank=(a,b)=>b.score-a.score||b.wave-a.wave||a.ticks-b.ticks||a.recordedAt-b.recordedAt||a.sequence-b.sequence;
const basics=['initials','mode','score','wave','ticks','recordedAt','sequence'], stats=['accuracy','interceptions','bestStreak'];
const validRow=x=>(exact(x,basics)||exact(x,[...basics,...stats]))&&stats.every(k=>x[k]==null||(Number.isSafeInteger(x[k])&&x[k]>=0&&(k!=='accuracy'||x[k]<=100)))&&/^[A-Z]{3}$/.test(x.initials)&&R.validMode(x.mode)&&['score','wave','ticks','recordedAt','sequence'].every(k=>Number.isSafeInteger(x[k])&&x[k]>0);
function openStore(file){
 let rows=[];
 try{
  const data=JSON.parse(readFileSync(file,'utf8'));
  if(data.version!==R.version||!Array.isArray(data.rows)||data.rows.length>R.modes.length*listLimit||!data.rows.every(validRow))throw new Error('Invalid leaderboard storage');
  rows=data.rows;
 }catch(e){if(e.code!=='ENOENT')throw e;}
 return {rows:()=>rows,commit(next){
  const staging=file+'.tmp';
  writeFileSync(staging,JSON.stringify({version:R.version,rows:next})+'\n',{mode:0o600});
  renameSync(staging,file);
  rows=next;
 }};
}
function body(req){
 return new Promise((resolve,reject)=>{
  const length=Number(req.headers['content-length']);
  let bytes=0, chunks=[],done=false;
  const stop=error=>{if(!done){done=true;chunks=[];reject(error);}};
  if(Number.isFinite(length)&&length>requestLimit)stop(Object.assign(new Error('Payload too large'),{status:413}));
  req.on('data',part=>{
   if(done)return;
   bytes+=part.length;
   if(bytes>requestLimit){stop(Object.assign(new Error('Payload too large'),{status:413}));return;}
   chunks.push(part);
  });
  req.on('error',()=>stop(new Error('Invalid request body')));
  req.on('end',()=>{
   if(done)return;
   try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}
   catch{stop(new Error('Invalid JSON request'));}
  });
 });
}
function makeServer({engine,file,origin,now=Date.now}){
 if(!engine||typeof engine.make!=='function'||typeof file!=='string')throw new Error('Missing engine or file');
 if(origin&&(new URL(origin).origin!==origin||!/^https?:\/\//.test(origin)))throw new Error('Expected one exact HTTP(S) origin');
 const store=openStore(file),tickets=new Map(),budget={window:0,count:0};
 let sequence=store.rows().reduce((n,x)=>Math.max(x.sequence,n),0);
 const server=createServer(async(req,res)=>{
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(origin&&req.headers.origin===origin)headers['Access-Control-Allow-Origin']=origin;
  const send=(code,data)=>{res.writeHead(code,headers);res.end(data===undefined?'':JSON.stringify(data)+'\n');};
  const time=now();
  try{
   if(req.headers.origin&&req.headers.origin!==origin)return send(403,{error:'Origin not allowed'});
   const path=new URL(req.url,'http://localhost');
   if(req.method==='OPTIONS'&&['/runs','/scores','/leaderboard'].includes(path.pathname)&&headers['Access-Control-Allow-Origin']){
    headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers']='Content-Type';
    return send(204);
   }
   if(req.method==='GET'&&path.pathname==='/leaderboard'){
    const mode=path.searchParams.get('mode')||'arcade';
    if(!R.validMode(mode))return send(400,{error:'Invalid mode'});
    return send(200,{version:R.version,mode,records:store.rows().filter(x=>x.mode===mode).sort(rank).map(({sequence,mode,...row})=>({accuracy:null,interceptions:null,bestStreak:null,...row}))});
   }
   if(req.method!=='POST'||!['/runs','/scores'].includes(path.pathname))return send(404,{error:'Not found'});
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415,{error:'Content-Type must be application/json'});
   if(time-budget.window>=60000){budget.window=time;budget.count=0;}
   if(++budget.count>150)return send(429,{error:'Too many requests; try later'});
   const data=await body(req);
   if(path.pathname==='/runs'){
    if(!exact(data,['version','mode'])||data.version!==R.version||!R.validMode(data.mode))return send(400,{error:'Invalid ranked season or difficulty'});
    for(const [key,val] of tickets)if(time>=val.expiresAt)tickets.delete(key);
    if(tickets.size>=ticketLimit)return send(429,{error:'Ranked runs are busy'});
    const ticket=randomBytes(24).toString('hex'),seed=randomBytes(4).readUInt32LE();
    tickets.set(ticket,{mode:data.mode,seed,issued:time,expiresAt:time+ttl});
    return send(201,{ticket,seed,mode:data.mode,version:R.version,expiresAt:time+ttl});
   }
   if(!exact(data,['ticket','initials','ticks','actions'])||typeof data.ticket!=='string'||!/^[a-f0-9]{48}$/.test(data.ticket)||typeof data.initials!=='string'||!/^[A-Z]{3}$/.test(data.initials))return send(400,{error:'Use exactly three A–Z initials'});
   const run=tickets.get(data.ticket);
   if(!run||time>=run.expiresAt){tickets.delete(data.ticket);return send(410,{error:'Ranked run expired or was already used'});}
   if(!Number.isSafeInteger(data.ticks)||data.ticks*1000/60>time-run.issued+750)return send(400,{error:'Invalid run clock'});
   // A malformed or impossible replay consumes its ticket to limit repeated replay work.
   tickets.delete(data.ticket);
   let actual;try{actual=R.replay(engine,run,data);}catch{return send(422,{error:'Replay could not be verified'});}
   const record={...actual,initials:data.initials,mode:run.mode,recordedAt:time,sequence:++sequence};
   const rows=store.rows(),leaders=rows.filter(x=>x.mode===run.mode).concat(record).sort(rank).slice(0,listLimit);
   const placement=leaders.indexOf(record)+1;
   if(placement)store.commit(rows.filter(x=>x.mode!==run.mode).concat(leaders));
   return send(201,{score:record.score,wave:record.wave,accuracy:record.accuracy,interceptions:record.interceptions,bestStreak:record.bestStreak,placement:placement||null});
  }catch(error){return send(error.status||500,{error:error.status===413?'Payload too large':error.message==='Invalid JSON request'||error.message==='Invalid request body'?'Invalid JSON request':'Unable to process request'});}
 });
 server.requestTimeout=10_000;
 server.headersTimeout=8_000;
 return server;
}
if(require.main===module){
 const file=process.env.GLYPH_SCORE_FILE;
 if(!file)throw new Error('Set GLYPH_SCORE_FILE to a private data file outside the web root.');
 const {Intercept:engine}=require(process.env.GLYPH_ENGINE||join(__dirname,'../glyphburn-cartridge-preview/dist/engine.js'));
 makeServer({engine,file,origin:process.env.GLYPH_GAME_ORIGIN}).listen(8788,'127.0.0.1',()=>console.log('Glyphburn score candidate listening on loopback :8788'));
}
module.exports={makeServer};
