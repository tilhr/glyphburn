'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {GlyphFlightTools}=require('./dist/flight-tools.js');
test('contact mirror orders by closeness and reports actual lock, typing and armor without mutating gameplay',()=>{
 const targets=[{id:9,word:'forge',reserve:[],y:.19},{id:2,word:'hinge',reserve:['beam'],y:.89}];
 const saved=JSON.parse(JSON.stringify(targets));
 assert.deepEqual(GlyphFlightTools.contactRows(targets,2,3),[
  {id:2,word:'hinge',armor:1,locked:true,typed:3,proximity:'Near hull'},
  {id:9,word:'forge',armor:0,locked:false,typed:0,proximity:'Distant'}
 ]);
 assert.deepEqual(targets,saved);
 assert.deepEqual(GlyphFlightTools.contactRows([],null,0),[]);
});

const fsFocus=require('node:fs'),vmFocus=require('node:vm');
const gameFocus=fsFocus.readFileSync(require('node:path').join(__dirname,'dist/game.js'),'utf8');
const sliceFocus=(from,to)=>gameFocus.slice(gameFocus.indexOf('function '+from),gameFocus.indexOf('function '+to));
test('a paused inspection exposes just its own resume action; closing does not resume',()=>{
 const elements=new Map(), $=id=>{
  if(!elements.has(id))elements.set(id,{open:false,replaceChildren(){},firstChild:{},dataset:{},classList:{toggle(){}},querySelector(){return this;}});
  return elements.get(id);
 };
 const ctx={$,s:{state:'pause',mode:'arcade',time:0},inspection:'flightContacts',atBerth:()=>false,typingHandoff:true,keyboardHome:null,typeButton:$('typeMobile'),overlay:$('overlay'),field:$('field'),input:$('input'),berthPanel:$('panel'),storage:{get:()=>0},lineText(){},hud(){},document:{querySelectorAll:()=>[]},command:null,ranked:null,rankedClient:null,rankedReady:$('rankedReady'),rankedResult:$('rankedResult')};
 vmFocus.createContext(ctx);
 vmFocus.runInContext(sliceFocus('activeInspection','auditionShot'),ctx);
 for (const [id,own,other] of [['flightContacts','resumeContacts','resumeAtlas'],['flightAtlas','resumeAtlas','resumeContacts']]){
  ctx.inspection=id;$(id).open=true;ctx.panel();
  assert.equal($(own).hidden,false);assert.equal($(other).hidden,true);
  for(const el of ['overlay','pause','typeMobile'])assert.equal($(el).hidden,true);
  $(id).open=false;ctx.panel();
  assert.equal(ctx.s.state,'pause');assert.equal($('overlay').hidden,false);
  for(const el of ['resumeAtlas','resumeContacts'])assert.equal($(el).hidden,true);
 }
});
test('berth cycles keyboard focus without including hidden or disabled controls',()=>{
 let berth=true;
 const document={};
 const stop=(disabled=false,shown=true)=>({tabIndex:0,matches:()=>disabled,getClientRects:()=>shown?[1]:[],focus(){document.activeElement=this;}});
 const a=stop(),b=stop(),hidden=stop(false,false),disabled=stop(true),ctx={document,berthPanel:{querySelectorAll:()=>[a,hidden,disabled,b]},atBerth:()=>berth,getComputedStyle:()=>({visibility:'visible'})};
 vmFocus.createContext(ctx);
 vmFocus.runInContext(sliceFocus('trapBerthTab','holdFlight'),ctx);
 const tab=(active,shiftKey,expected,blocked=true)=>{
  document.activeElement=active;let prevent=false;
  ctx.trapBerthTab({key:'Tab',shiftKey,preventDefault(){prevent=true;}});
  assert.equal(document.activeElement,expected);assert.equal(prevent,blocked);
 };
 tab(b,false,a);tab(a,true,b);tab(null,false,a);tab(a,false,a,false);
 berth=false;tab(b,false,b,false);
});
