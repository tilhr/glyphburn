(function(root){
'use strict';
const themes={
 parallax:{label:'Parallax Bridge',edge:'#ad94d5',glow:'#c9b7ff',trim:'#ffd3a5',panel:'#160f27',ink:'#eee7ff',ring:'#b28bd5',tag:'#151027',scope:'#251c3b'},
 blackbox:{label:'Blackbox Console',edge:'#8d8067',glow:'#ffd08e',trim:'#b9bc97',panel:'#101715',ink:'#ffe5b7',ring:'#a98d56',tag:'#151611',scope:'#191e16'},
 silent:{label:'Silent Running',edge:'#547987',glow:'#b7edff',trim:'#9ee1c7',panel:'#081921',ink:'#e3f9ff',ring:'#6dabbf',tag:'#0a1b24',scope:'#0f2531'},
 cartridge:{label:'Cartridge 87',edge:'#857669',glow:'#e5e5b0',trim:'#ff8271',panel:'#161321',ink:'#f4eac4',ring:'#61e0bd',tag:'#1d1729',scope:'#191426'}
};
const routes=[
 {name:'Lyran Terminator',kind:'planet',dark:'#070b20',mid:'#26274e',light:'#807dda',rim:'#b3b2ff',ring:'#d4b8ff',x:.8,y:.92,rot:-.42,traffic:['freighter','probe']},
 {name:'Perseid Ring',kind:'rings',dark:'#120c1b',mid:'#4c2d37',light:'#c78267',rim:'#f3b184',ring:'#ffd8ae',x:.73,y:.59,rot:-.26,traffic:['miner','freighter']},
 {name:'Brasswake Nebula',kind:'clouds',dark:'#100e21',mid:'#412f56',light:'#d2779d',rim:'#ff9fb5',ring:'#ffc892',x:.29,y:.43,rot:.53,traffic:['sail','freighter']},
 {name:'Pelagic Reach',kind:'moon',dark:'#071b27',mid:'#153d57',light:'#4bbdb5',rim:'#9effe2',ring:'#9adefe',x:.21,y:.77,rot:-.58,traffic:['ray','probe']},
 {name:'Shepherd Spiral',kind:'spiral',dark:'#111022',mid:'#39264f',light:'#9873c7',rim:'#d59dff',ring:'#ffcfab',x:.58,y:.39,rot:-.49,traffic:['ray','sail','probe']},
 {name:'Kestrel Relay',kind:'relay',dark:'#071725',mid:'#164156',light:'#63a7c8',rim:'#a9eaff',ring:'#ffa96b',x:.64,y:.52,rot:-.24,traffic:['tug','freighter','miner']}
];
// Each entry supplies its own landmark, light geometry and civilian mix.
for(const [name,kind,dark,mid,light,rim,ring,x,y,rot,traffic] of [
 ['Cinder Thoroughfare','debris','#120b16','#3e2235','#c26260','#ffc1a0','#ffda89',.50,.60,-.24,['miner','tug']],
 ['Glass Meridian','halo','#090f27','#2a346a','#858bef','#c6daff','#ffc5f8',.72,.37,.23,['probe','sail']],
 ['Frostglass Verge','crescents','#051626','#1b3858','#57aabd','#afffff','#9dd4ff',.34,.56,-.30,['probe','ray']],
 ['Ardent Crown','flare','#17090e','#5b271a','#f1743e','#ffd171','#ffe8b1',.72,.62,-.28,['sail','tug']],
 ['Morrow Archives','archive','#101128','#322b52','#9784c7','#e5ccff','#ffcda6',.28,.47,.13,['probe','freighter']],
 ['Copper Lanterns','lanterns','#180e16','#50313b','#dc8450','#ffd0a0','#ffc868',.69,.47,-.17,['freighter','tug']],
 ['Verdigris Passage','aurora','#061521','#1a484e','#4bbe9f','#a7ffd6','#98bfff',.54,.43,.37,['ray','sail']],
 ['Cato Blackwater','eclipse','#040914','#293447','#8f9cc6','#dce3fd','#ca9afa',.63,.52,-.19,['probe','ray']],
 ['Aster Vale','lattice','#0a1428','#24374d','#5a9cc1','#a9dcf4','#a7f2d1',.45,.49,.32,['probe','sail']],
 ['Umbral Shoal','debris','#16101d','#45314a','#b8937a','#e9c59a','#f9a48a',.72,.28,.45,['miner','ray']],
 ['Tanager Wake','ripples','#141223','#412947','#de8ab1','#ffd5eb','#d9c1ff',.65,.62,-.24,['sail','freighter']],
 ['Twin Nautili','crescents','#061923','#2b436a','#76b0d2','#b4d9f9','#f0c9a2',.53,.49,.21,['ray','probe']],
 ['Saffron Docks','hangar','#131718','#554153','#b4856a','#ffd6a9','#f4b56a',.37,.53,-.15,['tug','freighter','miner']],
 ['Iris Breakwater','pillars','#10132b','#3e326a','#8a6ed3','#bcaaff','#e993bb',.52,.54,-.35,['miner','probe']],
 ['Noctilucent Plain','aurora','#061223','#26346a','#5a89db','#a8d9fe','#d0aaf9',.37,.61,-.21,['ray','probe']],
 ['Emberglass Sea','ripples','#180d1c','#5c313f','#ea846c','#fed0a6','#f0a2a4',.66,.52,.36,['freighter','sail']],
 ['Mica Lanternhouse','lanterns','#111522','#364149','#88a571','#d9f7ae','#f3d2a2',.30,.42,-.36,['tug','probe']],
 ['Vesper Needle','pillars','#100b26','#312c57','#6d75aa','#c7c8fc','#e6b4e2',.66,.53,.27,['sail','miner']],
 ['Pale Orchard','lattice','#0b1b22','#395556','#94b6a6','#d7eee0','#e9c2bb',.31,.52,-.31,['ray','sail']],
 ['Cerulean Bore','halo','#06151d','#1d4660','#359bd0','#a5e2ff','#94f0e3',.77,.62,-.29,['tug','probe']],
 ['Obsidian Loom','archive','#130d23','#433250','#a66596','#e4b2db','#d7a8ff',.52,.41,-.39,['freighter','probe']],
 ['Solstice Anchorage','hangar','#151023','#52415b','#a486b6','#e5c3ef','#ffbb91',.71,.44,.21,['freighter','tug']],
 ['Dawn Ember Crossing','flare','#1d101d','#643136','#d36566','#ffb28c','#f8e59c',.31,.57,.36,['ray','miner']],
 ['Quiet Aphelion','eclipse','#080b1d','#312b58','#74558c','#c2a2df','#e8b8f8',.71,.54,.15,['probe','freighter']]
])routes.push({name,kind,dark,mid,light,rim,ring,x,y,rot,traffic:traffic.map(String)});
const trafficNames={freighter:'Freighter',probe:'Survey probe',miner:'Mining tender',sail:'Solar sail',ray:'Migrating sky ray',tug:'Relay tug'};
function route(w){return routes[(Math.max(1,Math.floor(w)||1)-1)%routes.length];}
function circuit(w){return 1+Math.floor((Math.max(1,Math.floor(w)||1)-1)/routes.length);}
function rng(seed){
 let s=(seed>>>0)||96317;
 return ()=>{ s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};
}
function event(w,r){
 let choices=route(w).traffic, kind=choices[Math.floor(r()*choices.length)], dir=r()<.5?-1:1;
 const pace={freighter:1.4,miner:1.26,tug:1.07,probe:.73,sail:1.18,ray:1.08};
 return {kind,label:trafficNames[kind],dir,bank:.24+r()*.42,arc:.025+r()*.052,climb:(r()-.5)*.19,drift:(r()-.5)*.034,size:.58+r()*.66,duration:(6+r()*6.5)*pace[kind],color:dir===1?'#9bd7d0':'#a9bddb',t:0,next:8+r()*14};
}
function position(e,reduced=false){
 const t=Math.max(0,Math.min(1,e.t/e.duration));
 const u=reduced?.29:t, ease=u-.024*Math.sin(2*Math.PI*u);
 const climb=e.climb||0, drift=e.drift||0, px=Math.PI*u;
 const x=.5+e.dir*(ease-.5)*1.28;
 return {x,y:e.bank+(u-.5)*climb+Math.sin(px)*e.arc+Math.sin(2*px)*drift,
  dx:e.dir*1.28*(1-.048*Math.PI*Math.cos(2*px)),dy:climb+Math.PI*Math.cos(px)*e.arc+2*Math.PI*Math.cos(2*px)*drift,
  alpha:Math.min(1,t*10,(1-t)*10)};
}
function polygon(c,points,f,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(f){c.fillStyle=f;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function stroke(c,pts,color,line=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=line;c.stroke();}
function disk(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,6.284);c.fillStyle=fill;c.fill();}
function glow(c,x,y,r,color,opacity=1){c.save();c.globalAlpha=opacity;const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color+'ab');a.addColorStop(.36,color+'43');a.addColorStop(1,color+'00');disk(c,x,y,r,a);c.restore();}
function celestial(c,w,h,wave,theme){
 const d=route(wave), t=themes[theme]||themes.parallax, random=rng(2949+wave*951), cyc=circuit(wave);
 const x=w*d.x+(cyc-1)%3*w*.026,y=h*d.y;
 const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,d.dark);g.addColorStop(.57,d.mid);g.addColorStop(1,'#040915');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let j=0;j<14;j++){const k=j/13;glow(c,w*(.12+(iSin(k*2.4)*.72)),h*(.13+k*.64),Math.max(w,h)*(.14+random()*.28),j%3?d.light:t.edge,d.kind==='clouds'?.37:.15);}
 for(let j=0;j<225;j++){const a=random(), b=random(), power=random();c.globalAlpha=.16+power*.53;c.fillStyle=j%11===0?d.ring:'#e0e9ff';const size=power>.95?1.8:power*.96+.35;c.fillRect(w*a,h*b,size,size);}
 c.globalAlpha=1;
 if(routes.indexOf(d)>=6){
  landmarks(c,w,h,x,y,d,random,t);
 }else if(d.kind==='spiral'){
  c.save();c.translate(x,y);c.rotate(d.rot+(cyc%3)*.11);c.scale(1,.48);const r=Math.min(w*.43,h*.82);
  glow(c,0,0,r*.8,d.light,.92);glow(c,0,0,r*.22,d.ring,1);
  for(let z=0;z<870;z++){const k=random()*.99+.01, radius=r*k, arm=z%4*1.5708, a=arm+k*5.3+(random()-.5)*(.25+.44*k);
   c.globalAlpha=(.17+random()*.54)*(1-.43*k);c.fillStyle=z%15===0?d.ring:z%5===0?d.rim:'#d2c4ee';const v=.54+random()*1.44;c.fillRect(Math.cos(a)*radius,Math.sin(a)*radius,v,v*1.36);}
  c.restore();
 }else if(d.kind==='clouds'){
  for(let strand=0;strand<4;strand++){
   for(let j=0;j<24;j++){const k=j/24;const x0=w*(.05+k*.9),y0=h*(.78-.47*k+Math.sin(k*6+strand*.4)*.13);
     glow(c,x0,y0,h*(.096+random()*.15),strand%2?d.rim:d.light,.22+random()*.1);}
  }
  c.save();c.globalAlpha=.34;for(let j=0;j<60;j++)disk(c,w*(.32+random()*.36),h*(.27+random()*.29),.6+random(),d.ring);c.restore();
 }else if(d.kind==='relay'){
  glow(c,x,y,Math.min(w,h)*.53,d.rim,.7);c.save();c.translate(x,y);c.rotate(d.rot);c.scale(1,.39);
  const r=Math.min(w*.31,h*.37);
  for(const v of [.95,1,1.07,1.16]){c.lineWidth=v===1?2.8:1.2;c.strokeStyle=v===1?d.rim:d.ring+'78';c.beginPath();c.arc(0,0,r*v,0,6.284);c.stroke();}
  for(let j=0;j<16;j++){const a=j*Math.PI/8;stroke(c,[[Math.cos(a)*r*.96,Math.sin(a)*r*.96],[Math.cos(a)*r*1.12,Math.sin(a)*r*1.12]],d.rim+'8c',1.5);}
  polygon(c,[[-r*.32,-r*.12],[r*.24,-r*.22],[r*.55,0],[r*.24,r*.22],[-r*.32,r*.12]],'#173b53',d.rim,1.4);c.restore();
 }else{
  const rad=Math.min(w*(d.kind==='moon'?.29:.42),h*(d.kind==='rings'?.34:.54));
  const rr={x,y,rad};
  const rings=front=>{c.save();c.translate(x,y);c.rotate(d.rot+(cyc-1)*.09);c.scale(1,.27);
   for(let j=0;j<12;j++){c.strokeStyle=d.ring;c.globalAlpha=.12+j%4*.085;c.lineWidth=(j%3+1)*1.6;c.beginPath();c.arc(0,0,rad*(1.35+j*.075),front?0:Math.PI,front?Math.PI:6.283);c.stroke();}
   c.restore();};
  if(d.kind==='rings')rings(false);
  glow(c,x,y,rad*1.5,d.rim,.36);
  const p=c.createRadialGradient(x-rad*.35,y-rad*.61,rad*.03,x+rad*.15,y+rad*.09,rad*1.23);
  p.addColorStop(0,d.rim);p.addColorStop(.39,d.light);p.addColorStop(.76,d.mid);p.addColorStop(1,d.dark);
  disk(c,x,y,rad,p);
  c.save();c.beginPath();c.arc(x,y,rad,0,6.284);c.clip();
  if(d.kind==='moon'){
   for(let j=0;j<14;j++){const a=x-rad+random()*rad*2,b=y-rad+random()*rad*2,l=7+random()*rad*.13;glow(c,a,b,l,d.mid,.69);}
   for(let j=0;j<33;j++){const a=x-rad+random()*rad*2,b=y-rad+random()*rad*2,l=1.8+random()*8;c.strokeStyle=d.rim+'33';c.lineWidth=1;c.beginPath();c.ellipse(a,b,l,l*.46,-.37,0,6.284);c.stroke();}
  }else{
   for(let j=0;j<23;j++){const a=y-rad+j*rad*.097;bend(c,x-rad,a,rad,d.rim,.08+(j%4)*.033);}
  }
  c.restore();
  c.beginPath();c.arc(rr.x,rr.y,rr.rad,0,6.284);c.strokeStyle=d.rim+'a3';c.lineWidth=1.15;c.stroke();
  if(d.kind==='rings')rings(true);
  if(d.kind==='moon'){const mrad=rad*.25,mx=w*.75,my=h*.43;glow(c,mx,my,mrad*2,d.ring,.32);disk(c,mx,my,mrad,d.mid);c.beginPath();c.arc(mx,my,mrad,3.2,5.4);c.lineWidth=1.4;c.strokeStyle=d.ring;c.stroke();}
 }
}
function landmarks(c,w,h,x,y,d,r,theme){
 const tau=Math.PI*2, unit=Math.min(w,h), s=unit*.47;
 // Far silhouette and pinpoints, then landmark, then a sparse near field.
 glow(c,x,y,unit*.83,d.light,.34);
 for(let j=0;j<34;j++){
  const px=w*r(),py=h*r();if(j%7===0)glow(c,px,py,7+r()*10,d.rim,.25);
  disk(c,px,py,.45+r()*1.48,j%9===0?d.ring+'aa':d.rim+'66');
 }
 c.save();c.translate(x,y);c.rotate(d.rot);
 const el=(a,b,u,v,strokeColor,width=1,start=0,end=tau)=>{c.beginPath();c.ellipse(a,b,u,v,0,start,end);c.strokeStyle=strokeColor;c.lineWidth=width;c.stroke();};
 const orb=(a,b,radius,shadow=false)=>{
  const g=c.createRadialGradient(a-radius*.35,b-radius*.38,0,a,b,radius);
  g.addColorStop(0,shadow?d.dark:d.rim);g.addColorStop(.48,shadow?d.dark:d.light);g.addColorStop(1,d.dark);
  disk(c,a,b,radius,g);
  el(a,b,radius,radius,d.rim+(shadow?'c2':'72'),shadow?1.7:1,3.25,5.65);
 };
 if(d.kind==='debris'){
  for(let layer=0;layer<3;layer++)for(let j=0;j<34;j++){
   const a=(r()-.5)*s*3.4,b=(r()+r()-1)*s*.76+Math.sin(a/s*2.6)*s*.15;
   const z=(2+r()*r()*15)*(layer+1)/2;
   const pts=Array.from({length:6},(_,i)=>{const angle=tau*i/6,rad=z*(.67+r()*.56);return [a+rad*Math.cos(angle),b+rad*Math.sin(angle)];});
   polygon(c,pts,layer===0?d.dark:layer===1?d.mid:d.light+'88',d.rim+(layer===2?'79':'25'),.7);
   if(layer===2&&j%4===0)stroke(c,[pts[4],pts[5],pts[0]],d.ring+'99',.8);
  }
 }else if(d.kind==='halo'||d.kind==='eclipse'){
  const u=s*(d.kind==='halo'?.62:.78);
  glow(c,0,0,u*1.85,d.rim,.72);glow(c,-u*.42,0,u*1.36,d.light,.28);
  if(d.kind==='halo'){
   for(let j=0;j<11;j++)el(0,0,u*(1.22+j*.081),u*(.31+j*.026),d.ring+(j%3?'45':'9b'),j%3?1:1.65,Math.PI,tau);
  }
  orb(0,0,u,d.kind==='eclipse');
  if(d.kind==='halo'){
   for(let j=0;j<11;j++)el(0,0,u*(1.22+j*.081),u*(.31+j*.026),d.ring+(j%3?'58':'aa'),j%3?1:1.65,0,Math.PI);
   orb(-s*.87,-s*.62,s*.095);
  }else{
   el(0,0,u*1.03,u*1.03,d.ring+'66',1.4,3.21,5.9);
   for(let j=0;j<22;j++){
    const a=3.2+r()*3.1,rx=Math.cos(a)*u,ry=Math.sin(a)*u,k=1.02+r()*.25;
    stroke(c,[[rx,ry],[rx*k,ry*k]],d.light+'4f',.65);
   }
  }
 }else if(d.kind==='crescents'){
  orb(-s*.73,-s*.38,s*.34);orb(s*.31,s*.14,s*.64);orb(s*.92,-s*.48,s*.16,true);
  for(let j=0;j<24;j++){
   const a=(r()-.5)*s*2.6,b=(r()-.5)*s*1.7;disk(c,a,b,.25+r()*.8,d.ring+'8a');
  }
 }else if(d.kind==='flare'){
  glow(c,0,0,s*1.8,d.light,.67);orb(0,0,s*.34);
  for(let j=0;j<25;j++){
   const a=tau*j/25+r()*.23,u=s*(.40+r()*.52);
   const px=Math.cos(a),py=Math.sin(a);
   stroke(c,[[px*s*.3,py*s*.3],[px*u,py*u]],j%3?d.light+'77':d.ring+'a8',.6+r()*1.4);
  }
  for(let j=0;j<4;j++)el(0,0,s*(.52+j*.14),s*(.18+j*.065),d.ring+'77',1,Math.PI*.78,Math.PI*1.83);
 }else if(d.kind==='archive'||d.kind==='hangar'){
  const b=d.kind==='hangar'?.56:.38;
  for(let j=0;j<5;j++){
   const a=s*(.18+j*.19),q=s*(.21+j*.13),o=(j-2)*s*.18;
   polygon(c,[[-a+o,-q*b],[o,-q],[a+o,-q*b],[a+o,q*b],[o,q],[-a+o,q*b]],j===4?null:d.dark+'bb',j===4?d.rim+'bc':d.ring+'4e',j===4?2:1);
  }
  for(let j=0;j<11;j++){const a=(j-5)*s*.13,b0=Math.abs(j-5)*s*.038;stroke(c,[[a,b0-s*.23],[a,b0+s*.25]],d.light+'74',1.3);disk(c,a,b0+s*.25,1.1,d.ring);}
 }else if(d.kind==='lanterns'){
  for(let j=0;j<9;j++){
   const a=(j-4)*s*.29,b=(Math.sin(j*.8)*.42+r()*.18-.09)*s,z=s*(.04+r()*.10);
   glow(c,a,b,z*3.8,d.light,.8);orb(a,b,z);
   el(a,b,z*1.8,z*.63,d.ring+'80',1);
   if(j%2===0)stroke(c,[[a-z*2,b],[a+z*2,b]],d.rim+'62',.8);
  }
 }else if(d.kind==='aurora'||d.kind==='ripples'){
  for(let layer=0;layer<7;layer++)for(let j=0;j<23;j++){
   const k=j/22,a=(k-.5)*s*3.4,b=(Math.sin(k*7+layer*.45)*.25+(layer-3)*.092)*s;
   const z=unit*(.05+r()*.082);
   if(j%3===0)glow(c,a,b,z*1.34,d.light,layer%2?.24:.14);
   if(j<22){
    const next=(Math.sin((k+1/22)*7+layer*.45)*.25+(layer-3)*.092)*s;
    stroke(c,[[a,b],[a+s*3.4/22,next]],layer%2?d.rim+'57':d.ring+'38',1.2);
    if(d.kind==='aurora'&&j%2===0)stroke(c,[[a,b],[a+s*.03,b-z*.67]],d.light+'39',1);
   }
  }
 }else if(d.kind==='lattice'){
  for(let j=0;j<31;j++){
   const i=j%8,a=(i-3.5)*s*.34,b=(Math.floor(j/8)-1.5)*s*.33+(r()-.5)*s*.18;
   if(i<7)stroke(c,[[a,b],[a+s*.34,b+s*.095]],d.light+'47',1);
   if(j%3===0){glow(c,a,b,s*.19,d.light,.46);el(a,b,s*.085,s*.055,d.ring+'a9',1.3);}
   disk(c,a,b,1.1+r()*1.6,d.rim+'bc');
  }
 }else{
  for(let j=0;j<11;j++){
   const a=(j-5)*s*.28,b=Math.sin(j*.77)*s*.21,z=s*(.19+r()*.46),d0=s*(.035+r()*.067);
   polygon(c,[[a-d0,b+z],[a-d0*.56,b-z*.74],[a+d0*.23,b-z],[a+d0,b+z*.84]],d.mid+'b0',d.rim+'8b',.85);
   stroke(c,[[a+d0*.23,b-z],[a,b+z]],d.light+'88',1.2);
   if(j%2)glow(c,a,b-z,s*.19,d.light,.41);
  }
 }
 c.restore();
 for(let j=0;j<13;j++){
  const a=w*r(),b=h*(.64+r()*.36);glow(c,a,b,4+r()*11,j%2?theme.edge:d.rim,.13);
 }
}
function iSin(x){return Math.sin(x);}
function bend(c,x,y,r,color,a){c.save();c.globalAlpha=a;c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+r*.56,y-r*.3,x+r*1.53,y+r*.3,x+r*2,y-r*.15);c.stroke();c.restore();}
function frame(c,w,h,theme){
 const t=themes[theme]||themes.parallax,s=w<680;
 const outline=t.edge, fill=t.panel;
 c.save();c.globalAlpha=.94;
 if(theme==='parallax'){
  c.strokeStyle=t.glow;c.lineWidth=s?3:6;c.beginPath();c.moveTo(4,h*.55);c.lineTo(4,h*.145);c.quadraticCurveTo(4,h*.115,w*.056,h*.115);c.lineTo(w*(s?.17:.139),h*.115);c.quadraticCurveTo(w*.158,h*.115,w*.174,h*.091);c.stroke();
  c.strokeStyle=t.trim;c.lineWidth=s?2.5:5;c.beginPath();c.moveTo(w-4,h*.16);c.lineTo(w-4,h*.845);c.quadraticCurveTo(w-4,h*.941,w*.93,h*.941);c.lineTo(w*.82,h*.941);c.stroke();
  c.strokeStyle=t.glow+'8a';c.lineWidth=1.15;c.beginPath();c.moveTo(4,h*.68);c.lineTo(4,h*.848);c.quadraticCurveTo(4,h*.948,w*.083,h*.948);c.lineTo(w*.21,h*.948);c.stroke();
  c.globalAlpha=.8;polygon(c,[[0,h*.977],[w*.18,h*.918],[w*.34,h*.902],[w*.67,h*.902],[w*.86,h*.925],[w,h*.98],[w,h],[0,h]],fill,outline,1);
 }else if(theme==='cartridge'){
  const u=s?3:5;
  polygon(c,[[0,0],[u*4,0],[u*4,u*3],[u*2,u*3],[u*2,h-u*7],[u*5,h-u*7],[u*5,h-u*4],[w*.18,h-u*4],[w*.18,h],[0,h]],fill,outline,1);
  polygon(c,[[w,0],[w-u*4,0],[w-u*4,u*3],[w-u*2,u*3],[w-u*2,h-u*7],[w-u*5,h-u*7],[w-u*5,h-u*4],[w*.82,h-u*4],[w*.82,h],[w,h]],fill,outline,1);
  c.fillStyle=t.trim;for(const side of [1,-1]){const x=side===1?u*2:w-u*3;for(let d=0;d<3;d++)c.fillRect(x,u*(8+d*2),u,u);}
  c.fillStyle=t.ring;c.fillRect(u*2,h-u*18,u,u*5);c.fillRect(w-u*3,h-u*18,u,u*5);
  for(let x=w*.30;x<w*.7;x+=u*2){c.fillStyle=Math.round(x/u)%6===0?'#ddb06f':'#51435a';c.fillRect(x,h-u*1.4,u,u*.57);}
 }else if(theme==='blackbox'){
  const k=s?.039:.052;
  polygon(c,[[0,0],[w*k,0],[w*k*1.5,h*.11],[w*k*.6,h*.548],[w*k*1.82,h*.883],[w*.2,h*.928],[w*.25,h],[0,h]],fill,outline,1.8);
  polygon(c,[[w,0],[w*(1-k),0],[w*(1-k*1.5),h*.11],[w*(1-k*.6),h*.548],[w*(1-k*1.82),h*.883],[w*.8,h*.928],[w*.75,h],[w,h]],fill,outline,1.8);
  polygon(c,[[w*.10,h],[w*.22,h*.914],[w*.78,h*.914],[w*.9,h],[w*.1,h]],fill,outline,1.1);
  for(let j=0;j<11;j++){const y=h*(.38+j*.021);stroke(c,[[w*.018,y],[w*(j%3?.028:.038),y]],t.glow+'86',1.2);stroke(c,[[w*.982,y],[w*(j%3?.972:.962),y]],t.glow+'86',1.2);}
  for(const x of [w*.02,w*.98])for(const y of [h*.075,h*.86]){disk(c,x,y,s?2:4,t.glow+'70');stroke(c,[[x-2,y],[x+2,y]],fill,1);}
 }else{
  stroke(c,[[0,h*.16],[w*.083,h*.19],[w*.142,h*.27],[w*.199,h*.27]],outline,1.1);
  stroke(c,[[w,h*.16],[w*.917,h*.19],[w*.858,h*.27],[w*.801,h*.27]],outline,1.1);
  stroke(c,[[0,h*.75],[w*.082,h*.706],[w*.132,h*.71]],outline,1);
  stroke(c,[[w,h*.75],[w*.918,h*.706],[w*.868,h*.71]],outline,1);
  polygon(c,[[0,h*.977],[w*.093,h*.881],[w*.197,h*.91],[w*.803,h*.91],[w*.907,h*.881],[w,h*.977],[w,h],[0,h]],fill,outline,1.1);
  stroke(c,[[w*.43,h*.961],[w*.435,h*.935],[w*.565,h*.935],[w*.57,h*.961]],t.glow+'83',1);
 }
 c.restore();
}
function drawTraffic(c,e,w,h,reduced=false){
 const p=position(e,reduced);if(p.alpha<=0)return;
 const size=Math.min(17,w*.031)*e.size;
 c.save();c.globalAlpha=p.alpha*.64;c.translate(p.x*w,p.y*h);
 // The sprite nose is +X; use the screen-space tangent rather than mirroring.
 c.rotate(Math.atan2(p.dy*h,p.dx*w));c.scale(size,size);
 const color=e.color,dark='#23334b';
 if(e.kind==='ray'){
  const flap=reduced?0:Math.sin(e.t*3.6)*.11;
  polygon(c,[[-1.08,0],[-.53,-.42],[-.68,-1.27-flap],[.63,-.63],[1.18,0],[.63,.63],[-.68,1.27+flap],[-.53,.42]],'#233a55',color,.066);
  stroke(c,[[-.84,0],[.64,0],[-.33,-.69]],color,.054);
 }else if(e.kind==='sail'){
  polygon(c,[[-.9,.6],[.7,-.73],[.48,-.29],[1.08,.56]],'#4e4761',color,.065);
  stroke(c,[[-.77,.55],[.73,.47],[.44,-.25]],color,.064);
 }else if(e.kind==='probe'){
  polygon(c,[[-.53,-.24],[.38,-.24],[.63,0],[.38,.24],[-.53,.24]],dark,color,.065);
  stroke(c,[[0,-.55],[0,.63]],color,.082);
  for(const y of [-.63,.41])polygon(c,[[-.42,y],[.32,y],[.32,y+.21],[-.42,y+.21]],'#415778',color,.041);
 }else{
  const long=e.kind==='freighter'?1.6:e.kind==='miner'?1.2:.89;
  polygon(c,[[-long,-.3],[.42,-.36],[.76,-.11],[.72,.22],[.36,.35],[-long,.27]],dark,color,.062);
  for(let j=0;j<3;j++)polygon(c,[[-long+.15+j*.33,-.35],[-long+.36+j*.33,-.35],[-long+.36+j*.33,.3],[-long+.15+j*.33,.3]],'#34475b',color,.026);
  for(const y of [-.12,.12])disk(c,-long-.02,y,.065,'#d9a96c');
 }
 c.restore();
 if(w>690){c.save();c.globalAlpha=p.alpha*.60;c.font='10px ui-monospace,monospace';c.textAlign='center';c.fillStyle=e.color;c.fillText(e.label.toUpperCase()+' / CIV',p.x*w,p.y*h+Math.max(14,size*1.08));c.restore();}
}
root.Voyage={themes,routes,route,circuit,rng,event,position,celestial,frame,drawTraffic};
})(typeof module==='object'?module.exports:window);
