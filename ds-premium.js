// Dreamscape Premium v2 — sin librerías. Respeta prefers-reduced-motion y ahorro de datos.
(function(){
"use strict";
var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var saveData=navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||""));

/* Titular: palabras que suben en cascada, «escenario» en dorado. Texto intacto. */
var h1=document.querySelector("h1");
if(h1&&!reduced){
  var words=h1.textContent.trim().split(/\s+/);
  h1.innerHTML=words.map(function(w,i){
    var gold=/escenario/i.test(w)?" prem-gold":"";
    return '<span class="prem-w"><span class="'+gold.trim()+'" style="animation-delay:'+(0.25+i*0.11)+'s">'+w+"</span></span>";
  }).join(" ");
}

/* Vídeo de fondo del hero: entra suave sobre la foto, solo si no hay reduced-motion/ahorro */
var heroMedia=document.querySelector("main>.band:first-child .band-media");
if(heroMedia&&!reduced&&!saveData){
  var v=document.createElement("video");
  v.className="prem-hero-video";v.muted=true;v.loop=true;v.playsInline=true;v.preload="none";
  v.setAttribute("aria-hidden","true");v.setAttribute("muted","");
  var startVideo=function(){
    v.poster=innerWidth<=760?"/hero-candlelight-poster-m.webp":"/hero-candlelight-poster.webp";v.src=innerWidth<=760?"/hero-candlelight-540.mp4":"/hero-candlelight-1080.mp4";
    v.addEventListener("canplay",function(){v.classList.add("prem-on");var p=v.play();if(p&&p.catch)p.catch(function(){});});
    v.load();
  };
  heroMedia.appendChild(v);
  if("requestIdleCallback"in window)requestIdleCallback(startVideo,{timeout:2500});
  else setTimeout(startVideo,1200);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)v.pause();else if(v.classList.contains("prem-on")){var p=v.play();if(p&&p.catch)p.catch(function(){});}
  });
}

/* Barra de progreso + cabecera compacta + parallax suave de fotos de banda */
var bar=document.createElement("div");bar.id="prem-progress";document.body.appendChild(bar);
var hdr=document.querySelector(".hdr");
var parallaxEls=reduced?[]:[].slice.call(document.querySelectorAll(".band-media img,.panel-media img"));
var ticking=false;
function onScroll(){
  var st=window.scrollY||0;
  var max=document.documentElement.scrollHeight-innerHeight;
  bar.style.width=(max>0?(st/max*100):0)+"%";
  if(hdr)hdr.classList.toggle("prem-shrink",st>40);
  if(parallaxEls.length){
    parallaxEls.forEach(function(img){
      var r=img.parentElement.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight)return;
      var off=(r.top+r.height/2-innerHeight/2)/innerHeight; /* -0.5..0.5 aprox */
      img.style.transform="scale(1.12) translateY("+(off*-26).toFixed(1)+"px)";
    });
  }
  ticking=false;
}
addEventListener("scroll",function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});
onScroll();

/* Resplandor que sigue al cursor (desktop) */
if(!reduced&&matchMedia("(hover:hover) and (pointer:fine)").matches){
  var glow=document.createElement("div");glow.id="prem-glow";document.body.appendChild(glow);
  addEventListener("pointermove",function(e){
    glow.style.left=e.clientX+"px";glow.style.top=e.clientY+"px";glow.style.opacity="1";
  },{passive:true});
}

/* Reveal al scroll + filo dorado de sección */
var els=document.querySelectorAll(".sec-head,.dsx-card,.card,.door,.panel-in,.band-in,.dsx-steps3>*,details,.sec,.dsx");
if("IntersectionObserver"in window&&!reduced){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){e.target.classList.add("prem-in");io.unobserve(e.target);}
  });},{threshold:.1});
  els.forEach(function(el,i){
    if(el.classList.contains("sec")||el.classList.contains("dsx")){io.observe(el);return;}
    el.classList.add("prem-reveal");el.style.transitionDelay=(i%3)*80+"ms";io.observe(el);
  });
}else{
  els.forEach(function(el){el.classList.add("prem-in");});
}

/* Precios que cuentan hasta su cifra al entrar en pantalla (170 / 950 / 46) */
var prices=document.querySelectorAll("#precios .dsx-price");
if(prices.length&&"IntersectionObserver"in window&&!reduced){
  var pio=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;pio.unobserve(e.target);
    var el=e.target,node=el.firstChild;
    var m=node&&node.textContent.match(/(\d+)/);
    if(!m)return;
    var target=+m[1],t0=null,dur=1100;
    function step(ts){
      if(!t0)t0=ts;
      var k=Math.min(1,(ts-t0)/dur),ease=1-Math.pow(1-k,3);
      node.textContent=node.textContent.replace(/\d+/,String(Math.round(target*ease)));
      if(k<1)requestAnimationFrame(step);
      else node.textContent=node.textContent.replace(/\d+/,String(target));
    }
    requestAnimationFrame(step);
  });},{threshold:.5});
  prices.forEach(function(p){pio.observe(p);});
}
})();
