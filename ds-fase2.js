/* Dreamscape fase 2 · fecha libre + calculadora orientativa.
   Sin backend ni dependencias: compone un WhatsApp con los datos.
   Tarifas «desde» publicadas (sin IVA): sonido 170, escenario+sonido 950,
   par LED 46/ud, técnico 290/jornada, transporte y montaje desde 280. */
(function () {
  "use strict";
  var WA = "https://wa.me/34613089894?text=";
  function eur(n) { return n.toLocaleString("es-ES") + " €"; }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }

  /* ¿Fecha libre? */
  var fechaBtn = document.getElementById("dsf-fecha-cta");
  if (fechaBtn) {
    var updFecha = function () {
      var f = val("dsf-fecha"), l = val("dsf-lugar"), t = val("dsf-tipo");
      var msg = "Hola, ¿tenéis libre esta fecha? Fecha: " + (f || "por confirmar") +
        " · Lugar: " + (l || "por confirmar") + " · Tipo de evento: " + (t || "por confirmar") +
        ". Quiero propuesta en menos de 24 h.";
      fechaBtn.href = WA + encodeURIComponent(msg);
    };
    ["dsf-fecha", "dsf-lugar", "dsf-tipo"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) { e.addEventListener("input", updFecha); e.addEventListener("change", updFecha); }
    });
    updFecha();
  }

  /* Calculadora de rango orientativo */
  var out = document.getElementById("dsf-rango"), calcBtn = document.getElementById("dsf-calc-cta");
  if (out && calcBtn) {
    var updCalc = function () {
      var base = parseInt(val("dsf-base") || "170", 10);
      var pars = parseInt(val("dsf-pars") || "0", 10);
      var tec = document.getElementById("dsf-tecnico").checked ? 290 : 0;
      var tra = document.getElementById("dsf-transporte").checked ? 280 : 0;
      var desde = base + pars * 46 + tec + tra;
      var hasta = Math.round(desde * 1.4 / 10) * 10;
      out.textContent = eur(desde) + " – " + eur(hasta) + " + IVA";
      var msg = "Hola, he calculado un rango orientativo de " + eur(desde) + " a " + eur(hasta) +
        " + IVA en vuestra web. Quiero la propuesta cerrada en menos de 24 h. Fecha:  Lugar:  Personas:";
      calcBtn.href = WA + encodeURIComponent(msg);
    };
    ["dsf-base", "dsf-pars", "dsf-tecnico", "dsf-transporte"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.addEventListener("change", updCalc);
    });
    updCalc();
  }
})();

/* Nivel cliente: solicitud de reserva (sin cobro online) */
(function () {
  "use strict";
  var btn = document.getElementById("dsf-reserva-cta");
  if (!btn) return;
  function v(id){var e=document.getElementById(id);return e?e.value.trim():"";}
  function upd(){
    var msg="Hola, quiero solicitar reserva de fecha. Nombre: "+(v("dsf-r-nombre")||"por confirmar")+
      " · Fecha: "+(v("dsf-r-fecha")||"por confirmar")+" · Lugar: "+(v("dsf-r-lugar")||"por confirmar")+
      " · Paquete: "+(v("dsf-r-paquete")||"por confirmar")+
      ". Entiendo que la fecha queda reservada al aceptar la propuesta y abonar la señal del 50%.";
    btn.href="https://wa.me/34613089894?text="+encodeURIComponent(msg);
  }
  ["dsf-r-nombre","dsf-r-fecha","dsf-r-lugar","dsf-r-paquete"].forEach(function(id){
    var e=document.getElementById(id); if(e){e.addEventListener("input",upd);e.addEventListener("change",upd);}
  });
  upd();
})();
