const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('./dist/command.js').GlyphCommand;
function node(){
 return {textContent:'',open:false,hidden:false,value:'',listeners:{},dataset:{},options:[],attrs:{},focused:false,
  addEventListener(name,fn){this.listeners[name]=fn},setAttribute(k,v){this.attrs[k]=v},append(x){this.options.push(x)},
  showModal(){this.open=true},close(){this.open=false},focus(){this.focused=true},click(){this.listeners.click?.()}};
}
test('command menu pages the briefing and lets the player skip without launching',()=>{
 const map=new Map(), get=id=>{if(!map.has(id))map.set(id,node());return map.get(id);};
 const modes=['cadet','arcade','ace'].map(mode=>Object.assign(node(),{dataset:{briefMode:mode}}));
 get('commandDeck').querySelectorAll=()=>modes;
 let launches=0, hangars=0, difficulty;
 const ui=create({doc:{getElementById:get,createElement:node},reduced:{matches:true},themeChoices:[['cartridge','Cartridge 87']],
  onLaunch(){launches++;},onHangar(){hangars++;},onMode(m){difficulty=m;}});
 ui.show({mode:'arcade',theme:'cartridge',sound:false,music:false});
 assert.equal(get('commandDeck').open,true);assert.equal(get('guideTitle').textContent,'Acquire a target');
 assert.match(get('guideText').textContent,/Type the first letter/);assert.equal(get('guideBack').disabled,true);
 get('guideNext').click();assert.equal(get('guideTitle').textContent,'Weapons and helm');
 get('guideNext').click();assert.equal(get('guideTitle').textContent,'Resupply and refit');
 get('guideBack').click();assert.equal(get('guideTitle').textContent,'Weapons and helm');
 get('guideSkip').click();assert.equal(launches,0);assert.equal(get('guideIndex').textContent,'COMPLETE');
 assert.equal(get('commandLaunch').focused,true);
 modes[2].click();assert.equal(difficulty,'ace');
 get('commandLaunch').click();get('commandHangar').click();assert.equal(launches,1);assert.equal(hangars,1);
 ui.hide();assert.equal(get('commandDeck').open,false);
});
test('startup has both a readiness signal and a nonblocking escape path',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8');
 const boot=fs.readFileSync(path.join(__dirname,'dist/boot.js'),'utf8');
 const game=fs.readFileSync(path.join(__dirname,'dist/game.js'),'utf8');
 for(const id of ['bootScreen','bootProgress','bootSkip','commandDeck','guideNext','guideSkip'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(boot,/DEADLINE=1850/);assert.match(boot,/complete\('timeout'\)/);
 assert.match(game,/GlyphBoot\?\.ready\(\)/);assert.match(game,/addEventListener\('glyphburn:boot-done'/);
});
const testFs=require('node:fs'),testVm=require('node:vm'),testPath=require('node:path');
const mobileGame=testFs.readFileSync(testPath.join(__dirname,'dist/game.js'),'utf8');
const mobileSlice=(from,to)=>mobileGame.slice(mobileGame.indexOf(from),mobileGame.indexOf(to));
test('the PC notice precedes the ready menu only on mobile and can be acknowledged once per load',()=>{
 const mobileNotice=node(),control=node();let shows=0,noticeShows=0;
 mobileNotice.showModal=()=>{noticeShows++;mobileNotice.open=true;};
 const ctx={mobileNotice,$:()=>control,booted:false,mobileBriefAccepted:false,commandState:()=>({}),command:{show(){shows++;}},panel(){ctx.showReady();}};
 testVm.createContext(ctx);
 testVm.runInContext(mobileSlice("$('mobileContinue').addEventListener","function isHandheld"),ctx);
 ctx.showReady();assert.equal(noticeShows,0);assert.equal(shows,0);
 ctx.booted=true;ctx.showReady();ctx.showReady();assert.equal(noticeShows,1);assert.equal(shows,0);
 control.click();assert.equal(mobileNotice.open,false);assert.equal(shows,1);
 ctx.showReady();assert.equal(noticeShows,1);
});
test('handheld detection includes iPhone, Android and desktop-mode iPad, but not a fine-pointer laptop',()=>{
 const ctx={};testVm.createContext(ctx);
 testVm.runInContext(mobileSlice('function isHandheld','function cockpitRect'),ctx);
 const never=()=>false;
 assert.equal(ctx.isHandheld({userAgent:'iPhone'},never),true);
 assert.equal(ctx.isHandheld({userAgentData:{mobile:true}},never),true);
 assert.equal(ctx.isHandheld({platform:'MacIntel',maxTouchPoints:5},never),true);
 assert.equal(ctx.isHandheld({platform:'Win32',maxTouchPoints:10},never),false);
 assert.equal(ctx.isHandheld({},()=>true),true);
});
test('the mobile cockpit follows keyboard resize and visual viewport offset, then unpins on dismissal',()=>{
 const vars=new Map(),attrs=new Set(), viewport={width:390,height:774,offsetLeft:0,offsetTop:0};
 const field={offsetHeight:520,style:{setProperty:(k,v)=>vars.set(k,v)},setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k),toggleAttribute:(k,v)=>v?attrs.add(k):attrs.delete(k)};
 const ctx={field,flightStage:{style:{}},typeButton:{firstChild:{}},input:{blur(){ctx.unpinMobileCockpit();}},window:{visualViewport:viewport,innerWidth:390,innerHeight:774},keyboardHome:null,keyboardShrank:false,typingHandoff:false};
 testVm.createContext(ctx);
 testVm.runInContext(mobileSlice('function cockpitRect','window.visualViewport?.addEventListener'),ctx);
 ctx.pinMobileCockpit();
 assert.equal(attrs.has('data-mobile-typing'),true);assert.equal(ctx.flightStage.style.minHeight,'520px');
 Object.assign(viewport,{height:338,offsetTop:61,offsetLeft:4});ctx.fitMobileCockpit();
 assert.deepEqual([...vars.values()],['61px','4px','390px','338px']);
 viewport.height=204;ctx.fitMobileCockpit();assert.equal(attrs.has('data-keyboard-tight'),true);
 viewport.height=772;ctx.fitMobileCockpit();
 assert.equal(attrs.has('data-mobile-typing'),false);assert.equal(ctx.flightStage.style.minHeight,'');assert.equal(ctx.typeButton.firstChild.textContent,'Type ');
 ctx.window.visualViewport=undefined;ctx.pinMobileCockpit();
 assert.equal(vars.get('--typing-height'),'774px');
});
