/* Dreamscape Simulador 3D v4 optimizado (FPS adaptativo, sombras estáticas) — v3 realista web — Three.js se carga solo al abrir.
   Materiales PBR con texturas procedurales, haces volumétricos (shader),
   reflejos de suelo, bloom simulado en LED/velas, calidad adaptativa. */
(function(){
"use strict";
var stage=document.getElementById('sim3d-stage'); if(!stage) return;
var scriptBase='';try{var cs=document.currentScript;if(cs&&cs.src)scriptBase=cs.src.replace(/[^/]*$/,'')}catch(e){}
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
var isMobile=matchMedia('(max-width:760px)').matches||('ontouchstart' in window&&screen.width<900);
var S={preset:'concierto',stage:2,led:2,pa:2,lights:2,audience:'pie',people:300,view:'publico'};
var PRESETS={
 concierto:{stage:2,led:2,pa:2,lights:2,audience:'pie',people:300,label:'Concierto'},
 congreso:{stage:2,led:2,pa:1,lights:1,audience:'sillas',people:200,label:'Congreso'},
 gala:{stage:1,led:1,pa:1,lights:2,audience:'mesas',people:200,label:'Gala / boda'},
 candlelight:{stage:1,led:0,pa:1,lights:1,audience:'sillas',people:150,label:'Candlelight'}};
var STAGE=[null,{w:4,d:3,h:.4,label:'Escenario 4 × 3 m'},{w:6,d:4,h:.6,label:'Escenario 6 × 4 m'},{w:8,d:6,h:.8,label:'Escenario 8 × 6 m'}];
var LED=[null,{w:3,h:2,label:'Pantalla LED 3 × 2 m'},{w:5,h:3,label:'Pantalla LED 5 × 3 m'}];
var PA={1:'Sonido: 2 altavoces + mesa',2:'Sonido: line array 2 × 4 + subs',3:'Sonido: line array XL 2 × 6 + subs'};
var LI={1:{n:4,label:'Iluminación ambiente · 4 pars LED'},2:{n:8,label:'Iluminación show · 8 pars + cabezas móviles'},3:{n:12,label:'Iluminación show XL · 12 pars + cabezas móviles'}};
var AUD={pie:'Público de pie',mesas:'Mesas redondas con sillas',sillas:'Sillas en filas'};
/* parámetros de enlace/demo: ?sim&preset=gala&view=aerea */
try{var q=new URLSearchParams(location.search);
 if(q.get('preset')&&PRESETS[q.get('preset')]){Object.assign(S,PRESETS[q.get('preset')],{preset:q.get('preset')})}
 if(q.get('view'))S.view=q.get('view');
}catch(e){}

function summary(){
 var items=[],pars=LI[S.lights].n,base=S.stage>0?950:170,pack=S.stage>0?'Escenario + sonido desde 950 €':'Sonido evento pequeño desde 170 €';
 items.push(PRESETS[S.preset].label+' · '+S.people+' personas aprox.');
 items.push(S.stage?STAGE[S.stage].label:'Sin tarima, a ras de suelo');
 if(S.led)items.push(LED[S.led].label);
 items.push(PA[S.pa]); items.push(LI[S.lights].label); items.push(AUD[S.audience]);
 document.getElementById('sim3d-list').innerHTML=items.map(function(i){return '<li>'+i+'</li>'}).join('');
 var total=base+pars*46;
 document.getElementById('sim3d-price').textContent='desde '+total.toLocaleString('es-ES')+' € + IVA';
 var txt='Hola Dreamscape Events, he montado mi evento en el simulador 3D:\n'+items.join('\n')+'\nReferencia web: '+pack+' + '+pars+' pars LED × 46 € = desde '+total+' € + IVA/jornada.\nFecha: \nLugar: \nHorario: ';
 document.getElementById('sim3d-wa').href='https://wa.me/34613089894?text='+encodeURIComponent(txt);
}
function syncUI(){
 document.querySelectorAll('[data-sim-preset]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.simPreset===S.preset)});
 document.querySelectorAll('[data-sim-group]').forEach(function(g){var k=g.dataset.simGroup;g.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(S[k])===b.dataset.v)})});
 document.querySelectorAll('[data-sim-view]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.simView===S.view)});
 var r=document.getElementById('sim3d-people');r.value=S.people;document.getElementById('sim3d-people-val').textContent=S.people;
 summary();
}
document.querySelectorAll('[data-sim-preset]').forEach(function(b){b.onclick=function(){var p=PRESETS[b.dataset.simPreset];Object.assign(S,p,{preset:b.dataset.simPreset});syncUI();build();}});
document.querySelectorAll('[data-sim-group]').forEach(function(g){g.querySelectorAll('button').forEach(function(b){b.onclick=function(){var k=g.dataset.simGroup;S[k]=(k==='audience')?b.dataset.v:+b.dataset.v;syncUI();build();}})});
document.getElementById('sim3d-people').addEventListener('input',function(e){S.people=+e.target.value;document.getElementById('sim3d-people-val').textContent=S.people;summary();});
document.getElementById('sim3d-people').addEventListener('change',build);
document.querySelectorAll('[data-sim-view]').forEach(function(b){b.onclick=function(){S.view=b.dataset.simView;syncUI();setView(true);}});
syncUI();

/* ---------- utilidades ---------- */
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
function pick(a){return a[Math.floor(rnd()*a.length)]}
var Q={tier:isMobile?1:0,minTier:isMobile?1:0,fps:60,ema:16,frames:0,lastAdapt:0,visible:true,running:false,ledEvery:isMobile?7:4};
var T=null,renderer,scene,camera,world,ledCtx,ledTex,beams=[],candles=[],pools=[],dust=null,clock,camGoal=null,smoke=[],ledVideo=null,ledImg=null,postRT=null,postScene=null,postCam=null,postMat=null;
var PHOTOS={concierto:'/portfolio-1-gala.webp',congreso:'/portfolio-2-congreso.webp',gala:'/bodas-salon.webp',candlelight:'/hero-sala-velas.webp'};
function photoURL(path){return location.hostname.indexOf('dreamscapeevents')>=0?path:'https://dreamscapeevents.es'+path}
var cam={theta:0,phi:1.12,r:22,tx:0,ty:1.6,tz:1};
function setView(animate){
 var v=S.view==='lateral'?{theta:1.15,phi:1.08,r:18,ty:1.6,tz:0}
      :S.view==='aerea'?{theta:.55,phi:.5,r:21,ty:0,tz:2}
      :{theta:0,phi:1.22,r:16.5,ty:1.7,tz:1};
 if(animate&&!reduced)camGoal=Object.assign({tx:0},v);
 else{Object.assign(cam,v);camGoal=null}
}

/* ---------- texturas procedurales ---------- */
var TEX={};
function canvasTex(w,h,fn,rx,ry){
 var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);
 t.anisotropy=isMobile?2:4;t.colorSpace=T.SRGBColorSpace;return t;
}
function noise(x,w,h,n,alpha,light){
 for(var i=0;i<n;i++){var v=Math.random();
  x.fillStyle=light&&v>.5?'rgba(255,255,255,'+alpha+')':'rgba(0,0,0,'+alpha+')';
  x.fillRect(Math.random()*w,Math.random()*h,1.6,1.6)}
}
function makeTextures(){
 if(TEX.done)return;TEX.done=true;
 /* tarima: contrachapado oscuro con juntas modulares */
 TEX.deck=canvasTex(512,512,function(x,w,h){
  x.fillStyle='#26232b';x.fillRect(0,0,w,h);
  for(var p=0;p<8;p++){var y=p*64;var g=x.createLinearGradient(0,y,0,y+64);
   g.addColorStop(0,'#2e2a33');g.addColorStop(.5,'#242128');g.addColorStop(1,'#1c1a20');
   x.fillStyle=g;x.fillRect(0,y,w,64);
   for(var i=0;i<46;i++){x.strokeStyle='rgba(0,0,0,'+(0.05+Math.random()*.12)+')';x.beginPath();
    var yy=y+Math.random()*64;x.moveTo(0,yy);x.bezierCurveTo(w*.3,yy+3,w*.7,yy-3,w,yy);x.stroke()}
   x.fillStyle='rgba(0,0,0,.85)';x.fillRect(0,y,w,3);
   x.fillStyle='rgba(255,255,255,.06)';x.fillRect(0,y+3,w,2);}
  for(var vx=0;vx<=w;vx+=256){x.fillStyle='rgba(0,0,0,.8)';x.fillRect(vx-2,0,4,h)}
  noise(x,w,h,2600,.08,true);
 },3,2);
 /* suelo pulido: baldosas grandes con veta */
 TEX.floor=canvasTex(512,512,function(x,w,h){
  x.fillStyle='#1d1d26';x.fillRect(0,0,w,h);
  for(var ty=0;ty<2;ty++)for(var tx=0;tx<2;tx++){
   var g=x.createRadialGradient(tx*256+128,ty*256+128,20,tx*256+128,ty*256+128,210);
   g.addColorStop(0,'#2b2b38');g.addColorStop(1,'#191922');x.fillStyle=g;
   x.fillRect(tx*256+3,ty*256+3,250,250);
   for(var i=0;i<16;i++){x.strokeStyle='rgba(200,205,230,'+(0.03+Math.random()*.06)+')';x.beginPath();
    var sx=tx*256+Math.random()*256,sy=ty*256+Math.random()*256;
    x.moveTo(sx,sy);x.lineTo(sx+60-Math.random()*120,sy+26-Math.random()*52);x.stroke()}}
  x.strokeStyle='rgba(0,0,0,.9)';x.lineWidth=5;
  x.strokeRect(0,0,w,h);x.beginPath();x.moveTo(256,0);x.lineTo(256,h);x.moveTo(0,256);x.lineTo(w,256);x.stroke();
  noise(x,w,h,1400,.05,true);
 },7,6);
 /* rejilla altavoz */
 TEX.grille=canvasTex(256,256,function(x,w,h){
  x.fillStyle='#0c0c10';x.fillRect(0,0,w,h);
  for(var yy=4;yy<h;yy+=9)for(var xx=4;xx<w;xx+=9){
   var g=x.createRadialGradient(xx-1,yy-1,0,xx,yy,4);
   g.addColorStop(0,'#3d3d48');g.addColorStop(.7,'#17171e');g.addColorStop(1,'#050507');
   x.fillStyle=g;x.beginPath();x.arc(xx,yy,3.4,0,7);x.fill()}
 },2,3);
 /* tela/fondo con pliegues verticales */
 TEX.drape=canvasTex(512,256,function(x,w,h){
  for(var xx=0;xx<w;xx++){var s=.55+.45*Math.sin(xx*.11)+.18*Math.sin(xx*.031+2);
   var v=Math.round(26+34*s);x.fillStyle='rgb('+v+','+Math.round(v*.92)+','+Math.round(v*1.12)+')';
   x.fillRect(xx,0,1,h)}
  var g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.10)');
  g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');
  x.fillStyle=g;x.fillRect(0,0,w,h);noise(x,w,h,1800,.05,true);
 },4,1);
 /* piedra arcos candlelight */
 TEX.stone=canvasTex(512,512,function(x,w,h){
  x.fillStyle='#4d3b28';x.fillRect(0,0,w,h);
  var bh=64;for(var row=0;row<h/bh;row++){var off=(row%2)*85;
   for(var bx=-1;bx<4;bx++){var xx=bx*170+off,yy=row*bh;
    var tone=58+Math.random()*26;
    x.fillStyle='rgb('+Math.round(tone+22)+','+Math.round(tone*.82)+','+Math.round(tone*.55)+')';
    x.fillRect(xx+4,yy+4,162,bh-8);
    var g=x.createLinearGradient(xx,yy,xx,yy+bh);
    g.addColorStop(0,'rgba(255,230,190,.13)');g.addColorStop(1,'rgba(0,0,0,.28)');
    x.fillStyle=g;x.fillRect(xx+4,yy+4,162,bh-8)}}
  noise(x,w,h,5200,.09,true);
 },3,1.4);
 /* mantel */
 TEX.cloth=canvasTex(256,256,function(x,w,h){
  x.fillStyle='#efe8da';x.fillRect(0,0,w,h);
  for(var i=0;i<w;i+=4){x.fillStyle=i%8?'rgba(0,0,0,.035)':'rgba(255,255,255,.16)';x.fillRect(i,0,2,h);x.fillRect(0,i,w,2)}
  noise(x,w,h,700,.04,false);
 },2,2);
 /* halo suave (sprites bloom/velas/lentes) */
 TEX.glow=canvasTex(128,128,function(x,w,h){
  var g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');
  g.addColorStop(.6,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);
 });
 TEX.glow.wrapS=TEX.glow.wrapT=T.ClampToEdgeWrapping;
}

/* ---------- materiales / primitivas (geometrías compartidas) ---------- */
var MATC={},GEOC={};
function mat(c,r,m,extra){
 var k=c+'|'+r+'|'+m+'|'+(extra?JSON.stringify(extra):'');
 if(!MATC[k])MATC[k]=new T.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.75:r,metalness:m||0,envMapIntensity:.55},extra||{}));
 return MATC[k];
}
function texMat(tex,c,r,m,extra){
 return new T.MeshStandardMaterial(Object.assign({map:tex,color:c==null?0xffffff:c,roughness:r,metalness:m||0,envMapIntensity:.6},extra||{}));
}
function geoBox(w,h,d){var k='b'+w+','+h+','+d;return GEOC[k]||(GEOC[k]=new T.BoxGeometry(w,h,d))}
function geoCyl(rt,rb,h,seg){var k='c'+rt+','+rb+','+h+','+(seg||20);return GEOC[k]||(GEOC[k]=new T.CylinderGeometry(rt,rb,h,seg||20))}
function geoSph(r,w,h){var k='s'+r+','+(w||16)+','+(h||12);return GEOC[k]||(GEOC[k]=new T.SphereGeometry(r,w||16,h||12))}
function mesh(g,m,x,y,z,parent){
 var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);
 o.castShadow=true;o.receiveShadow=true;(parent||world).add(o);return o;
}
function box(w,h,d,c,x,y,z,r,m,parent){return mesh(geoBox(w,h,d),mat(c,r,m),x,y,z,parent)}
function cyl(rt,rb,h,c,x,y,z,seg,parent){return mesh(geoCyl(rt,rb,h,seg),mat(c,.55,.25),x,y,z,parent)}
var GLOWC={};
function glowMat(color,opacity){var k=color+'|'+opacity;
 return GLOWC[k]||(GLOWC[k]=new T.SpriteMaterial({map:TEX.glow,color:color,transparent:true,opacity:opacity,
  blending:T.AdditiveBlending,depthWrite:false}))}
function glowSprite(color,scale,opacity,x,y,z,parent){
 var s=new T.Sprite(glowMat(color,opacity));
 s.scale.set(scale,scale,1);s.position.set(x,y,z);(parent||world).add(s);return s;
}
/* haz volumétrico: cono con shader, más denso en el eje y cerca de la lente */
function beamMesh(color,len,radius,opacity){
 var geo=new T.ConeGeometry(radius,len,isMobile?16:22,1,true);geo.translate(0,-len/2,0);
 var m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{uColor:{value:new T.Color(color)},uOpacity:{value:opacity},uLen:{value:len}},
  vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vV;'+
   'void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);'+
   'vN=normalMatrix*normal;vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 uColor;uniform float uOpacity;varying vec2 vUv;varying vec3 vN;varying vec3 vV;'+
   'void main(){float axial=pow(vUv.y,1.7);'+
   'float fres=abs(dot(normalize(vN),normalize(vV)));'+
   'float a=uOpacity*axial*(0.25+0.75*fres);'+
   'gl_FragColor=vec4(uColor,a);}'});
 var o=new T.Mesh(geo,m);o.renderOrder=5;return o;
}
function lightPool(color,x,z,scale,opacity){
 var pk='pool'+color+'|'+opacity;
 if(!MATC[pk])MATC[pk]=new T.MeshBasicMaterial({map:TEX.glow,color:color,transparent:true,opacity:opacity,
   blending:T.AdditiveBlending,depthWrite:false});
 var p=new T.Mesh(new T.CircleGeometry(1,24),MATC[pk]);
 p.rotation.x=-Math.PI/2;p.position.set(x,.045,z);p.scale.set(scale,scale*.72,1);
 p.renderOrder=2;world.add(p);pools.push(p);return p;
}

/* ---------- piezas ---------- */
function truss(x,z,h){
 var g=new T.Group(),m=mat(0xb8bcc6,.3,.9);
 [[-.16,-.16],[.16,-.16],[-.16,.16],[.16,.16]].forEach(function(p){
  mesh(geoCyl(.035,.035,h,10),m,p[0],h/2,p[1],g)});
 for(var y=.28;y<h;y+=.78){
  var ring=mesh(new T.TorusGeometry(.225,.02,6,4),m,0,y,0,g);
  ring.rotation.x=Math.PI/2;ring.rotation.z=Math.PI/4;
  /* diagonales */
  [[-.16,-.16,.16,-.16],[.16,-.16,.16,.16],[.16,.16,-.16,.16],[-.16,.16,-.16,-.16]].forEach(function(d){
   var len=Math.hypot(d[2]-d[0],.78,d[3]-d[1]);
   var diag=mesh(geoCyl(.013,.013,len,6),m,(d[0]+d[2])/2,y+.39,(d[1]+d[3])/2,g);
   diag.rotation.z=Math.atan2(d[2]-d[0],.78);diag.rotation.x=-Math.atan2(d[3]-d[1],.78);
  });
 }
 /* base con ruedas */
 box(.62,.09,.62,0x1a1a20,0,.05,0,.5,.6,g);
 g.position.set(x,0,z);world.add(g);return g;
}
function speakerCab(w,h,d){
 var g=new T.Group();
 var body=mesh(geoBox(w,h,d),mat(0x121218,.62,.15),0,0,0,g);
 /* rejilla frontal con textura */
 var grille=mesh(new T.PlaneGeometry(w*.92,h*.92),
  texMat(TEX.grille,0xffffff,.85,.25),0,0,d/2+.012,g);
 grille.castShadow=false;
 /* conos tras la rejilla (silueta) */
 var n=h>.8?2:1;
 for(var i=0;i<n;i++){
  var cy=n===1?0:(i===0?h*.24:-h*.26),cr=Math.min(w,h)*.3;
  var ring=mesh(new T.TorusGeometry(cr,.028,6,20),mat(0x2e2e38,.7,.2),0,cy,d/2+.02,g);
  var cone=mesh(geoCyl(cr*.28,cr,.09,24),mat(0x1e1e26,.92,0),0,cy,d/2+.01,g);
  cone.rotation.x=Math.PI/2;
  var dust=mesh(geoSph(cr*.34,16,12),mat(0x3c3c48,.45,.35),0,cy,d/2+.055,g);
  dust.scale.z=.55;
 }
 /* bocina agudos */
 var horn=mesh(geoBox(w*.42,h*.14,.05),mat(0x08080c,.8,.1),0,h*.4,d/2+.02,g);
 /* asas laterales + placa */
 if(!isMobile){[-1,1].forEach(function(s){box(.04,h*.3,d*.42,0x08080c,s*(w/2+.012),0,0,.7,.3,g)});
 box(w*.34,.05,.02,0xd8b25c,0,-h*.43,d/2+.025,.35,.85,g);}
 return g;
}
function speaker(x,y,z,ry){
 var g=speakerCab(.62,.98,.56);g.position.set(x,y,z);g.rotation.y=ry||0;world.add(g);return g;
}
var SKIN=[0xe8bfa4,0xc9a186,0xa97a5c,0x7d563c,0xf0cdb2];
var HAIRC=[0x1c130c,0x2a1c12,0x4a2f18,0x111111,0x8a6a3a,0xb9b3a8,0x6e3b22];
function person(x,z,c,ry,seated){
 var g=new T.Group(),skin=pick(SKIN),hair=pick(HAIRC),female=rnd()<.48;
 var hipY=seated?.5:.92;
 /* piernas */
 if(seated){
  [-1,1].forEach(function(s){
   var th=mesh(geoCyl(.065,.075,.44,10),mat(0x23232e,.9),s*.1,hipY,-.2,g);th.rotation.x=Math.PI/2.25;
   mesh(geoCyl(.05,.06,.46,10),mat(0x23232e,.9),s*.1,.24,-.4,g);
  });
 }else{
  [-1,1].forEach(function(s){
   var leg=mesh(geoCyl(.06,.085,hipY,10),mat(female&&rnd()<.4?skin:0x23232e,.9),s*.095,hipY/2,0,g);
   leg.rotation.z=s*.03;
   if(!isMobile)box(.1,.06,.24,0x141418,s*.1,.03,-.05,.6,.2,g);
  });
  if(female&&rnd()<.45){ /* falda/vestido */
   var skirt=mesh(geoCyl(.17,.3,.52,18),mat(c,.88),0,hipY-.12,0,g);
  }
 }
 /* torso con hombros */
 var torso=mesh(geoCyl(.155,.19,.62,16),mat(c,.88),0,hipY+.31,0,g);
 torso.scale.z=.72;
 var sh=mesh(geoSph(.19,16,12),mat(c,.88),0,hipY+.58,0,g);sh.scale.set(1.25,.62,.78);
 /* brazos */
 [-1,1].forEach(function(s){
  var arm=mesh(geoCyl(.045,.055,.58,10),mat(c,.88),s*.24,hipY+.3,seated?-.08:0,g);
  arm.rotation.z=s*(seated?.28:.14);if(seated)arm.rotation.x=-.65;
  if(!isMobile)mesh(geoSph(.05,10,8),mat(skin,.7),s*.3,hipY+(seated?.12:.02),seated?-.3:0,g);
 });
 /* cabeza, pelo, cuello */
 mesh(geoCyl(.05,.06,.1,10),mat(skin,.7),0,hipY+.68,0,g);
 var head=mesh(geoSph(.145,20,16),mat(skin,.62),0,hipY+.84,0,g);head.scale.set(.92,1.06,.98);
 var hairM=mesh(geoSph(.152,20,14),mat(hair,.94),0,hipY+.885,.018,g);
 hairM.scale.set(.98,female?1.22:.92,1.02);
 if(female&&!isMobile){var back=mesh(geoBox(.24,.42,.09),mat(hair,.94),0,hipY+.6,.13,g);back.rotation.x=.06}
 g.position.set(x,0,z);g.rotation.y=ry||0;
 g.scale.setScalar(.93+rnd()*.13);world.add(g);return g;
}
function chair(x,z,ry,gold){
 var g=new T.Group(),m=mat(gold?0x8a6d34:0x2b2b33,.45,gold?.75:.35);
 var seat=mesh(geoBox(.44,.055,.42),mat(gold?0x6e1f2a:0x35353f,.85),0,.46,0,g);
 var back=mesh(geoBox(.42,.52,.05),mat(gold?0x6e1f2a:0x35353f,.85),0,.8,.2,g);
 box(.46,.045,.06,gold?0xd8b25c:0x44444f,0,1.07,.2,.35,.8,g);
 [-.19,.19].forEach(function(dx){mesh(geoBox(.035,.46,.36),m,dx,.23,0,g)});
 g.position.set(x,0,z);g.rotation.y=ry||0;world.add(g);return g;
}
function movingHead(x,y,z,color){
 var g=new T.Group();
 box(.36,.16,.36,0x14141a,0,.08,0,.45,.5,g);            /* base */
 box(.3,.06,.3,0x1e1e26,0,.19,0,.4,.6,g);
 [-1,1].forEach(function(s){                              /* brazos yoke */
  var arm=box(.07,.46,.12,0x17171f,s*.2,.42,0,.45,.55,g);arm.rotation.z=-s*.1});
 var head=mesh(geoCyl(.16,.19,.44,20),mat(0x101016,.42,.55),0,.5,0,g);
 head.rotation.x=Math.PI/2.6;
 var lens=mesh(geoCyl(.125,.145,.06,24),
  new T.MeshStandardMaterial({color:0x111111,emissive:color,emissiveIntensity:2.6,roughness:.2}),
  0,.4,.2,g);
 lens.rotation.x=Math.PI/2.6;
 glowSprite(color,.85,.5,0,.38,.3,g);
 g.position.set(x,y,z);world.add(g);return g;
}


/* ---------- v3: foto real, detalle equipo, atmósfera ---------- */
function photoBackdrop(){
 var url=photoURL(PHOTOS[S.preset]||PHOTOS.concierto);
 var geo=new T.PlaneGeometry(42,16);
 var m=new T.MeshBasicMaterial({color:0x8a7a68,transparent:true,opacity:.66,depthWrite:false,fog:false});
 var bg=new T.Mesh(geo,m);bg.position.set(0,6.2,-5.28);bg.renderOrder=-2;world.add(bg);
 new T.TextureLoader().load(url,function(tex){
  tex.colorSpace=T.SRGBColorSpace;m.map=tex;m.color.set(0xc4b096);m.needsUpdate=true;
 },undefined,function(){m.opacity=.16});
 /* velo oscuro para integrar la foto con la escena 3D */
 var veil=new T.Mesh(new T.PlaneGeometry(42,16),
  new T.MeshBasicMaterial({color:0x05050c,transparent:true,opacity:.34,depthWrite:false,fog:false}));
 veil.position.set(0,6.2,-5.24);veil.renderOrder=-1;world.add(veil);
}
function cable(points,r){
 var curve=new T.CatmullRomCurve3(points.map(function(p){return new T.Vector3(p[0],p[1],p[2])}));
 var o=new T.Mesh(new T.TubeGeometry(curve,32,r||.022,6),mat(0x0a0a0e,.85,.1));
 o.castShadow=true;world.add(o);return o;
}
function flightcase(x,z,ry,stack){
 for(var i=0;i<(stack||1);i++){
  var g=new T.Group(),y=.34+i*.68;
  box(1.05,.64,.68,0x17171f,0,0,0,.5,.45,g);
  [-.5,.5].forEach(function(dx){box(.055,.66,.7,0xb8bcc6,dx,0,0,.3,.9,g)});
  [-.3,.3].forEach(function(dz){box(1.07,.055,.055,0xb8bcc6,0,.3,dz,.3,.9,g)});
  box(.34,.12,.03,0xd8b25c,0,.05,.36,.35,.85,g);
  [-.28,.28].forEach(function(dx){box(.12,.16,.04,0x9aa0aa,dx,.16,.36,.3,.9,g)});
  if(i===0)[[-.42,-.24],[.42,-.24],[-.42,.24],[.42,.24]].forEach(function(p){
   var w=mesh(geoCyl(.085,.085,.05,14),mat(0x0c0c10,.8,.2),p[0],-.36,p[1],g);w.rotation.z=Math.PI/2});
  g.position.set(x,y+.1,z);g.rotation.y=ry||0;world.add(g);
 }
}
function micStand(x,z,topY,ry){
 var g=new T.Group();
 mesh(geoCyl(.24,.28,.035,20),mat(0x14141a,.45,.6),0,.02,0,g);
 mesh(geoCyl(.016,.016,1.5,8),mat(0x2c2c36,.35,.8),0,.78,0,g);
 var boom=mesh(geoCyl(.013,.013,.85,8),mat(0x2c2c36,.35,.8),.3,1.62,0,g);boom.rotation.z=1.05;
 var mic=mesh(geoCyl(.035,.045,.24,12),mat(0x1a1a22,.6,.4),.66,1.82,0,g);mic.rotation.z=1.05;
 mesh(geoSph(.055,12,10),mat(0x3a3a46,.95,0),.75,1.9,0,g);
 g.position.set(x,topY,z);g.rotation.y=ry||0;world.add(g);return g;
}
function grandPiano(x,z,topY){
 var g=new T.Group(),black=mat(0x0b0b10,.18,.35,{envMapIntensity:1.3});
 var shape=new T.Shape();
 shape.moveTo(-.75,-.7);shape.lineTo(.75,-.7);shape.lineTo(.75,.35);
 shape.bezierCurveTo(.75,1.05,.1,1.35,-.75,1.15);shape.closePath();
 var body=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:true,bevelSize:.03,bevelThickness:.03}),black);
 body.rotation.x=-Math.PI/2;body.position.y=1.02;body.castShadow=true;body.receiveShadow=true;g.add(body);
 var lid=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:false}),black);
 lid.rotation.x=-Math.PI/2;lid.rotation.y=0;lid.position.set(-.72,1.36,-.1);lid.rotation.z=.5;lid.castShadow=true;g.add(lid);
 var stick=mesh(geoCyl(.018,.018,.85,8),mat(0x6b4a26,.7,0),.35,1.35,.35,g);stick.rotation.z=-.5;
 box(1.34,.07,.34,0xf4ecd9,0,.98,-.82,.35,.05,g);
 for(var k=0;k<(isMobile?11:22);k++)box(.035,.025,.2,0x111116,-.6+k*(isMobile?.114:.057),1.025,-.86,.4,.1,g);
 [[-.62,-.55],[.62,-.55],[.35,1.05]].forEach(function(p){
  mesh(geoCyl(.055,.04,.98,12),black,p[0],.49,p[1],g);
  mesh(geoSph(.06,10,8),mat(0xd8b25c,.3,.9),p[0],.05,p[1],g)});
 box(.85,.09,.34,0x14141c,0,.5,-1.35,.5,.3,g);
 [[-.36,-1.48],[.36,-1.48],[-.36,-1.22],[.36,-1.22]].forEach(function(p){
  mesh(geoCyl(.025,.025,.5,8),black,p[0],.25,p[1],g)});
 glowSprite(0xffc98a,2.6,.22,0,1.25,0,g);
 g.position.set(x,topY,z);g.rotation.y=.5;world.add(g);return g;
}
function foregroundSilhouettes(){
 if(isMobile&&S.view!=='publico')return;
 var m=new T.MeshBasicMaterial({map:TEX.glow,color:0x030308,transparent:true,opacity:.88,depthWrite:false});
 [[-4.6,10.6,3.4],[4.9,11.2,3.9],[-1.8,12.4,2.6],[2.4,12.8,2.9]].forEach(function(p){
  var head=new T.Mesh(new T.CircleGeometry(.62,28),m);
  head.position.set(p[0],.75,p[1]);head.scale.set(1,p[2]/2.4,1);head.renderOrder=8;world.add(head);
  var sh=new T.Mesh(new T.CircleGeometry(1.05,28),m);
  sh.position.set(p[0],-.25,p[1]);sh.scale.set(1.35,.85,1);sh.renderOrder=8;world.add(sh);
 });
}
function smokeLayer(){
 smoke=[];
 var n=isMobile?6:12;
 for(var i=0;i<n;i++){
  var sp=glowSprite(i%3?0xcfd8ff:0xffe2b8,5+rnd()*7,.045+rnd()*.05,
   (rnd()-.5)*18,.5+rnd()*1.7,-2+rnd()*10);
  sp.material=sp.material.clone();sp.material.blending=T.NormalBlending;sp.renderOrder=4;
  smoke.push({sp:sp,ph:rnd()*9,base:sp.position.x});
 }
}
function mirrorStreaks(){
 /* reflejo espejo simulado: estelas verticales bajo LED y escenario */
 if(S.led){
  var L=LED[S.led];
  var refl=new T.Mesh(new T.PlaneGeometry(L.w*.92,3.6),
   new T.MeshBasicMaterial({map:TEX.glow,color:S.preset==='congreso'?0x3a7bd8:0xff8a3d,
    transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));
  refl.rotation.x=-Math.PI/2;refl.position.set(0,.055,.6);refl.renderOrder=2;world.add(refl);
 }
 for(var i=0;i<9;i++){
  var st=new T.Mesh(new T.PlaneGeometry(.16,2.6+rnd()*2),
   new T.MeshBasicMaterial({map:TEX.glow,color:0xffd9a0,transparent:true,opacity:.13,
    blending:T.AdditiveBlending,depthWrite:false}));
  st.rotation.x=-Math.PI/2;st.position.set((rnd()-.5)*13,.05,1+rnd()*7);st.renderOrder=2;world.add(st);
 }
}

/* ---------- escena ---------- */
function build(){
 if(!T||!scene)return;
 seed=7;
 if(ledVideo){try{ledVideo.pause()}catch(e){}ledVideo=null}
 if(world){scene.remove(world);var keepG=new Set(Object.values(GEOC)),keepM=new Set(Object.values(MATC));
  world.traverse(function(o){
  if(o.geometry&&!keepG.has(o.geometry))o.geometry.dispose();
  if(o.material&&o.material.dispose&&!keepM.has(o.material))o.material.dispose()})}
 world=new T.Group();scene.add(world);beams=[];candles=[];pools=[];
 var st=S.stage?STAGE[S.stage]:{w:5,d:3,h:0};
 var candle=S.preset==='candlelight',gala=S.preset==='gala',cong=S.preset==='congreso';
 scene.background=new T.Color(candle?0x171009:(S.preset==='concierto'?0x070714:0x0d0d18));
 scene.fog=new T.FogExp2(scene.background,candle?.016:.013);
 photoBackdrop();
 /* suelo pulido con reflejo ambiental + alfombra */
 var floor=mesh(new T.PlaneGeometry(52,44),
  texMat(TEX.floor,gala?0xb99f7e:0xffffff,.07,.72,{envMapIntensity:1.7}),0,0,4);
 floor.rotation.x=-Math.PI/2;floor.castShadow=false;
 var carpet=mesh(geoBox(Math.max(st.w+3.4,7.4),.035,15.5),
  mat(candle?0x4a2c1a:(cong?0x1d2c4e:(gala?0x4a2436:0x2a1c3a)),.96,0),0,.018,4.6);
 carpet.castShadow=false;
 /* fondo venue: drapeado / piedra con arcos */
 var wall=mesh(new T.PlaneGeometry(38,12),
  texMat(candle?TEX.stone:TEX.drape,candle?0xffffff:(gala?0xcbb59a:(cong?0x9fb4d8:0xb9a8d8)),.94,0),
  0,6,-5.4);
 wall.castShadow=false;wall.material.transparent=true;wall.material.opacity=candle?.5:.3;
 var wallL=mesh(new T.PlaneGeometry(30,12),texMat(candle?TEX.stone:TEX.drape,0x8f8fa8,.95,0),-15,6,4);
 wallL.rotation.y=Math.PI/2.6;wallL.castShadow=false;
 var wallR=wallL.clone();wallR.position.x=15;wallR.rotation.y=-Math.PI/2.6;world.add(wallR);
 if(candle){
  for(var i=-2;i<=2;i++){
   var arch=mesh(new T.TorusGeometry(1.55,.2,12,28,Math.PI),
    texMat(TEX.stone,0xd8c2a4,.92,0),i*5.6,4.7,-5.05);
   [-1.55,1.55].forEach(function(dx){
    mesh(geoCyl(.3,.36,4.7,14),texMat(TEX.stone,0xcbb28e,.92,0),i*5.6+dx,2.35,-5.05);
    box(.85,.32,.85,0x5d4630,i*5.6+dx,4.82,-5.05,.9,0);
    box(.9,.3,.9,0x5d4630,i*5.6+dx,.15,-5.05,.9,0);
   });
   /* vidriera cálida tras arco central */
   if(i===0){
    var win=mesh(new T.PlaneGeometry(2.5,4.4),
     new T.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),
     0,2.6,-5.3);win.castShadow=false;
    glowSprite(0xffa64d,6,.32,0,2.8,-4.9);
   }
  }
 }else{
  for(var j=-3;j<=3;j++){
   box(.3,10,.3,0x23232f,j*4.9,5,-5.1,.6,.4);
   box(.36,.5,.36,0xd8b25c,j*4.9,9.6,-5.1,.35,.85);
  }
 }
 /* escenario: tarima modular con textura, faldón y tira LED */
 if(S.stage){
  box(st.w,st.h,st.d,0x17171f,0,st.h/2,-1.2,.6,.3);
  var deck=mesh(geoBox(st.w+.14,.08,st.d+.14),texMat(TEX.deck,0xffffff,.42,.18,{envMapIntensity:.8}),
   0,st.h+.04,-1.2);
  var skirt=mesh(new T.PlaneGeometry(st.w,st.h),
   texMat(TEX.drape,0x2a2a38,.95,0),0,st.h/2,-1.2+st.d/2+.075);
  skirt.castShadow=false;
  var strip=mesh(geoBox(st.w,.035,.035),
   new T.MeshStandardMaterial({color:0x111111,emissive:0xd8b25c,emissiveIntensity:2.2,roughness:.4}),
   0,st.h+.02,-1.2+st.d/2+.1);
  strip.castShadow=false;
  glowSprite(0xd8b25c,st.w*.9,.16,0,st.h+.1,-1.2+st.d/2+.35);
  for(var mx=-st.w/2+1;mx<st.w/2;mx+=2)box(.045,st.h,.045,0x9aa0aa,mx,st.h/2,-1.2+st.d/2+.03,.35,.85);
 }
 var topY=S.stage?st.h+.08:0;
 /* pantalla LED con marco, bloom y reflejo en suelo */
 if(S.led){
  var L=LED[S.led],ly=topY+L.h/2+.6;
  box(L.w+.22,L.h+.22,.18,0x0a0a0e,0,ly,-3.6,.4,.55);
  box(L.w+.3,.07,.24,0x1c1c26,0,ly+L.h/2+.14,-3.6,.4,.6);
  var cv=document.createElement('canvas');cv.width=isMobile?512:640;cv.height=Math.round(cv.width*L.h/L.w);
  ledCtx=cv.getContext('2d');ledTex=new T.CanvasTexture(cv);ledTex.colorSpace=T.SRGBColorSpace;
  ledImg=new Image();ledImg.crossOrigin='anonymous';
  ledImg.onload=function(){drawLED(0)};ledImg.src=photoURL(PHOTOS[S.preset]||PHOTOS.concierto);
  if(!isMobile&&Q.tier===0&&!reduced&&!navigator.webdriver&&S.preset!=='congreso'){
   try{ledVideo=document.createElement('video');ledVideo.muted=true;ledVideo.loop=true;
   ledVideo.playsInline=true;ledVideo.crossOrigin='anonymous';
   ledVideo.src=photoURL(S.preset==='candlelight'?'/portfolio-video-candlelight.mp4':'/portfolio-video-hotelpalace.mp4');
   ledVideo.play().catch(function(){});}catch(e){ledVideo=null}
  }else ledVideo=null;
  var scr=mesh(new T.PlaneGeometry(L.w,L.h),
   new T.MeshBasicMaterial({map:ledTex,toneMapped:false}),0,ly,-3.5);
  scr.castShadow=false;
  var halo=mesh(new T.PlaneGeometry(L.w*1.24,L.h*1.34),
   new T.MeshBasicMaterial({map:TEX.glow,color:cong?0x4d8dff:0xff9a4d,transparent:true,opacity:.34,
    blending:T.AdditiveBlending,depthWrite:false}),0,ly,-3.44);
  halo.castShadow=false;halo.renderOrder=3;
  glowSprite(cong?0x4d8dff:0xff9a4d,L.w*1.15,.3,0,ly,-3.3);
  lightPool(cong?0x3a6fd8:0xb85e28,0,-.4,L.w*.95,.34);
  var glow=new T.PointLight(cong?0x7fb4ff:0xffb45c,30,L.w*5,1.8);
  glow.position.set(0,ly,-2.1);world.add(glow);
 } else ledCtx=null;
 /* truss frontal + cabezas móviles + haces volumétricos */
 var tw=Math.max(st.w/2+.95,3.5),th=topY+4.7;
 truss(-tw,-3,th);truss(tw,-3,th);
 var bm=mat(0xb8bcc6,.3,.9);
 [0,-.44].forEach(function(dy){
  var bar=mesh(geoCyl(.07,.07,tw*2,12),bm,0,th+dy,-3);bar.rotation.z=Math.PI/2;
 });
 for(var bx=-tw+.4;bx<tw;bx+=.8){
  var diag=mesh(geoCyl(.016,.016,.62,6),bm,bx,th-.22,-3);diag.rotation.z=.9;
 }
 var cols=candle?[0xffb45c,0xffcf8a]:cong?[0x7fb4ff,0xffffff,0x4d7dff]:gala?[0xffc46b,0xff8ac2,0x9a7bff]:[0xff3d7e,0x37c8ff,0xffb02e,0x8a5cff];
 var heads=S.lights===1?2:(S.lights===2?4:6);
 for(var hi=0;hi<heads;hi++){
  var hx=heads===1?0:-tw+.75+(tw*2-1.5)*(hi/(heads-1)),col=cols[hi%cols.length];
  movingHead(hx,th-1.02,-3,col);
  var targetX=hx*.32,targetZ=2.9;
  var origin=new T.Vector3(hx,th-.62,-2.78);
  var target=new T.Vector3(targetX,0,targetZ);
  var len=origin.distanceTo(target);
  var beam=beamMesh(col,len,candle?.85:1.25,candle?.3:.5);
  beam.position.copy(origin);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),
   target.clone().sub(origin).normalize());
  world.add(beam);
  var inner=null;
  if(!isMobile){inner=beamMesh(0xffffff,len,.42,candle?.16:.24);
  inner.position.copy(origin);inner.quaternion.copy(beam.quaternion);world.add(inner);}
  beams.push({beam:beam,inner:inner,origin:origin,target:target,ph:hi*1.35,
   pool:lightPool(col,targetX,targetZ,1.7,candle?.26:.4)});
  if(hi<2){var spot=new T.SpotLight(col,candle?26:68,30,.42,.75,1.35);
  spot.position.copy(origin);spot.target.position.copy(target);
  world.add(spot);world.add(spot.target);}
 }
 /* pars uplight con haz fino */
 var pars=LI[S.lights].n;
 for(var pi=0;pi<pars;pi++){
  var px=-tw+(tw*2)*(pars===1?.5:pi/(pars-1)),pc=cols[pi%cols.length];
  var par=mesh(geoCyl(.13,.16,.34,16),mat(0x121218,.45,.55),px,.2,-4.55);
  par.rotation.x=-.35;
  var plens=mesh(geoCyl(.115,.115,.03,20),
   new T.MeshStandardMaterial({color:0x111111,emissive:pc,emissiveIntensity:2.4,roughness:.25}),
   px,.36,-4.47);
  plens.rotation.x=-.35+Math.PI/2;
  glowSprite(pc,.7,.42,px,.42,-4.42);
  var up=beamMesh(pc,5.2,.8,.2);up.position.set(px,.4,-4.5);
  up.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(0,1,-.12).normalize());
  world.add(up);
  lightPool(pc,px,-4.2,.95,.3);
 }
 /* PA: line array curvado con frame, subs con rejilla */
 var px2=tw+.85;
 if(S.pa===1){
  [-1,1].forEach(function(side){
   speaker(side*px2,1.62,-1.35,-side*.15);
   mesh(geoCyl(.035,.035,1.18,10),mat(0x33333d,.4,.7),side*px2,.59,-1.35);
   [-.42,.42].forEach(function(dx){
    var leg=mesh(geoCyl(.022,.022,.95,8),mat(0x33333d,.4,.7),side*px2+dx*.7,.22,-1.35);
    leg.rotation.z=dx>0?-.72:.72});
  });
 }else{
  var n=S.pa===2?4:6;
  [-1,1].forEach(function(side){
   var frame=box(1.06,.12,.78,0x1c1c26,side*px2,topY+4.32,-2.25,.4,.7);
   frame.rotation.y=-side*.13;
   [-.42,.42].forEach(function(dx){
    mesh(geoCyl(.018,.018,1.1,8),mat(0x9aa0aa,.35,.9),
     side*px2+dx,topY+4.85,-2.25)});
   for(var si=0;si<n;si++){
    var cab=speakerCab(1.02,.62,.62);
    cab.position.set(side*px2,topY+3.92-si*.64,-2.25+si*.045);
    cab.rotation.y=-side*.13;cab.rotation.x=.06+si*.085;
    world.add(cab);
   }
   [0,1].forEach(function(si2){
    var sub=speakerCab(1.12,.92,.92);
    sub.position.set(side*px2,.47+si2*.94,-1.65);sub.rotation.y=-side*.08;
    world.add(sub);
   });
  });
 }
 /* mesa de control / DJ con portátiles y mezclador */
 box(2.05,.09,.78,0x1a1a22,0,topY+1.04,.15,.35,.55);
 box(1.85,topY+1,.6,0x101018,0,(topY+1)/2,.15,.6,.3);
 var frontGlow=mesh(geoBox(1.7,.05,.03),
  new T.MeshStandardMaterial({color:0x111111,emissive:0xd8b25c,emissiveIntensity:1.7,roughness:.4}),
  0,topY+.82,.47);frontGlow.castShadow=false;
 [-.52,.52].forEach(function(lx){
  var lap=box(.6,.035,.42,0x2c2c38,lx,topY+1.1,.18,.3,.7);lap.rotation.x=-.06;
  var scr2=box(.6,.4,.025,0x14141c,lx,topY+1.3,.38,.3,.7);scr2.rotation.x=.32;
  var disp=mesh(new T.PlaneGeometry(.54,.34),
   new T.MeshBasicMaterial({color:cong?0x9fd0ff:0xffc98a,toneMapped:false}),lx,topY+1.3,.395);
  disp.rotation.x=.32;disp.castShadow=false;
 });
 box(.52,.07,.4,0x22222c,0,topY+1.12,.12,.4,.6);
 for(var knob=0;knob<8;knob++)
  mesh(geoCyl(.018,.018,.03,8),mat(cols[knob%cols.length],.4,.3),
   -.2+knob*.057,topY+1.17,.12);
 var dj=person(0,-.72,0x1d1d28,0);dj.position.y=topY;
 /* monitores cuña escenario */
 [-1.6,1.6].forEach(function(wx){
  var wedge=speakerCab(.62,.42,.5);
  wedge.position.set(wx,topY+.2,1.15);wedge.rotation.x=-.5;world.add(wedge);
 });
 /* velas candlelight con cristal y halo */
 if(candle){
  var glassMat=new T.MeshStandardMaterial({color:0xffe2b0,transparent:true,opacity:.32,
   roughness:.08,metalness:0,envMapIntensity:1.4});
  var candleN=isMobile?70:110;
  for(var ci=0;ci<candleN;ci++){
   var cx=(rnd()-.5)*(st.w+5.4),cz=-3.9+rnd()*7.2;
   if(Math.abs(cx)<1.35&&cz>-.7)continue;
   var ch=.13+rnd()*.34;
   mesh(geoCyl(.045,.05,ch+.07,10),isMobile?mat(0xf0dfba,.4,0):glassMat,cx,(ch+.07)/2,cz).castShadow=false;
   if(!isMobile)mesh(geoCyl(.034,.038,ch,10),mat(0xf5e7ca,.55,0),cx,ch/2,cz).castShadow=false;
   var fl=mesh(geoSph(.032,10,10),
    new T.MeshBasicMaterial({color:0xffd98a,toneMapped:false}),cx,ch+.075,cz);
   fl.scale.y=2;fl.castShadow=false;
   var halo=(isMobile&&ci%2)?null:glowSprite(0xffa64d,.42,.5,cx,ch+.09,cz);
   if(halo)halo.material=halo.material.clone();
   candles.push({fl:fl,halo:halo,ph:rnd()*9});
   if(ci%9===0)lightPool(0xff9a3d,cx,cz,.55,.22);
  }
  var warm=new T.PointLight(0xffa64d,42,27,1.65);warm.position.set(0,2.7,1.2);world.add(warm);
  if(!isMobile){var warm2=new T.PointLight(0xffc98a,20,18,1.7);warm2.position.set(0,1.6,-3);world.add(warm2);}
 }
 /* polvo/humo en los haces */
 if(!reduced){
  var dn=isMobile?140:320,pos=new Float32Array(dn*3);
  for(var di=0;di<dn;di++){
   pos[di*3]=(rnd()-.5)*17;pos[di*3+1]=.3+rnd()*5.4;pos[di*3+2]=-4+rnd()*11;
  }
  var dg=new T.BufferGeometry();
  dg.setAttribute('position',new T.BufferAttribute(pos,3));
  dust=new T.Points(dg,new T.PointsMaterial({map:TEX.glow,color:0xffe8c8,size:.055,
   transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  dust.renderOrder=6;world.add(dust);
 }else dust=null;
 /* público variado */
 var palette=[0x2e3a52,0x5a2e3a,0x2e4a3a,0x6b5636,0x3a2e52,0x74392b,0x28424e,0x8a7a5a,
  0x7a2436,0x1f4d4a,0xc7b299,0x333a45,0x9a5b7a,0x40513b];
 var count=Math.min(Math.round(S.people/6),isMobile?62:115);
 if(S.audience==='mesas'){
  var tables=Math.min(Math.max(Math.round(S.people/60),4),12);
  for(var ti=0;ti<tables;ti++){
   var tx=-6.6+(ti%4)*4.4,tz=4.7+Math.floor(ti/4)*3.7;
   var cloth=mesh(geoCyl(1.08,1.16,.78,30),texMat(TEX.cloth,0xffffff,.92,0),tx,.39,tz);
   mesh(geoCyl(1.1,1.1,.045,30),texMat(TEX.cloth,0xffffff,.85,0),tx,.8,tz);
   /* centro de mesa + copas/platos */
   mesh(geoCyl(.09,.13,.34,14),mat(0xd8b25c,.3,.85),tx,.99,tz);
   for(var fi=0;fi<(isMobile?5:7);fi++){
    var fa=fi/7*Math.PI*2;
    mesh(geoSph(.085,10,8),mat(pick([0xe88ca0,0xf3e5c8,0xc94f6d,0x9a7bff]),.85),
     tx+Math.cos(fa)*.17,1.2+((fi%3)*.05),tz+Math.sin(fa)*.17);
   }
   glowSprite(0xffc98a,.8,.34,tx,1.15,tz);
   for(var ci2=0;ci2<6;ci2++){
    var a=ci2/6*Math.PI*2+.35;
    chair(tx+Math.cos(a)*1.5,tz+Math.sin(a)*1.5,-a-Math.PI/2,true);
    mesh(geoCyl(.14,.14,.018,18),mat(0xf6f1e6,.35,.1),
     tx+Math.cos(a)*.78,.835,tz+Math.sin(a)*.78).castShadow=false;
    if(!isMobile)mesh(geoCyl(.035,.05,.13,10),
     new T.MeshStandardMaterial({color:0xdfeaf2,transparent:true,opacity:.45,roughness:.05,envMapIntensity:1.5}),
     tx+Math.cos(a+.3)*.62,.9,tz+Math.sin(a+.3)*.62).castShadow=false;
    if(ci2%2===0||rnd()<.4){
     var guest=person(tx+Math.cos(a)*1.5,tz+Math.sin(a)*1.5,
      palette[(ti*3+ci2)%palette.length],-a-Math.PI/2,true);
    }
   }
   lightPool(0xffb45c,tx,tz,1.9,.15);
  }
 }else if(S.audience==='sillas'){
  var rows=Math.min(Math.max(Math.round(count/10),4),10);
  for(var ri=0;ri<rows;ri++)for(var si2=0;si2<10;si2++){
   var sx=-5.4+si2*1.2+(si2>4?.75:0),sz=3.7+ri*1.28;
   chair(sx,sz,Math.PI,candle||gala);
   if(rnd()<.8)person(sx,sz,palette[(ri*4+si2)%palette.length],Math.PI,true);
  }
 }else{
  for(var pi2=0;pi2<count;pi2++){
   var gx=-7.2+rnd()*14.4,gz=2.5+rnd()*8.8;
   if(Math.abs(gx)<.85&&gz<4.2)continue;
   var fan=person(gx,gz,palette[pi2%palette.length],Math.PI+(rnd()-.5)*.7);
   if(rnd()<.16){ /* móvil en alto grabando */
    var ph=box(.09,.17,.02,0x111118,.3,1.85,-.18,.3,.6,fan);
    var ps=mesh(new T.PlaneGeometry(.075,.15),
     new T.MeshBasicMaterial({color:0xbfe0ff,toneMapped:false}),.3,1.85,-.165,fan);
    ps.castShadow=false;
   }
  }
 }
 /* detalle v3: flightcases, cables, micros, piano, humo, reflejos, siluetas */
 flightcase(-tw-1.9,-.4,.25,2);flightcase(tw+1.9,-.4,-.2,1);flightcase(tw+2.1,1.1,.5,2);
 cable([[-px2,.5,-1.6],[-px2+.7,.06,.4],[-1.4,.05,1.3],[0,.35,.55]]);
 cable([[px2,.5,-1.6],[px2-.7,.06,.4],[1.4,.05,1.3],[.3,.35,.55]]);
 cable([[-1.6,topY+.18,1.15],[-2.4,.05,2.2],[-.8,.05,3.1]]);
 micStand(-1.15,.55,topY,.4);micStand(1.25,.55,topY,-.5);
 if(candle)grandPiano(-1.45,-.55,topY);
 else{ /* teclado en concierto/gala */
  box(1.25,.09,.38,0x14141c,1.55,topY+1.02,-.55,.4,.5);
  box(1.12,.03,.24,0xf4ecd9,1.55,topY+1.08,-.55,.35,.05);
  [-.45,.45].forEach(function(dx){var lg=mesh(geoCyl(.02,.02,1,8),mat(0x33333d,.4,.7),1.55+dx,topY+.5,-.55);lg.rotation.z=dx>0?.35:-.35});
 }
 smokeLayer();mirrorStreaks();foregroundSilhouettes();
 drawLED(0);
 if(renderer)renderer.shadowMap.needsUpdate=true;
}

function drawLED(t){
 if(!ledCtx)return;var c=ledCtx,w=c.canvas.width,h=c.canvas.height;
 var cong=S.preset==='congreso';
 var g=c.createLinearGradient(0,0,w,h);
 if(cong){g.addColorStop(0,'#0a2450');g.addColorStop(.55,'#12509e');g.addColorStop(1,'#2fb9ff')}
 else if(S.preset==='gala'){g.addColorStop(0,'#2a1030');g.addColorStop(.55,'#8a2a68');g.addColorStop(1,'#ffb45c')}
 else{g.addColorStop(0,'#10062e');g.addColorStop(.48,'#64166e');g.addColorStop(1,'#ff7a2e')}
 c.fillStyle=g;c.fillRect(0,0,w,h);
 var media=(ledVideo&&ledVideo.readyState>=2)?ledVideo:(ledImg&&ledImg.complete&&ledImg.naturalWidth?ledImg:null);
 if(media){var mw=media.videoWidth||media.naturalWidth,mh=media.videoHeight||media.naturalHeight;
  var sc=Math.max(w/mw,h/mh),dw=mw*sc,dh=mh*sc;
  c.save();c.globalAlpha=.82;c.drawImage(media,(w-dw)/2,(h-dh)/2,dw,dh);c.restore();
  c.fillStyle=cong?'rgba(6,30,80,.42)':'rgba(24,6,38,.4)';c.fillRect(0,0,w,h);}
 /* haces en pantalla */
 c.globalCompositeOperation='lighter';
 for(var bi=0;bi<5;bi++){
  var bx=w*(.14+bi*.18)+Math.sin(t*.9+bi*1.7)*w*.05;
  var bg=c.createLinearGradient(bx,0,bx+w*.1,h);
  bg.addColorStop(0,'rgba(255,255,255,.34)');bg.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=bg;c.beginPath();c.moveTo(bx,0);c.lineTo(bx+26,0);
  c.lineTo(bx+w*.16,h);c.lineTo(bx-w*.1,h);c.closePath();c.fill();
 }
 c.globalAlpha=.12;c.fillStyle='#fff';
 for(var i=0;i<8;i++){var x=((t*42+i*131)%(w+240))-120;
  c.beginPath();c.arc(x,h*.74+Math.sin(t+i)*20,58+i*10,0,7);c.fill()}
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.textAlign='center';c.fillStyle='#fff';
 c.font='900 '+Math.round(h*.22)+'px Arial';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=20;
 c.fillText(cong?'TU CONGRESO':'DREAMSCAPE',w/2,h*.47);
 c.font='700 '+Math.round(h*.088)+'px Arial';c.fillStyle='#ffe1a0';
 c.fillText(cong?'PANTALLA LED · VÍDEO EN DIRECTO':'SONIDO · LUZ · ESCENARIO',w/2,h*.65);
 c.shadowBlur=0;
 /* rejilla de píxeles LED */
 c.fillStyle='rgba(0,0,0,.16)';
 for(var py=0;py<h;py+=6)c.fillRect(0,py,w,1);
 for(var px3=0;px3<w;px3+=6)c.fillRect(px3,0,1,h);
 var vg=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.62);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.34)');
 c.fillStyle=vg;c.fillRect(0,0,w,h);
 if(ledTex)ledTex.needsUpdate=true;
}
function loadThree(cb){
 if(window.THREE)return cb();
 var s=document.createElement('script');
 s.src=scriptBase+'three.min.js';
 s.onload=cb;s.onerror=function(){fallback()};
 document.head.appendChild(s);
}
function fallback(){
 document.getElementById('sim3d-poster').innerHTML='<div class="sim3d-fallback"><b>Tu navegador no ha podido cargar el 3D.</b><p>Configura igualmente tu montaje abajo y envíanoslo por WhatsApp.</p></div>';
}
/* entorno PBR: sala cálida/fría para reflejos en metal y suelo pulido */
function makeEnvironment(){
 try{
  var es=new T.Scene();
  es.background=new T.Color(0x0b0b14);
  function panel(c,i,x,y,z,ry){
   var p=new T.Mesh(new T.PlaneGeometry(9,5),
    new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));
   p.position.set(x,y,z);p.rotation.y=ry||0;es.add(p);
  }
  panel(0xfff0d6,5,0,7,-6,0);panel(0xffb45c,3,-8,4,0,Math.PI/2);
  panel(0x5e8cff,2.6,8,4,0,-Math.PI/2);panel(0xff3d7e,1.6,0,3,9,Math.PI);
  var floorP=new T.Mesh(new T.PlaneGeometry(20,20),
   new T.MeshBasicMaterial({color:new T.Color(0x2a2118)}));
  floorP.rotation.x=-Math.PI/2;floorP.position.y=-2;es.add(floorP);
  var pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(es,.04).texture;
  pm.dispose();
 }catch(e){/* sin entorno, la escena sigue */}
}
function init(){
 T=window.THREE;
 try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',stencil:false})}
 catch(e){return fallback()}
 if(!renderer.capabilities.isWebGL2&&!renderer.getContext())return fallback();
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32;
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,isMobile?1.35:1.6));
 stage.appendChild(renderer.domElement);
 /* viñeta cinematográfica */
 var vig=document.createElement('div');vig.className='sim3d-vignette';vig.setAttribute('aria-hidden','true');
 stage.appendChild(vig);
 scene=new T.Scene();camera=new T.PerspectiveCamera(43,1,.1,150);clock=new T.Clock();
 makeEnvironment();makeTextures();
 scene.add(new T.HemisphereLight(0xffe0b8,0x2a1f14,1.05));
 var key=new T.DirectionalLight(0xfff0d6,1.9);key.position.set(9,15,11);key.castShadow=true;
 var sm=isMobile?1024:1536;
 key.shadow.mapSize.set(sm,sm);key.shadow.camera.left=-16;key.shadow.camera.right=16;
 key.shadow.camera.top=16;key.shadow.camera.bottom=-10;key.shadow.bias=-.0004;key.shadow.radius=5;
 scene.add(key);
 var rim=new T.PointLight(0x7a5cff,34,48,1.8);rim.position.set(-12,7.5,-3);scene.add(rim);
 if(!isMobile){var fill=new T.PointLight(0xffd9a0,16,40,1.9);fill.position.set(10,5,12);scene.add(fill);}
 try{var gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  var gpu=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
  if(/swiftshader|llvmpipe|software/i.test(gpu)||(navigator.deviceMemory&&navigator.deviceMemory<=2))Q.tier=2;
 }catch(e){}
 build();setView(false);resize();bindOrbit();makePost();applyQuality(true);
 if('IntersectionObserver' in window)new IntersectionObserver(function(es){
  Q.visible=es[0].isIntersecting;
  if(ledVideo){if(Q.visible)ledVideo.play().catch(function(){});else ledVideo.pause()}
  if(Q.visible&&!Q.running)loop();
 },{threshold:.04}).observe(stage);
 document.addEventListener('visibilitychange',function(){
  if(!document.hidden&&Q.visible&&!Q.running)loop();
  if(ledVideo){if(document.hidden)ledVideo.pause();else if(Q.visible)ledVideo.play().catch(function(){})}
 });
 document.getElementById('sim3d-poster').hidden=true;
 ['sim3d-hud','sim3d-hint','sim3d-view'].forEach(function(id){document.getElementById(id).hidden=false});
 loop();
}

/* postproceso ligero: bloom + DOF de bordes + viñeta en un pase */
function makePost(){
 try{
  var scale=isMobile?.55:.75;
  postRT=new T.WebGLRenderTarget(4,4,{samples:0});
  postScene=new T.Scene();postCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  postMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,
   uniforms:{tD:{value:postRT.texture},uRes:{value:new T.Vector2(4,4)},uScale:{value:scale}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:[
    'uniform sampler2D tD;uniform vec2 uRes;varying vec2 vUv;',
    'void main(){vec2 px=1./uRes;vec3 c=texture2D(tD,vUv).rgb;',
    'float d=distance(vUv,vec2(.5,.46));',
    'float blur=smoothstep(.34,.78,d)*7.;',
    'vec3 acc=c;float wsum=1.;',
    'for(int i=0;i<4;i++){float a=float(i)*1.570796;',
    'vec2 o=vec2(cos(a),sin(a))*px*blur;',
    'acc+=texture2D(tD,vUv+o).rgb;wsum+=1.;}',
    'vec3 soft=acc/wsum;c=mix(c,soft,smoothstep(.3,.75,d)*.72);',
    'vec3 bloom=vec3(0.);',
    'for(int j=0;j<4;j++){float a2=float(j)*1.570796+.39;',
    'vec3 s=texture2D(tD,vUv+vec2(cos(a2),sin(a2))*px*5.).rgb;',
    'bloom+=max(s-vec3(.62),vec3(0.));}',
    'c+=bloom*.38;',
    'c*=1.-smoothstep(.52,.95,d)*.42;',
    'gl_FragColor=vec4(c,1.);}'].join('')});
  var quad=new T.Mesh(new T.PlaneGeometry(2,2),postMat);quad.frustumCulled=false;
  postScene.add(quad);resize();
 }catch(e){postRT=null}
}
function resize(){
 if(!renderer)return;var w=stage.clientWidth,h=stage.clientHeight;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 if(postRT){var pr=renderer.getPixelRatio(),sc=isMobile?.55:.75;
  postRT.setSize(Math.max(2,w*pr*sc),Math.max(2,h*pr*sc));
  postMat.uniforms.uRes.value.set(w*pr*sc,h*pr*sc)}
}
var _rz;addEventListener('resize',function(){clearTimeout(_rz);_rz=setTimeout(resize,120)});
var dragging=false;
function applyQuality(force){
 if(!renderer)return;
 var prs=isMobile?[1.5,1.3,1.05]:[1.75,1.45,1.15];
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,prs[Q.tier]));
 Q.ledEvery=[3,6,10][Q.tier];
 resize();renderer.shadowMap.needsUpdate=true;
}
function adaptQuality(now){
 if(now-Q.lastAdapt<3500)return;
 if(Q.fps<42&&Q.tier<2){Q.tier++;Q.lastAdapt=now;applyQuality()}
 else if(Q.fps>58&&Q.tier>Q.minTier&&now-Q.lastAdapt>9000){Q.tier--;Q.lastAdapt=now;applyQuality()}
}
var _v1=null,_v2=null,_q=null,_down=null;
function loop(){
 if(document.hidden||!Q.visible){Q.running=false;return}
 Q.running=true;requestAnimationFrame(loop);
 var now=performance.now();
 if(loop.last){var dt=now-loop.last;if(dt>0&&dt<250){Q.ema=Q.ema*.94+dt*.06;Q.fps=1000/Q.ema}}
 loop.last=now;if(++Q.frames%45===0)adaptQuality(now);
 var t=clock.getElapsedTime();
 if(camGoal){
  ['theta','phi','r','tx','ty','tz'].forEach(function(k){
   cam[k]+=(camGoal[k]-cam[k])*.07});
  if(Math.abs(camGoal.theta-cam.theta)<.002)camGoal=null;
 }else if(!reduced&&!dragging)cam.theta+=.00042;
 if(!_v1){_v1=new T.Vector3();_v2=new T.Vector3();_q=new T.Quaternion();_down=new T.Vector3(0,-1,0)}
 beams.forEach(function(b){
  var sway=reduced?0:Math.sin(t*1.12+b.ph)*2.1;
  _v1.copy(b.target);_v1.x+=sway;
  _v2.copy(_v1).sub(b.origin).normalize();
  _q.setFromUnitVectors(_down,_v2);
  b.beam.quaternion.copy(_q);if(b.inner)b.inner.quaternion.copy(_q);
  if(b.pool)b.pool.position.x=_v1.x;
 });
 candles.forEach(function(cd){
  var f=reduced?1:.86+Math.sin(t*9+cd.ph)*.14+Math.sin(t*23+cd.ph*2)*.05;
  cd.fl.scale.x=cd.fl.scale.z=f;cd.fl.scale.y=2*f;
  if(cd.halo)cd.halo.material.opacity=reduced?.5:.42+.14*Math.sin(t*7+cd.ph);
 });
 if(dust&&!reduced){dust.rotation.y=Math.sin(t*.05)*.02;dust.position.y=Math.sin(t*.24)*.08}
 if(!reduced)smoke.forEach(function(sm){sm.sp.position.x=sm.base+Math.sin(t*.14+sm.ph)*1.1;
  sm.sp.material.opacity=.05+.03*Math.sin(t*.3+sm.ph)});
 if(!reduced&&ledCtx&&(loop.n=(loop.n||0)+1)%Q.ledEvery===0)drawLED(t);
 camera.position.set(cam.tx+cam.r*Math.sin(cam.phi)*Math.sin(cam.theta),
  cam.ty+cam.r*Math.cos(cam.phi),cam.tz+cam.r*Math.sin(cam.phi)*Math.cos(cam.theta));
 camera.lookAt(cam.tx,cam.ty,cam.tz);
 if(postRT&&Q.tier<2){renderer.setRenderTarget(postRT);renderer.render(scene,camera);
  renderer.setRenderTarget(null);renderer.render(postScene,postCam);}
 else renderer.render(scene,camera);
}
var lastX,lastY,pinch=0;
function bindOrbit(){
 var el=renderer.domElement,pts=new Map();
 el.addEventListener('pointerdown',function(e){dragging=true;camGoal=null;lastX=e.clientX;lastY=e.clientY;pts.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',function(e){
  if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){var a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);
   if(pinch)cam.r=Math.max(10,Math.min(38,cam.r*pinch/d));pinch=d;return}
  if(!dragging)return;
  cam.theta-=(e.clientX-lastX)*.005;cam.phi=Math.max(.22,Math.min(1.46,cam.phi-(e.clientY-lastY)*.004));
  lastX=e.clientX;lastY=e.clientY;
 });
 ['pointerup','pointercancel'].forEach(function(ev){el.addEventListener(ev,function(e){pts.delete(e.pointerId);pinch=0;if(!pts.size)dragging=false})});
 el.addEventListener('wheel',function(e){e.preventDefault();camGoal=null;cam.r=Math.max(10,Math.min(38,cam.r*(e.deltaY>0?1.08:.93)))},{passive:false});
}
var opened=false;
function open(){if(opened)return;opened=true;
 document.getElementById('sim3d-open').textContent='Cargando 3D…';
 loadThree(init);
}
document.getElementById('sim3d-open').addEventListener('click',open);
document.querySelectorAll('[data-sim-open]').forEach(function(a){
 a.addEventListener('click',function(){setTimeout(open,350)});
});
if(new URLSearchParams(location.search).has('sim')||location.hash==='#simulador-3d')open();
window.__sim3d={state:S,open:open,build:build,setView:setView,info:function(){return{fps:Math.round(Q.fps),tier:Q.tier,pixelRatio:renderer?renderer.getPixelRatio():null,draws:renderer?renderer.info.render.calls:null,triangles:renderer?renderer.info.render.triangles:null}}};
})();
