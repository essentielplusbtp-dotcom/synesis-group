/* Apparition douce des blocs au défilement. Seulement transform et opacity ; rien si l'utilisateur demande moins de mouvement. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { document.documentElement.classList.remove('js'); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target) } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.bande > *, .plan, .metiers li, .services li, .etapes li, .reperes > div, .garanties li').forEach((el, i) => {
    el.classList.add('rv'); el.style.setProperty('--d', (i % 4) * 70 + 'ms'); io.observe(el);
  });
  // compteurs sobres : la barre du haut devient plus dense après un peu de défilement
  const tete = document.querySelector('.tete'); if (tete) addEventListener('scroll', () => tete.classList.toggle('serre', scrollY > 40), { passive: true });
})();
