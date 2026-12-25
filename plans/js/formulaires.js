/*
 * SYNESIS GROUP : envoi des demandes (étude sur mesure et commande de plan).
 * Sans dépendance. Enregistre la demande dans le Google Sheet (via Apps Script),
 * puis ouvre WhatsApp avec le message complet. Si l'enregistrement échoue,
 * WhatsApp s'ouvre quand même : aucune demande n'est perdue.
 */
(function () {
  'use strict';

  // À REMPLIR par Docteur après le déploiement de apps-script/Code.gs (URL de l'application Web).
  // Si cette ligne est vidée : aucun envoi au script, la demande part directement sur WhatsApp, « numéro à attribuer ».
  var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby1SUb61r6QZLch70vsb6h5pMEoV5ITGgmWql-ym5diba-a7oU8ikHDXHSr9HDPXgM/exec';

  var WHATSAPP = '24174845353';
  var DELAI_MS = 10000;      // au-delà, on considère que le script n'a pas répondu
  var PAUSE_MS = 1500;       // temps d'affichage de la confirmation avant d'ouvrir WhatsApp

  // Paiement par carte bancaire [À VÉRIFIER] : lien de paiement par code plan, fourni par le service choisi.
  // Exemple : 'PL-OKO-084': 'https://…'. Vide : le lien est envoyé au client sur WhatsApp.
  var LIENS_CARTE = {};

  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e ? e.value.trim() : ''; };
  var propre = function (t) { return String(t).replace(/[\u202f\u00a0]/g, ' ').trim(); };
  var chiffres = function (t) { return t.replace(/\D/g, '').length; };
  var telOk = function (t) { return /^[+()\d][\d\s().+-]*$/.test(t) && chiffres(t) >= 8 && chiffres(t) <= 15; };
  var emailOk = function (t) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t); };
  var nombreOk = function (t) { return /^\d+([.,]\d+)?$/.test(t); };
  var cochees = function (form, nom) { return Array.prototype.slice.call(form.querySelectorAll('[name=' + nom + ']:checked')); };
  var textesCoches = function (form, nom) { return cochees(form, nom).map(function (x) { return x.dataset.nom || x.value; }); };
  var texteSelect = function (id) { var e = $(id); return e && e.selectedOptions.length ? e.selectedOptions[0].text : ''; };

  // ---------- erreurs ----------
  function effacer(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.erreur'), function (n) { n.remove(); });
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (n) { n.removeAttribute('aria-invalid'); });
    var r = $('retour'); if (r) r.textContent = '';
  }
  function erreur(liste, el, texte, apres) {
    var p = document.createElement('p');
    p.className = 'erreur'; p.setAttribute('role', 'alert'); p.textContent = texte;
    if (apres) apres.insertAdjacentElement('afterend', p);
    else (el.closest('fieldset') || el.closest('label') || el.parentNode).appendChild(p);
    el.setAttribute('aria-invalid', 'true');
    liste.push(el);
  }
  function exiger(liste, id, texte) { if (!val(id)) erreur(liste, $(id), texte); }
  function verifierContact(liste, idNom, idTel, idEmail) {
    var nom = val(idNom), tel = val(idTel), mail = val(idEmail);
    if (!nom) erreur(liste, $(idNom), 'Indiquez votre nom.');
    else if (nom.length < 2) erreur(liste, $(idNom), 'Votre nom est trop court.');
    if (!tel) erreur(liste, $(idTel), 'Indiquez votre numéro de téléphone ou WhatsApp.');
    else if (!telOk(tel)) erreur(liste, $(idTel), 'Numéro invalide : saisissez 8 à 15 chiffres, par exemple +241 74 84 53 53.');
    if (mail && !emailOk(mail)) erreur(liste, $(idEmail), 'Adresse e-mail invalide, par exemple nom@exemple.com.');
  }
  function verifierNombre(liste, id, nom, max) {
    var t = val(id); if (!t) return;
    if (!nombreOk(t)) erreur(liste, $(id), nom + ' : saisissez un nombre, par exemple 12,5.');
    else if (max && parseFloat(t.replace(',', '.')) > max) erreur(liste, $(id), nom + ' : la valeur ne peut pas dépasser ' + max + '.');
  }

  // ---------- programme (étude sur mesure) ----------
  var minuscule = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };
  function programme(form) {
    var parts = [], nb = {};
    Array.prototype.forEach.call(form.querySelectorAll('.prog-nb input'), function (i) {
      var n = parseInt(i.value, 10); nb[i.id] = isNaN(n) || n < 0 ? 0 : Math.min(n, 20);
      if (nb[i.id] > 0 && i.id !== 'p-pgar') parts.push(nb[i.id] + ' ' + (nb[i.id] > 1 ? i.dataset.plu : i.dataset.un));
    });
    var garage = false;
    cochees(form, 'prog').forEach(function (c) {
      if (c.value === 'Garage') { garage = true; return; }
      parts.push(minuscule(c.value));
    });
    if (nb['p-pgar'] > 0) parts.push('garage (' + nb['p-pgar'] + ' place' + (nb['p-pgar'] > 1 ? 's' : '') + ')');
    else if (garage) parts.push('garage');
    return { texte: parts.join(', '), chambres: nb['p-ch'] || 0 };
  }
  function majProgramme() {
    var f = $('etude'), z = $('prog-resume'); if (!f || !z) return;
    var t = programme(f).texte;
    z.textContent = t ? 'Votre programme : ' + t + '.' : 'Votre programme apparaîtra ici.';
  }
  (function () {
    var f = $('etude'); if (!f || !$('prog-resume')) return;
    f.addEventListener('input', function (ev) { if (ev.target.closest && ev.target.closest('#programme')) majProgramme(); });
    f.addEventListener('change', function (ev) { if (ev.target.closest && ev.target.closest('#programme')) majProgramme(); });
  })();

  // ---------- étude sur mesure ----------
  function etude(form) {
    var e = [];
    verifierNombre(e, 'e-surface', 'Surface');
    verifierNombre(e, 'e-ch', 'Chambres');
    var civ = form.querySelector('[name=civilite]:checked');
    if (form.querySelector('[name=civilite]') && !civ) erreur(e, form.querySelector('[name=civilite]'), 'Choisissez M ou Mme.');
    var prog = $('programme') ? programme(form) : null;
    document.querySelectorAll('.prog-nb input').forEach(function (i) { if (i.value !== '' && !/^\d{1,2}$/.test(i.value)) erreur(e, i, 'Saisissez un nombre de 0 à 20.'); });
    verifierNombre(e, 'e-larg', 'Largeur');
    verifierNombre(e, 'e-prof', 'Profondeur');
    verifierNombre(e, 'e-nord', 'Direction du nord', 360);
    if (!val('e-type')) erreur(e, $('e-type'), 'Choisissez le type de projet.');
    if (!val('e-pays')) erreur(e, $('e-pays'), 'Choisissez le pays du terrain.');
    verifierContact(e, 'e-nom', 'e-tel', 'e-email');
    var champs = [
      ['Civilité', civ ? civ.value : ''], ['Type', texteSelect('e-type')], ['Surface (m²)', val('e-surface')],
      ['Chambres', prog ? (prog.chambres ? String(prog.chambres) : '') : val('e-ch')], ['Programme', prog ? prog.texte : ''],
      ['Budget', texteSelect('e-budget')], ['Largeur côté rue (m)', val('e-larg')], ['Profondeur (m)', val('e-prof')],
      ['Pays du terrain', texteSelect('e-pays')], ['Ville ou quartier', val('e-ville')],
      ['Situation du terrain', texteSelect('e-situation')], ['Début des travaux', texteSelect('e-demarrage')],
      ['Direction du nord (°)', val('e-nord')], ['Dossiers attendus', textesCoches(form, 'etudes').join(', ')],
      ['Autres services', textesCoches(form, 'services').join(', ')], ['Ce qui compte pour vous', val('e-msg')],
      ['Votre demande', val('e-demande')], ['Nom', val('e-nom')], ['Téléphone', val('e-tel')],
      ['E-mail', val('e-email')], ['Pays où vit le client', val('e-residence')], ['Contact préféré', texteSelect('e-recontact')]
    ];
    return {
      erreurs: e, champs: champs, type: 'ETUDE', code: '',
      intro: 'Bonjour SYNESIS, je veux une étude sur mesure.',
      base: { type: 'ETUDE', code_plan: '', nom: val('e-nom'), tel: val('e-tel'), email: val('e-email'), pays: texteSelect('e-pays') }
    };
  }

  // ---------- commande de plan ----------
  function plan(form) {
    var e = [], code = form.dataset.code || '';
    var packs = cochees(form, 'pack');
    if (!packs.length) erreur(e, form.querySelector('[name=pack]'), 'Choisissez au moins un dossier.', $('total'));
    verifierContact(e, 'a-nom', 'a-tel', 'a-email');
    var pay = form.querySelector('[name=paiement]:checked');
    if (!pay) erreur(e, form.querySelector('[name=paiement]'), 'Choisissez un mode de paiement.');
    verifierNombre(e, 'a-larg', 'Largeur'); verifierNombre(e, 'a-prof', 'Profondeur');
    var tous = form.querySelectorAll('[name=pack]').length;
    var titre = document.querySelector('.vente h1');
    var chambres = 'sans objet';
    Array.prototype.forEach.call(document.querySelectorAll('dl.chiffres div'), function (d) {
      var dt = d.querySelector('dt'), dd = d.querySelector('dd');
      if (dt && dd && dt.textContent.trim() === 'Chambres') chambres = propre(dd.textContent);
    });
    var terrain = val('a-larg') && val('a-prof') ? val('a-larg') + ' × ' + val('a-prof') + ' m' : '';
    var champs = [
      ['Code plan', code], ['Plan', (titre ? propre(titre.textContent) : '') + (form.dataset.modele ? ' (' + form.dataset.modele + ')' : '')],
      ['Chambres', chambres], ['Prix', propre(($('total') || {}).textContent || '').replace(/^Total\s*:\s*/, '')],
      ['Dossiers', packs.length === tous ? 'Dossier complet' : packs.map(function (x) { return x.dataset.nom; }).join(', ')],
      ['Mode de paiement', pay ? pay.value : ''], ['Terrain', terrain], ['Nom', val('a-nom')], ['Téléphone', val('a-tel')],
      ['E-mail', val('a-email')], ['Pays', texteSelect('a-pays')], ['Ville', val('a-ville')], ['Précision', val('a-msg')]
    ];
    return {
      erreurs: e, champs: champs, type: 'PLAN', code: code, paiement: pay ? pay.value : '',
      intro: 'Bonjour SYNESIS, je veux commander un plan.',
      base: { type: 'PLAN', code_plan: code, nom: val('a-nom'), tel: val('a-tel'), email: val('a-email'), pays: texteSelect('a-pays') }
    };
  }

  // ---------- envoi ----------
  function envoyerAuScript(donnees) {
    return new Promise(function (resolve) {
      if (!APPS_SCRIPT_URL) { resolve(null); return; }
      var fini = false, ctrl = window.AbortController ? new AbortController() : null;
      var fin = function (n) { if (fini) return; fini = true; clearTimeout(t); resolve(n); };
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); fin(null); }, DELAI_MS);
      try {
        fetch(APPS_SCRIPT_URL, {
          method: 'POST', redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(donnees), signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) { return r.json(); }).then(function (j) {
          fin(j && j.ok && /^SG-\d{4}-\d{4,}$/.test(j.numero) ? j.numero : null);
        }).catch(function () { fin(null); });
      } catch (x) { fin(null); }
    });
  }

  function messageWhatsApp(d, numero) {
    var l = [d.intro, 'Demande n° : ' + (numero || 'numéro à attribuer')];
    d.champs.forEach(function (c) { if (c[1]) l.push(c[0] + ' : ' + c[1]); });
    return l.join('\n');
  }

  function confirmation(form, d, numero, url) {
    var zone = $('retour'); if (!zone) return;
    zone.textContent = '';
    var bloc = document.createElement('div'); bloc.className = 'confirmation';
    var p1 = document.createElement('p');
    if (numero) {
      p1.textContent = 'Votre demande est enregistrée. Numéro de demande :';
      var n = document.createElement('p'); n.className = 'numero'; n.textContent = numero;
      bloc.appendChild(p1); bloc.appendChild(n);
    } else {
      p1.textContent = 'Votre demande est prête. Son numéro vous sera attribué par SYNESIS : envoyez le message WhatsApp qui va s’ouvrir.';
      bloc.appendChild(p1);
    }
    var p2 = document.createElement('p');
    p2.textContent = 'WhatsApp va s’ouvrir avec le récapitulatif de votre demande. Appuyez sur Envoyer dans WhatsApp pour la transmettre.';
    bloc.appendChild(p2);
    if (d.paiement === 'Carte bancaire') {
      var lien = LIENS_CARTE[d.code], p3 = document.createElement('p');
      if (lien && /^https:\/\//.test(lien)) {
        var a = document.createElement('a'); a.className = 'bouton'; a.href = lien; a.rel = 'noopener'; a.textContent = 'Payer par carte bancaire';
        p3.appendChild(a);
      } else p3.textContent = 'Paiement par carte bancaire : le lien de paiement vous sera envoyé sur WhatsApp.';
      bloc.appendChild(p3);
    }
    var w = document.createElement('p'), b = document.createElement('a');
    b.href = url; b.className = 'bouton'; b.textContent = 'Ouvrir WhatsApp'; w.appendChild(b); bloc.appendChild(w);
    zone.appendChild(bloc);
    bloc.scrollIntoView({ block: 'center' });
  }

  function traiter(form, bouton, calcul) {
    if (form.dataset.envoi === '1') return;
    effacer(form);
    var d = calcul(form);
    if (d.erreurs.length) { d.erreurs[0].focus(); return; }
    var piege = $('site_web');
    if (piege && piege.value) return;                     // robot : on ne fait rien
    form.dataset.envoi = '1';
    var texte = bouton.textContent;
    bouton.textContent = 'Envoi en cours…'; bouton.setAttribute('aria-disabled', 'true');
    var donnees = d.base;
    donnees.site_web = piege ? piege.value : '';
    donnees.page = location.pathname;
    donnees.details = {};
    d.champs.forEach(function (c) { if (c[1]) donnees.details[c[0]] = c[1]; });
    envoyerAuScript(donnees).then(function (numero) {
      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(messageWhatsApp(d, numero));
      confirmation(form, d, numero, url);
      bouton.textContent = texte; bouton.removeAttribute('aria-disabled');
      setTimeout(function () { window.location.href = url; }, PAUSE_MS);
      setTimeout(function () { form.dataset.envoi = ''; }, PAUSE_MS + 3000);
    });
  }

  function brancher(idForm, idBouton, calcul) {
    var form = $(idForm), bouton = $(idBouton);
    if (!form || !bouton) return;
    form.noValidate = true;
    bouton.addEventListener('click', function (ev) { ev.preventDefault(); traiter(form, bouton, calcul); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); traiter(form, bouton, calcul); });
  }
  brancher('etude', 'e-wa', etude);
  brancher('achat', 'a-wa', plan);
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) Array.prototype.forEach.call(document.querySelectorAll('form'), function (f) { f.dataset.envoi = ''; });
  });
  // Étude sur mesure ouverte depuis une fiche plan : on reprend la référence du plan.
  var refPlan = (new URLSearchParams(location.search).get('plan') || '').replace(/[^A-Z0-9-]/gi, '').slice(0, 20), dem = $('e-demande');
  if (refPlan && dem && !dem.value) dem.value = 'Je souhaite une version sur mesure du plan ' + refPlan + '.\n';
})();
