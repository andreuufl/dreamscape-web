/* Dreamscape fase 3 · ligera, sin backend ni dependencias.
   - Presupuesto instantáneo imprimible/PDF desde la calculadora (window.print).
   - Vídeo de casos existente: preload="none", sin src hasta pulsar.
   - Señal 50%: solicitud/enlace solo tras aceptar (WhatsApp, sin pasarela).
   Tarifas «desde» sin IVA: las mismas de ds-fase2.js (170/950/46/290/280). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ""; }
  /* Miles con punto siempre (1.040 €): toLocaleString no agrupa 4 cifras en es-ES. */
  function eur(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €"; }
  function fechaES(v) {
    var p = v.split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : v;
  }

  /* --- Calculadora -> rango, señal orientativa y hoja imprimible --- */
  function calc() {
    var baseSel = $("dsf-base"), parsSel = $("dsf-pars");
    if (!baseSel || !parsSel) return null;
    var base = parseInt(baseSel.value || "170", 10);
    var pars = parseInt(parsSel.value || "0", 10);
    var tec = $("dsf-tecnico").checked, tra = $("dsf-transporte").checked;
    var desde = base + pars * 46 + (tec ? 290 : 0) + (tra ? 280 : 0);
    var hasta = Math.round(desde * 1.4 / 10) * 10;
    var lineas = [[baseSel.options[baseSel.selectedIndex].text.split(" · ")[0],
                   "Base por jornada", base]];
    if (pars) lineas.push(["Iluminación", pars + " par LED × 46 €", pars * 46]);
    if (tec) lineas.push(["Técnico en directo", "1 jornada", 290]);
    if (tra) lineas.push(["Transporte y montaje", "Transporte, montaje y desmontaje", 280]);
    return { desde: desde, hasta: hasta, lineas: lineas,
             senal: [Math.round(desde / 2), Math.round(hasta / 2)] };
  }
  function updSenal() {
    var c = calc(), e = $("ds3-senal");
    if (c && e) e.textContent = "Señal orientativa del 50%: " + eur(c.senal[0]) +
      " – " + eur(c.senal[1]) + " + IVA, solo tras aceptar la propuesta cerrada.";
  }
  function fillPrint() {
    var c = calc();
    if (!c) return;
    $("ds3-p-emitido").textContent = new Date().toLocaleDateString("es-ES");
    $("ds3-p-cliente").textContent = val("ds3-c-nombre") || "Por confirmar";
    $("ds3-p-fecha").textContent = val("ds3-c-fecha") ? fechaES(val("ds3-c-fecha")) : "Por confirmar";
    $("ds3-p-lugar").textContent = val("ds3-c-lugar") || "Por confirmar";
    var tb = $("ds3-p-lineas");
    tb.textContent = "";
    c.lineas.forEach(function (l) {
      var tr = document.createElement("tr");
      [l[0], l[1], eur(l[2])].forEach(function (t) {
        var td = document.createElement("td");
        td.textContent = t;
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    $("ds3-p-rango").textContent = eur(c.desde) + " – " + eur(c.hasta) + " + IVA";
    $("ds3-p-senal").textContent = eur(c.senal[0]) + " – " + eur(c.senal[1]) + " + IVA";
  }
  ["dsf-base", "dsf-pars", "dsf-tecnico", "dsf-transporte"].forEach(function (id) {
    var e = $(id);
    if (e) e.addEventListener("change", updSenal);
  });
  updSenal();

  var printBtn = $("ds3-print-btn");
  if (printBtn) printBtn.addEventListener("click", function () {
    fillPrint();
    document.body.classList.add("ds3-printing");
    window.print();
  });
  window.addEventListener("beforeprint", function () {
    fillPrint();
    document.body.classList.add("ds3-printing");
  });
  window.addEventListener("afterprint", function () {
    document.body.classList.remove("ds3-printing");
  });

  /* --- Casos: el vídeo existente solo se carga al pulsar --- */
  document.querySelectorAll("[data-ds3-play]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var wrap = btn.parentElement, v = wrap.querySelector("video");
      document.querySelectorAll(".ds3-video video").forEach(function (o) {
        if (o !== v) o.pause();
      });
      if (!v.getAttribute("src")) v.src = v.getAttribute("data-ds3-src");
      v.controls = true;
      wrap.classList.add("is-playing");
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* controles visibles: play manual */ });
    });
  });

  /* --- Señal 50%: pedir solicitud/enlace tras aceptar la propuesta --- */
  var senalBtn = $("ds3-senal-cta");
  if (senalBtn) {
    var upd = function () {
      var msg = "Hola, ya acepté la propuesta. Nombre: " + (val("dsf-r-nombre") || "por confirmar") +
        " · Fecha: " + (val("dsf-r-fecha") ? fechaES(val("dsf-r-fecha")) : "por confirmar") +
        " · Referencia: " + (val("ds3-r-ref") || "por confirmar") +
        ". Enviadme la solicitud o enlace de pago de la señal del 50% para reservar la fecha.";
      senalBtn.href = "https://wa.me/34613089894?text=" + encodeURIComponent(msg);
    };
    ["dsf-r-nombre", "dsf-r-fecha", "ds3-r-ref"].forEach(function (id) {
      var e = $(id);
      if (e) { e.addEventListener("input", upd); e.addEventListener("change", upd); }
    });
    upd();
  }
})();
