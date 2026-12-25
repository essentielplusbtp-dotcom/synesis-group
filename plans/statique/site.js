{
const $ = i => document.getElementById(i), tous = (s, d = document) => [...d.querySelectorAll(s)];
const nb = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 && x < 2000 ? x : null };
const fr = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const memoire = { lire(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
// 'droit' : façade sur la rue ; 'tourne' : bâtiment tourné d'un quart de tour ; null : ne tient pas
const pose = (L, P, r, f, p) => f <= L - 2 * r + 1e-6 && p <= P - 2 * r + 1e-6 ? 'droit' : p <= L - 2 * r + 1e-6 && f <= P - 2 * r + 1e-6 ? 'tourne' : null;
const pl = (n, s) => n + ' ' + s + (n > 1 ? 's' : '');
const terrain = memoire.lire('terrain') || {};

// accueil : combien de plans tiennent
if ($('t-larg')) {
  if (terrain.L) { $('t-larg').value = terrain.L; $('t-prof').value = terrain.P }
  const calc = () => {
    const L = nb($('t-larg').value), P = nb($('t-prof').value), z = $('t-res');
    if (!L || !P) { z.textContent = 'Entrez les deux mesures en mètres.'; return }
    const n = tous('#toutes i').filter(e => pose(L, P, 3, +e.dataset.facade, +e.dataset.prof)).length;
    z.textContent = n ? pl(n, 'modèle') + (n > 1 ? ' tiennent' : ' tient') + ' avec 3 m de recul.' : 'Aucun modèle avec 3 m de recul. Une étude sur mesure est possible.'; z.classList.toggle('non', !n);
    memoire.ecrire('terrain', { L, P });
  };
  $('t-larg').oninput = $('t-prof').oninput = calc; calc();
  document.querySelector('[data-terrain]').addEventListener('submit', calc);
}

// menu du téléphone : se referme après un choix
const menu = document.querySelector('.menu'); if (menu) { menu.open = false; menu.onclick = e => { if (e.target.closest('a')) menu.open = false } }

// boutique : pilules et parcelle
if ($('filtres') && $('f-raz')) {
  const q = new URLSearchParams(location.search), F = $('filtres'), groupes = tous('[data-filtre]', F), actif = {};
  const L0 = q.get('l'), P0 = q.get('p') || '';
  if (L0 || memoire.lire('parcelle-active')) { $('f-larg').value = L0 || terrain.L || ''; $('f-prof').value = P0 || terrain.P || '' }
  const choisir = (g, v) => { actif[g.dataset.filtre] = v; tous('button', g).forEach(b => b.setAttribute('aria-pressed', b.value === v)) };
  const filtrer = () => {
    const L = nb($('f-larg').value), P = nb($('f-prof').value), r = nb($('f-recul').value) ?? 0, { categorie: cat, chambres: ch, budget: bu } = actif; let n = 0;
    const [b1, b2] = bu ? bu.split('-').map(Number) : [];
    for (const c of tous('.plan')) {
      const d = c.dataset, po = L && P ? pose(L, P, r, +d.facade, +d.prof) : 'libre', t = c.querySelector('.tient');
      const ok = po && (!cat || d.categorie === cat) && (!ch || (ch === '5+' ? +d.chambres >= 5 : d.chambres === ch)) && (!bu || (d.prix !== '' && +d.prix >= b1 && +d.prix <= b2));
      c.hidden = !ok; n += !!ok; t.hidden = po === 'libre'; t.textContent = po === 'tourne' ? 'Tient sur votre parcelle, tourné d’un quart de tour' : 'Tient sur votre parcelle';
    }
    $('f-res').textContent = pl(n, 'plan') + (L && P ? ' pour une parcelle de ' + fr(L) + ' × ' + fr(P) + ' m' : ''); $('f-vide').hidden = n > 0; $('f-raz').hidden = !(cat || ch || bu || (L && P));
    memoire.ecrire('parcelle-active', !!(L && P)); if (L && P) memoire.ecrire('terrain', { L, P });
  };
  groupes.forEach(g => { choisir(g, ''); tous('button', g).forEach(b => b.onclick = () => { choisir(g, b.value); filtrer() }) });
  $('f-raz').onclick = () => { groupes.forEach(g => choisir(g, '')); $('f-larg').value = $('f-prof').value = ''; filtrer() };
  F.addEventListener('input', filtrer); F.addEventListener('submit', e => e.preventDefault()); filtrer();
}

// fiche : images et maquette
if ($('rail')) {
  const rail = $('rail'), bs = tous('#vues button'); let i = 0, maq = null;
  const marquer = k => { i = k; const o = document.querySelector('.ouvrir-3d'); if (o) o.hidden = !!bs[k] && 'maquette' in bs[k].dataset; bs.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); const v = $('vues'), b = bs[k]; v.scrollTo({ left: b.offsetLeft - v.offsetLeft - v.clientWidth / 2 + b.clientWidth / 2 }) };
  const aller = k => { if (rail.children[k]) { rail.scrollTo({ left: rail.children[k].offsetLeft - rail.offsetLeft }); marquer(k) } };
  const o3 = document.querySelector('.ouvrir-3d'), b3 = bs.find(b => 'maquette' in b.dataset);
  if (o3 && b3) { o3.hidden = false; o3.onclick = async () => { o3.setAttribute('aria-busy', 'true'); await b3.onclick(); o3.removeAttribute('aria-busy') } }
  bs.forEach((b, k) => b.onclick = async () => {
    if (!('maquette' in b.dataset)) return aller(k);
    if (!maq) {
      const mot = b.querySelector('[data-texte]'); mot.textContent = 'Chargement…';
      try {
        const sc = $('scene'), m = await import(new URL(sc.dataset.maquette, document.baseURI)), g = await (await fetch(sc.dataset.geometrie)).json();
        const f = document.createElement('figure'); f.style.position = 'relative'; rail.append(f); aller(k); maq = m.montrer(f, g);
      } catch { mot.textContent = 'Maquette indisponible sur cet appareil'; b.disabled = true; if (o3) o3.hidden = true; return }
      mot.textContent = 'Tourner la maquette';
    }
    aller(k);
  });
  rail.addEventListener('scroll', () => { const k = Math.round(rail.scrollLeft / rail.clientWidth); if (k !== i) marquer(k) }, { passive: true });
  rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); aller(i + (e.key === 'ArrowRight' ? 1 : -1)) } });
}

// fiche : implantation à l'échelle
if ($('implantation')) {
  const D = $('implantation').dataset, f = +D.facade, p = +D.prof, S = $('i-svg');
  if (terrain.L) { $('i-larg').value = terrain.L; $('i-prof').value = terrain.P }
  const dessiner = () => {
    const L = nb($('i-larg').value), P = nb($('i-prof').value), r = nb($('i-recul').value) ?? 0, z = $('i-res'); S.replaceChildren();
    if (!L || !P) { z.textContent = 'Entrez les deux mesures.'; return }
    const po = pose(L, P, r, f, p), [w, h] = po === 'tourne' ? [p, f] : [f, p], rue = $('i-rue').value;
    z.classList.toggle('non', !po);
    let t = po ? `Le bâtiment tient${po === 'tourne' ? ', tourné d’un quart de tour' : ''}. Il occupe ${fr(Math.round(f * p / L / P * 100))} % du terrain, terrasse comprise.` : `Trop grand avec ${fr(r)} m de recul : il faut au moins ${fr(f + 2 * r)} × ${fr(p + 2 * r)} m.`;
    if (po === 'droit' && (rue === 'O' || rue === 'E')) t += ` Le séjour regarde ${rue === 'O' ? 'l’ouest : prévoyez des protections contre le soleil du soir.' : 'l’est : soleil du matin.'}`;
    z.textContent = t;
    const W = S.clientWidth || 300, H = S.clientHeight || 290, k = Math.min((W - 24) / L, (H - 66) / P), x0 = (W - L * k) / 2, y0 = 20;
    S.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const el = (n, a, s) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const c in a) e.setAttribute(c, a[c]); if (s) e.textContent = s; S.append(e) };
    el('rect', { x: x0, y: y0, width: L * k, height: P * k, fill: '#e6edf6', stroke: '#0b2e6b', 'stroke-width': 1.5 });
    if (L > 2 * r && P > 2 * r) el('rect', { x: x0 + r * k, y: y0 + r * k, width: (L - 2 * r) * k, height: (P - 2 * r) * k, fill: 'none', stroke: '#0e7c96', 'stroke-dasharray': '5 4' });
    const bx = x0 + (L - w) / 2 * k, by = y0 + Math.max(P - r - h, (P - h) / 2 > r ? (P - h) / 2 : P - r - h) * k;
    el('rect', { x: bx, y: by, width: w * k, height: h * k, fill: po ? '#0b2e6b' : '#c2183c', 'fill-opacity': po ? 1 : .8 });
    el('text', { x: bx + w * k / 2, y: by + h * k / 2 + 5, fill: '#fff', 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700 }, `${fr(w)} × ${fr(h)} m`);
    el('text', { x: W / 2, y: y0 + P * k + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#111b2b' }, `Rue, côté ${{ S: 'sud', N: 'nord', E: 'est', O: 'ouest' }[rue]}, ${fr(L)} m`);
    if ($('a-larg')) { $('a-larg').value = L; $('a-prof').value = P }
    memoire.ecrire('terrain', { L, P });
  };
  $('implantation').addEventListener('input', dessiner); new ResizeObserver(dessiner).observe(S);
}

// total et commande par WhatsApp (vitrine)
const wa = t => 'https://wa.me/' + document.body.dataset.wa + '?text=' + encodeURIComponent(t), v = i => $(i)?.value.trim() || '';
if ($('achat')) {
  const F = $('achat'), T = $('total'), maj = () => {
    const c = tous('[name=pack]:checked', F), entier = T.dataset.complet !== '' && c.length === tous('[name=pack]', F).length, px = entier ? [T.dataset.complet] : c.map(x => x.dataset.prix);
    T.textContent = !c.length ? 'Choisissez au moins un dossier' : px.every(x => x !== '') ? 'Total : ' + px.reduce((a, b) => a + +b, 0).toLocaleString('fr-FR') + ' ' + T.dataset.devise : 'Prix communiqué avant paiement';
    tous('.pack', F).forEach(l => { l.querySelector('b').textContent = entier ? 'Compris' : 'Sur demande' });
    if ($('a-wa')) $('a-wa').href = wa([`Bonjour SYNESIS, je veux commander : ${F.dataset.modele}.`, 'Dossiers : ' + (entier ? 'complet' : c.map(x => x.dataset.nom).join(', ') || 'à préciser'), `Terrain : ${v('a-larg')} × ${v('a-prof')} m`, v('a-nom') && 'Nom : ' + v('a-nom'), v('a-tel') && 'Téléphone : ' + v('a-tel'), 'Lieu : ' + [v('a-ville'), v('a-pays')].filter(Boolean).join(', '), v('a-msg')].filter(Boolean).join('\n'));
  };
  F.addEventListener('input', maj); $('implantation')?.addEventListener('input', maj); setTimeout(maj, 60); maj();
  F.addEventListener('submit', e => { if (!tous('[name=pack]:checked', F).length) { e.preventDefault(); T.scrollIntoView({ block: 'center' }) } });
}
if ($('collant')) {
  const vus = new Set(), z = $('collant'), o = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vus.add(e.target) : vus.delete(e.target)); z.hidden = vus.size > 0 });
  o.observe(document.querySelector('.vente .achat-direct')); o.observe($('achat'));
  tous('[data-vers]').forEach(a => a.onclick = e => { e.preventDefault(); $(a.dataset.vers).scrollIntoView({ block: 'start' }); $('a-nom').focus({ preventScroll: true }) });
}
if ($('etude')) {
  if (terrain.L) { $('e-larg').value ||= terrain.L; $('e-prof').value ||= terrain.P }
  const F = $('etude'), maj = () => { if ($('e-wa')) $('e-wa').href = wa(['Bonjour SYNESIS, je veux une étude sur mesure.', 'Type : ' + $('e-type').selectedOptions[0].text, v('e-surface') && `Surface : ${v('e-surface')} m²`, v('e-ch') && 'Chambres : ' + v('e-ch'), ...['budget', 'situation', 'demarrage', 'recontact'].map(k => $('e-' + k).selectedIndex > 0 && $('e-' + k).parentElement.firstChild.textContent + ' : ' + v('e-' + k)), v('e-residence') && 'Vit à : ' + v('e-residence'), v('e-larg') && `Terrain : ${v('e-larg')} × ${v('e-prof')} m`, v('e-nord') && `Nord : ${v('e-nord')}°`, 'Lieu : ' + [v('e-ville'), v('e-pays')].filter(Boolean).join(', '), 'Dossiers : ' + tous('[name=etudes]:checked', F).map(x => x.dataset.nom).join(', '), tous('[name=services]:checked', F).length && 'Autres services : ' + tous('[name=services]:checked', F).map(x => x.dataset.nom).join(', '), v('e-msg'), v('e-nom') && 'Nom : ' + v('e-nom'), v('e-tel') && 'Téléphone : ' + v('e-tel')].filter(Boolean).join('\n')) };
  F.addEventListener('input', maj); maj();
}
tous('[data-copier]').forEach(b => b.onclick = async () => { const t = $(b.dataset.copier), avant = b.textContent; try { await navigator.clipboard.writeText(t.value); b.textContent = 'Copié' } catch { t.select(); b.textContent = 'Texte sélectionné : Ctrl + C' } setTimeout(() => b.textContent = avant, 2500) });
}
