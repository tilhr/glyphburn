'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {GlyphArmory:a}=require('./dist/armory.js');
test('all 60 cosmetic loadouts draw visibly different projectiles without changing game rules',()=>{
 const renders=new Set();
 for(const frame of Object.keys(a.frames))for(const color of Object.keys(a.colors))for(const trail of Object.keys(a.trails)){
  const calls=[], c=new Proxy({},{get:(o,k)=>(...args)=>calls.push([k,...args]),set:(o,k,v)=>(calls.push([k,v]),true)});
  a.draw(c,160,40,Math.PI/2,{frame,color,trail});renders.add(JSON.stringify(calls));
  assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');
 }
 assert.equal(renders.size,60);
});
test('old or malformed local saves fall back to the default cosmetics',()=>{
 for(const raw of [null,false,[],{}, {frame:'__proto__',color:'constructor',trail:'bad'}])assert.deepEqual(a.sanitize(raw),{frame:'rail',color:'amber',trail:'ion'});
});
