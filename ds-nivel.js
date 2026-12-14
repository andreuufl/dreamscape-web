/* Dreamscape · nivel web ligero: presupuesto instantáneo -> WhatsApp -> borrador Odoo.
   Solo compone el mensaje con el desglose «desde» ya publicado (170/950/46/290 € + IVA,
   sin transporte). No envía datos a ningún servidor. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ""; }
  function eur(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €"; }
  function fechaES(v) {
    var p = v.split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : v;
  }
  var cta = $("dsf-calc-cta");
  if (!cta) return;
  function upd() {
    var baseSel = $("dsf-base"), parsSel = $("dsf-pars");
    if (!baseSel || !parsSel) return;
    var base = parseInt(baseSel.value || "170", 10);
    var pars = parseInt(parsSel.value || "0", 10);
    var tec = $("dsf-tecnico") && $("dsf-tecnico").checked;
    var desde = base + pars * 46 + (tec ? 290 : 0);
    var hasta = Math.round(desde * 1.4 / 10) * 10;
    var lineas = [baseSel.options[baseSel.selectedIndex].text];
    if (pars) lineas.push(pars + " par LED × 46 €");
    if (tec) lineas.push("Técnico en directo · 290 €");
    var msg = "Hola Dreamscape Events, he calculado mi presupuesto instantáneo orientativo: " +
      lineas.join(" + ") + " = rango " + eur(desde) + " – " + eur(hasta) + " + IVA por jornada " +
      "(sin transporte; detalladlo según el lugar en la propuesta). " +
      "Nombre/empresa: " + (val("ds3-c-nombre") || "por confirmar") +
      " · Fecha: " + (val("ds3-c-fecha") ? fechaES(val("ds3-c-fecha")) : "por confirmar") +
      " · Lugar/ciudad: " + (val("ds3-c-lugar") || "por confirmar") +
      " · Tipo de evento: " + (val("ds5-tipo") || "por confirmar") +
      " · Personas aprox.: " + (val("ds5-aforo") || "por confirmar") +
      ". Revisad stock y disponibilidad y enviadme el borrador de propuesta en Odoo para revisarlo. " +
      "Si falta material, buscad un proveedor competitivo y cerrad el precio solo con el coste real confirmado.";
    cta.href = "https://wa.me/34613089894?text=" + encodeURIComponent(msg);
    var extra = $("ds5-p-extra");
    if (extra) {
      extra.textContent = "Tipo de evento: " + (val("ds5-tipo") || "Por confirmar") +
        " · Personas aprox.: " + (val("ds5-aforo") || "Por confirmar");
    }
  }
  ["dsf-base", "dsf-pars", "dsf-tecnico", "ds3-c-nombre", "ds3-c-fecha",
   "ds3-c-lugar", "ds5-tipo", "ds5-aforo"].forEach(function (id) {
    var e = $(id);
    if (e) { e.addEventListener("input", upd); e.addEventListener("change", upd); }
  });
  window.addEventListener("beforeprint", upd);
  upd();
})();
