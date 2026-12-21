const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {once}=require('node:events');
const {GlyphReplay:R}=require('./replay.js');
const {Intercept:E}=require('./engine.js');
const {makeServer}=require('./score-api.cjs');
function sample(seed,mode){
 const state=R.start(E,mode,seed),actions=[];
 const word=state.targets[0].word;
 let ticks=0;
 while(state.state==='run'&&ticks<5000){
  if(ticks%8===0&&ticks/8<word.length){
   const letter=word[ticks/8];
   R.apply(E,state,'key',letter);
   actions.push([ticks,'key',letter]);
  }
  E.advance(state,R.step);ticks++;
 }
 assert.equal(state.state,'over');
 return {ticks,actions,score:state.score};
}
test('seeded completed game score is independently recomputed; truncated or invalid replay rejected',()=>{
 const mode='arcade',seed=42;
 const sampleRun=sample(seed,mode);
 assert.deepEqual(R.replay(E,{mode,seed},sampleRun),
  {score:sampleRun.score,wave:1,ticks:sampleRun.ticks,accuracy:100,interceptions:1,bestStreak:1});
 const first=R.start(E,mode,seed).targets[0].word;
 const wrong=first[0]==='z'?'y':'z';
 const withMiss=R.replay(E,{mode,seed},{...sampleRun,actions:[[0,'key',wrong],...sampleRun.actions]});
 assert.equal(withMiss.accuracy,Math.round(first.length/(first.length+1)*100));
 assert.throws(()=>R.replay(E,{mode,seed},{...sampleRun,ticks:sampleRun.ticks-1}));
 assert.throws(()=>R.replay(E,{mode,seed},{...sampleRun,ticks:sampleRun.ticks+1}));
 assert.throws(()=>R.replay(E,{mode,seed},{...sampleRun,actions:[[0,'buy','stasis']]}));
 assert.throws(()=>R.replay(E,{mode,seed},{...sampleRun,actions:Array(5).fill([0,'key','a'])}));
});
test('HTTP runs, completed score, duplicate, forged score, leaderboard and disk persistence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'glyphboard-test-')),file=join(dir,'board.json'), origin='https://game.example';
 let now=1730000000000;
 async function open(){
  const server=makeServer({engine:E,file,origin,now:()=>now});
  server.listen(0,'127.0.0.1');await once(server,'listening');return server;
 }
 let server=await open();
 async function req(path,obj,from=origin){
  return fetch(`http://127.0.0.1:${server.address().port}`+path,obj?{
   method:'POST',body:JSON.stringify(obj),headers:{Origin:from,'Content-Type':'application/json'}
  }:{});
 }
 try{
  const choice={mode:'arcade',version:R.version};
  assert.equal((await req('/runs',choice,'https://bad.example')).status,403);
  const ticketResponse=await req('/runs',choice);
  assert.equal(ticketResponse.status,201);
  const run=await ticketResponse.json();
  const replay=sample(run.seed,run.mode);
  const {score,...log}=replay;
  const body={ticket:run.ticket,initials:'ABC',...log};
  assert.equal((await req('/scores',body)).status,400); // impossible elapsed clock
  now+=log.ticks*1000/60+20;
  now=Math.round(now);
  assert.equal((await req('/scores',{...body,score:999999})).status,400);
  assert.equal((await req('/scores',{...body,initials:'<X>'})).status,400);
  const accepted=await req('/scores',body);
  assert.equal(accepted.status,201);
  assert.deepEqual(await accepted.json(),{score,wave:1,accuracy:100,interceptions:1,bestStreak:1,placement:1});
  assert.equal((await req('/scores',body)).status,410);
  server.close();await once(server,'close');server=await open();
  const response=await req('/leaderboard?mode=arcade');
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{version:R.version,mode:'arcade',records:[{initials:'ABC',score,wave:1,ticks:log.ticks,recordedAt:now,accuracy:100,interceptions:1,bestStreak:1}]});
  const cadet=await req('/leaderboard?mode=cadet');
  assert.equal((await cadet.json()).records.length,0);
 }finally{server.close();await once(server,'close');rmSync(dir,{recursive:true,force:true});}
});
test('Worker D1 SQL contract: atomic ticket consumption, mode partition and public listing against SQLite',async()=>{
 const {DatabaseSync}=require('node:sqlite');
 const {readFileSync,copyFileSync,writeFileSync}=require('node:fs');
 const {pathToFileURL}=require('node:url');
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(join(__dirname,'schema.sql'),'utf8'));
 function statement(sql,args=[]){
  const stmt=db.prepare(sql);
  return {bind(...values){return statement(sql,values);},async first(){return stmt.get(...args)||null;},
   async run(){const op=stmt.run(...args);return {meta:{changes:op.changes,last_row_id:op.lastInsertRowid}};},
   async all(){return {results:stmt.all(...args)};},async dispatch(){return /^SELECT\b/i.test(sql)?this.all():this.run();}};
 }
 const SCORE_DB={prepare:statement,async batch(statements){
  db.exec('BEGIN');try{
   const results=[];for(const stmt of statements)results.push(await stmt.dispatch());
   db.exec('COMMIT');return results;
  }catch(e){db.exec('ROLLBACK');throw e;}
 }};
 const dir=mkdtempSync(join(tmpdir(),'glyphworker-test-'));
 try{
  writeFileSync(join(dir,'package.json'),'{"type":"commonjs"}');
  for(const name of ['replay.js','worker.mjs'])copyFileSync(join(__dirname,name),join(dir,name));
  copyFileSync(join(__dirname,'./engine.js'),join(dir,'engine.js'));
  const worker=(await import(pathToFileURL(join(dir,'worker.mjs')))).default;
  let allow=true;const env={SCORE_DB,GAME_ORIGIN:'https://game.example',RANK_LIMIT:{async limit(){return {success:allow};}}};
  const call=(path,data,origin=env.GAME_ORIGIN)=>worker.fetch(new Request('https://records.example'+path,data?{
   method:'POST',body:JSON.stringify(data),headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.4'}
  }:{}),env);
  const mode='ace',version=R.version;
  assert.equal((await call('/runs',{mode,version},'https://other.example')).status,403);
  allow=false;assert.equal((await call('/runs',{mode,version})).status,429);allow=true;
  const kickoff=await call('/runs',{mode,version});
  assert.equal(kickoff.status,201);
  const t=await kickoff.json();
  const {score,...run}=sample(t.seed,mode);
  db.prepare('UPDATE runs SET issued = issued - 180000').run();
  const queued=await call('/scores',{...run,ticket:t.ticket,initials:'XYZ'});
  assert.equal(queued.status,201);
  assert.deepEqual(await queued.json(),{score,wave:1,accuracy:100,interceptions:1,bestStreak:1,placement:1});
  assert.equal((await call('/scores',{...run,ticket:t.ticket,initials:'XYZ'})).status,410);
  const records=(await (await call('/leaderboard?mode=ace')).json()).records;
  assert.equal(records[0].score,score);
  assert.equal(records[0].initials,'XYZ');
  assert.equal(records[0].accuracy,100);
  assert.equal(records[0].interceptions,1);
  assert.equal(records[0].bestStreak,1);
  assert.equal((await (await call('/leaderboard?mode=arcade')).json()).records.length,0);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});


test('additive migration preserves the exact historical score, dates, rank and unknown stats',()=>{
 const {DatabaseSync}=require('node:sqlite');
 const {readFileSync}=require('node:fs');
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(`CREATE TABLE scores (id INTEGER PRIMARY KEY, initials TEXT NOT NULL, mode TEXT NOT NULL, score INTEGER NOT NULL,
  wave INTEGER NOT NULL, ticks INTEGER NOT NULL, recorded_at INTEGER NOT NULL);
  INSERT INTO scores VALUES (11,'LEG','arcade',305,2,4201,1730000000000);
  CREATE INDEX score_order ON scores(mode,score DESC,wave DESC,ticks,recorded_at,id);`);
  db.exec(readFileSync(join(__dirname,'migrate-ranked-stats.sql'),'utf8'));
  assert.deepEqual({...db.prepare('SELECT * FROM scores').get()},{
   id:11,initials:'LEG',mode:'arcade',score:305,wave:2,ticks:4201,recorded_at:1730000000000,
   accuracy:null,interceptions:null,best_streak:null
  });
  assert.throws(()=>db.exec('UPDATE scores SET accuracy=101 WHERE id=11'));
  assert.throws(()=>db.exec('UPDATE scores SET interceptions=-1 WHERE id=11'));
 }finally{db.close();}
});

test('deployed bundle is byte-for-byte produced from Worker source and scope unchanged',async()=>{
 const {readFileSync}=require('node:fs');
 const {bundle}=await import('./build-worker.mjs');
 assert.equal(bundle(),readFileSync(join(__dirname,'worker.bundle.mjs'),'utf8'));
 assert.equal(readFileSync(join(__dirname,'replay.js'),'utf8'),readFileSync(join(__dirname,'../dist/replay.js'),'utf8'));
});
