(function(root){
'use strict';
const PALETTES={
 cartridge:{ceiling:'#151021',far:'#3e2d45',metal:'#3d3653',edge:'#a49289',lamp:'#fbc47f',run:'#75efc1',glass:'#1c1631',shadow:'#0e0b18'},
 parallax:{ceiling:'#141027',far:'#30263f',metal:'#352f4c',edge:'#8976af',lamp:'#c6a9ed',run:'#8cd7cd',glass:'#0b1329',shadow:'#080b16'},
 blackbox:{ceiling:'#0d1313',far:'#252a20',metal:'#34362b',edge:'#928766',lamp:'#f2bc72',run:'#9bd3a0',glass:'#111e20',shadow:'#070e0e'},
 silent:{ceiling:'#0a1821',far:'#193544',metal:'#233f4c',edge:'#5c8998',lamp:'#93cfe4',run:'#8fdebf',glass:'#091a26',shadow:'#07121b'}
};
const SERVICES={refit:'#a7efba',repair:'#ffcb80',shield:'#81e5fb',stasis:'#c9b5ff'};
const TAU=Math.PI*2, cap=x=>Math.min(1,Math.max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{const a=cap(t);return a*a*(3-2*a);};
function path(c,points,fill,edge,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 if(fill){c.closePath();c.fillStyle=fill;c.fill();}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function lamp(c,x,y,r,color){
 c.fillStyle=color+'28';c.beginPath();c.arc(x,y,r*2.35,0,TAU);c.fill();
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function shuttle(c,x,y,s,p){
 c.save();c.translate(x,y);c.scale(s,s);
 path(c,[[-1.19,.30],[-.68,-.06],[-.39,-.54],[.39,-.54],[.68,-.06],[1.19,.30],[.89,.46],[-.89,.46]],p.metal,p.edge,.038);
 path(c,[[-.42,-.2],[-.29,-.47],[.29,-.47],[.42,-.2]],p.glass,p.lamp,.022);
 path(c,[[-.85,.27],[-.49,.16],[-.43,.39],[-.84,.39]],p.far,p.edge,.018);
 path(c,[[.85,.27],[.49,.16],[.43,.39],[.84,.39]],p.far,p.edge,.018);
 lamp(c,-.82,.33,.037,p.run);lamp(c,.82,.33,.037,p.run);
 c.restore();
}
// Three service stations are built into the berth: a left floor pedestal,
// a right field gantry and a ceiling trolley. Coordinates are in hull units.
function serviceArms(c,state,x,y,s,w,h,reduced,p){
 const id=state&&Object.hasOwn(SERVICES,state.id)?state.id:null;
 const t=id?(reduced?.53:cap(Number(state.progress)||0)):0;
 const advance=ease(t/.28)*(1-ease((t-.72)/.28));
 const work=cap((t-.28)/.44), engaged=!!id&&t>=.28&&t<=.72;
 const px=Math.max(1,Math.min(w,h)/360)/s;
 const dark='#11131e',steel='#6a7080',shine='#c3c4bb';
 const rgb={repair:SERVICES.repair,shield:SERVICES.shield,stasis:SERVICES.stasis};
 const k=type=>id===type||(id==='refit'&&type==='repair')?advance:0;
 const active=type=>engaged&&(id===type||(id==='refit'&&type==='repair'));
 c.save();c.translate(x,y);c.scale(s,s);
 function rod(a,b,color,gauge=.15){
  path(c,[a,b],null,dark,gauge+.055);
  path(c,[a,b],null,steel,gauge);
  path(c,[a,b],null,shine+'99',gauge*.30);
  const h=[mix(a[0],b[0],.7),mix(a[1],b[1],.7)];
  path(c,[h,b],null,color+'bc',gauge*.28);
 }
 function pivot([x,y],color,r=.103){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=dark;c.fill();c.lineWidth=r*.24;c.strokeStyle=steel;c.stroke();
  lamp(c,x,y,r*.28,color);
 }
 function station(type,a,side){
  const color=rgb[type];
  c.save();c.translate(a[0],a[1]);c.scale(side,1);
  path(c,[[-.28,.15],[-.29,-.11],[-.17,-.23],[.1,-.23],[.22,-.10],[.22,.15]],dark,steel,.037);
  path(c,[[-.32,.15],[.30,.15],[.36,.28],[-.35,.28]],p.metal,steel,.036);
  for(let i=0;i<4;i++)path(c,[[-.24+i*.13,.24],[-.18+i*.13,.17]],null,p.lamp+'c0',.033);
  lamp(c,-.16,-.075,.034,color);
  c.restore();
 }
 const gap=Math.min(w*.422/s,3.12),left=[-gap,.59],right=[gap,.59];
 station('repair',left,1);station('shield',right,-1);
 // Overhead cable track physically anchors the stasis trolley.
 const ceiling=Math.max(-y/s+.24,-2.7);
 path(c,[[-.95,ceiling-.14],[.95,ceiling-.14],[.95,ceiling+.03],[-.95,ceiling+.03]],dark,steel,.031);
 for(const u of [-.77,-.48,.48,.77])path(c,[[u,ceiling-.11],[u+.09,ceiling]],null,p.lamp+'ab',.043);
 // Repair weld carriage. The wrist sweeps a visible seam, then backs away before folding.
 const re=k('repair'), ry=active('repair')?mix(.29,-.33,reduced?.48:work):t>.72?-.33:.29;
 const elbow=[mix(left[0]+.19,-1.5,re),mix(.28,-.9,re)],
       wrist=[mix(left[0]+.47,-.78,re),mix(.22,ry-.08,re)],
       tip=[mix(left[0]+.57,-.5,re),mix(.39,ry,re)];
 rod(left,elbow,rgb.repair,.19);rod(elbow,wrist,rgb.repair,.129);
 pivot(left,rgb.repair);pivot(elbow,rgb.repair);
 let angle=Math.atan2(tip[1]-wrist[1],tip[0]-wrist[0]);
 c.save();c.translate(...wrist);c.rotate(angle);
 path(c,[[-.09,-.11],[.10,-.095],[.20,-.055],[.20,.055],[.10,.095],[-.09,.11]],steel,dark,.042);
 path(c,[[.18,0],[.275,0]],null,rgb.repair,.040);c.restore();
 if(active('repair')){
  const phase=reduced?.48:work;
  path(c,[[-.5,.29],[-.5,ry]],null,'#fbac5eb9',.038);
  lamp(c,...tip,.058,'#ffedc0');
  for(let i=0;i<(reduced?4:9);i++){
   const cycle=reduced?.55:((phase*11+i*.137)%1), tilt=i*.53+1.10;
   const tx=tip[0]+Math.cos(tilt)*cycle*.65, ty=tip[1]-Math.sin(tilt)*cycle*.46+cycle*cycle*.15;
   path(c,[[mix(tip[0],tx,.82),mix(tip[1],ty,.82)],[tx,ty]],null,i%2?'#ffd382':'#fff3cc',.017+px*.55);
  }
 }
 // Heavy parallelogram carries two opposing blue emitter heads as a single calibrated tool.
 const sh=k('shield'), arm=[mix(right[0]-.20,1.88,sh),mix(.29,-.74,sh)],
       emitter=[mix(right[0]-.50,1.21,sh),mix(.23,-.05,sh)];
 rod(right,arm,rgb.shield,.22);rod([right[0],right[1]-.21],[arm[0]+.16,arm[1]-.13],rgb.shield,.082);
 rod(arm,emitter,rgb.shield,.16);pivot(right,rgb.shield);pivot(arm,rgb.shield);
 const split=mix(.15,.34,sh);
 path(c,[[emitter[0]+.07,emitter[1]-split],[emitter[0]+.16,emitter[1]-split],[emitter[0]+.16,emitter[1]+split],[emitter[0]+.07,emitter[1]+split]],steel,dark,.034);
 for(const d of [-1,1]){
  const ey=emitter[1]+d*split;
  path(c,[[emitter[0]+.12,ey-.075],[emitter[0]-.070,ey-.075],[emitter[0]-.18,ey],[emitter[0]-.07,ey+.075],[emitter[0]+.12,ey+.075]],dark,rgb.shield,.027);
  if(active('shield'))lamp(c,emitter[0]-.19,ey,.046,rgb.shield);
 }
 if(active('shield')){
  for(let j=0;j<3;j++){
   const q=reduced?j*.25:(work*2+j/3)%1;
   c.beginPath();c.ellipse(0,-.05,1.10+.34*q,.51+.23*q,0,0,TAU);
   c.strokeStyle=rgb.shield+['be','86','59'][j];c.lineWidth=.016+(.02*(1-q));c.stroke();
  }
  c.beginPath(); c.ellipse(0,-.05,1.38,.70,0,0,TAU);c.fillStyle=rgb.shield+'16';c.fill();
 }
 // Stasis tool hangs from a telescoping ceiling mount, never from the floor arms.
 const st=k('stasis'), headY=mix(ceiling+.30,-1.0,st);
 path(c,[[-.18,ceiling-.08],[.18,ceiling-.08],[.21,ceiling+.18],[-.21,ceiling+.18]],steel,dark,.043);
 rod([0,ceiling+.11],[0,headY],rgb.stasis,.20);
 const span=mix(.25,.78,st);
 path(c,[[-span,headY+.06],[-span*.68,headY-.11],[span*.68,headY-.11],[span,headY+.06],[span*.70,headY+.15],[-span*.70,headY+.15]],dark,rgb.stasis,.036);
 if(active('stasis')){
  const scan=reduced?.46:ease(work), yy=mix(-.68,.58,scan);
  path(c,[[-span,headY+.10],[span,headY+.10],[.89,yy],[-.89,yy]],rgb.stasis+'28',rgb.stasis+'9e',.021);
  c.beginPath();c.ellipse(0,yy,.9,.17,0,0,TAU);c.strokeStyle=rgb.stasis;c.lineWidth=.027;c.stroke();
  for(const d of [-1,1])lamp(c,d*span*.72,headY+.10,.053,rgb.stasis);
 }else lamp(c,0,headY+.06,.034,rgb.stasis);
 if(w>=530){
  c.font='600 .13px ui-monospace, monospace';c.textAlign='center';
  for(const [type,xx,yy,label] of [['repair',left[0],.99,'01 / WELD'],['shield',right[0],.99,'02 / FIELD'],['stasis',.69,ceiling+.23,'03 / SCAN']]){
   c.fillStyle=rgb[type]+(active(type)?'ff':'a7');c.fillText(label,xx,yy);
  }
 }
 c.restore();
}
function berthShell(c,w,h,x,van,p,open,live){
 const rad=Math.min(w*.24,h*.26),ry=rad*.74,gy=van-h*.031;
 const fade=(top,bottom,x0,y0,x1,y1)=>{const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;};
 // Hangar cross sections recede toward a common vanishing point.
 for(let i=0;i<5;i++){
  const u=i/4,bw=mix(w*.62,w*.25,u),bh=mix(h*.63,h*.30,u);
  const bx=x, by=mix(h*.425,gy,u);
  c.beginPath();c.ellipse(bx,by,bw,bh,0,Math.PI*1.025,Math.PI*1.975);
  c.strokeStyle=i%2?p.edge+'77':p.shadow;c.lineWidth=mix(Math.max(7,w*.015),2,u);c.stroke();
  c.beginPath();c.ellipse(bx,by,bw*.99,bh*.98,0,Math.PI*1.12,Math.PI*1.88);
  c.strokeStyle=i%2?p.run+'50':p.lamp+'83';c.lineWidth=mix(2.15,1,u);c.stroke();
 }
 // Central circular aperture: its leaves retract behind the colored bezel.
 c.save();c.beginPath();c.ellipse(x,gy,rad,ry,0,0,TAU);c.clip();
 const outer=fade('#030918','#23314f',x,gy-ry,x,gy+ry);
 c.fillStyle=outer;c.fillRect(x-rad,gy-ry,rad*2,ry*2);
 for(let i=0;i<28;i++){
  const sx=x+(((i*.618)%1)-.5)*rad*2,sy=gy+(((i*.4142)%1)-.5)*ry*2;
  c.fillStyle=i%4===0?p.lamp:'#c8d8ef';c.fillRect(sx,sy,i%9?1:2,i%9?1:2);
 }
 for(const dir of [-1,1]){
  const leaf=x+dir*rad*(open*1.1+.025);
  const rich=fade(p.metal,p.shadow,leaf,gy-ry,leaf,gy+ry);
  path(c,[[leaf,gy-ry],[leaf+dir*rad*.095,gy-ry*.56],[leaf,gy],[leaf+dir*rad*.095,gy+ry*.55],[leaf,gy+ry],[x+dir*rad*1.13,gy+ry],[x+dir*rad*1.13,gy-ry]],rich,p.edge+'95',1.1);
  for(let j=1;j<6;j++){const u=j/7;path(c,[[leaf+dir*rad*.13,gy+ry*(u*1.75-.9)],[x+dir*rad*1.05,gy+ry*(u*1.75-1.01)]],null,p.edge+'62',1);}
 }
 c.restore();
 for(const k of [1.18,1.085,1]){
  c.beginPath();c.ellipse(x,gy,rad*k,ry*k,0,0,TAU);c.strokeStyle=k===1?p.run+'a9':k===1.085?p.metal:p.shadow;c.lineWidth=k===1?1.5:Math.max(3,w*.008);c.stroke();
 }
 for(let i=0;i<14;i++){
  const arc=(i+.5)*TAU/14;
  const a=rad*1.105,b=ry*1.105,light=live?(i%3?p.run:p.lamp):(i%4?p.lamp:p.run);
  lamp(c,x+Math.cos(arc)*a,gy+Math.sin(arc)*b,Math.max(1.2,rad*.026),light);
 }
}
function draw(c,w,h,themeId,shipDraw,reduced=false,service=null,departure=null,stageHeight=h){
 if(!c||!(w>0)||!(h>0))return;
 const p=PALETTES[themeId]||PALETTES.parallax;
 const stage=Number.isFinite(stageHeight)?Math.min(h,Math.max(1,stageHeight)):h;
 const small=w<630,x=w*.5,van=stage*(small?.225:.263),y=stage*(small?.317:.362),s=Math.min(w*.115,stage*.103);
 const leaving=typeof departure==='number'&&Number.isFinite(departure);
 const t=leaving?cap(departure):0, door=ease((t-.045)/.49), release=ease((t-.07)/.23);
 const lift=ease((t-.19)/.18), glide=reduced?0:cap((t-.24)/.76)**1.62;
 const pilotY=mix(y-lift*stage*.019,van-stage*.035,glide), pilotS=s*mix(1-.055*lift,.18,glide);
 const thrust=leaving&&!reduced?Math.sin(Math.PI*cap((t-.10)/.90))*.86:0;
 c.save();
 c.lineJoin='round';c.lineCap='round';
 const back=c.createLinearGradient(0,0,0,h);
 back.addColorStop(0,p.ceiling);back.addColorStop(.52,p.far);back.addColorStop(1,p.shadow);
 c.fillStyle=back;c.fillRect(0,0,w,h);
 berthShell(c,w,stage,x,van,p,door,leaving);
 // Two near beams expose the rear structure and read as an enclosed berth.
 for(const d of [-1,1]){
  const xx=v=>x+d*w*v;
  path(c,[[xx(.50),0],[xx(.39),0],[xx(.30),stage*.18],[xx(.315),stage*.25],[xx(.47),stage*.17],[xx(.50),stage*.18]],p.shadow,p.edge+'74',1);
  path(c,[[xx(.50),stage*.27],[xx(.43),stage*.25],[xx(.338),stage*.433],[xx(.41),stage*.59],[xx(.50),stage*.638]],p.metal,p.edge+'a0',1.15);
  path(c,[[xx(.46),stage*.29],[xx(.392),stage*.43],[xx(.445),stage*.53]],null,p.lamp+'bd',small?1.4:2.1);
  path(c,[[xx(.445),stage*.31],[xx(.402),stage*.423],[xx(.46),stage*.504]],null,p.run+'b9',small?1.1:1.7);
  for(let k=0;k<5;k++){const by=stage*(.43+k*.019);path(c,[[xx(.48),by],[xx(.462),by+stage*.009]],null,p.edge+'95',1.35);}
  lamp(c,xx(.413),stage*.347,small?1.9:2.9,p.run);
  lamp(c,xx(.428),stage*.48,small?1.5:2.3,p.lamp);
 }
 // Floor rails and sparse sleepers converge toward the airlock.
 const floor=c.createLinearGradient(0,van,0,h);floor.addColorStop(0,p.metal);floor.addColorStop(.29,p.glass);floor.addColorStop(.86,p.metal);floor.addColorStop(1,p.far);
 path(c,[[w*.32,van+stage*.045],[w*.68,van+stage*.045],[w,h*.94],[w,h],[0,h],[0,h*.94]],floor,p.edge+'46',1);
 for(let j=1;j<=12;j++){
  const u=(j/13)**1.7, yy=mix(van,h*.96,u), wid=mix(w*.18,w*.46,u);
  path(c,[[x-wid,yy],[x+wid,yy]],null,p.edge+(j%2?'49':'70'),j<4?.8:1.25);
 }
 for(const d of [-1,1]){
  const xx=v=>x+d*w*v;
  path(c,[[xx(.104),van+stage*.041],[xx(.125),van+stage*.041],[xx(.412),h],[xx(.364),h]],p.metal,p.edge+'a6',1.2);
  path(c,[[xx(.114),van+stage*.041],[xx(.383),h]],null,(leaving?p.run:p.lamp)+'bd',small?1.2:2);
  for(let j=2;j<=13;j++){
   const u=(j/13)**1.4,guide=leaving&&!reduced&&(Math.floor(t*20)+j)%5<2;
   lamp(c,xx(mix(.115,.383,u)),mix(van,h,u),mix(1,3.5,u)*(guide?1.32:1),guide||j%3?p.run:p.lamp);
  }
 }
 // Keep the lane center markings continuous behind the instrument glass.
 for(let j=0;j<9;j++){
  const a=(j/9)**1.35,b=((j+.39)/9)**1.35, span=mix(1.3,w*.010,a);
  const y0=mix(y+stage*.08,h,a),y1=mix(y+stage*.08,h,b);
  path(c,[[x-span,y0],[x+span,y0],[x+span*1.1,y1],[x-span*1.1,y1]],p.run+(j%2?'59':'80'),null);
 }
 path(c,[[x-w*.42,h-1],[x+w*.42,h-1]],null,p.lamp+'90',2);
 c.fillStyle='#00000066';c.beginPath();c.ellipse(x,pilotY+pilotS*.64,pilotS*1.55,pilotS*.29,0,0,TAU);c.fill();
 if(thrust>.01){
  const light=c.createRadialGradient(x,pilotY+pilotS*.7,0,x,pilotY+pilotS*.7,pilotS*1.36);
  light.addColorStop(0,p.run+'a9');light.addColorStop(.45,p.lamp+'48');light.addColorStop(1,p.lamp+'00');
  c.fillStyle=light;c.beginPath();c.ellipse(x,pilotY+pilotS*.72,pilotS*1.35,pilotS,0,0,TAU);c.fill();
  path(c,[[x-pilotS*.22,pilotY+pilotS*.36],[x+pilotS*.22,pilotY+pilotS*.36],[x,pilotY+pilotS*(.45+thrust*.84)]],p.run+'bd',null);
 }
 if(typeof shipDraw==='function'){c.save();try{shipDraw(c,x,pilotY,pilotS,{docked:!leaving,thrust,heading:0,departure:leaving?t:null});}finally{c.restore();}}
 else shuttle(c,x,pilotY,pilotS,p);
 // Foreground contact clamps flank the shuttle rather than masking it.
 for(const d of [-1,1]){
  const dx=k=>x+d*s*(k+release*.73);
  path(c,[[dx(1.23),y+s*.38],[dx(1.42),y+s*.02],[dx(1.92),y-s*.06],[dx(2.16),y+s*.22],[dx(2.15),y+s*.63],[dx(1.67),y+s*.64]],p.metal,p.edge,1.45);
  path(c,[[dx(1.39),y+s*.38],[dx(1.65),y+s*.29],[dx(1.9),y+s*.28]],null,p.lamp+'bd',1);
  lamp(c,dx(1.94),y+s*.40,small?1.65:2.55,leaving?p.lamp:p.run);
 }
 // Bay markers and a landing stencil give the visible deck a physical reference.
 if(themeId==='cartridge'){
  const q=small?2:3, yy=y+s*.74;
  for(const dir of [-1,1])for(let j=0;j<8;j++){
   c.fillStyle=j%2?p.shadow:p.lamp;c.fillRect(x+dir*(s*2.33+j*q*2)-q,yy,q*2,q*2);
  }
  c.fillStyle=p.run;for(let j=-2;j<=2;j++)c.fillRect(x+j*q*2-q/2,yy+q*5,q,q);
 }
 serviceArms(c,leaving?null:service,x,y,s,w,h,reduced,p);
 if(w>=460){
  c.fillStyle=p.run;c.font='600 9px ui-monospace, monospace';c.textAlign='center';
  c.fillText(leaving?'DEPARTURE LANE   /   CLEAR':service?'SERVICE CRADLE   /   ACTIVE':'SERVICE CRADLE   /   READY',x,y+s*.84);
 }
 c.restore();
}
root.GlyphDock={draw};
})(typeof module==='object' ? module.exports : window);
