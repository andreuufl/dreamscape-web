/* Dreamscape: barra de contacto móvil + medición de clics (GA4). */
(function () {
  'use strict';
  if (document.querySelector('.ds-quickbar')) return;

  var waText = encodeURIComponent('Hola, quiero pedir presupuesto para mi evento. Fecha: / Lugar: / Tipo de evento: ');
  var bar = document.createElement('nav');
  bar.className = 'ds-quickbar';
  bar.setAttribute('aria-label', 'Contacto rápido');
  bar.innerHTML =
    '<button class="ds-qb-chat" type="button">Preguntas</button>' +
    '<a class="ds-qb-wa" href="https://wa.me/34613089894?text=' + waText + '" target="_blank" rel="noopener" data-ds-event="click_whatsapp">WhatsApp</a>' +
    '<a class="ds-qb-form" href="#presupuesto" data-ds-event="click_presupuesto">Presupuesto</a>';
  document.body.appendChild(bar);
  bar.querySelector('.ds-qb-chat').addEventListener('click', function () {
    var fab = document.querySelector('.dso-fab');
    if (fab) fab.click(); else location.href = '/preguntas-frecuentes.html';
  });
  document.body.classList.add('ds-has-quickbar');

  bar.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-ds-event]');
    if (!link) return;
    var name = link.getAttribute('data-ds-event');
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, { event_category: 'conversion', event_label: link.getAttribute('href') });
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: name, event_category: 'conversion', event_label: link.getAttribute('href') });
    }
  });

  var ticking = false;
  function update() {
    ticking = false;
    var show = window.scrollY > 520;
    var target = document.getElementById('presupuesto');
    if (show && target) {
      var rect = target.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) show = false;
    }
    bar.classList.toggle('is-visible', show);
  }
  function requestUpdate() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();
})();
