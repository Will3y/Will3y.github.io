// Téléphone : la manette de la console (buzzer du blind test + manettes des mini-jeux).
import { createClient } from './net.js';
import * as F from './fun.js';
import { gameById } from './games/index.js';

const $ = (sel) => document.querySelector(sel);
const PROFILE_KEY = 'party-phone-v1';
const params = new URLSearchParams(location.search);

/* ------------------------------------------------------------------ */
/* Profil (mémorisé sur le téléphone pour se reconnecter tout seul)     */
/* ------------------------------------------------------------------ */

// En mode test (?local=1), chaque onglet joue le rôle d'un téléphone : on garde le profil par onglet.
const store = params.has('local') ? sessionStorage : localStorage;
const profile = (() => {
  try { return JSON.parse(store.getItem(PROFILE_KEY)) || {}; } catch (e) { return {}; }
})();
const saveProfile = () => { try { store.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ } };

// Identifiant de l'appareil : propre à chaque onglet, pour que deux onglets ne se marchent jamais dessus.
const CID_KEY = 'party-cid';
profile.cid = sessionStorage.getItem(CID_KEY)
  || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`).slice(0, 36);
try { sessionStorage.setItem(CID_KEY, profile.cid); } catch (e) { /* ignore */ }
const urlCode = cleanCode(params.get('r'));
if (urlCode) {
  if (profile.code !== urlCode) profile.joined = false;
  profile.code = urlCode;
}
if (!F.TEAM_COLORS.some((c) => c.hex === profile.color)) profile.color = F.pick(F.TEAM_COLORS).hex;
if (!F.TEAM_EMOJIS.includes(profile.emoji)) profile.emoji = F.pick(F.TEAM_EMOJIS);
saveProfile();

function cleanCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }

/* ------------------------------------------------------------------ */
/* Connexion                                                            */
/* ------------------------------------------------------------------ */

// Les deux raisons possibles d'un échec de connexion, expliquées au joueur.
const SERVER_FAIL = 'Ton téléphone n\'arrive pas à joindre le service de connexion 📡 Vérifie ta connexion Internet, puis réessaie.';
const LINK_FAIL = 'Le salon est trouvé, mais la liaison avec le PC ne passe pas 🔌 Mets ton téléphone sur le même Wi-Fi que le PC (pas de 4G, de VPN, ni de Wi-Fi invité ou d\'entreprise), puis réessaie.';

let joinStage = '';
let conn = null;
let connected = false;
let everConnected = false;
let joining = false;
let joinTimer = null;
let lastMsg = 0;
let lastAttempt = 0;
let reconnectTimer = null;
let state = null;
let team = null;
let pendingBuzz = 0;

const client = createClient({
  onOpen(c) {
    conn = c;
    lastMsg = Date.now();
    c.onData(onMsg);
    c.send({ t: 'hello', cid: profile.cid, name: profile.name, color: profile.color, emoji: profile.emoji });
  },
  onClose() {
    conn = null;
    connected = false;
    setNet('bad');
    if (profile.joined) { showBanner('Connexion perdue… on réessaie 🔄'); scheduleReconnect(1500); }
    renderPlay();
  },
  onStage(stage) {
    joinStage = stage;
    if (joining) $('#joinBtn').textContent = stage === 'server' ? 'Connexion au service… ⏳' : 'Liaison avec la télé… ⏳';
  },
  onError(type) {
    if (joining && !everConnected) {
      joinFail(type === 'host-not-found' ? 'Salon introuvable 🤔 Vérifie le code, et que la console est bien ouverte sur le PC.'
        : type === 'link-failed' ? LINK_FAIL : SERVER_FAIL);
      return;
    }
    if (profile.joined) {
      showBanner(type === 'host-not-found' ? 'Le PC ne répond plus… on réessaie 🔄' : 'Problème de connexion… on réessaie 🔄');
      scheduleReconnect(3000);
    }
  },
});

function connectNow() {
  lastAttempt = Date.now();
  setNet('');
  client.connect(profile.code);
}

function scheduleReconnect(delay) {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => { if (profile.joined) connectNow(); }, delay);
}

setInterval(() => {
  if (!profile.joined) return;
  if (conn && conn.open) conn.send({ t: 'ping' });
  if (Date.now() - lastMsg > 9000 && Date.now() - lastAttempt > 6000) {
    connected = false;
    setNet('bad');
    showBanner('Connexion perdue… on réessaie 🔄');
    renderPlay();
    connectNow();
  }
}, 3000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden || !profile.joined) return;
  requestWakeLock();
  if (Date.now() - lastMsg > 4000 && Date.now() - lastAttempt > 2000) connectNow();
});

function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  lastMsg = Date.now();
  switch (m.t) {
    case 'welcome':
      team = m.team;
      Object.assign(profile, { name: team.name, color: team.color, emoji: team.emoji, joined: true });
      saveProfile();
      connected = true;
      everConnected = true;
      joining = false;
      clearTimeout(joinTimer);
      applyTheme(team.color);
      hideBanner();
      setNet('ok');
      showPlay();
      break;
    case 'state':
      state = m;
      if (pendingBuzz && (m.phase !== 'playing' || m.locked.includes(team?.id))) pendingBuzz = 0;
      renderPlay();
      break;
    case 'g':
      try { pad?.msg?.(m); } catch (e) { console.error('[manette]', e); }
      break;
    case 'kicked':
      leave('Tu as été retiré de la partie. Tu peux revenir avec un nouveau pseudo !');
      break;
    case 'error':
      joinFail(m.msg || 'Erreur');
      break;
    default:
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Inscription                                                          */
/* ------------------------------------------------------------------ */

function buildJoinForm() {
  $('#codeInput').value = profile.code || '';
  $('#nameInput').value = profile.name || '';
  $('#swatches').innerHTML = F.TEAM_COLORS.map((c) => `<button type="button" class="swatch" role="radio" data-color="${c.hex}" style="--c:${c.hex}" aria-label="${c.name}"></button>`).join('');
  $('#swatches').setAttribute('role', 'radiogroup');
  $('#emojis').innerHTML = F.TEAM_EMOJIS.map((e) => `<button type="button" class="emoji-btn" role="radio" data-emoji="${e}" aria-label="${e}">${e}</button>`).join('');
  $('#emojis').setAttribute('role', 'radiogroup');
  syncChoices();
  // L'emoji déjà choisi peut être plus loin dans le bandeau : on l'amène à l'écran.
  requestAnimationFrame(() => {
    const strip = $('#emojis');
    const chosen = strip.querySelector('[aria-checked="true"]');
    if (chosen) strip.scrollLeft = Math.max(0, chosen.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + chosen.offsetWidth / 2);
  });

  $('#swatches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    profile.color = b.dataset.color;
    syncChoices();
  });
  $('#emojis').addEventListener('click', (e) => {
    const b = e.target.closest('[data-emoji]');
    if (!b) return;
    profile.emoji = b.dataset.emoji;
    syncChoices();
  });
  $('#diceBtn').addEventListener('click', () => {
    const current = $('#nameInput').value;
    let name = F.pick(F.TEAM_NAMES);
    for (let i = 0; i < 5 && name === current; i++) name = F.pick(F.TEAM_NAMES);
    $('#nameInput').value = name;
    navigator.vibrate?.(20);
  });
  $('#codeInput').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); });
  $('#joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = cleanCode($('#codeInput').value);
    const name = $('#nameInput').value.trim().replace(/\s+/g, ' ').slice(0, 32);
    if (code.length !== 4) { joinFail('Le code du salon fait 4 lettres (il est affiché sur l\'écran du PC).'); return; }
    if (!name) { joinFail('Il te faut un pseudo ! (🎲 pour en tirer un au hasard)'); return; }
    profile.code = code;
    profile.name = name;
    saveProfile();
    requestWakeLock();
    joining = true;
    everConnected = false;
    $('#joinErr').textContent = '';
    const btn = $('#joinBtn');
    btn.disabled = true;
    btn.textContent = 'Connexion… ⏳';
    clearTimeout(joinTimer);
    joinStage = 'server';
    joinTimer = setTimeout(() => {
      if (joining) { client.disconnect(); joinFail(joinStage === 'link' ? LINK_FAIL : SERVER_FAIL); }
    }, 15000);
    connectNow();
  });
}

function syncChoices() {
  document.querySelectorAll('#swatches [data-color]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.color === profile.color)));
  document.querySelectorAll('#emojis [data-emoji]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.emoji === profile.emoji)));
  applyTheme(profile.color);
}

function joinFail(msg) {
  joining = false;
  clearTimeout(joinTimer);
  $('#joinErr').textContent = msg;
  const btn = $('#joinBtn');
  btn.disabled = false;
  btn.textContent = 'C\'est parti ! 🎉';
  if (!everConnected) { profile.joined = false; saveProfile(); showJoin(); }
}

function showJoin(message) {
  $('#join').hidden = false;
  $('#play').hidden = true;
  $('#phTeam').hidden = true;
  document.body.dataset.state = 'join';
  hideBanner();
  if (message) $('#joinErr').textContent = message;
}

function showPlay() {
  $('#join').hidden = true;
  $('#play').hidden = false;
  $('#phTeam').hidden = false;
  const btn = $('#joinBtn');
  btn.disabled = false;
  btn.textContent = 'C\'est parti ! 🎉';
  renderPlay();
}

function leave(message) {
  if (conn && conn.open) conn.send({ t: 'leave' });
  client.disconnect();
  conn = null;
  connected = false;
  team = null;
  state = null;
  destroyPad();
  profile.joined = false;
  saveProfile();
  showJoin(message);
}

/* ------------------------------------------------------------------ */
/* Rendu du buzzer                                                      */
/* ------------------------------------------------------------------ */

const memo = new Map();
function line(key, arr) {
  const k = `${key}|${arr[0]}`;
  if (!memo.has(k)) memo.set(k, F.pick(arr));
  return memo.get(k);
}

let prevState = '';
let testUntil = 0;

function computeState() {
  if (!connected || !state || !team) return 'connecting';
  const me = team.id;
  switch (state.phase) {
    case 'lobby': return 'lobby';
    case 'mini': return 'mini';
    case 'ready':
    case 'loading': return 'waiting';
    case 'countdown': return 'countdown';
    case 'playing':
      if (state.locked.includes(me)) return 'locked';
      return pendingBuzz && Date.now() - pendingBuzz < 2000 ? 'sent' : 'active';
    case 'paused': return 'paused';
    case 'buzzed': return state.buzz === me ? 'mine' : 'other';
    case 'reveal': return 'reveal';
    case 'end': return 'end';
    default: return 'waiting';
  }
}

function renderPlay() {
  if ($('#play').hidden) return;
  const st = computeState();
  document.body.dataset.state = st;
  const s = state;
  const me = team?.id;
  const teams = s?.teams || [];
  const mine = teams.find((t) => t.id === me) || team;
  const key = `${s?.round}|${st}`;

  const inBlindTest = !!s && !['lobby', 'mini'].includes(s.phase);
  const isVip = !!s && s.vip === me;
  const vipTeam = s && teams.find((t) => t.id === s.vip);
  const menu = st === 'lobby' && isVip && (s.actions || []).length > 0;
  if (mine) {
    $('#phEmoji').textContent = mine.emoji;
    $('#phName').textContent = `${isVip ? '👑 ' : ''}${mine.name}`;
    $('#phScore').textContent = inBlindTest && s.phase !== 'end' ? (mine.score ?? 0) : `${mine.stars ?? 0} ⭐`;
  }

  $('#phRound').textContent = st === 'mini' ? `${gameById(s.mini.id)?.meta.emoji || ''} ${gameById(s.mini.id)?.meta.name || ''}`
    : s && s.total && inBlindTest && s.phase !== 'end'
      ? `Chanson ${s.phase === 'ready' ? s.readyRound : s.round} / ${s.total}`
      : `Salon ${profile.code}`;
  document.body.dataset.menu = menu ? '1' : '0';

  const buzzTeam = s && teams.find((t) => t.id === s.buzz);
  if (buzzTeam) document.body.style.setProperty('--other', buzzTeam.color);

  const view = {
    connecting: ['…', 'Connexion au PC… ⏳'],
    lobby: ['TEST', Date.now() < testUntil ? 'Ça marche ! 💪 La télé a bien reçu ton appui.'
      : s?.view === 'bt' ? '🎵 Blind test : on choisit les playlists sur la télé…'
        : vipTeam ? `Tu es dans la partie ! 🎉 ${vipTeam.name} choisit le jeu…` : 'Tu es dans la partie ! 🎉 Appuie pour tester ta manette.'],
    waiting: ['…', s?.phase === 'ready' ? 'Prêts ? La chanson arrive…' : '🎶 Chanson suivante…'],
    countdown: [String(s?.countdown ?? ''), 'Prêts ? Doigts sur le buzzer ! ☝️'],
    active: ['BUZZ !', 'Appuie dès que tu as la réponse !'],
    sent: ['!!!', 'Buzz envoyé…'],
    locked: ['🔒', line(key, F.LOCKED_LINES)],
    paused: ['⏸', 'Pause ! Pas de buzz pour l\'instant.'],
    mine: ['À VOUS !', 'Répondez à voix haute 🎤'],
    other: [buzzTeam?.emoji || '🔔', buzzTeam ? `${buzzTeam.name} a buzzé… ${line(key, F.WAITING_OTHERS_LINES)}` : 'Quelqu\'un a buzzé…'],
    reveal: ['', ''],
    end: ['', ''],
  }[st] || ['…', ''];
  const labelEl = $('#buzzerLabel');
  if (st === 'countdown' && labelEl.textContent !== view[0]) {
    // relance la petite animation à chaque chiffre
    labelEl.classList.remove('tick');
    void labelEl.offsetWidth;
    labelEl.classList.add('tick');
  } else if (st !== 'countdown') labelEl.classList.remove('tick');
  labelEl.textContent = view[0];
  $('#phMsg').textContent = view[1];

  const inBuzzZone = !['reveal', 'end', 'mini'].includes(st) && !menu;
  $('#buzzZone').hidden = !inBuzzZone;
  renderMiniZone(st === 'mini' ? s.mini : null, teams, me);
  renderVip(s, st);
  $('#buzzer').disabled = !['active', 'lobby'].includes(st);
  $('#buzzer').setAttribute('aria-label', view[0] === 'BUZZ !' ? 'Buzzer' : view[1]);

  // Révélation
  const rev = $('#phReveal');
  rev.hidden = st !== 'reveal';
  if (st === 'reveal' && s.reveal) {
    const img = $('#revCover');
    if (img.getAttribute('src') !== s.reveal.cover) img.src = s.reveal.cover || '';
    img.hidden = !s.reveal.cover;
    $('#revTitle').textContent = s.reveal.title;
    $('#revArtist').textContent = s.reveal.artist;
    const r = s.result;
    const res = $('#revResult');
    if (r?.type === 'correct') {
      const winner = teams.find((t) => t.id === r.teamId);
      const pts = `${r.points} point${r.points > 1 ? 's' : ''}`;
      res.className = `rev-result ${r.teamId === me ? 'win' : ''}`;
      res.textContent = r.teamId === me ? `+${pts} pour vous ! 🎉` : `${winner?.emoji || ''} ${winner?.name || ''} marque ${pts}`;
    } else {
      res.className = 'rev-result';
      res.textContent = r?.line || '';
    }
  }

  // Fin
  const end = $('#phEnd');
  end.hidden = st !== 'end';
  if (st === 'end') {
    const idx = teams.findIndex((t) => t.id === me);
    let rank = idx + 1;
    while (rank > 1 && teams[rank - 2].score === teams[idx].score) rank--;
    const medal = ['🥇', '🥈', '🥉'][rank - 1] || '🎉';
    $('#endRank').textContent = idx >= 0 ? `Tu finis ${F.ordinal(rank)} sur ${teams.length} ${medal}` : 'Partie terminée !';
    $('#endStars').textContent = s.btStars ? `+${s.btStars} ⭐ au classement de la soirée !` : 'Merci d\'avoir joué ! 🎉';
  }

  // Classement : les points du blind test pendant le blind test, sinon les étoiles de la soirée
  const board = inBlindTest ? teams : teams.slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));
  $('#phScores').innerHTML = board.slice(0, 8).map((t) => `
    <li class="${t.id === me ? 'me' : ''}" style="--c:${t.color}">
      <span>${F.esc(t.emoji)}</span><span class="n">${F.esc(t.name)}</span><span class="p">${inBlindTest ? t.score : `${t.stars || 0} ⭐`}</span>
    </li>`).join('');

  // Petites vibrations aux moments clés
  if (st !== prevState) {
    if (st === 'mine') navigator.vibrate?.([120, 60, 120]);
    else if (st === 'locked' && prevState === 'mine') navigator.vibrate?.(300);
    else if (st === 'active' && ['waiting', 'paused', 'reveal'].includes(prevState)) navigator.vibrate?.(25);
    prevState = st;
  }
}

/* ------------------------------------------------------------------ */
/* Mini-jeux : la manette du jeu en cours                               */
/* ------------------------------------------------------------------ */

let pad = null;
let padKey = '';

function destroyPad() {
  if (pad) { try { pad.destroy?.(); } catch (e) { console.error('[manette]', e); } }
  pad = null;
  padKey = '';
}

const padCtx = () => ({
  root: $('#padRoot'),
  send(payload) { if (conn && conn.open) conn.send({ t: 'g', ...payload }); },
  me: team,
  vibrate(pattern) { navigator.vibrate?.(pattern); },
  esc: F.esc,
  textOn: F.textOn,
});

function renderMiniZone(mini, teams, me) {
  const zone = $('#miniZone');
  zone.hidden = !mini;
  if (!mini) {
    destroyPad();
    delete document.body.dataset.game;
    delete document.body.dataset.mstage;
    return;
  }
  const def = gameById(mini.id);
  const meta = def?.meta || { emoji: '🎮', name: 'Jeu', tagline: '', rules: [] };
  document.body.dataset.game = mini.id;
  document.body.dataset.mstage = mini.stage;
  const showPad = mini.stage === 'play' && mini.inGame && !!mini.g && !!def?.createPad;
  $('#padRoot').hidden = !showPad;
  $('#miniInfo').hidden = showPad;
  if (showPad) {
    const key = `${mini.id}#${mini.run}`;
    if (!pad || padKey !== key) {
      destroyPad();
      $('#padRoot').innerHTML = '';
      try { pad = def.createPad(padCtx()); padKey = key; } catch (e) { console.error('[manette]', e); }
    }
    try { pad?.update(mini.g); } catch (e) { console.error('[manette]', e); }
  } else {
    destroyPad();
    let html = '';
    if (mini.stage === 'intro') {
      const v = meta.variant?.(state?.np || 0) || meta;
      html = `<p class="mi-big">${meta.emoji}</p><h2>${F.esc(meta.name)}</h2><p>${F.esc(v.tagline)}</p>
        <ul>${v.rules.slice(0, 3).map((r) => `<li>${F.esc(r)}</li>`).join('')}</ul>
        <p class="mi-small">Les règles sont aussi sur la télé 📺</p>`;
    } else if (mini.stage === 'play') {
      html = '<p class="mi-big">⏳</p><h2>Partie en cours…</h2><p>Tu es arrivé en route : tu joueras à la prochaine !</p>';
    } else if (mini.stage === 'results') {
      const row = (mini.results?.rows || []).find((r) => r.id === me);
      const stars = row?.stars || 0;
      html = `<p class="mi-big">${stars ? '⭐'.repeat(Math.min(stars, 5)) : '😅'}</p>
        <h2>${row ? (stars ? `+${stars} ⭐ pour toi !` : 'Pas d\'étoile cette fois…') : 'Jeu terminé !'}</h2>
        ${row?.note ? `<p>${F.esc(row.note)}</p>` : ''}
        <p class="mi-small">${F.esc(mini.results?.headline || '')}</p>`;
    }
    // Case à cocher d'avant-partie (ex. « Je veux donner les indices »), si le jeu en propose une.
    const opt = mini.optOn ? meta.optIn : null;
    if (opt && mini.stage !== 'play') {
      html += `${mini.stage === 'results' ? '<p class="mi-small">Pour la prochaine partie :</p>' : ''}
        <label class="opt-in ${mini.opt ? 'on' : ''}"><input type="checkbox" id="optIn" ${mini.opt ? 'checked' : ''}><span>${F.esc(opt.label)}</span></label>`;
    }
    const info = $('#miniInfo');
    if (info.dataset.k !== html) { info.dataset.k = html; info.innerHTML = html; }
  }
  const count = $('#padCount');
  count.hidden = !mini.count;
  if (mini.count && count.textContent !== String(mini.count)) {
    count.textContent = mini.count;
    count.style.animation = 'none';
    void count.offsetWidth;
    count.style.animation = '';
    navigator.vibrate?.(20);
  }
}

/** La télécommande : les boutons envoyés par la télé au joueur qui a la couronne. */
function renderVip(s, st) {
  const box = $('#vipBox');
  const acts = (connected && s?.actions) || [];
  box.hidden = !acts.length;
  if (!acts.length) { box.dataset.k = ''; return; }
  const tiles = acts.some((a) => a.tile);
  const k = JSON.stringify(acts) + (s.view || '') + st;
  if (box.dataset.k === k) return;
  box.dataset.k = k;
  $('#vipTitle').textContent = tiles ? '👑 Tu as la télécommande : choisis un jeu !'
    : s.phase === 'lobby' && s.view === 'bt' ? (s.hasPlaylists ? '👑 Les playlists sont prêtes ?' : '👑 Choisis d\'abord les playlists sur la télé')
      : '👑 Télécommande';
  $('#vipActions').className = `vip-actions ${tiles ? 'tiles' : ''}`;
  // Dans le menu des jeux, un petit titre s'intercale à chaque changement de famille.
  $('#vipActions').innerHTML = acts.map((a, i) => `${a.group && a.group !== acts[i - 1]?.group ? `<p class="vip-group">${F.esc(a.group)}</p>` : ''}<button type="button" class="btn ${a.primary ? 'pink' : 'ghost'} ${a.danger ? 'danger' : ''}" data-do="${F.esc(a.id)}" ${a.off ? 'disabled' : ''}>${F.esc(a.label)}</button>`).join('');
}

function applyTheme(color) {
  document.body.style.setProperty('--team', color);
  document.body.style.setProperty('--team-text', F.textOn(color));
  $('#themeColor')?.setAttribute('content', color);
}

/* ------------------------------------------------------------------ */
/* Bouton                                                               */
/* ------------------------------------------------------------------ */

function press() {
  const st = computeState();
  const btn = $('#buzzer');
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 160);
  if (st === 'active' && conn && conn.open) {
    pendingBuzz = Date.now();
    conn.send({ t: 'buzz', round: state.round });
    navigator.vibrate?.(60);
    renderPlay();
    setTimeout(renderPlay, 2100);
  } else if (st === 'lobby' && conn && conn.open) {
    conn.send({ t: 'test' });
    navigator.vibrate?.(40);
    testUntil = Date.now() + 1800;
    renderPlay();
    setTimeout(renderPlay, 1900);
  }
}

function bindBuzzer() {
  const btn = $('#buzzer');
  // pointerdown : plus réactif qu'un clic (pas d'attente du relâchement)
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  btn.addEventListener('click', (e) => { if (e.detail === 0) press(); }); // clavier
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  $('#leaveBtn').addEventListener('click', () => {
    if (confirm('Quitter la partie pour changer de pseudo ?')) leave();
  });
  $('#miniInfo').addEventListener('change', (e) => {
    if (e.target.id !== 'optIn' || !conn || !conn.open) return;
    conn.send({ t: 'opt', on: e.target.checked });
    navigator.vibrate?.(20);
  });
  $('#vipActions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b || b.disabled || !conn || !conn.open) return;
    if (b.dataset.do === 'mini-stop' && !confirm('Arrêter ce jeu pour tout le monde ?')) return;
    conn.send({ t: 'act', id: b.dataset.do });
    navigator.vibrate?.(20);
  });
}

/* ------------------------------------------------------------------ */
/* Divers                                                               */
/* ------------------------------------------------------------------ */

let wakeLock = null;
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock && !document.hidden) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { /* pas grave */ }
}

function setNet(cls) { $('#netDot').className = `net-dot ${cls}`; }
function showBanner(text) { const b = $('#banner'); b.textContent = text; b.hidden = false; }
function hideBanner() { $('#banner').hidden = true; }

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                            */
/* ------------------------------------------------------------------ */

buildJoinForm();
bindBuzzer();
if (!window.Peer && !params.has('local')) {
  showJoin('Le module de connexion n\'a pas pu se charger 📡 Vérifie Internet puis recharge la page.');
} else if (profile.joined && profile.code && profile.name) {
  showPlay();
  showBanner('Reconnexion à la partie…');
  connectNow();
} else {
  showJoin();
  if (!urlCode) $('#codeInput').focus();
}
