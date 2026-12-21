'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {GlyphReticle:r}=require('./dist/reticle.js');
test('idle crosshair centers exactly at each aspect ratio',()=>{
 for(const [w,h] of [[1010,680],[280,620],[730,300]])assert.deepEqual(r.locate(w,h),{x:w/2,y:h/2,r:16,locked:false});
});
test('locked reticle follows the projected target at its current position and bounds its size',()=>{
 for(const point of [{x:62,y:201,size:9},{x:312,y:201,size:28},{x:220,y:116,size:999}]){
  const p=r.locate(530,425,point), calls=[], c=new Proxy({},{get:(_,k)=>(...args)=>calls.push([k,...args])});
  r.draw(c,530,425,point,'#ccddef');
  assert.deepEqual([p.x,p.y,p.locked],[point.x,point.y,true]);assert.ok(p.r>=13&&p.r<=35);
  assert.deepEqual(calls.find(x=>x[0]==='translate'),['translate',point.x,point.y]);
 }
 assert.equal(r.locate(530,425,{x:NaN,y:0}).locked,false);
});
