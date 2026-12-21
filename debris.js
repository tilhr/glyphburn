(function(root){
'use strict';
const TAU=6.283185307179586, GROUPS=30;
const inks={
 cartridge:['#8d818f','#392e49','#aa9ba2'],
 blackbox:['#7d8272','#2d352c','#939986'],
 silent:['#667f91','#223440','#91aeb9'],
 parallax:['#777996','#302e4b','#a49ab5']
};
function rand(n){
 n=Math.imul(n^(n>>>16),0x21f0aaad);
 n=Math.imul(n^(n>>>15),0x735a2d97);
 return ((n^(n>>>15))>>>0)/4294967296;
}
function make(zone,i){
 const seed=733*zone+83*i+671;
 const get=(j)=>rand(seed+j*1237);
 const theta=TAU*(i/11+get(1)*.085+zone*.043);
 return {vx:Math.cos(theta)*(.66+get(2)*.17),vy:Math.sin(theta)*(.76+get(3)*.22),
  drift:(get(4)-.5)*.08,duration:8.4+get(5)*9.2,offset:(i/11+get(6)*.08)%1,
  scale:.48+get(7)*.52,angle:TAU*get(8),spin:(get(9)-.5)*1.4,
  outline:Array.from({length:6+(i%3)},(_,j)=>.66+get(10+j)*.32)
 };
}
const fields=Array.from({length:GROUPS},(_,z)=>Array.from({length:11},(_,i)=>make(z,i)));
const clamp=n=>Math.max(0,Math.min(1,n));
function draw(c,w,h,wave,elapsed,themeId,reduced){
 if(!c||reduced||!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)return;
 const z=Number.isSafeInteger(wave)&&wave>0?(wave-1)%GROUPS:0;
 const t=Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;
 const p=Object.hasOwn(inks,themeId)?inks[themeId]:inks.parallax;
 const cx=w*(.5+(rand(762*z+818)-.5)*.17),cy=h*(.30+(rand(667*z+618)-.5)*.14);
 const screen=Math.min(w,h),limit=Math.min(15,Math.max(4,screen*.026));
 c.save();
 try{
  for(const a of fields[z]){
   const q=((t%a.duration)/a.duration+a.offset)%1;
   const depth=q*q*(.75+.32*q);
   const x=cx+(a.vx*depth+a.drift*depth*depth)*w,y=cy+a.vy*depth*h;
   if(x<-limit||y<-limit||x>w+limit||y>h+limit)continue;
   const r=(.55+limit*depth)*a.scale;
   const alpha=clamp((q-.04)/.24)*clamp((1-q)/.24)*(.11+depth*.24);
   if(alpha<.014)continue;
   const angle=a.angle+a.spin*q;
   c.globalAlpha=alpha;
   c.fillStyle=p[0];
   c.beginPath();
   const n=a.outline.length;
   for(let j=0;j<n;j++){
    const delta=angle+TAU*j/n, radius=r*a.outline[j];
    const bx=x+radius*Math.cos(delta),by=y+radius*.78*Math.sin(delta);
    if(j)c.lineTo(bx,by);else c.moveTo(bx,by);
   }
   c.closePath();c.fill();
   if(r>2.3){
    c.fillStyle=p[1];c.beginPath();c.moveTo(x+r*.63,y+r*.12);c.lineTo(x+r*.18,y+r*.53);c.lineTo(x-r*.32,y+r*.28);c.lineTo(x-r*.06,y-r*.12);c.closePath();c.fill();
   }
   if(r>4.9){
    c.strokeStyle=p[2];c.lineWidth=.65;c.beginPath();c.moveTo(x-r*.51,y-r*.18);c.lineTo(x-r*.25,y-r*.33);c.lineTo(x+r*.08,y-r*.29);c.stroke();
   }
  }
 }finally{c.restore();}
}
root.GlyphDebris={draw};
})(typeof module==='object'?module.exports:window);
