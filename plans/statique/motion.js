"use strict";
/* Mouvement du site public. Chaque animation guide ou confirme ; sans ce fichier, tout est déjà visible. */
(() => {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Entrées de section : une fois, 6 éléments décalés au maximum. Ce qui est déjà à l'écran ne bouge pas. */
  if (!reduit && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    const loin = n => n.getBoundingClientRect().top > innerHeight * .92;
    document.querySelectorAll('.entete').forEach(n => { if (loin(n)) { n.classList.add('trace'); io.observe(n); } });
    document.querySelectorAll('.boutique,.etapes,.metiers,.services,.mosaique,.poles,.proj-grille').forEach(g => {
      if (loin(g)) [...g.children].slice(0, 6).forEach((n, i) => { n.classList.add('rv'); n.style.setProperty('--d', i * 55 + 'ms'); io.observe(n); });
    });
    addEventListener('beforeprint', () => document.querySelectorAll('.rv,.trace').forEach(n => n.classList.add('vu')));
  }

  /* 2. De la vignette à la fiche : l'image cliquée devient la grande image (navigateurs récents ; ailleurs, navigation normale). */
  const vignette = url => { const nom = url && new URL(url, location.href).pathname.split('/').pop(); return nom && /^plan-/.test(nom) ? document.querySelector(`.plan a.vue[href$="${CSS.escape(nom)}"] img`) : null; };
  const nommer = (img, attendre) => { if (!img) return; const g = document.querySelector('.rail figure:first-child img'); if (g) g.style.viewTransitionName = 'none'; img.style.viewTransitionName = 'plan'; attendre.finally(() => { img.style.viewTransitionName = ''; if (g) g.style.viewTransitionName = ''; }); };
  addEventListener('pageswap', e => { if (e.viewTransition && e.activation) nommer(vignette(e.activation.entry.url), e.viewTransition.finished); });
  addEventListener('pagereveal', e => { const de = window.navigation?.activation?.from?.url; if (e.viewTransition && de && !document.querySelector('.rail')) nommer(vignette(de), e.viewTransition.finished); });

  /* 3. Filtres : les cartes qui restent se replacent sans saut brusque. */
  document.addEventListener('click', e => {
    if (reduit || !e.target.closest('#filtres button')) return;
    requestAnimationFrame(() => [...document.querySelectorAll('.plan:not([hidden]),.proj:not([hidden])')].slice(0, 6).forEach((n, i) => { n.classList.remove('rv'); n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: i * 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); }));
  });
})();
