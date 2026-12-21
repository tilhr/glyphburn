(function(root){
'use strict';
const frames=Object.freeze({rail:'Rail rounds',plasma:'Plasma bolts',missile:'Micro-missiles',ion:'Ion lances'});
const sounds=Object.freeze({rail:'shotRail',plasma:'shotPlasma',missile:'shotMissile',ion:'shotIon'});
const colors=Object.freeze({amber:{name:'Amber',hex:'#ffbf83'},mint:{name:'Jade',hex:'#7cf6c8'},blue:{name:'Ice blue',hex:'#8ed8ff'},pink:{name:'Magenta',hex:'#ff9de9'},white:{name:'Starlight',hex:'#f2f3fb'}});
const trails=Object.freeze({ion:'Ion wake',spark:'Ember scatter',clean:'Clean muzzle'});
function sanitize(raw){
 const x=raw&&typeof raw==='object'?raw:{};
 return {frame:Object.hasOwn(frames,x.frame)?x.frame:'rail',color:Object.hasOwn(colors,x.color)?x.color:'amber',trail:Object.hasOwn(trails,x.trail)?x.trail:'ion'};
}
const path=(c,pts,fill)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();};
function draw(c,x,y,heading,loadout,heavy=false){
 const a=sanitize(loadout),t=colors[a.color].hex,k=heavy?1.32:1;
 c.save();c.translate(x,y);c.rotate(heading);c.scale(k,k);
 if(a.trail==='ion'){c.fillStyle=t+'46';c.fillRect(-21,-.9,13,1.8);c.fillStyle=t+'a2';c.fillRect(-13,-.55,7,1.1);}
 if(a.trail==='spark'){c.fillStyle=t+'80';c.fillRect(-15,2,3,1);c.fillRect(-19,-3,2,1);c.fillRect(-11,-2,3,1);}
 c.shadowColor=t;c.shadowBlur=7;
 if(a.frame==='plasma'){
  c.fillStyle=t+'a2';c.beginPath();c.ellipse(0,0,7,4,0,0,Math.PI*2);c.fill();
  c.fillStyle=t;c.beginPath();c.ellipse(2,0,4.5,2.5,0,0,Math.PI*2);c.fill();
 }else if(a.frame==='missile'){
  path(c,[[-8,-3],[-5,-1.7],[5,-1.7],[9,0],[5,1.7],[-5,1.7],[-8,3]],t);
  c.shadowBlur=0;c.fillStyle='#39445e';c.fillRect(-2,-1.7,2,3.4);
 }else if(a.frame==='ion'){
  path(c,[[-8,0],[0,-2.8],[11,0],[0,2.8]],t);c.shadowBlur=0;c.fillStyle='#fff9f1';c.fillRect(-1,-.55,6,1.1);
 }else{
  path(c,[[-6,-1.6],[4,-2.25],[7,0],[4,2.25],[-6,1.6]],t);c.shadowBlur=0;c.fillStyle='#fff4df';c.fillRect(-1,-.75,4,1.5);
 }
 c.restore();
}
root.GlyphArmory={frames,sounds,colors,trails,sanitize,draw};
})(typeof module==='object'?module.exports:window);
