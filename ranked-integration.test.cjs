const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {Intercept:E}=require('./dist/engine.js');
const {GlyphReplay:R}=require('./dist/replay.js');

test('ranked client makes no default network request and submits a replay the same ruleset verifies',async()=>{
 const calls=[];
 const window={GlyphReplay:R,fetch:async()=>{throw Error('unexpected default request');}};
 const clientFile=readFileSync(require.resolve('./dist/ranked-client.js'),'utf8');
 runInNewContext(clientFile,{window,location:{href:'http://localhost/game/'},URL,AbortController,setTimeout,clearTimeout});
 const response=data=>({ok:true,json:async()=>data});
 const seed=417,mode='arcade';
 const client=window.GlyphRanked.create(E,'http://localhost:8788',async(url,config)=>{
  const data=config.body&&JSON.parse(config.body);
  calls.push({path:url.pathname,data});
  assert.equal(config.credentials,'omit');
  if(url.pathname==='/runs')return response({version:R.version,mode,seed,ticket:'1'.repeat(48)});
  if(url.pathname==='/scores')return response(R.replay(E,{mode,seed},data));
  throw Error('unplanned request');
 });
 assert.equal(calls.length,0);
 const run=await client.begin(mode), word=run.state.targets[0].word;
 let turns=0;
 for(const c of word){run.action('key',c);run.advance(R.step);}
 run.state.state='pause';
 const time=run.state.time;run.advance(.05);assert.equal(run.state.time,time);
 run.state.state='run';
 while(run.state.state==='run'&&turns++<1500)run.advance(.05);
 assert.equal(run.state.state,'over');
 await assert.rejects(run.submit('<3!'));
 const receipt=await run.submit('ABC');
 assert.equal(receipt.score,run.state.score);
 assert.deepEqual(calls.map(c=>c.path),['/runs','/scores']);
 assert.ok(!Object.hasOwn(calls[1].data,'score'));
 await assert.rejects(run.submit('ABC'));
});

test('entry point orders ranked modules and keeps opt-in controls hidden without configuration',()=>{
 const html=readFileSync(require.resolve('./dist/index.html'),'utf8');
 assert.match(html,/<meta name="glyphburn-score-origin" content="[^"]*">/);
 assert.match(html,/<script src="replay\.js" defer><\/script><script src="ranked-client\.js" defer><\/script><script src="ranked-ui\.js(?:\?[^"]*)?" defer><\/script><script src="game\.js/);
 assert.match(html,/id="commandRankedControls" class="ranked-controls" hidden/);
 assert.match(html,/id="rankedReady" class="ranked-controls" hidden/);
});

test('recorded ranks can clear three waves, buy a dock upgrade, undock, then verify the final score',()=>{
 const seed=98,mode='arcade',s=R.start(E,mode,seed), actions=[];
 let ticks=0;
 const act=(op,value)=>{actions.push([ticks,op,value]);return R.apply(E,s,op,value);};
 while(s.wave<=3&&s.state==='run'&&ticks<12000){
  const contact=s.targets.find(c=>c.id===s.lock)||s.targets[0];
  if(contact&&ticks%5===0)act('key',contact.word[s.pos]);
  E.advance(s,R.step);ticks++;
 }
 assert.equal(s.state,'dock');
 assert.equal(s.wave,3);
 assert.equal(act('buy','stasis'),true);
 assert.equal(act('depart',null),true);
 assert.equal(s.state,'run');
 assert.equal(s.wave,4);
 while(s.state==='run'&&ticks<18000){E.advance(s,R.step);ticks++;}
 assert.equal(s.state,'over');
 const verified=R.replay(E,{mode,seed},{ticks,actions});
 assert.equal(verified.score,s.score);assert.equal(verified.wave,4);
});
