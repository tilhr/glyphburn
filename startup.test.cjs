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
