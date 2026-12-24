/* Fiche plan : « Vous payez depuis » -> moyens de paiement du pays.
   Source du tableau : documentation Moneroo (22/12/2026) + choix de Docteur pour le Gabon.
   Les moyens affichés sont ceux PRÉVUS ; la commande est confirmée par WhatsApp avant tout paiement.
   Rien n'est raccordé à une passerelle de paiement. Le « Virement » ne dépend d'aucune passerelle. */
(() => {
  const sel = document.getElementById('p-pays'), liste = document.getElementById('p-moyens');
  if (!sel || !liste) return;
  const CARTE = 'Carte bancaire', VIR = 'Virement';
  // [valeur envoyée avec la commande, texte affiché]
  const m = {
    airtel: ['Airtel Money', 'Airtel Money'], moov: ['Moov Money', 'Moov Money'], orange: ['Orange Money', 'Orange Money'],
    mtn: ['MTN MoMo', 'MTN MoMo'], wave: ['Wave', 'Wave'], carte: [CARTE, 'Carte Visa/Mastercard'], vir: [VIR, 'Virement bancaire'],
    eu: ['EU Mobile Money', 'EU Mobile Money'], mobi: ['Mobi Cash', 'Mobi Cash'], free: ['Free Money', 'Free Money'], emoney: ['E-Money', 'E-Money'],
    tmoney: ['TMoney', 'TMoney (Togocel)'], tigo: ['Airtel/Tigo', 'Airtel/Tigo'], voda: ['Vodafone Cash', 'Vodafone Cash'], ussd: ['USSD', 'USSD'], qr: ['QR code', 'QR code']
  };
  const T = {
    'Gabon': 'airtel moov carte vir', 'Cameroun': 'orange mtn eu carte vir', 'Congo-Brazzaville': 'carte vir', 'RD Congo': 'vir carte',
    'Centrafrique': 'carte vir', 'Tchad': 'carte vir', 'Guinée équatoriale': 'carte vir',
    'Burkina Faso': 'orange moov mobi carte vir', "Côte d'Ivoire": 'orange mtn moov wave carte vir', 'Sénégal': 'orange wave free emoney carte vir',
    'Mali': 'orange moov mobi carte vir', 'Togo': 'moov tmoney carte vir', 'Bénin': 'mtn moov carte vir', 'Niger': 'airtel vir',
    'Guinée-Bissau': 'vir carte', 'Guinée': 'mtn vir', 'Ghana': 'mtn tigo voda carte vir', 'Nigeria': 'mtn airtel vir ussd qr carte',
    'Sierra Leone': 'vir carte', 'Kenya': 'carte vir', 'France': 'carte vir', 'Belgique': 'carte vir', 'Canada': 'carte vir', 'États-Unis': 'carte vir', 'Royaume-Uni': 'carte vir', 'Allemagne': 'carte vir', 'Italie': 'carte vir', 'Espagne': 'carte vir', 'Portugal': 'carte vir', 'Suisse': 'carte vir', 'Pays-Bas': 'carte vir', 'Luxembourg': 'carte vir', 'Émirats arabes unis': 'carte vir', 'Autre / International': 'carte vir'
  };
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moyens = pays => (T[pays] || T['Autre / International']).split(' ').map(k => m[k]);
  const fieldset = document.getElementById('a-paiement'), formPays = document.getElementById('a-pays');

  const dessiner = () => {
    const ms = moyens(sel.value);
    liste.replaceChildren(...ms.map(([, txt], i) => {
      const li = document.createElement('li'); li.textContent = txt;
      if (!reduit) { li.style.animation = 'pastille .35s both'; li.style.animationDelay = i * 40 + 'ms' }
      return li;
    }));
    if (fieldset) {   // le formulaire de commande propose les mêmes moyens
      const avant = fieldset.querySelector('input:checked')?.value;
      fieldset.querySelectorAll('label.accord').forEach(l => l.remove());
      ms.forEach(([val, txt]) => {
        const l = document.createElement('label'); l.className = 'accord';
        const r = document.createElement('input'); r.type = 'radio'; r.name = 'paiement'; r.value = val; r.checked = val === avant;
        const s = document.createElement('span'); s.textContent = txt; l.append(r, s); fieldset.append(l);
      });
    }
    if (formPays) {   // et le même pays, si la liste le connaît
      const o = [...formPays.options].find(o => o.text === sel.value); if (o) formPays.value = o.value || o.text;
    }
  };
  sel.addEventListener('change', dessiner); dessiner();
})();
