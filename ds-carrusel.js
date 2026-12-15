(()=>{const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-rail]').forEach(rail=>{
 const wrap=document.createElement('div');wrap.className='ds-rail-wrap'+(rail.classList.contains('ds-rail--servicios')?' ds-rail-wrap--servicios':'')+(rail.classList.contains('ds-rail--steps')?' ds-rail-wrap--steps':'');
 rail.parentNode.insertBefore(wrap,rail);wrap.appendChild(rail);
 const nav=document.createElement('div');nav.className='ds-rail-nav';
 nav.innerHTML='<button type="button" aria-label="Anterior">‹</button><button type="button" aria-label="Siguiente">›</button>';
 wrap.appendChild(nav);
 const [prev,next]=nav.children,move=d=>rail.scrollBy({left:d*Math.max(280,rail.clientWidth*.85),behavior:reduce?'auto':'smooth'});
 const sync=()=>{prev.disabled=rail.scrollLeft<8;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-8;nav.style.display=rail.scrollWidth<=rail.clientWidth+8?'none':'flex'};
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);rail.addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();
});})();
