/* Dreamscape Events — formulario de contacto por pasos.
   - Paso a paso con botones: tipo de evento, fecha y lugar, qué necesitáis, datos.
   - Junta todo en «Detalles_Proyecto» para que la solicitud llegue completa.
   - Avisa si la fecha coincide con otro evento ya cerrado (window.DS_DISPO, disponibilidad.js).
   Si el JavaScript falla, el formulario se ve entero y funciona igual. El envío lo hace formularios.js. */
(function () {
  'use strict';
  var form = document.getElementById('dreamscape-form');
  if (!form) return;
  var cfg = window.DS_DISPO || {};
  var msg = document.getElementById('cf-dispo');
  var det = form.querySelector('input[name="Detalles_Proyecto"]');
  var fecha = document.getElementById('fecha');
  if (fecha) { var hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset()); fecha.min = hoy.toISOString().slice(0, 10); }

  function ocupada(iso) {
    return (cfg.ocupadas || []).some(function (r) { var p = String(r).split('/'); return iso >= p[0] && iso <= (p[1] || p[0]); });
  }
  function fmt(iso) { var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function val(k) { var el = form.querySelector('[data-k="' + k + '"]'); return el ? String(el.value || '').trim() : ''; }
  function radio(k) { var el = form.querySelector('[data-k="' + k + '"]:checked'); return el ? el.value : ''; }
  function checks(k) { return [].slice.call(form.querySelectorAll('[data-k="' + k + '"]:checked')).map(function (e) { return e.value; }); }

  function actualizar() {
    var iso = fecha ? fecha.value : '', nota = '';
    if (msg) {
      if (!iso) { msg.textContent = ''; msg.className = 'pr-dispo'; }
      else if (ocupada(iso)) {
        nota = ' (ese día ya hay otro evento cerrado)';
        msg.textContent = 'Ese día ya tenemos otro evento. Escríbenos cuanto antes y te confirmamos si podemos atenderte también.';
        msg.className = 'pr-dispo pr-dispo--busy';
      } else {
        msg.textContent = 'Te confirmamos la disponibilidad de esa fecha junto con el presupuesto.';
        msg.className = 'pr-dispo pr-dispo--ok';
      }
    }
    var l = [];
    if (val('lugar')) l.push('Lugar: ' + val('lugar'));
    if (val('invitados')) l.push('Invitados: ' + val('invitados'));
    if (radio('espacio')) l.push('Espacio: ' + radio('espacio'));
    if (val('horario')) l.push('Horario: ' + val('horario'));
    var n = checks('nec'); if (n.length) l.push('Necesitan: ' + n.join(', '));
    if (iso && nota) l.push('Fecha' + nota);
    var c = val('comentarios');
    if (det) det.value = (l.length ? l.join('\n') : 'Solicitud desde el formulario de contacto.') + (c ? '\nComentarios: ' + c : '');
  }
  form.addEventListener('input', actualizar);
  form.addEventListener('change', actualizar);
  actualizar();

  var steps = [].slice.call(form.querySelectorAll('.wz-step'));
  if (!steps.length) return;
  var head = form.querySelector('.wz-head'), count = form.querySelector('.wz-count'), bar = form.querySelector('.wz-bar i');
  var back = form.querySelector('.wz-back'), next = form.querySelector('.wz-next'), send = form.querySelector('button[type=submit]');
  var cur = 0;
  form.classList.add('is-wiz'); head.hidden = false; back.hidden = false; next.hidden = false;
  function show(i, focus) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach(function (st, k) { st.hidden = k !== cur; });
    count.textContent = 'Paso ' + (cur + 1) + ' de ' + steps.length;
    bar.style.width = ((cur + 1) / steps.length * 100) + '%';
    back.hidden = cur === 0; next.hidden = cur === steps.length - 1; send.hidden = cur !== steps.length - 1;
    if (focus) {
      var top = form.getBoundingClientRect().top + window.pageYOffset - 110;
      if (window.pageYOffset > top) window.scrollTo(0, top);
      var el = steps[cur].querySelector('input:not([type=radio]):not([type=checkbox]),select'); if (el && cur > 0) el.focus({ preventScroll: true });
    }
  }
  function valido() {
    var els = [].slice.call(steps[cur].querySelectorAll('input,select,textarea'));
    for (var k = 0; k < els.length; k++) { if (!els[k].checkValidity()) { els[k].reportValidity(); return false; } }
    return true;
  }
  next.addEventListener('click', function () { if (valido()) show(cur + 1, true); });
  back.addEventListener('click', function () { show(cur - 1, true); });
  steps[0].addEventListener('change', function () { setTimeout(function () { if (cur === 0 && valido()) show(1, true); }, 180); });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'TEXTAREA' && e.target.type !== 'checkbox' && cur < steps.length - 1) { e.preventDefault(); next.click(); }
  });
  form.addEventListener('invalid', function (e) { var st = e.target.closest('.wz-step'); if (st) { var k = steps.indexOf(st); if (k !== cur) show(k); } }, true);
  show(0);
})();
