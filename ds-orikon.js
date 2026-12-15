/* Dreamscape: demo WhatsApp, chatbot FAQ y captación fecha libre. Sin envío real en la demo. */
(function(){"use strict";
var WA="34613089894",reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function wa(t){return "https://wa.me/"+WA+"?text="+encodeURIComponent(t)}
/* Demo */
var scenes={
 boda:[["out","Hola, boda el 22/05 en una masía, 120 personas. ¿Sonido e iluminación?"],["in","¡Hola! Claro. ¿Ceremonia, aperitivo y fiesta en zonas distintas?"],["out","Sí, las tres. Fiesta hasta las 3:00."],["in","Perfecto: sonido por zonas + pars LED de ambiente. Referencia de material desde 170 € + IVA y par LED desde 46 € + IVA. Te envío propuesta cerrada en <24 h, ¿vale?"],["out","Vale, enviádmela."],["sys","✓ Propuesta enviada · Fecha reservada con señal del 50 %"],["sys","🔔 Recordatorio: montaje y prueba de sonido antes del primer invitado"]],
 congreso:[["out","Congreso de 300 personas en Barcelona. Pantalla LED y micros."],["in","¿Cuántos ponentes a la vez y distancia a la última fila?"],["out","4 micros de diadema, sala de 25 m."],["in","Te propongo LED legible desde el fondo + microfonía multicanal con técnico en cabina. Escenario + sonido desde 950 € + IVA. Propuesta cerrada en <24 h."],["out","Adelante."],["sys","✓ Fecha bloqueada · Plano y tiempos coordinados con el recinto"],["sys","🔔 Recordatorio: prueba de micros y contenido antes de abrir puertas"]],
 urgencia:[["out","Mañana tengo una gala y me ha fallado el sonido. ¿Podéis?"],["in","Cuéntanos lugar, horario y aforo y lo miramos ya."],["out","Hotel en Barcelona, 200 personas, pruebas a las 17:00."],["in","Revisamos stock ahora mismo y te confirmamos por aquí si llegamos, con propuesta cerrada. Sin inventar disponibilidad."],["sys","⚡ Urgencia recibida · Respuesta prioritaria por WhatsApp"]]};
var chat=document.getElementById("dso-chat"),bar=document.getElementById("dso-bar"),timers=[];
function play(name){if(!chat)return;timers.forEach(clearTimeout);timers=[];chat.innerHTML="";var msgs=scenes[name]||scenes.boda;
 msgs.forEach(function(m,i){var d=document.createElement("div");d.className="dso-msg "+m[0];d.textContent=m[1];chat.appendChild(d);
  var show=function(){d.classList.add("on");if(bar)bar.style.width=((i+1)/msgs.length*100)+"%"};
  if(reduced)show();else timers.push(setTimeout(show,500+i*1100));});
 document.querySelectorAll("[data-dso-scene]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.dsoScene===name?"true":"false")});}
document.querySelectorAll("[data-dso-scene]").forEach(function(b){b.addEventListener("click",function(){play(b.dataset.dsoScene)})});
var replay=document.getElementById("dso-replay");if(replay)replay.addEventListener("click",function(){var a=document.querySelector('[data-dso-scene][aria-pressed="true"]');play(a?a.dataset.dsoScene:"boda")});
var demo=document.getElementById("demo"),played=false;
if(demo&&"IntersectionObserver"in window){new IntersectionObserver(function(e,o){if(e[0].isIntersecting&&!played){played=true;play("boda");o.disconnect()}},{threshold:.35}).observe(demo)}else play("boda");
/* Chatbot FAQ */
var fab=document.getElementById("dso-fab"),panel=document.getElementById("dso-panel"),log=document.getElementById("dso-log");
function say(t,who){var d=document.createElement("div");d.className="dso-msg "+(who||"in");d.textContent=t;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
var answers=[
 [/precio|cuesta|cuánto|cuanto|presupuesto/i,"Referencias de material: sonido evento pequeño desde 170 € + IVA, escenario + sonido desde 950 € + IVA y par LED desde 46 € + IVA. La propuesta cerrada llega en <24 h con fecha, lugar y aforo."],
 [/fecha|libre|disponib|reserva/i,"Dinos fecha, lugar y tipo de evento por WhatsApp y te confirmamos disponibilidad. La fecha queda reservada con la señal del 50 % tras aceptar la propuesta."],
 [/boda|mas[ií]a/i,"En bodas sonorizamos ceremonia, aperitivo y fiesta por zonas, con luz de ambiente. Mira la demo de esta página y cuéntanos fecha y masía."],
 [/congreso|pantalla|led|streaming/i,"Para congresos: pantalla LED legible, microfonía multicanal, realización y streaming si lo necesitas. Dinos aforo y distancia a la última fila."],
 [/madrid|valencia|barcelona|viaj|desplaz/i,"Base en Barcelona y capacidad en Madrid y Valencia, con desplazamiento a toda España. El transporte se detalla en la propuesta según el lugar."],
 [/stock|material|ten[eé]is/i,"Si algo no está en stock, buscamos proveedor competitivo y el precio cerrado sale del coste real confirmado, nunca inventado."],
 [/reseña|google|opinion/i,"Puedes vernos y dejarnos reseña en Google desde el enlace de casos reales de esta página. Sin notas inventadas en la web."],
 [/urgent|mañana|hoy/i,"Para urgencias, WhatsApp directo al 613 08 98 94 con lugar, horario y aforo. Revisamos stock y te confirmamos si llegamos."]];
function answer(q){say(q,"out");var hit=answers.filter(function(a){return a[0].test(q)})[0];
 if(hit)say(hit[1]);else{var d=say("Eso te lo confirmamos en persona. Te abro WhatsApp con tu pregunta: ");var a=document.createElement("a");a.href=wa("Hola Dreamscape Events, "+q);a.target="_blank";a.rel="noopener";a.textContent="613 08 98 94";a.style.color="#f3d27a";d.appendChild(a)}}
if(fab&&panel){fab.addEventListener("click",function(){var open=panel.classList.toggle("open");fab.setAttribute("aria-expanded",open);if(open&&!log.children.length)say("Hola, soy el asistente de preguntas frecuentes de Dreamscape. Pregúntame por precios, fechas, bodas o congresos.")});
 document.getElementById("dso-close").addEventListener("click",function(){panel.classList.remove("open");fab.setAttribute("aria-expanded","false");fab.focus()});
 document.querySelectorAll("[data-dso-q]").forEach(function(b){b.addEventListener("click",function(){answer(b.dataset.dsoQ)})});
 document.getElementById("dso-ask").addEventListener("submit",function(e){e.preventDefault();var i=document.getElementById("dso-input");if(i.value.trim()){answer(i.value.trim());i.value=""}});}
/* Captación: popup fecha libre -> WhatsApp (sin descuento inventado, sin guardar datos) */
var pop=document.getElementById("dso-pop");
function store(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
function stored(k){try{return localStorage.getItem(k)}catch(e){return null}}
function closePop(days){pop.classList.remove("open");store("dso_pop",String(Date.now()+days*864e5))}
if(pop){var until=+stored("dso_pop")||0,shown=false;
 function maybe(){if(shown||Date.now()<until||!stored("dreamscape_cookies_accepted"))return;shown=true;pop.classList.add("open")}
 setTimeout(maybe,35000);
 addEventListener("scroll",function(){var h=document.documentElement;if(h.scrollTop/(h.scrollHeight-innerHeight)>.6)maybe()},{passive:true});
 document.getElementById("dso-pop-x").addEventListener("click",function(){closePop(14)});
 document.getElementById("dso-pop-later").addEventListener("click",function(){closePop(30)});
 pop.addEventListener("click",function(e){if(e.target===pop)closePop(14)});
 addEventListener("keydown",function(e){if(e.key==="Escape"){if(pop.classList.contains("open"))closePop(14);if(panel)panel.classList.remove("open")}});
 function upd(){var f=document.getElementById("dso-f").value,l=document.getElementById("dso-l").value.trim(),t=document.getElementById("dso-t").value;
  document.getElementById("dso-go").href=wa("Hola Dreamscape Events, ¿tenéis libre esta fecha?\nFecha: "+f+"\nLugar: "+l+"\nTipo de evento: "+t+"\nPersonas: ")}
 ["dso-f","dso-l","dso-t"].forEach(function(id){document.getElementById(id).addEventListener("input",upd)});upd();
 document.getElementById("dso-go").addEventListener("click",function(){closePop(90)});}
})();
