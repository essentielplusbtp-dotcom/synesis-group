"use strict";
/* Page d'accueil : démonstration « du plan à la vue 3D » et formulaire de contact (ouvre WhatsApp, n'enregistre rien). */
(() => {
  const $ = i => document.getElementById(i), sc = $('p3dScene');
  if (sc) {
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches, et = $('p3dEtat'), tabs = $('p3dTabs'); let t, vu = false;
    const montrer = plan => { sc.classList.toggle('plan', plan); et.textContent = plan ? 'Plan' : 'Vue 3D'; };
    const jouer = () => { clearTimeout(t); sc.classList.remove('vers3d'); montrer(true); t = setTimeout(() => { montrer(false); if (!reduit) sc.classList.add('vers3d'); }, 1300); };
    if ('IntersectionObserver' in window && !reduit) new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !vu) { vu = true; o.disconnect(); jouer(); } }, { threshold: .45 }).observe(sc);
    $('p3dRejouer').addEventListener('click', jouer);
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      [...tabs.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      const m = b.dataset.m, n = b.dataset.n;
      $('p3dPlan').src = `plans/statique/plans3d/${m}.svg`; $('p3dPlan').alt = `Plan du rez-de-chaussée, modèle ${n}`;
      $('p3dCiel').removeAttribute('srcset'); $('p3dCiel').src = `plans/statique/modeles/${m}/vue-ciel.webp`; $('p3dCiel').alt = `Vue 3D, modèle ${n}`;
      $('p3dNom').textContent = n; $('p3dLien').href = `plans/plan-${m}.html`; $('p3dLien').textContent = `Voir le plan ${n}`; jouer();
    });
  }
  $('cform').addEventListener('submit', e => {
    e.preventDefault();
    const lignes = [...e.target.querySelectorAll('.fg')].map(g => { const v = g.querySelector('input,select,textarea').value.trim(); return v && g.querySelector('label').textContent.replace(' *', '') + ' : ' + v; }).filter(Boolean);
    const url = 'https://wa.me/24174845353?text=' + encodeURIComponent('Message depuis le site\n' + lignes.join('\n'));
    $('okwa').href = url; $('ok').hidden = false; $('ok').scrollIntoView({ block: 'center' });
    window.open(url, '_blank', 'noopener');
  });
})();

/* le logo officiel exact (sans perte) remplace la version légère dès que la page est chargée */
(() => {
  const e = document.querySelector(".plaque img[src$='embleme.webp']"); if (!e) return;
  const poser = () => { const i = new Image(); i.onload = () => { e.src = i.src; }; i.src = "plans/statique/embleme.png"; };
  if (document.readyState === "complete") poser(); else addEventListener("load", poser, { once: true });
})();
