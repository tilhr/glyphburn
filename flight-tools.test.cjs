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
