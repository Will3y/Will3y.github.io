/*
  LE GLOBE : commandes en ligne (Google Apps Script)

  Installation (détaillée dans leglobe/README.md) :
  1. Dans un Google Sheet : Extensions > Apps Script, effacer tout et coller ce fichier.
  2. Choisir la fonction « installer » et cliquer sur Exécuter (une seule fois).
     Le code de la tablette s'affiche dans le journal et dans l'onglet « Réglages ».
  3. Déployer > Nouveau déploiement > Application Web
     (exécuter en tant que : moi ; qui a accès : tout le monde).
  4. Copier l'adresse qui finit par /exec dans commandeScript de infos.js.

  Onglet « Commandes » : une ligne par commande. On peut y lire, mais mieux vaut
  changer les statuts depuis la tablette.
  Onglet « Réglages » : code de la tablette, commandes par quart d'heure, délai, pause.
*/

const TZ = 'Europe/Paris';
const FEUILLE = 'Commandes';
const FEUILLE_REGLAGES = 'Réglages';
const COLONNES = ['numero', 'recu', 'date', 'heure', 'lieu', 'prenom', 'telephone', 'articles', 'total', 'precision', 'statut', 'source', 'id', 'maj'];
const TITRES = ['N°', 'Reçue le', 'Date de retrait', 'Heure', 'Lieu', 'Prénom', 'Téléphone', 'Articles', 'Total', 'Précision', 'Statut', 'Source', 'Identifiant', 'Mise à jour'];
const STATUTS = ['nouvelle', 'en préparation', 'prête', 'retirée', 'annulée'];
const REGLAGES = [
  // clé, titre dans l'onglet, valeur par défaut, explication
  ['code', 'Code tablette', '', 'Le code à taper sur la tablette du camion.'],
  ['capacite', "Commandes par quart d'heure", 4, 'Au-delà, le créneau est affiché complet sur le site.'],
  ['delai', 'Délai minimum (minutes)', 20, 'Temps minimum entre la commande et le retrait.'],
  ['pause', 'Pause des commandes', 'non', 'oui = le site ne prend plus de commandes.'],
  ['conservation', 'Conservation (jours)', 30, 'Les commandes plus anciennes sont effacées chaque nuit.']
];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const QUART_RE = /^([01]\d|2[0-3]):(00|15|30|45)$/;

/* ---------- Installation ---------- */

function installer() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(FEUILLE) || ss.insertSheet(FEUILLE);
  sh.getRange(1, 1, sh.getMaxRows(), COLONNES.length).setNumberFormat('@');
  sh.getRange(1, 1, 1, TITRES.length).setValues([TITRES]);
  sh.setFrozenRows(1);
  const r = reglages_();
  if (!r.code) r.code = String(100000 + Math.floor(Math.random() * 900000));
  ecrireReglages_(r);
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'purger') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('purger').timeBased().everyDays(1).atHour(4).create();
  Logger.log('Installation terminée. Code de la tablette : ' + r.code);
  return r.code;
}

/* ---------- Points d'entrée ---------- */

function doGet() {
  return json_({ ok: true, service: 'Le Globe : commandes' });
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, erreur: 'invalide' }); }
  const actions = {
    creneaux: creneaux_,        // public : places prises par créneau
    commander: commander_,      // public : nouvelle commande du site
    liste: liste_,              // tablette : commandes d'un jour
    statut: statut_,            // tablette : changer le statut d'une commande
    ajouter: ajouterTelephone_, // tablette : commande prise au téléphone
    reglages: changerReglages_  // tablette : pause, capacité, délai
  };
  const f = actions[q && q.action];
  if (!f) return json_({ ok: false, erreur: 'action' });
  try {
    return json_(f(q));
  } catch (x) {
    if (!(x && x.erreur)) console.error(x);
    return json_({ ok: false, erreur: x && x.erreur ? x.erreur : 'serveur' });
  }
}

/* ---------- Actions ---------- */

function creneaux_(q) {
  if (!DATE_RE.test(String(q.date || ''))) throw erreur_('invalide');
  const r = reglages_(), pris = {};
  commandes_().forEach(o => {
    if (o.date === q.date && o.statut !== 'annulée') pris[o.heure] = (pris[o.heure] || 0) + 1;
  });
  return { ok: true, date: q.date, pause: r.pause, capacite: r.capacite, delai: r.delai, pris: pris };
}

function commander_(q) {
  // Champ piège invisible : seuls les robots le remplissent.
  if (q.site_web) return { ok: true, numero: 0, date: q.date, heure: q.heure };
  const date = String(q.date || ''), heure = String(q.heure || '');
  const prenom = texte_(q.prenom, 40), telephone = telephone_(q.telephone);
  if (!DATE_RE.test(date) || !QUART_RE.test(heure) || !prenom || telephone.length < 10 || telephone.length > 15) throw erreur_('invalide');
  const articles = articles_(q.articles), total = total_(q.total);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const r = reglages_(), n = maintenant_();
    if (r.pause) return { ok: false, erreur: 'pause' };
    if (date > decaler_(n.date, 14)) throw erreur_('invalide');
    if (date < n.date || (date === n.date && enMinutes_(heure) < n.min + r.delai - 5)) return { ok: false, erreur: 'trop_tard' };
    const duJour = commandes_().filter(o => o.date === date);
    const actives = duJour.filter(o => o.statut !== 'annulée');
    if (actives.filter(o => o.heure === heure).length >= r.capacite) return { ok: false, erreur: 'complet' };
    if (actives.filter(o => o.telephone === telephone && o.statut !== 'retirée').length >= 2) return { ok: false, erreur: 'limite' };
    const numero = prochainNumero_(duJour);
    ajouterLigne_({
      numero: numero, recu: n.horodatage, date: date, heure: heure, lieu: texte_(q.lieu, 80),
      prenom: prenom, telephone: telephone, articles: articles, total: total, precision: texte_(q.precision, 300),
      statut: 'nouvelle', source: 'site', id: Utilities.getUuid(), maj: n.horodatage
    });
    return { ok: true, numero: numero, date: date, heure: heure };
  } finally {
    verrou.releaseLock();
  }
}

function liste_(q) {
  const r = autoriser_(q), n = maintenant_();
  const date = DATE_RE.test(String(q.date || '')) ? q.date : n.date;
  const toutes = commandes_(), aVenir = {};
  toutes.forEach(o => { if (o.date > n.date && o.statut !== 'annulée') aVenir[o.date] = (aVenir[o.date] || 0) + 1; });
  const commandes = toutes.filter(o => o.date === date).map(o => {
    const c = Object.assign({}, o);
    delete c.ligne;
    return c;
  }).sort((a, b) => a.heure < b.heure ? -1 : a.heure > b.heure ? 1 : (+a.numero) - (+b.numero));
  return { ok: true, date: date, aujourdhui: n.date, maintenant: n.min, commandes: commandes, aVenir: aVenir, reglages: publics_(r) };
}

function statut_(q) {
  autoriser_(q);
  if (STATUTS.indexOf(q.statut) < 0) throw erreur_('invalide');
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const o = commandes_().find(x => x.id === q.id);
    if (!o) return { ok: false, erreur: 'introuvable' };
    const sh = feuille_();
    sh.getRange(o.ligne, COLONNES.indexOf('statut') + 1).setValue(q.statut);
    sh.getRange(o.ligne, COLONNES.indexOf('maj') + 1).setValue(maintenant_().horodatage);
    return { ok: true };
  } finally {
    verrou.releaseLock();
  }
}

function ajouterTelephone_(q) {
  autoriser_(q);
  const date = String(q.date || ''), heure = String(q.heure || ''), prenom = texte_(q.prenom, 40);
  if (!DATE_RE.test(date) || !QUART_RE.test(heure) || !prenom) throw erreur_('invalide');
  const articles = articles_(q.articles), total = total_(q.total);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const n = maintenant_(), numero = prochainNumero_(commandes_().filter(o => o.date === date)), id = Utilities.getUuid();
    ajouterLigne_({
      numero: numero, recu: n.horodatage, date: date, heure: heure, lieu: texte_(q.lieu, 80),
      prenom: prenom, telephone: telephone_(q.telephone), articles: articles, total: total, precision: texte_(q.precision, 300),
      statut: 'nouvelle', source: 'téléphone', id: id, maj: n.horodatage
    });
    return { ok: true, numero: numero, id: id };
  } finally {
    verrou.releaseLock();
  }
}

function changerReglages_(q) {
  const r = autoriser_(q);
  if (typeof q.pause === 'boolean') r.pause = q.pause;
  if (q.capacite != null) r.capacite = borne_(q.capacite, 1, 50, r.capacite);
  if (q.delai != null) r.delai = borne_(q.delai, 0, 240, r.delai);
  ecrireReglages_(r);
  return { ok: true, reglages: publics_(r) };
}

// Déclenché chaque nuit par installer() : efface les commandes trop anciennes.
function purger() {
  const r = reglages_(), limite = decaler_(maintenant_().date, -r.conservation);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(30000);
  try {
    const sh = feuille_();
    commandes_().filter(o => o.date && o.date < limite).map(o => o.ligne)
      .sort((a, b) => b - a).forEach(l => sh.deleteRow(l));
  } finally {
    verrou.releaseLock();
  }
}

/* ---------- Outils ---------- */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function erreur_(code) {
  const e = new Error(code);
  e.erreur = code;
  return e;
}

function autoriser_(q) {
  const cache = CacheService.getScriptCache(), essais = Number(cache.get('essais_code') || 0);
  if (essais >= 20) throw erreur_('bloque');
  const r = reglages_();
  if (!r.code || String(q.code || '').trim() !== r.code) {
    cache.put('essais_code', String(essais + 1), 900);
    throw erreur_('code');
  }
  return r;
}

function reglages_() {
  const r = {};
  REGLAGES.forEach(x => { r[x[0]] = x[2]; });
  const sh = SpreadsheetApp.getActive().getSheetByName(FEUILLE_REGLAGES);
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(ligne => {
      const def = REGLAGES.find(x => x[1] === String(ligne[0]).trim());
      if (def && ligne[1] !== '') r[def[0]] = ligne[1];
    });
  }
  r.code = String(r.code).trim();
  r.capacite = borne_(r.capacite, 1, 50, 4);
  r.delai = borne_(r.delai, 0, 240, 20);
  r.pause = /^(oui|true|vrai|1)$/i.test(String(r.pause).trim());
  r.conservation = borne_(r.conservation, 1, 3650, 30);
  return r;
}

function ecrireReglages_(r) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(FEUILLE_REGLAGES) || ss.insertSheet(FEUILLE_REGLAGES);
  const lignes = [['Réglage', 'Valeur', 'À quoi ça sert']].concat(REGLAGES.map(x =>
    [x[1], x[0] === 'pause' ? (r.pause ? 'oui' : 'non') : String(r[x[0]]), x[3]]));
  sh.getRange(1, 1, lignes.length, 3).setNumberFormat('@').setValues(lignes);
}

const publics_ = r => ({ capacite: r.capacite, delai: r.delai, pause: r.pause });

function feuille_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(FEUILLE);
  if (!sh) throw erreur_('installation');
  return sh;
}

function commandes_() {
  const sh = feuille_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, COLONNES.length).getValues().map((ligne, i) => {
    const o = { ligne: i + 2 };
    COLONNES.forEach((c, j) => { o[c] = valeur_(ligne[j], c); });
    return o;
  }).filter(o => o.id);
}

function valeur_(v, colonne) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, TZ, colonne === 'date' ? 'yyyy-MM-dd' : colonne === 'heure' ? 'HH:mm' : 'yyyy-MM-dd HH:mm:ss');
  }
  return String(v == null ? '' : v).trim();
}

function ajouterLigne_(o) {
  const sh = feuille_(), ligne = sh.getLastRow() + 1;
  if (ligne > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(ligne, 1, 1, COLONNES.length).setNumberFormat('@').setValues([COLONNES.map(c => protege_(o[c]))]);
}

// Un texte qui commence par = + - @ serait lu comme une formule : on le décale d'une espace.
function protege_(v) {
  const s = String(v == null ? '' : v);
  return /^[=+\-@]/.test(s) ? ' ' + s : s;
}

function texte_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function telephone_(v) {
  let d = String(v == null ? '' : v).replace(/\D/g, '');
  if (d.indexOf('0033') === 0) d = '0' + d.slice(4);
  else if (d.indexOf('33') === 0 && d.length === 11) d = '0' + d.slice(2);
  return d;
}

function articles_(a) {
  if (!Array.isArray(a) || !a.length || a.length > 40) throw erreur_('invalide');
  return a.map(x => {
    const q = parseInt(x && x.q, 10), nom = texte_(x && x.nom, 60).replace(/\n/g, ' ');
    if (!nom || !(q >= 1 && q <= 99)) throw erreur_('invalide');
    return q + ' × ' + nom;
  }).join('\n');
}

function total_(v) {
  const n = Number(v);
  if (!(n >= 0 && n < 10000)) throw erreur_('invalide');
  return n.toFixed(2).replace('.', ',') + ' €';
}

function borne_(v, min, max, defaut) {
  const n = parseInt(v, 10);
  return isNaN(n) ? defaut : Math.min(max, Math.max(min, n));
}

function prochainNumero_(duJour) {
  return duJour.reduce((m, o) => Math.max(m, parseInt(o.numero, 10) || 0), 0) + 1;
}

function maintenant_() {
  const d = new Date();
  return {
    date: Utilities.formatDate(d, TZ, 'yyyy-MM-dd'),
    min: Number(Utilities.formatDate(d, TZ, 'H')) * 60 + Number(Utilities.formatDate(d, TZ, 'm')),
    horodatage: Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss')
  };
}

function decaler_(date, jours) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + jours);
  return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
}

function enMinutes_(h) {
  return Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
}
