/* Le Globe : affichage du planning, du menu et de la commande. Les infos sont dans infos.js. */
{
  const C = window.LE_GLOBE || {};
  const NOM = C.nom || 'Le Globe';
  const TZ = 'Europe/Paris';
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const JOUR_MS = 864e5;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- Téléphone ---------- */
  const tel = String(C.telephone || '').trim();
  let num = tel.replace(/[^\d+]/g, '');
  if (num.startsWith('+')) num = num.slice(1);
  else if (num.startsWith('00')) num = num.slice(2);
  else if (num.startsWith('0')) num = '33' + num.slice(1);
  const telHref = 'tel:+' + num;
  const waHref = t => 'https://wa.me/' + num + (t ? '?text=' + encodeURIComponent(t) : '');
  const smsHref = t => 'sms:+' + num + (t ? '?&body=' + encodeURIComponent(t) : '');
  const wa = C.whatsapp !== false && !!num;

  /* ---------- Heures et dates (heure de Paris) ---------- */
  const toMin = v => {
    const m = String(v ?? '').match(/(\d{1,2})\s*[h:.]\s*(\d{2})?/i);
    return m ? +m[1] * 60 + +(m[2] || 0) : null;
  };
  const fmtH = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const dur = m => m < 60 ? m + ' min' : fmtH(m);
  function parisNow() {
    const p = {};
    for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())) p[x.type] = x.value;
    return { day: Date.UTC(+p.year, +p.month - 1, +p.day), min: (+p.hour % 24) * 60 + +p.minute };
  }
  // Les dates sont des minuits UTC qui représentent le jour à Paris.
  const dayAt = (now, i) => new Date(now.day + i * JOUR_MS);
  const iso = d => d.toISOString().slice(0, 10);
  const fmtD = (d, o) => d.toLocaleDateString('fr-FR', { timeZone: 'UTC', ...o });
  const quand = (i, d) => i === 0 ? "aujourd'hui" : i === 1 ? 'demain' : fmtD(d, { weekday: 'long', day: 'numeric', month: 'long' });
  function isoOf(v) {
    v = String(v ?? '').trim();
    let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
    if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return '';
  }

  /* ---------- Planning ---------- */
  let semaine = [], exceptions = [], annonce = String(C.annonce || '').trim();
  const passage = o => ({
    debut: toMin(o.debut), fin: toMin(o.fin),
    lieu: String(o.lieu || '').trim(), adresse: String(o.adresse || '').trim(),
    note: String(o.note || '').trim(), gps: String(o.gps || '').trim()
  });
  const complet = s => s.debut != null && s.fin != null && s.lieu;
  const parHeure = (a, b) => a.debut - b.debut;
  function charger(planning, exc) {
    semaine = (planning || []).map(o => ({ jour: norm(o.jour), ...passage(o) })).filter(s => JOURS.includes(s.jour) && complet(s));
    exceptions = (exc || []).map(o => ({ date: isoOf(o.date), ferme: !!o.ferme, ...passage(o) })).filter(e => e.date);
  }
  function jour(d) {
    const ex = exceptions.filter(e => e.date === iso(d));
    if (ex.length) {
      const f = ex.find(e => e.ferme);
      if (f) return { slots: [], note: f.note || 'Fermé exceptionnellement', ferme: true };
      return { slots: ex.filter(complet).sort(parHeure), note: '' };
    }
    return { slots: semaine.filter(s => s.jour === JOURS[d.getUTCDay()]).sort(parHeure), note: '' };
  }
  const ou = s => s.gps || [s.adresse, s.lieu].filter(Boolean).join(', ');
  const gmaps = s => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ou(s));
  const waze = s => 'https://waze.com/ul?' + (s.gps ? 'll=' + encodeURIComponent(s.gps) : 'q=' + encodeURIComponent(ou(s))) + '&navigate=yes';
  function prochain(now, depuis) {
    for (let i = depuis; i <= 30; i++) {
      const d = dayAt(now, i), s = jour(d).slots[0];
      if (s) return { i, d, s };
    }
    return null;
  }

  function afficherAujourdhui(now) {
    const info = jour(dayAt(now, 0));
    const en = info.slots.find(s => now.min >= s.debut && now.min < s.fin);
    const apres = info.slots.find(s => s.debut > now.min);
    let cls, pill, s, when, plus = '';
    if (en) {
      cls = 'open'; pill = 'Ouvert maintenant'; s = en;
      when = `Aujourd'hui jusqu'à ${fmtH(en.fin)}`;
      const suite = info.slots.find(x => x.debut >= en.fin);
      if (suite) plus = `Puis à ${suite.lieu}, de ${fmtH(suite.debut)} à ${fmtH(suite.fin)}.`;
    } else if (apres) {
      cls = 'soon'; s = apres;
      const m = apres.debut - now.min;
      pill = m <= 90 ? `Ouvre dans ${dur(m)}` : `Ouvre à ${fmtH(apres.debut)}`;
      when = `Aujourd'hui de ${fmtH(apres.debut)} à ${fmtH(apres.fin)}`;
    } else {
      cls = 'closed';
      pill = info.slots.length ? "Fermé pour aujourd'hui" : info.ferme ? "Fermé aujourd'hui" : "Pas de camion aujourd'hui";
      const n = prochain(now, 1);
      if (n) { s = n.s; when = `Prochain passage ${quand(n.i, n.d)}, de ${fmtH(n.s.debut)} à ${fmtH(n.s.fin)}`; }
    }
    $('today').innerHTML = `<p class="pill ${cls}">${esc(pill)}</p>` +
      (info.note ? `<p class="t-note">${esc(info.note)}</p>` : '') +
      (s ? `<p class="t-when">${esc(when)}</p><p class="t-lieu">${esc(s.lieu)}</p>` +
        (s.adresse ? `<p>${esc(s.adresse)}</p>` : '') +
        (s.note ? `<p class="t-note">${esc(s.note)}</p>` : '') +
        (plus ? `<p class="t-note">${esc(plus)}</p>` : '') +
        `<div class="t-act"><a class="btn blue small" href="${esc(gmaps(s))}" target="_blank" rel="noopener">Itinéraire</a><a class="btn ghost small" href="${esc(waze(s))}" target="_blank" rel="noopener">Waze</a></div>`
        : `<p class="t-when">Le planning arrive bientôt. Appelez-nous pour savoir où trouver le camion.</p>`) +
      maCommande(now);
  }

  function afficherSemaine(now) {
    const rows = [];
    for (let i = 0; i < 7; i++) {
      const d = dayAt(now, i), info = jour(d);
      const nom = i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : cap(fmtD(d, { weekday: 'long' }));
      const date = fmtD(d, i < 2 ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' });
      const slots = info.slots.map(s => `<div class="slot"><p class="h">${fmtH(s.debut)} – ${fmtH(s.fin)}</p>` +
        `<p class="l"><b>${esc(s.lieu)}</b>${s.adresse ? ' · ' + esc(s.adresse) : ''}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}</p>` +
        `<a href="${esc(gmaps(s))}" target="_blank" rel="noopener">Itinéraire</a></div>`).join('');
      rows.push(`<li class="day${i === 0 ? ' now' : ''}${slots ? '' : ' off'}"><p class="d"><b>${esc(nom)}</b><span>${esc(date)}</span></p>` +
        (slots ? `<div>${slots}</div>` : `<p class="rest">${esc(info.note || 'Repos')}</p>`) + '</li>');
    }
    $('week').innerHTML = rows.join('');
  }

  function afficherPlanning() {
    const now = parisNow();
    afficherAujourdhui(now);
    afficherSemaine(now);
    $('annonce').textContent = annonce;
    $('annonce').hidden = !annonce;
    if ($('cmd').open) heures();
  }

  /* Planning dans un Google Sheet publié en CSV (facultatif) */
  function lireCSV(t) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  async function chargerSheet() {
    if (!C.planningGoogleSheet) return;
    try {
      const r = await fetch(C.planningGoogleSheet, { cache: 'no-store' });
      if (!r.ok) return;
      const rows = lireCSV(await r.text());
      const tete = (rows.shift() || []).map(norm);
      const pl = [], ex = []; let ann = '';
      for (const r of rows) {
        const o = {}; tete.forEach((h, i) => { o[h] = String(r[i] || '').trim(); });
        const j = norm(o.jour);
        if (!j) continue;
        if (j === 'annonce') { ann = o.lieu || o.note || ''; continue; }
        const ferme = /^ferme/.test(norm(o.lieu));
        if (JOURS.includes(j)) { if (!ferme) pl.push(o); }
        else if (isoOf(o.jour)) ex.push({ ...o, date: o.jour, ferme });
      }
      if (!pl.length && !ex.length && !ann) return;
      charger(pl, ex);
      annonce = ann;
      afficherPlanning();
    } catch (e) { /* on garde le planning de infos.js */ }
  }

  /* ---------- Menu ---------- */
  const commande = C.commande !== false && !!num;
  const euros = n => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + '\u00a0€';
  const euros2 = n => n.toFixed(2).replace('.', ',') + '\u00a0€';
  const plats = {};
  (C.menu || []).forEach(g => (g.plats || []).forEach(p => {
    p.prix = Number(p.prix) || 0;
    p.id = norm(p.nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    plats[p.id] = p;
  }));

  const CLE = 'leglobe-commande-v1';
  let panier = {};
  try { panier = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { panier = {}; }
  for (const k of Object.keys(panier)) if (!plats[k] || !(panier[k] > 0)) delete panier[k];
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(panier)); } catch (e) { /* stockage indisponible */ } };
  const nb = () => Object.values(panier).reduce((a, q) => a + q, 0);
  const total = () => Object.entries(panier).reduce((a, [id, q]) => a + q * plats[id].prix, 0);

  function qty(p) {
    const q = panier[p.id] || 0, id = esc(p.id), n = esc(p.nom);
    return q
      ? `<button type="button" data-sub="${id}" aria-label="Retirer : ${n}">−</button><output>${q}</output><button type="button" data-add="${id}" aria-label="Ajouter : ${n}">+</button>`
      : `<button type="button" class="first" data-add="${id}" aria-label="Ajouter à la commande : ${n}">+</button>`;
  }

  function afficherMenu() {
    $('carte').innerHTML = (C.menu || []).map(g => `<section class="grp"><h3>${esc(g.titre)}</h3>` +
      (g.note ? `<p class="gnote">${esc(g.note)}</p>` : '') +
      '<ul>' + (g.plats || []).map(p => `<li class="item"><div class="t"><p class="n">${esc(p.nom)}</p>` +
        (p.description ? `<p class="ds">${esc(p.description)}</p>` : '') + '</div>' +
        `<p class="p">${euros(p.prix)}${p.unite ? `<small>${esc(p.unite)}</small>` : ''}</p>` +
        (commande ? `<div class="qty" data-id="${esc(p.id)}">${qty(p)}</div>` : '') + '</li>').join('') +
      '</ul></section>').join('');
    $('lexique').innerHTML = (C.lexique || []).map(([m, d]) => `<div><dt>${esc(m)}</dt><dd>${esc(d)}</dd></div>`).join('');
  }

  /* ---------- Commande ----------
     Deux façons de commander :
     - commandeScript rempli dans infos.js : la commande est enregistrée en ligne sur un créneau
       libre et s'affiche sur la tablette du camion (dossier camion/) ;
     - sinon, ou si ce service ne répond pas : message WhatsApp ou SMS déjà rédigé. */
  const SCRIPT = String(C.commandeScript || '').trim();
  const CLE_DERNIERE = 'leglobe-derniere-commande-v1', CLE_CLIENT = 'leglobe-client-v1';
  let enLigne = !!SCRIPT;   // false si le service ne répond pas
  let serveur = null;       // réponse « creneaux » : { date, pause, capacite, delai, pris }
  let delai = 20, requete = 0;
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const premier = (s, i, now) => i === 0 ? Math.max(s.debut, Math.ceil((now.min + delai) / 15) * 15) : s.debut;
  const lire = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } };

  function retrait() {
    const now = parisNow();
    for (let i = 0; i <= 30; i++) {
      for (const s of jour(dayAt(now, i)).slots) {
        if (premier(s, i, now) <= s.fin - 15) return { i, d: dayAt(now, i), s, now };
      }
    }
    return null;
  }

  function heures() {
    const r = retrait(), sel = $('cmd-heure'), avant = sel.value, opts = [];
    const places = enLigne && serveur && r && serveur.date === iso(r.d) ? serveur : null;
    if (r) {
      for (let t = premier(r.s, r.i, r.now); t <= r.s.fin - 15; t += 15) {
        const v = hhmm(t), plein = !!places && (places.pris[v] || 0) >= places.capacite;
        opts.push({ v, l: fmtH(t) + (plein ? ' · complet' : ''), off: plein });
      }
      $('cmd-when').textContent = `Retrait ${quand(r.i, r.d)} à ${r.s.lieu}${r.s.adresse ? ' (' + r.s.adresse + ')' : ''}, entre ${fmtH(r.s.debut)} et ${fmtH(r.s.fin)}.`;
    } else {
      $('cmd-when').textContent = enLigne
        ? 'Pas de passage prévu pour le moment : appelez-nous pour commander.'
        : 'Pas de passage prévu pour le moment : on vous dira quand et où retirer la commande.';
    }
    if (!enLigne) opts.unshift({ v: 'asap', l: r ? 'Dès que possible' : 'À convenir' });
    else if (!opts.some(o => !o.off)) opts.unshift({ v: '', l: r ? 'Plus de créneau libre' : 'Aucun créneau', off: true });
    sel.innerHTML = opts.map(o => `<option value="${esc(o.v)}"${o.off ? ' disabled' : ''}>${esc(o.l)}</option>`).join('');
    const choix = opts.find(o => o.v === avant && !o.off) || opts.find(o => !o.off);
    sel.value = choix ? choix.v : '';
    liens();
  }

  function texteCommande() {
    const r = retrait(), h = $('cmd-heure').value;
    const nom = $('cmd-nom').value.trim(), note = $('cmd-note').value.trim();
    return [
      `Bonjour ${NOM} ! Je voudrais commander :`,
      ...Object.entries(panier).map(([id, q]) => `- ${q} × ${plats[id].nom}`),
      `Total : ${euros2(total())}`,
      r ? `Retrait ${quand(r.i, r.d)} à ${r.s.lieu}, ${h && h !== 'asap' ? 'vers ' + fmtH(toMin(h)) : 'dès que possible'}` : '',
      note ? `Précision : ${note}` : '',
      nom ? `Prénom : ${nom}` : ''
    ].filter(Boolean).join('\n');
  }

  function liens() {
    const t = texteCommande(), vide = !nb();
    $('cmd-wa').href = waHref(t);
    $('cmd-sms').href = smsHref(t);
    $('cmd-wa').hidden = !wa || vide;
    $('cmd-sms').hidden = vide;
  }

  function msg(texte, genre, champ) {
    const m = $('cmd-msg');
    m.textContent = texte || '';
    m.className = 'msg' + (genre === 'info' ? ' info' : '');
    m.hidden = !texte;
    if (champ) $(champ).focus();
  }

  // Affiche ce qui va avec le mode : validation en ligne, pause, ou envoi par message.
  function modeUI() {
    const pause = enLigne && !!serveur && serveur.pause, vide = !nb();
    $('cmd-champs').hidden = pause;
    $('cmd-tel-l').hidden = !enLigne;
    $('cmd-envoi-msg').hidden = enLigne;
    $('cmd-fine-msg').hidden = enLigne;
    $('cmd-fine-site').hidden = !enLigne;
    $('cmd-envoi-site').hidden = !enLigne || pause || vide;
    const b = $('cmd-valider');
    if (b.dataset.envoi !== '1') {
      b.disabled = enLigne && !serveur;
      b.textContent = enLigne && !serveur ? 'Chargement des créneaux…' : 'Valider la commande';
    }
    if (pause) msg(`Les commandes en ligne sont en pause pour le moment. Appelez-nous au ${tel}.`, 'info');
  }

  function horsLigne() {
    enLigne = false; serveur = null;
    heures(); modeUI();
    msg(`Le service de commande en ligne ne répond pas : envoyez plutôt votre commande par ${wa ? 'WhatsApp ou ' : ''}SMS.`, 'info');
  }

  async function appel(donnees) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(SCRIPT, { method: 'POST', body: JSON.stringify(donnees), signal: ctl.signal });
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }

  async function chargerCreneaux(essai = 0) {
    const r = retrait();
    if (!enLigne || !r) { heures(); modeUI(); return; }
    const n = ++requete;
    let rep = null;
    try { rep = await appel({ action: 'creneaux', date: iso(r.d) }); } catch (e) { rep = null; }
    if (n !== requete) return;
    if (!rep || !rep.ok) { horsLigne(); return; }
    serveur = rep; delai = Number(rep.delai) || 0;
    // Le délai du camion peut repousser le retrait à un autre jour : on recharge ce jour-là.
    const r2 = retrait();
    if (r2 && iso(r2.d) !== rep.date && essai < 1) return chargerCreneaux(essai + 1);
    heures(); modeUI();
  }

  async function valider() {
    if (!enLigne || !nb()) return;
    const r = retrait(), heure = $('cmd-heure').value;
    const prenom = $('cmd-nom').value.trim(), telephone = $('cmd-phone').value.trim();
    if (!prenom) return msg('Indiquez votre prénom.', 'err', 'cmd-nom');
    if (telephone.replace(/\D/g, '').length < 10) return msg("Indiquez votre numéro de téléphone, pour qu'on puisse vous joindre.", 'err', 'cmd-phone');
    if (!r || !heure) return msg('Choisissez une heure de retrait.', 'err', 'cmd-heure');
    const b = $('cmd-valider');
    b.dataset.envoi = '1'; b.disabled = true; b.textContent = 'Envoi…';
    let rep = null;
    try {
      rep = await appel({
        action: 'commander', date: iso(r.d), heure, lieu: r.s.lieu, prenom, telephone,
        articles: Object.entries(panier).map(([id, q]) => ({ nom: plats[id].nom, q })),
        total: Math.round(total() * 100) / 100, precision: $('cmd-note').value.trim(), site_web: $('cmd-site').value
      });
    } catch (e) { rep = null; }
    b.dataset.envoi = ''; b.disabled = false; b.textContent = 'Valider la commande';
    if (!rep) return horsLigne();
    if (rep.ok) return confirmer(rep, r, prenom, telephone);
    const textes = {
      complet: "Ce créneau vient d'être pris. Choisissez une autre heure.",
      trop_tard: 'Cette heure est trop proche maintenant. Choisissez une autre heure.',
      limite: `Vous avez déjà deux commandes en cours. Pour en ajouter, appelez-nous au ${tel}.`,
      invalide: "Vérifiez votre prénom, votre téléphone et l'heure choisie."
    };
    if (rep.erreur === 'pause') { serveur = Object.assign({}, serveur, { pause: true }); modeUI(); return; }
    msg(textes[rep.erreur] || `Le service de commande a un souci. Réessayez, ou appelez-nous au ${tel}.`, 'err');
    if (rep.erreur === 'complet' || rep.erreur === 'trop_tard') chargerCreneaux();
  }

  function confirmer(rep, r, prenom, telephone) {
    ecrire(CLE_DERNIERE, { numero: rep.numero, date: rep.date, heure: rep.heure, lieu: r.s.lieu });
    ecrire(CLE_CLIENT, { prenom, telephone });
    panier = {}; garder(); afficherPanier();
    $('cmd-note').value = '';
    $('ok-num').textContent = rep.numero;
    $('ok-txt').textContent = `Merci ${prenom} ! Votre commande est à retirer ${quand(r.i, r.d)} à ${fmtH(toMin(rep.heure))}, à ${r.s.lieu}${r.s.adresse ? ' (' + r.s.adresse + ')' : ''}.`;
    $('cmd-t').textContent = "C'est noté !";
    $('cmd-saisie').hidden = true;
    $('cmd-ok').hidden = false;
    $('ok-fermer').focus();
    afficherPlanning();
  }

  // Rappel de la dernière commande dans l'encadré du jour
  function maCommande(now) {
    const c = lire(CLE_DERNIERE);
    if (!c || !c.date || !c.heure || !c.numero) return '';
    const auj = iso(dayAt(now, 0)), jourMs = Date.parse(c.date + 'T00:00:00Z');
    if (c.date < auj || (c.date === auj && toMin(c.heure) + 60 < now.min)) return '';
    const i = Math.round((jourMs - now.day) / JOUR_MS);
    return `<p class="t-cmd">Votre commande n° ${esc(c.numero)} : retrait ${esc(quand(i, new Date(jourMs)))} à ${esc(fmtH(toMin(c.heure)))}, à ${esc(c.lieu)}.</p>`;
  }

  function afficherPanier() {
    const n = nb();
    $('bar').hidden = !n;
    document.body.classList.toggle('has-cart', !!n);
    $('bar-txt').textContent = `${n} article${n > 1 ? 's' : ''} · ${euros2(total())}`;
    $('cmd-list').innerHTML = Object.entries(panier).map(([id, q]) => {
      const p = plats[id];
      return `<li><span class="cn">${esc(p.nom)}</span><div class="qty" data-id="${esc(id)}">${qty(p)}</div><span class="cp">${euros2(q * p.prix)}</span></li>`;
    }).join('') || '<li class="empty">Votre commande est vide.</li>';
    $('cmd-tot').textContent = euros2(total());
    for (const el of document.querySelectorAll('#carte .qty')) el.innerHTML = qty(plats[el.dataset.id]);
    liens();
    modeUI();
  }

  function ouvrir() {
    enLigne = !!SCRIPT; serveur = null;
    $('cmd-t').textContent = 'Ma commande';
    $('cmd-saisie').hidden = false;
    $('cmd-ok').hidden = true;
    msg('');
    heures();
    afficherPanier();
    const d = $('cmd');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    chargerCreneaux();
  }

  /* ---------- Devis événement ---------- */
  function texteDevis() {
    const v = id => $(id).value.trim();
    const date = v('ev-date') ? new Date(v('ev-date') + 'T12:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return [
      `Bonjour ${NOM} ! Je voudrais un devis pour un événement.`,
      v('ev-type') && `Type : ${v('ev-type')}`,
      date && `Date : ${date}`,
      v('ev-pers') && `Nombre de personnes : ${v('ev-pers')}`,
      v('ev-lieu') && `Lieu : ${v('ev-lieu')}`,
      v('ev-msg') && `Message : ${v('ev-msg')}`,
      v('ev-nom') && `Nom : ${v('ev-nom')}`,
      v('ev-tel') && `Téléphone : ${v('ev-tel')}`
    ].filter(Boolean).join('\n');
  }
  function liensDevis() {
    const t = texteDevis();
    $('ev-wa').href = waHref(t);
    $('ev-sms').href = smsHref(t);
    if (C.email) $('ev-mail').href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Demande de devis') + '&body=' + encodeURIComponent(t);
  }

  /* ---------- Démarrage ---------- */
  charger(C.planning, C.exceptions);

  if (C.demo) {
    $('demo').hidden = false;
    $('planning-sample').hidden = false;
    const m = document.createElement('meta');
    m.name = 'robots'; m.content = 'noindex';
    document.head.appendChild(m);
  }

  // Contact
  const liensTel = [...document.querySelectorAll('.tel-lien')];
  for (const a of [$('top-call'), $('hero-call'), $('c-tel'), ...liensTel]) if (num) a.href = telHref;
  $('top-num').textContent = tel || 'Contact';
  $('hero-call').textContent = tel ? 'Appeler le ' + tel : 'Nous contacter';
  $('c-tel').textContent = tel;
  for (const a of liensTel) a.textContent = tel;
  $('c-wa').href = waHref('');
  $('c-wa').hidden = !wa;
  $('ev-wa').hidden = !wa;
  if (C.email) { $('c-mail').href = 'mailto:' + C.email; $('c-mail').textContent = C.email; $('c-mail').hidden = false; $('ev-mail').hidden = false; }
  if (C.instagram) { $('c-insta').href = C.instagram; $('c-insta').hidden = false; }
  if (C.facebook) { $('c-fb').href = C.facebook; $('c-fb').hidden = false; }
  const pay = (C.paiements || []).join(', ');
  $('c-pay').textContent = pay;
  $('f-pay').hidden = !pay;
  $('annee').textContent = new Date().getFullYear();

  // Menu ☰ (téléphone) : s'ouvre et se ferme avec le bouton, un lien, Échap ou un clic à côté
  const entete = document.querySelector('.top'), burger = $('burger');
  const menuOuvert = o => {
    entete.classList.toggle('open', o);
    burger.setAttribute('aria-expanded', String(o));
    burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  burger.addEventListener('click', () => menuOuvert(!entete.classList.contains('open')));
  $('nav').addEventListener('click', e => { if (e.target.closest('a')) menuOuvert(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.top')) menuOuvert(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && entete.classList.contains('open')) { menuOuvert(false); burger.focus(); }
  });

  // Histoire et photos
  $('histoire-txt').innerHTML = (C.histoire || []).map(p => `<p>${esc(p)}</p>`).join('');
  const photos = C.photos || [];
  if (photos.length) {
    $('photos').hidden = false;
    $('gal').innerHTML = photos.map(p => `<figure><img src="${esc(p.src)}" alt="${esc(p.legende || '')}" loading="lazy">${p.legende ? `<figcaption>${esc(p.legende)}</figcaption>` : ''}</figure>`).join('');
  }

  // Événements
  if (C.evenements === false) { $('evenements').hidden = true; $('nav-ev').hidden = true; }
  $('ev').addEventListener('input', liensDevis);
  $('ev').addEventListener('change', liensDevis);
  $('ev').addEventListener('submit', e => e.preventDefault());
  liensDevis();

  // Menu et commande
  afficherMenu();
  if (commande) {
    $('steps').hidden = false;
    $('cta-menu').textContent = 'Voir le menu et commander';
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-add],[data-sub]');
      if (!b) return;
      const add = b.hasAttribute('data-add'), id = add ? b.dataset.add : b.dataset.sub;
      const zone = b.closest('dialog') ? '#cmd-list' : '#carte';
      panier[id] = (panier[id] || 0) + (add ? 1 : -1);
      if (panier[id] <= 0) delete panier[id];
      garder();
      afficherPanier();
      const cible = document.querySelector(`${zone} [data-${add ? 'add' : 'sub'}="${CSS.escape(id)}"]`) || document.querySelector(`${zone} [data-add="${CSS.escape(id)}"]`);
      if (cible) cible.focus(); else if (zone === '#cmd-list') $('cmd-nom').focus();
    });
    $('bar-open').addEventListener('click', ouvrir);
    const fermer = () => { const d = $('cmd'); if (d.close) d.close(); else d.removeAttribute('open'); };
    $('cmd-x').addEventListener('click', fermer);
    $('ok-fermer').addEventListener('click', fermer);
    $('cmd-form').addEventListener('submit', e => { e.preventDefault(); valider(); });
    $('cmd-form').addEventListener('input', liens);
    $('cmd-form').addEventListener('change', liens);
    $('cmd-clear').addEventListener('click', () => { panier = {}; garder(); afficherPanier(); fermer(); });
    const client = lire(CLE_CLIENT) || {};
    $('cmd-nom').value = client.prenom || '';
    $('cmd-phone').value = client.telephone || '';
    if (SCRIPT) {
      $('etape-envoi').textContent = "Choisissez l'heure de retrait et validez";
      $('f-cmd').textContent = "Sur ce site, avec le bouton + du menu, ou par téléphone. À retirer au camion à l'heure choisie.";
    }
    afficherPanier();
  }

  afficherPlanning();
  chargerSheet();
  setInterval(afficherPlanning, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) afficherPlanning(); });

  // Fiche pour Google (seulement quand le site n'est plus en aperçu)
  if (!C.demo) {
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'FoodEstablishment',
      name: NOM, description: 'Food truck de cuisine réunionnaise autour de Caen',
      servesCuisine: 'Cuisine réunionnaise', areaServed: 'Caen et alentours',
      telephone: num ? '+' + num : undefined, email: C.email || undefined,
      url: location.href.split('#')[0], image: new URL('img/logo-720.webp', location.href).href,
      sameAs: [C.instagram, C.facebook].filter(Boolean)
    });
    document.head.appendChild(ld);
  }
}
