/* Dreamscape Events · comportamiento de la web 2027 (sin dependencias).
   Menú, cabecera, entrada del hero, manifiesto, vídeos, WhatsApp, cookies y precarga. */
(function (d, w) {
  'use strict';
  var html = d.documentElement;
  html.classList.add('js');
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var es = (html.lang || 'es').slice(0, 2) !== 'en';
  var GA = 'G-PNDXKYXT9K', KEY = 'dreamscape_cookies_accepted';

  function ready(fn) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', fn) : fn(); }

  ready(function () {
    /* Cabecera sólida al bajar + botón de WhatsApp tras la portada */
    var hdr = d.querySelector('.hdr');
    function onScroll() {
      var y = w.scrollY || 0;
      if (hdr) hdr.classList.toggle('is-solid', y > 24 || html.classList.contains('menu-open') || !d.querySelector('main > .band:first-child'));
      html.classList.toggle('at-top', y < 140);
    }
    onScroll();
    w.addEventListener('scroll', onScroll, { passive: true });

    /* Menú móvil */
    var burger = d.querySelector('.burger'), mnav = d.getElementById('mnav');
    function setMenu(open) {
      if (!burger || !mnav) return;
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? (es ? 'Cerrar menú' : 'Close menu') : (es ? 'Abrir menú' : 'Open menu'));
      mnav.classList.toggle('is-open', open);
      mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) mnav.removeAttribute('inert'); else mnav.setAttribute('inert', '');
      html.classList.toggle('menu-open', open);
      onScroll();
      if (open) { var f = mnav.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
    }
    if (burger && mnav) {
      mnav.setAttribute('inert', '');
      burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
      mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && html.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
      w.addEventListener('resize', function () { if (w.innerWidth > 1080 && html.classList.contains('menu-open')) setMenu(false); });
    }

    /* Entrada del hero (una vez) */
    var enter = d.querySelectorAll('[data-enter], .band-media.zoom-in');
    if (reduce) enter.forEach(function (e) { e.classList.add('is-in'); });
    else requestAnimationFrame(function () { requestAnimationFrame(function () { enter.forEach(function (e) { e.classList.add('is-in'); }); }); });

    /* Manifiesto: las palabras se encienden según avanza la sección */
    d.querySelectorAll('[data-words]').forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach(function (t, i) { var s = d.createElement('span'); s.className = 'w'; s.textContent = t; el.appendChild(s); if (i < words.length - 1) el.appendChild(d.createTextNode(' ')); });
      if (reduce) return;
      var spans = el.querySelectorAll('.w'), sec = el.closest('.mf') || el, ticking = false;
      function paint() {
        ticking = false;
        var r = sec.getBoundingClientRect(), vh = w.innerHeight;
        var p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / Math.max(1, r.height - vh * 0.35)));
        var n = Math.round(p * spans.length);
        for (var i = 0; i < spans.length; i++) spans[i].classList.toggle('on', i < n);
      }
      w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
      paint();
    });

    /* Vídeos: se reproducen solo cuando se ven (y nunca con menos movimiento) */
    var vids = [].slice.call(d.querySelectorAll('video[data-auto]'));
    var paused = false;
    try { paused = sessionStorage.getItem('ds-vid-off') === '1'; } catch (e) {}
    if (reduce) paused = true;
    function playIfVisible(v) { if (paused || !v._vis) { v.pause(); return; } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if ('IntersectionObserver' in w) {
      var io = new IntersectionObserver(function (es2) {
        es2.forEach(function (en) {
          var v = en.target; v._vis = en.isIntersecting;
          if (en.isIntersecting && !v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; }
          playIfVisible(v);
        });
      }, { rootMargin: '120px 0px' });
      vids.forEach(function (v) { v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; io.observe(v); });
    }
    d.querySelectorAll('[data-vid-toggle]').forEach(function (b) {
      function label() {
        b.setAttribute('aria-pressed', paused ? 'true' : 'false');
        b.setAttribute('aria-label', paused ? (es ? 'Reproducir vídeos' : 'Play videos') : (es ? 'Pausar vídeos' : 'Pause videos'));
        b.innerHTML = paused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
      }
      label();
      b.addEventListener('click', function () { paused = !paused; try { sessionStorage.setItem('ds-vid-off', paused ? '1' : '0'); } catch (e) {} label(); vids.forEach(playIfVisible); });
    });
    d.querySelectorAll('[data-reel-nav]').forEach(function (b) {
      b.addEventListener('click', function () {
        var reel = d.getElementById(b.getAttribute('aria-controls')); if (!reel) return;
        var card = reel.firstElementChild; var step = card ? card.getBoundingClientRect().width + 16 : 300;
        reel.scrollBy({ left: (b.dataset.reelNav === 'next' ? 1 : -1) * step * 2, behavior: reduce ? 'auto' : 'smooth' });
      });
    });

    /* WhatsApp: el mensaje llega con el tema de la página */
    function tema(p) {
      var C = { barcelona: 'Barcelona', madrid: 'Madrid', valencia: 'Valencia', sevilla: 'Sevilla', malaga: 'Málaga', marbella: 'Marbella', mallorca: 'Mallorca', ibiza: 'Ibiza', bilbao: 'Bilbao', zaragoza: 'Zaragoza', alicante: 'Alicante', girona: 'Girona', tarragona: 'Tarragona' };
      var R = es ? [[/planner|agenc/, 'un evento (soy agencia o planner)'], [/boda|wedding/, 'una boda'], [/congreso|feria|traduccion|hibrid/, 'un congreso o feria'], [/corporativ|empresa|gala|navidad|presentacion/, 'un evento de empresa'], [/pantalla|led|proyector/, 'pantallas LED'], [/streaming/, 'un evento con streaming'], [/iluminacion|luz/, 'iluminación'], [/escenario|estructura|truss/, 'un escenario'], [/sonido|audio|microfono|dj|potencia/, 'sonido'], [/concierto|festival|aire-libre|exterior/, 'un evento al aire libre o concierto'], [/visita-tecnica/, 'una visita técnica']]
        : [[/planner|agenc/, "an event (I'm a planner/agency)"], [/wedding/, 'a wedding']];
      for (var i = 0; i < R.length; i++) if (R[i][0].test(p)) return R[i][1];
      var h = (w.location.hash || '').slice(1);
      for (var k in C) if (p.indexOf(k) > -1 || h === k) return es ? 'un evento en ' + C[k] : 'an event in ' + C[k];
      return es ? 'un evento' : 'an event';
    }
    var t = tema((w.location.pathname || '').toLowerCase());
    var msg = es ? 'Hola Dreamscape Events, quiero pedir presupuesto para ' + t + '.\nFecha: \nLugar: \nInvitados: ' : "Hi Dreamscape Events, I'd like a quote for " + t + '.\nDate: \nVenue: \nGuests: ';
    d.querySelectorAll('a[href*="wa.me/34613089894"]').forEach(function (a) {
      if (!a.hasAttribute('data-keep')) a.href = 'https://wa.me/34613089894?text=' + encodeURIComponent(msg);
      a.addEventListener('click', function () { track('click_whatsapp', { link_location: a.getAttribute('data-loc') || 'web', page: w.location.pathname }); });
    });
    d.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.addEventListener('click', function () { track('click_phone', { link_location: a.getAttribute('data-loc') || 'web', page: w.location.pathname }); }); });

    d.querySelectorAll('a[href^="/contacto.html"], a[href^="/en-contact.html"]').forEach(function (a) {
      a.addEventListener('click', function () { track('click_pedir_presupuesto', { link_location: a.getAttribute('data-loc') || (a.closest('.hdr') ? 'cabecera' : 'pagina'), page: w.location.pathname }); });
    });
    var startedForms = {};
    d.querySelectorAll('form.form').forEach(function (fm) {
      fm.addEventListener('focusin', function () { if (!startedForms[fm.id]) { startedForms[fm.id] = 1; track('form_start', { form_id: fm.id, page: w.location.pathname }); } });
    });

    /* Año del pie */
    d.querySelectorAll('[data-year]').forEach(function (e) { e.textContent = String(Math.max(2027,new Date().getFullYear())); });

    /* Configuración del simulador que llega al formulario */
    try { var f = sessionStorage.getItem('ds-sim-msg'), m = d.getElementById('cf-com'); if (f && m) { m.value = f; sessionStorage.removeItem('ds-sim-msg'); m.dispatchEvent(new Event('input', { bubbles: true })); } } catch (e) {}

    /* Filtros del blog */
    var fl = d.querySelector('[data-filters]');
    if (fl) {
      fl.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var cat = b.dataset.cat;
        fl.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        d.querySelectorAll('.posts .post').forEach(function (p) { p.hidden = !(cat === 'all' || p.dataset.cat === cat); });
      });
    }

    /* Precarga al pasar el ratón: la siguiente página abre casi al instante */
    var done = {};
    function prefetch(a) {
      var u = a.getAttribute('href');
      if (!u || done[u] || u.charAt(0) !== '/' || u.indexOf('#') === 0 || /\.(pdf|mp4|jpg|webp|png)$/i.test(u)) return;
      done[u] = 1; var l = d.createElement('link'); l.rel = 'prefetch'; l.href = u; d.head.appendChild(l);
    }
    d.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a[href^="/"]'); if (a) prefetch(a); }, { passive: true });
    d.addEventListener('touchstart', function (e) { var a = e.target.closest && e.target.closest('a[href^="/"]'); if (a) prefetch(a); }, { passive: true });

    cookies();
  });

  /* ---------- Cookies + Google Analytics (solo si se acepta) ---------- */
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function loadGA() {
    if (w.gaLoaded) return; w.gaLoaded = true;
    var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; d.head.appendChild(s);
    w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date()); w.gtag('config', GA, { anonymize_ip: true });
    if (w.DS_CLARITY_ID && !w.clarity) { (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(w, d, 'clarity', 'script', w.DS_CLARITY_ID); }
  }
  function track(ev, p) { try { if (typeof w.gtag === 'function') w.gtag('event', ev, p || {}); } catch (e) {} }
  w.dsTrack = track;
  function cookies() {
    var box = d.querySelector('.cookie'), v = get();
    function show() { if (!box) return; box.classList.add('is-on'); html.classList.add('has-cookie'); html.style.setProperty('--cookie-h', box.offsetHeight + 'px'); }
    function hide() { if (!box) return; box.classList.remove('is-on'); html.classList.remove('has-cookie'); }
    if (v === 'all') {
      var go = function () { setTimeout(function () { ('requestIdleCallback' in w) ? requestIdleCallback(loadGA, { timeout: 2000 }) : loadGA(); }, 2500); };
      d.readyState === 'complete' ? go() : w.addEventListener('load', go);
    } else if (!v) show();
    d.querySelectorAll('[data-cookie="all"]').forEach(function (b) { b.addEventListener('click', function () { set('all'); loadGA(); hide(); }); });
    d.querySelectorAll('[data-cookie="essential"]').forEach(function (b) { b.addEventListener('click', function () { set('essential'); hide(); }); });
    d.querySelectorAll('[data-cookie="settings"]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); show(); }); });
  }
})(document, window);

/* Crédito del pie: web de Orikon Studio */
(function (d) {
  function credit() {
    if (d.querySelector('.ds-credit')) return;
    var bot = d.querySelector('.ftr-bot'), box = bot || d.querySelector('footer .wrap') || d.querySelector('footer');
    if (!box) return;
    var l = (d.documentElement.lang || 'es').slice(0, 2), t = { en: 'Website designed and built by ', ca: 'Web dissenyada i creada per ' }[l] || 'Web diseñada y creada por ';
    var s = d.createElement('p'), a = d.createElement('a');
    s.className = 'ds-credit';
    s.style.cssText = 'flex-basis:100%;width:100%;text-align:center;margin:10px 0 84px;font-size:.88em;opacity:.85';
    a.href = 'https://orikonstudio.es/'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Orikon Studio';
    s.appendChild(d.createTextNode(t)); s.appendChild(a); box.appendChild(s);
  }
  d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', credit) : credit();
})(document);
