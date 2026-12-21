// Discord signed proxy verification using the app's official Portal public key.
const snowflake=x=>typeof x==='string'&&/^\d{16,22}$/.test(x);
const base64=(v,n)=>{
 if(typeof v!=='string'||!v.length||v.length>n||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))return null;
 return Uint8Array.from(atob(v),c=>c.charCodeAt(0));
};
export function configuredApp(env){
 const appId=env.DISCORD_APP_ID,pk=env.DISCORD_PROXY_PUBLIC_KEY_HEX;
 if(!snowflake(appId)||typeof pk!=='string'||!/^[a-f0-9]{64}$/i.test(pk))return null;
 return {appId,pk,origin:'https://'+appId+'.discordsays.com'};
}
export async function verifiedUser(request,{appId,pk},now=Math.floor(Date.now()/1000)){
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
export async function accountBucket(secret,appId,userId){
 if(typeof secret!=='string'||!/^[a-f0-9]{64}$/i.test(secret))throw Error('Limiter unavailable');
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),s=>parseInt(s,16)),
  {name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('glyphburn.discord.rate.v1:'+appId+':'+userId));
 return 'discord:v1:'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
