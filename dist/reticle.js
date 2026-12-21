(function(root){
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function locate(w,h,point=null){
 const valid=point&&Number.isFinite(point.x)&&Number.isFinite(point.y);
 if(!valid)return {x:w/2,y:h/2,r:16,locked:false};
 return {x:point.x,y:point.y,r:clamp((Number.isFinite(point.size)?point.size:10)*1.18+5,13,35),locked:true};
}
function draw(c,w,h,point,accent){
 const {x,y,r,locked}=locate(w,h,point);
 c.save();c.translate(x,y);
 c.lineWidth=locked?1.5:1;c.strokeStyle=accent;
 c.globalAlpha=locked?.90:.36;
 c.beginPath();
 if(locked){
  for(let q=0;q<4;q++){
   const a=q*Math.PI/2+.30;c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.arc(0,0,r,a,a+Math.PI/2-.60);
  }
 }else c.arc(0,0,r,0,Math.PI*2);
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
  c.moveTo(dx*(r-5),dy*(r-5));c.lineTo(dx*(r+4),dy*(r+4));
 }
 c.stroke();c.restore();
}
root.GlyphReticle={locate,draw};
})(typeof module==='object'?module.exports:window);
