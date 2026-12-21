import {configuredApp,verifiedUser,accountBucket} from './proxy-auth.mjs';
const API_PATHS=new Set(['/leaderboard','/runs','/scores']);
const PREFIXES=['/.proxy/rank-api','/rank-api'];
export function sharedWorker(browserWorker){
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
