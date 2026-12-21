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
 assert.match(html,/<script src="replay\.js(?:\?[^"]*)?" defer><\/script><script src="ranked-client\.js(?:\?[^"]*)?" defer><\/script><script src="ranked-ui\.js(?:\?[^"]*)?" defer><\/script><script src="game\.js/);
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

test('ranked clock stays consistent across normal and low frame rates; long stalls become local only',async()=>{
 const window={GlyphReplay:R,fetch:async()=>{throw Error('unexpected network call')}};
 runInNewContext(readFileSync(require.resolve('./dist/ranked-client.js'),'utf8'),{window,location:{href:'http://localhost/'},URL,AbortController,setTimeout,clearTimeout});
 let posts=0;const mode='arcade';
 const client=window.GlyphRanked.create(E,'http://localhost',async url=>{
  if(url.pathname!=='/runs'){posts++;throw Error('unexpected score post');}
  return {ok:true,json:async()=>({mode,version:R.version,seed:417,ticket:'1'.repeat(48)})};
 });
 const smooth=await client.begin(mode),low=await client.begin(mode),stalled=await client.begin(mode);
 for(let i=0;i<120;i++)smooth.advance(R.step);
 for(let i=0;i<20;i++)low.advance(.1);
 assert.equal(low.state.time,smooth.state.time);
 assert.equal(low.timingInterrupted,false);
 stalled.state.state='pause';stalled.advance(15);
 assert.equal(stalled.timingInterrupted,false);
 stalled.state.state='run';stalled.advance(1);
 assert.equal(stalled.timingInterrupted,true);
 assert.equal(stalled.state.state,'run');
 stalled.state.state='over';
 await assert.rejects(stalled.submit('ABC'),/local only/);
 assert.equal(posts,0);
});

test('world records show difficulty and suppress a response after the view is cleared',async()=>{
 const window={};
 const element=tag=>({tag,textContent:'',children:[],setAttribute(){},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},contains(x){return this.children.includes(x)}});
 runInNewContext(readFileSync(require.resolve('./dist/ranked-ui.js'),'utf8'),{window,document:{createElement:element}});
 const board=element('div');let resolve;
 const old=window.GlyphRankedUI.display(board,{leaderboard:()=>new Promise(r=>resolve=r)},'arcade');
 assert.match(board.children[0].textContent,/Arcade/);
 window.GlyphRankedUI.clear(board);
 const fresh=window.GlyphRankedUI.display(board,{leaderboard:async()=>({mode:'cadet',records:[]})},'cadet');
 resolve({mode:'arcade',records:[{initials:'OLD',score:5,wave:1}]});
 await Promise.all([old,fresh]);
 assert.match(board.children[0].textContent,/Cadet/);
 assert.match(board.children[1].textContent,/No published records/);
 await window.GlyphRankedUI.display(board,{leaderboard:async()=>({mode:'ace',records:[]})},'cadet');
 assert.match(board.children[1].textContent,/unavailable/);
});

test('record rows name the difficulty, show verified stats and mark legacy fields as unknown',async()=>{
 const {runInNewContext}=require('node:vm');
 const node=tag=>({tag,attrs:{},textContent:'',children:[],setAttribute(k,v){this.attrs[k]=v;},
  append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
  contains(item){return this.children.includes(item);}});
 const window={};
 runInNewContext(readFileSync(require.resolve('./dist/ranked-ui.js'),'utf8'),{window,document:{createElement:node}});
 const board=node('div');
 await window.GlyphRankedUI.display(board,{leaderboard:async()=>({mode:'arcade',records:[
  {initials:'ABC',score:410,wave:2,accuracy:91,interceptions:7,bestStreak:3},
  {initials:'OLD',score:300,wave:2}
 ]})},'arcade');
 const text=n=>[n.textContent,...n.children.flatMap(text)];
 assert.match(text(board).filter(Boolean).join(' '),/World records · Arcade.*#1 ABC Points 410 Wave 2 Accuracy 91% Intercepted 7 Best streak 3/);
 assert.match(text(board).filter(Boolean).join(' '),/#2 OLD Points 300 Wave 2 Accuracy — Intercepted — Best streak —/);
});

test('mobile notice button is labeled Acknowledge and has an explicit tap target and margin',()=>{
 const html=readFileSync(require.resolve('./dist/index.html'),'utf8');
 const css=readFileSync(require.resolve('./dist/style.css'),'utf8');
 assert.match(html,/id="mobileContinue" autofocus>Acknowledge<\/button>/);
 assert.match(css,/#mobileNotice #mobileContinue\s*\{[^}]*margin-block-start:1\.15rem;[^}]*min-height:44px/);
});
