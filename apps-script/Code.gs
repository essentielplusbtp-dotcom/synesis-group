/**
 * SYNESIS GROUP : réception des demandes (étude sur mesure et commande de plan).
 * À coller dans Extensions > Apps Script du Google Sheet qui reçoit les demandes.
 * Aucune clé ni mot de passe dans ce fichier.
 */

var NOM_ONGLET = 'Demandes';
var FUSEAU = 'Africa/Libreville';
var ENTETES = ['Horodatage', 'Numéro', 'Type', 'Code plan', 'Nom', 'Téléphone', 'E-mail', 'Pays', 'Détails JSON', 'Statut'];
var TYPES = ['ETUDE', 'PLAN'];
var TAILLE_MAX = 60000; // caractères du corps reçu

function doPost(e) {
  var verrou = LockService.getScriptLock();
  try {
    var brut = (e && e.postData && e.postData.contents) || '';
    if (!brut || brut.length > TAILLE_MAX) return reponse_({ ok: false, erreur: 'corps invalide' });

    var d;
    try { d = JSON.parse(brut); } catch (x) { return reponse_({ ok: false, erreur: 'JSON invalide' }); }

    // Honeypot : un robot remplit ce champ caché, pas un client.
    if (d.site_web) return reponse_({ ok: false, erreur: 'refusé' });

    var type = String(d.type || '').toUpperCase();
    if (TYPES.indexOf(type) < 0) return reponse_({ ok: false, erreur: 'type invalide' });
    if (!d.nom || !d.tel) return reponse_({ ok: false, erreur: 'nom et téléphone requis' });

    verrou.waitLock(30000); // une seule demande à la fois : pas de numéro en double

    var feuille = feuille_();
    var maintenant = new Date();
    var annee = Utilities.formatDate(maintenant, FUSEAU, 'yyyy');
    var numero = numeroSuivant_(annee);

    feuille.appendRow([
      Utilities.formatDate(maintenant, FUSEAU, 'yyyy-MM-dd HH:mm:ss'),
      numero,
      type,
      sur_(d.code_plan),
      sur_(d.nom),
      sur_(d.tel),
      sur_(d.email),
      sur_(d.pays),
      sur_(JSON.stringify(d.details || {})),
      'Nouvelle'
    ]);
    SpreadsheetApp.flush();
    return reponse_({ ok: true, numero: numero });
  } catch (err) {
    return reponse_({ ok: false, erreur: 'erreur serveur' });
  } finally {
    try { verrou.releaseLock(); } catch (x) {}
  }
}

// Test rapide dans le navigateur : ouvrir l'URL de l'application Web.
function doGet() {
  return reponse_({ ok: true, service: 'SYNESIS demandes' });
}

function feuille_() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var f = classeur.getSheetByName(NOM_ONGLET);
  if (!f) f = classeur.insertSheet(NOM_ONGLET);
  if (f.getLastRow() === 0) {
    f.appendRow(ENTETES);
    f.setFrozenRows(1);
    f.getRange(1, 1, 1, ENTETES.length).setFontWeight('bold');
  }
  return f;
}

// Compteur par année, conservé dans les propriétés du script (survit à la suppression de lignes).
function numeroSuivant_(annee) {
  var props = PropertiesService.getScriptProperties();
  var cle = 'compteur_' + annee;
  var n = parseInt(props.getProperty(cle) || '0', 10) + 1;
  props.setProperty(cle, String(n));
  return 'SG-' + annee + '-' + ('0000' + n).slice(-4);
}

// Texte inoffensif : coupé, et neutralisé s'il commencerait une formule du tableur.
function sur_(v) {
  var t = String(v == null ? '' : v).substring(0, 5000);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function reponse_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}
