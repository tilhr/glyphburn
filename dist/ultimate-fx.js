(function(root){
'use strict';
const TAU=Math.PI*2, HORIZON=-Math.PI/2;
const clip=(n,d=0)=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):d;
const smooth=x=>{const n=clip(x);return n*n*(3-2*n);};
const tint=(color,a)=>color+Math.round(255*clip(a)).toString(16).padStart(2,'0');
const PRIMARY='#baa7ef', INK='#5a418e', TRACE='#ffd59c';
function stroke(ctx,x,y,r,start,stop,color,width){
 if(!(r>0)||stop<=start)return;
 ctx.beginPath();ctx.arc(x,y,r,start,stop);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function draw(ctx,width,height,state){
 if(!ctx||!state||!(width>0&&height>0)||!Number.isFinite(width+height))return;
 const t=clip(state.progress);
 if(t>=1)return;
 const x=width*clip(state.x,.5),y=height*clip(state.y,.72);
 const diagonal=Math.hypot(Math.max(x,width-x),Math.max(y,height-y));
 const size=Math.max(1.5,Math.min(width,height)/280);
 const accent=typeof state.color==='string'&&/^#[\da-f]{6}$/i.test(state.color)?state.color:PRIMARY;
 ctx.save();
 try{
  ctx.lineCap='round';
  if(state.reduced){
   const alpha=.49*(1-smooth((t-.65)/.35));
   const r=Math.max(13,Math.min(width,height)*.115);
   stroke(ctx,x,y,r,0,TAU,tint(accent,alpha),size);
   for(let i=0;i<8;i++)stroke(ctx,x,y,r+5*size,i*TAU/8+.14,(i+1)*TAU/8-.14,tint(TRACE,alpha*.62),size*.65);
   return;
  }
  const opacity=smooth(t/.075)*(1-smooth((t-.53)/.47));
  if(opacity<=0)return;
  const wave=1-(1-t)**1.38;
  const r=diagonal*(.035+wave*1.015);
  const fan=.46+Math.PI*.93*smooth(t/.70);
  const start=HORIZON-fan, end=HORIZON+fan;
  const backing=ctx.createRadialGradient(x,y,Math.max(0,r-23*size),x,y,r+8*size);
  backing.addColorStop(0,tint(INK,0));backing.addColorStop(.70,tint(INK,.40*opacity));backing.addColorStop(1,tint(INK,0));
  ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r+8*size,start,end);ctx.closePath();
  ctx.fillStyle=backing;ctx.fill();
  stroke(ctx,x,y,r,start,end,tint(INK,.69*opacity),size*6.0);
  stroke(ctx,x,y,r,start,end,tint(accent,.82*opacity),size*1.30);
  stroke(ctx,x,y,r-8*size,start+.028,end-.028,tint(accent,.37*opacity),size*.85);
  const echo=r-24*size;
  if(echo>0)stroke(ctx,x,y,echo,start+.07,end-.07,tint(INK,.5*opacity),size*2.4);
  const ticks=32;
  for(let i=0;i<ticks;i++){
   const a=start+(end-start)*(i+.5)/ticks;
   const tooth=i%4===0, yaw=(end-start)/ticks*(tooth?.36:.21);
   stroke(ctx,x,y,r+4.4*size,a-yaw,a+yaw,tint(tooth?TRACE:accent,opacity*(tooth?.87:.44)),size*(tooth?1.32:.71));
   if(tooth&&r>14*size){
    const u=r+7*size,v=r+10*size;
    ctx.beginPath();ctx.moveTo(x+u*Math.cos(a),y+u*Math.sin(a));ctx.lineTo(x+v*Math.cos(a),y+v*Math.sin(a));
    ctx.strokeStyle=tint(TRACE,.44*opacity);ctx.lineWidth=size*.68;ctx.stroke();
   }
  }
  const core=Math.max(size*5,Math.min(width,height)*(.029+t*.055));
  const coreAlpha=opacity*(1-smooth(t/.43));
  if(coreAlpha>0){
   stroke(ctx,x,y,core,0,TAU,tint(accent,coreAlpha*.72),size*1.34);
   stroke(ctx,x,y,core+size*5,0,TAU,tint(TRACE,coreAlpha*.54),size*.82);
  }
 }finally{ctx.restore();}
}
root.GlyphUltFx={draw};
})(typeof module==='object'?module.exports:window);
