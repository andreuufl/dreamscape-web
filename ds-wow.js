/* Dreamscape Events · capa rediseño pro «wow» · JS propio, sin dependencias.
   Scroll reveal + parallax suave + cabecera cristal + barra de progreso.
   No toca formularios ni enlaces. Respeta prefers-reduced-motion. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 761px)").matches;

  /* Scroll reveal: solo se oculta lo que está bajo el pliegue al cargar,
     así si algo falla el contenido nunca queda invisible. */
  if (!reduced && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(
      "main section, .door, .steps li, .dsx-card"
    );
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("dsx-in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.classList.add("dsx-reveal");
        io.observe(el);
      }
    });
  }

  var bands = desktop && !reduced
    ? Array.prototype.slice.call(document.querySelectorAll(".band"))
    : [];
  var ticking = false;

  function update() {
    ticking = false;
    var y = window.scrollY || 0;
    document.body.classList.toggle("dsx-scrolled", y > 24);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    document.documentElement.style.setProperty(
      "--dsx-progress", max > 0 ? String(Math.min(1, y / max)) : "0"
    );
    /* Parallax suave en imágenes de banda (máx. ±26px) */
    bands.forEach(function (band) {
      var r = band.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      var shift = Math.max(-26, Math.min(26, -p * 26));
      band.style.setProperty("--dsx-py", shift.toFixed(1) + "px");
    });
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
})();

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
