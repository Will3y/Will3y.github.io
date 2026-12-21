// Le lecteur de cassette.
//
// Face A. Deezer ne fournit que des extraits de 30 secondes, coupés net. Pour
// que ça ressemble à une vraie bande, on enchaîne les extraits avec un fondu :
// deux lecteurs audio se passent le relais, le suivant est toujours chargé
// à l'avance (le lien d'un extrait expire au bout d'un quart d'heure environ).
// Un morceau peut aussi être une vidéo YouTube : elle est jouée en entier, à
// l'écran, à la place de la cassette.
//
// Face B. On retourne la cassette : une vidéo à regarder (…/mixtape/?b).

import { getFreshPreview } from './deezer.js';
import { loadTape } from './tape.js';
import { createPlayer, embedFrame, isVideoId, YT_ENDED, YT_PLAYING, YT_PAUSED, YT_BUFFERING } from './youtube.js';

const NOMINAL = 30;          // durée d'un extrait (secondes)
const XFADE = 2.5;           // durée du fondu enchaîné (secondes)
const URL_TTL = 10 * 60e3;   // au-delà, on redemande le lien de l'extrait
const R_MIN = 22;            // rayon d'une bobine vide (unités du dessin)
const R_MAX = 56;            // rayon d'une bobine pleine

const $ = (id) => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  tape: null,
  face: 'a',        // a : les sons | b : la vidéo
  index: 0,
  wantPlay: false,
  repeatOne: false,
  status: 'boot',   // boot | idle | loading | playing | paused | error
  msg: '',
  warn: false,
};

const els = [new Audio(), new Audio()];
const loaded = [null, null];   // ce que contient chaque lecteur : { index, at }
let cur = 0;                   // lecteur qu'on entend
let token = 0;                 // change à chaque action : annule les suites en attente
let prepToken = 0;
let fade = null;               // fondu en cours : { from, to, t0, ms }
let fadeTimer = 0;
let failures = 0;              // échecs à la suite, pour ne pas tourner en rond
let unlocked = false;
const errCount = new Map();

// Le lecteur YouTube du morceau en cours (un seul à la fois).
const yt = { index: -1, player: null, ready: null, state: -1, watchdog: 0 };

// Sur iPhone, le volume d'un lecteur ne se règle pas depuis la page :
// pas de fondu possible, les extraits s'enchaînent bout à bout.
const canFade = (() => {
  const a = new Audio();
  try { a.volume = 0.5; } catch (e) { /* ignore */ }
  return a.volume === 0.5;
})();

/* ------------------------------------------------------------------ */
/* Parcours de la bande                                                 */
/* ------------------------------------------------------------------ */

const tracks = () => S.tape.tracks;
const isYt = (i) => Boolean(tracks()[i] && tracks()[i].yt);

/** Prochain son disponible dans le sens `dir` (la bande tourne en boucle), ou -1. */
function step(from, dir, { audioOnly = false } = {}) {
  const n = tracks().length;
  for (let k = 1; k <= n; k++) {
    const i = (((from + dir * k) % n) + n) % n;
    if (!tracks()[i].dead && !(audioOnly && isYt(i))) return i;
  }
  return -1;
}

const autoNext = () => (S.repeatOne && !tracks()[S.index].dead ? S.index : step(S.index, 1));

const holds = (slot, index) => Boolean(loaded[slot]) && loaded[slot].index === index;
const isFresh = (slot, index) => holds(slot, index) && Date.now() - loaded[slot].at < URL_TTL;

function mergeInfo(index, info) {
  const t = tracks()[index];
  if (!t.artist && info.artist) t.artist = info.artist;
  if (!t.cover && info.cover) t.cover = info.cover;
  if (info.link) t.link = info.link;
  const row = $('tracks').children[index];
  if (row) row.querySelector('.t-artist').textContent = t.artist;
  if (index === S.index) renderCurrent();
}

function markDead(index) {
  const t = tracks()[index];
  t.dead = true;
  const btn = $('tracks').children[index]?.querySelector('.track');
  if (btn) {
    btn.classList.add('dead');
    btn.disabled = true;
    btn.title = t.yt
      ? "Cette vidéo n'est pas disponible sur YouTube pour le moment"
      : "Ce son n'est plus disponible sur Deezer";
  }
}

/* ------------------------------------------------------------------ */
/* Lecture des extraits                                                 */
/* ------------------------------------------------------------------ */

/**
 * iPhone : un lecteur ne peut démarrer tout seul que s'il a déjà été lancé
 * pendant un geste de l'utilisateur. Au premier appui, on « débloque » les deux.
 */
function unlock() {
  if (unlocked) return;
  unlocked = true;
  const silence = silentClip();
  els.forEach((el, i) => {
    if (!loaded[i]) el.src = silence;
    const p = el.play();
    el.pause();
    if (p) p.catch(() => {});
  });
}

function silentClip() {
  const n = 800;
  const b = new Uint8Array(44 + n).fill(128);
  const v = new DataView(b.buffer);
  const put = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

/** Joue le son n° `index`. `resume` : reprendre là où on s'était arrêté. */
async function playIndex(index, { resume = false } = {}) {
  if (index < 0) return fail('empty');
  const my = ++token;
  endFade(true);
  S.index = index;
  S.wantPlay = true;
  S.msg = '';
  if (isYt(index)) return playYt(index, my, resume);
  stopYt();

  let slot = -1;
  if (resume ? holds(cur, index) : isFresh(cur, index)) slot = cur;
  else if (isFresh(1 - cur, index)) slot = 1 - cur;
  els.forEach((el, i) => { if (i !== slot) el.pause(); });

  if (slot < 0) {
    setStatus('loading');
    renderCurrent();
    let fr;
    try {
      fr = await getFreshPreview(tracks()[index].id);
    } catch (e) {
      if (my === token) fail('net');
      return;
    }
    if (my !== token) return;
    if (!fr) {
      markDead(index);
      if (++failures > tracks().length) return fail('empty');
      return playIndex(step(index, 1));
    }
    mergeInfo(index, fr.track);
    slot = cur;
    els[slot].src = fr.url;
    loaded[slot] = { index, at: fr.at };
    resume = false;
  }

  cur = slot;
  const el = els[cur];
  el.volume = 1;
  if (!resume || el.ended) {
    try { if (el.currentTime) el.currentTime = 0; } catch (e) { /* ignore */ }
  }
  if (S.status !== 'playing') setStatus('loading');
  renderCurrent();

  try {
    await el.play();
  } catch (e) {
    if (my !== token) return;
    if (e && e.name === 'NotAllowedError') {
      S.wantPlay = false;
      S.msg = 'Appuie sur ▶ pour lancer la cassette.';
      setStatus('paused');
    } else if (!e || e.name !== 'AbortError') {
      // L'évènement « error » du lecteur s'en charge ; filet de sécurité s'il n'arrive pas.
      setTimeout(() => { if (my === token && S.status === 'loading') onMediaError(el); }, 600);
    }
    return;
  }
  if (my !== token) return;
  failures = 0;
  errCount.delete(index);
  setStatus('playing');
  prepareNext();
}

/** Charge à l'avance le son suivant (dans le lecteur libre, ou le lecteur YouTube). */
async function prepareNext() {
  const my = ++prepToken;
  const tk = token;
  if (fade) return;   // le lecteur libre joue encore la fin du son précédent
  const slot = 1 - cur;
  let ni = autoNext();
  for (let guard = tracks().length; guard > 0 && ni >= 0; guard--) {
    if (isYt(ni)) {
      if (document.hidden) return;
      try {
        await ensureYt(ni);
        return;
      } catch (e) {
        markDead(ni);
        if (yt.index === ni) disposeYt();
        if (my !== prepToken || tk !== token) return;
        ni = step(ni, 1);
        continue;
      }
    }
    if (isFresh(slot, ni)) return;
    let fr;
    try {
      fr = await getFreshPreview(tracks()[ni].id);
    } catch (e) {
      return;   // tant pis : on redemandera au moment d'enchaîner
    }
    if (my !== prepToken || tk !== token || fade) return;
    if (fr) {
      mergeInfo(ni, fr.track);
      els[slot].src = fr.url;
      els[slot].load();
      loaded[slot] = { index: ni, at: fr.at };
      return;
    }
    markDead(ni);
    ni = step(ni, 1);
  }
}

function maybeCrossfade(el) {
  if (!canFade || fade || !S.wantPlay || el !== els[cur] || el.paused) return;
  const d = el.duration;
  if (!Number.isFinite(d) || d < XFADE * 4) return;
  const left = d - el.currentTime;
  if (left > XFADE) return;
  const ni = autoNext();
  if (ni >= 0 && isYt(ni)) {
    // Avant une vidéo : pas de fondu enchaîné, le son s'éteint doucement.
    if (!document.hidden) el.volume = Math.max(0, Math.min(1, left / XFADE));
    return;
  }
  if (left < 0.4) return;
  const slot = 1 - cur;
  if (ni < 0 || !isFresh(slot, ni)) return;   // pas prêt : enchaînement sec à la fin

  const my = ++token;
  const to = els[slot];
  to.volume = 0;
  try { if (to.currentTime) to.currentTime = 0; } catch (e) { /* ignore */ }
  fade = { from: el, to, t0: performance.now(), ms: left * 1000 };
  cur = slot;
  S.index = ni;
  renderCurrent();
  to.play().catch((e) => {
    if (my !== token || !S.wantPlay || (e && e.name === 'AbortError')) return;
    loaded[slot] = null;
    playIndex(ni);
  });
  fadeTimer = setInterval(stepFade, 50);
}

function stepFade() {
  if (!fade) return;
  const p = Math.min(1, (performance.now() - fade.t0) / fade.ms);
  fade.to.volume = Math.sin((p * Math.PI) / 2);
  fade.from.volume = Math.cos((p * Math.PI) / 2);
  if (p >= 1) endFade();
}

function endFade(quiet = false) {
  if (!fade) return;
  clearInterval(fadeTimer);
  const { from, to } = fade;
  fade = null;
  from.pause();
  from.volume = 1;
  to.volume = 1;
  if (!quiet) prepareNext();
}

function pause() {
  ++token;
  S.wantPlay = false;
  endFade(true);
  els.forEach((el) => el.pause());
  stopYt();
  setStatus('paused');
}

function toggle() {
  unlock();
  if (S.wantPlay) pause();
  else playIndex(S.index, { resume: true });
}

function next() {
  unlock();
  playIndex(step(S.index, 1));
}

function prev() {
  unlock();
  const t = isYt(S.index) ? ytTime() : (holds(cur, S.index) ? els[cur].currentTime : 0);
  if (t > 3) playIndex(S.index);
  else playIndex(step(S.index, -1));
}

function fail(kind) {
  ++token;
  S.wantPlay = false;
  endFade(true);
  els.forEach((el) => el.pause());
  stopYt();
  S.msg = kind === 'empty'
    ? "Aucun son de cette cassette n'est disponible pour le moment."
    : 'Deezer ne répond pas. Vérifie ta connexion, puis appuie sur ▶.';
  S.warn = true;
  setStatus('error');
}

function onMediaError(el) {
  const slot = els.indexOf(el);
  const info = loaded[slot];
  loaded[slot] = null;
  if (slot !== cur || !info || !S.wantPlay || isYt(S.index)) return;
  // Le plus souvent : un lien d'extrait périmé. On redemande une fois, puis on passe au suivant.
  const n = (errCount.get(info.index) || 0) + 1;
  errCount.set(info.index, n);
  if (++failures > tracks().length + 2) return fail('empty');
  if (n >= 2) {
    markDead(info.index);
    playIndex(step(info.index, 1));
  } else {
    playIndex(info.index);
  }
}

els.forEach((el) => {
  el.preload = 'auto';
  el.addEventListener('timeupdate', () => {
    if (fade) stepFade();
    if (el !== els[cur]) return;
    maybeCrossfade(el);
    drawTape();
  });
  el.addEventListener('ended', () => {
    if (el !== els[cur] || !S.wantPlay || isYt(S.index)) return;
    playIndex(autoNext());
  });
  el.addEventListener('error', () => {
    if (el.error) onMediaError(el);
  });
  // Pause venue d'ailleurs (casque débranché, appel…) : on suit.
  el.addEventListener('pause', () => {
    if (el === els[cur] && el.paused && !el.ended && S.status === 'playing' && !fade && !isYt(S.index)) {
      S.wantPlay = false;
      setStatus('paused');
    }
  });
});

/* ------------------------------------------------------------------ */
/* Lecture d'un morceau YouTube                                         */
/* ------------------------------------------------------------------ */

function disposeYt() {
  clearTimeout(yt.watchdog);
  try { if (yt.player) yt.player.destroy(); } catch (e) { /* ignore */ }
  yt.index = -1;
  yt.player = null;
  yt.ready = null;
  yt.state = -1;
  $('screenA').textContent = '';
}

/** Prépare le lecteur YouTube du morceau `index` ; la promesse est rompue si la vidéo est refusée. */
function ensureYt(index) {
  if (yt.ready && yt.index === index) return yt.ready;
  disposeYt();
  yt.index = index;
  const mount = document.createElement('div');
  $('screenA').appendChild(mount);
  const ready = createPlayer(mount, tracks()[index].yt, {
    onState: (s) => onYtState(index, s),
    onError: () => onYtError(index),
  }).then((p) => {
    if (yt.ready === ready) { yt.player = p; learnYt(index); }
    return p;
  });
  yt.ready = ready;
  ready.catch(() => {});
  return ready;
}

/** Durée et auteur de la vidéo, connus seulement une fois le lecteur prêt. */
function learnYt(index) {
  const t = tracks()[index];
  let d = 0;
  let author = '';
  try {
    d = yt.player.getDuration() || 0;
    author = (yt.player.getVideoData() || {}).author || '';
  } catch (e) { /* ignore */ }
  if (d > 0 && Math.abs((t.dur || 0) - d) > 0.5) { t.dur = d; renderMeta(); }
  if (author && !t.artist) mergeInfo(index, { artist: author });
}

function ytTime() {
  try {
    return yt.player && yt.index === S.index ? yt.player.getCurrentTime() || 0 : 0;
  } catch (e) {
    return 0;
  }
}

function stopYt() {
  clearTimeout(yt.watchdog);
  try { if (yt.player) yt.player.pauseVideo(); } catch (e) { /* ignore */ }
}

async function playYt(index, my, resume) {
  // YouTube ne joue pas quand la page n'est pas à l'écran (téléphone verrouillé) :
  // dans ce cas la bande saute la vidéo et continue de tourner.
  if (document.hidden) {
    const ni = step(index, 1, { audioOnly: true });
    if (ni < 0) return pause();
    return playIndex(ni);
  }
  els.forEach((el) => el.pause());
  setStatus('loading');
  renderCurrent();
  if (!reduceMotion) $('screenA').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  let pl;
  try {
    pl = await ensureYt(index);
  } catch (e) {
    markDead(index);
    if (yt.index === index) disposeYt();
    if (my !== token) return;
    renderCurrent();
    if (++failures > tracks().length) return fail('empty');
    return playIndex(step(index, 1));
  }
  if (my !== token) return;
  if (!resume) {
    try { pl.seekTo(0, true); } catch (e) { /* ignore */ }
  }
  pl.playVideo();
  // Si la vidéo jouait déjà (retour au début), YouTube n'annonce pas forcément un nouvel état.
  if (yt.state === YT_PLAYING) setStatus('playing');
  clearTimeout(yt.watchdog);
  yt.watchdog = setTimeout(() => {
    if (my !== token || yt.state === YT_PLAYING || yt.state === YT_BUFFERING) return;
    // Le navigateur attend un geste dans la vidéo elle-même (iPhone surtout).
    S.wantPlay = false;
    S.msg = 'Touche la vidéo pour lancer ce morceau.';
    S.warn = false;
    setStatus('paused');
  }, 3500);
}

function onYtState(index, state) {
  if (yt.index !== index) return;
  yt.state = state;
  if (S.index !== index || S.face !== 'a') {
    if (state === YT_PLAYING) stopYt();   // la bande est déjà ailleurs
    return;
  }
  if (state === YT_PLAYING) {
    clearTimeout(yt.watchdog);
    learnYt(index);
    S.wantPlay = true;
    failures = 0;
    setStatus('playing');
    prepareNext();
  } else if (state === YT_PAUSED) {
    if (S.status === 'playing') { S.wantPlay = false; setStatus('paused'); }
  } else if (state === YT_ENDED) {
    if (S.wantPlay) playIndex(autoNext());
  }
}

function onYtError(index) {
  if (yt.index !== index) return;
  markDead(index);
  disposeYt();
  if (S.index !== index) return;
  renderCurrent();
  if (S.wantPlay) playIndex(step(index, 1));
}

/* ------------------------------------------------------------------ */
/* Affichage                                                            */
/* ------------------------------------------------------------------ */

const fmt = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const label = (i) => `A${i + 1}`;

function setStatus(status) {
  S.status = status;
  if (status === 'playing') { S.msg = ''; S.warn = false; }
  document.body.classList.toggle('playing', status === 'playing');
  document.body.classList.toggle('loading', status === 'loading');
  $('btnPlay').setAttribute('aria-label', S.wantPlay ? 'Pause' : 'Lecture');
  const st = $('status');
  st.textContent = S.msg || (S.repeatOne ? 'Ce son tourne en boucle.' : '');
  st.classList.toggle('warn', Boolean(S.msg) && S.warn);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.playbackState = status === 'playing' || status === 'loading' ? 'playing' : 'paused';
  }
  if (status === 'playing') startReels();
  drawTape();
}

function renderList() {
  const ol = $('tracks');
  ol.textContent = '';
  tracks().forEach((t, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'track';
    btn.innerHTML = '<span class="t-n"></span><span class="t-main"><span class="t-title"></span><span class="t-artist"></span></span><span class="t-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
    btn.querySelector('.t-n').textContent = label(i);
    btn.querySelector('.t-title').textContent = t.title;
    btn.querySelector('.t-artist').textContent = t.artist || '';
    btn.addEventListener('click', () => { unlock(); playIndex(i); });
    li.appendChild(btn);
    ol.appendChild(li);
  });
}

/** Nombre de sons et durée de la bande (la durée d'une vidéo n'est connue qu'une fois chargée). */
function renderMeta() {
  const n = tracks().length;
  const minutes = Math.max(1, Math.round(tapeLen() / 60));
  const meta = `${n} son${n > 1 ? 's' : ''} · ${minutes} min`;
  $('jMeta').textContent = meta;
  $('k7Small').textContent = S.face === 'b' ? 'MIXTAPE · FACE B · À REGARDER' : `MIXTAPE · ${meta.toUpperCase()}`;
}

function renderCurrent() {
  const t = tracks()[S.index];
  const video = isYt(S.index);
  document.body.classList.toggle('video', video && !t.dead && S.face === 'a');
  $('nowIdx').textContent = label(S.index);
  $('nowTitle').textContent = t.title;
  $('nowArtist').textContent = t.artist || '\u00a0';
  $('fullLink').href = t.link;
  $('fullLink').textContent = video ? 'Voir cette vidéo sur YouTube\u00a0↗' : 'Écouter ce son en entier sur Deezer\u00a0↗';
  [...$('tracks').children].forEach((li, i) => {
    const btn = li.firstChild;
    if (i === S.index) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
  if (!video && 'mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: t.artist || 'Mixtape',
      album: S.tape.title,
      artwork: t.cover ? [{ src: t.cover, sizes: '500x500', type: 'image/jpeg' }] : [],
    });
  }
  drawTape();
}

const tapeLen = () => tracks().reduce((sum, t) => sum + (t.dur || 0), 0) || 1;

/** Position sur la bande, en secondes. */
function tapePos() {
  let pos = 0;
  for (let i = 0; i < S.index; i++) pos += tracks()[i].dur || 0;
  const t = tracks()[S.index];
  const inTrack = isYt(S.index) ? ytTime() : (holds(cur, S.index) ? els[cur].currentTime || 0 : 0);
  return pos + (t.dur ? Math.min(inTrack, t.dur) : inTrack);
}

let lastCounter = '';
function drawTape() {
  if (!S.tape) return;
  const pos = tapePos();
  const p = Math.min(1, pos / tapeLen());
  const a = R_MIN * R_MIN;
  const b = R_MAX * R_MAX;
  // La surface de bande se conserve : ce qui quitte une bobine arrive sur l'autre.
  $('packL').setAttribute('r', Math.sqrt(a + (1 - p) * (b - a)).toFixed(1));
  $('packR').setAttribute('r', Math.sqrt(a + p * (b - a)).toFixed(1));
  $('tapeFill').style.width = `${(p * 100).toFixed(2)}%`;
  const txt = fmt(pos);
  if (txt !== lastCounter) { lastCounter = txt; $('counter').textContent = txt; }
}

// Pendant une vidéo, aucun évènement ne donne l'heure : on regarde deux fois par seconde.
setInterval(() => { if (S.tape && S.status === 'playing' && isYt(S.index)) drawTape(); }, 500);

let raf = 0;
let lastT = 0;
let angL = 0;
let angR = 0;
function startReels() {
  if (raf || reduceMotion) return;
  lastT = performance.now();
  const frame = (t) => {
    if (S.status !== 'playing') { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - lastT) / 1000);
    lastT = t;
    drawTape();
    // Même vitesse de bande pour les deux : la petite bobine tourne plus vite.
    const speed = 2600;   // degrés × unités par seconde
    angL -= (speed / Number($('packL').getAttribute('r'))) * dt;
    angR -= (speed / Number($('packR').getAttribute('r'))) * dt;
    $('hubL').setAttribute('transform', `rotate(${angL.toFixed(1)})`);
    $('hubR').setAttribute('transform', `rotate(${angR.toFixed(1)})`);
  };
  raf = requestAnimationFrame(frame);
}

async function fitLabel() {
  const el = $('k7Title');
  try { await document.fonts.load('700 34px Caveat'); } catch (e) { /* ignore */ }
  const max = 276;
  el.style.fontSize = '34px';
  let w = el.getComputedTextLength();
  if (w > max) {
    el.style.fontSize = `${Math.max(18, Math.floor((34 * max) / w))}px`;
    w = el.getComputedTextLength();
  }
  let s = el.textContent;
  while (w > max && s.length > 4) {
    s = s.slice(0, -1).trimEnd();
    el.textContent = `${s}…`;
    w = el.getComputedTextLength();
  }
}

/* ------------------------------------------------------------------ */
/* Face B : on retourne la cassette                                     */
/* ------------------------------------------------------------------ */

function applyFace() {
  const b = S.face === 'b';
  const fb = S.tape.faceB;
  document.body.classList.toggle('face-b', b);
  document.title = `Mixtape — ${S.tape.title}${b ? ' (face B)' : ''}`;
  $('k7Side').textContent = b ? 'B' : 'A';
  $('flipText').textContent = b ? 'Face A' : 'Face B';
  $('btnFlip').setAttribute('aria-label', b
    ? 'Retourner la cassette : face A, les sons'
    : 'Retourner la cassette : face B, la vidéo');
  renderMeta();
  renderCurrent();

  const box = $('screenB');
  if (!b) { box.textContent = ''; return; }   // retirer la vidéo l'arrête
  $('bTitle').textContent = fb.title || 'Face B';
  if (box.firstChild) return;
  if (isVideoId(fb.yt)) {
    box.appendChild(embedFrame(fb.yt, fb.title || 'Face B'));
  } else {
    box.innerHTML = '<div class="soon"><p class="soon-rec"><i></i>REC</p><p class="soon-text">La face B est en cours d\'enregistrement.</p><p class="soon-sub">Reviens bientôt.</p></div>';
  }
}

function flip() {
  const to = S.face === 'a' ? 'b' : 'a';
  if (to === 'b' && (S.wantPlay || S.status === 'loading')) pause();   // la face A se tait
  const swap = () => {
    S.face = to;
    applyFace();
    history.replaceState(null, '', `${location.pathname}${to === 'b' ? '?b' : ''}`);
  };
  if (reduceMotion) { swap(); return; }
  const holder = $('k7Holder');
  holder.classList.remove('flipping');
  void holder.offsetWidth;   // relance l'animation si on appuie deux fois de suite
  holder.classList.add('flipping');
  setTimeout(swap, 260);
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                            */
/* ------------------------------------------------------------------ */

async function init() {
  const { tape, notice } = await loadTape();
  S.tape = tape;
  S.index = 0;
  tape.tracks.forEach((t) => { t.dur = t.yt ? (t.dur || 0) : NOMINAL; });

  // La face B n'existe que pour la cassette par défaut, pas pour une playlist Deezer passée dans l'adresse.
  const hasB = Boolean(tape.faceB) && !tape.playlistId;
  if (hasB && new URLSearchParams(location.search).has('b')) S.face = 'b';

  document.body.classList.toggle('rainy', Boolean(tape.rain));
  $('k7Title').textContent = tape.title;
  $('jTitle').textContent = tape.title;
  $('sideInfo').textContent = tape.by ? `par ${tape.by}` : (hasB ? '' : 'Face A');
  $('btnFlip').hidden = !hasB;
  if (tape.playlistId) $('makeLink').href = `etiquette.html?p=${tape.playlistId}`;
  fitLabel();
  renderList();
  if (hasB) applyFace();
  else { document.title = `Mixtape — ${tape.title}`; renderMeta(); renderCurrent(); }

  S.msg = notice;
  S.warn = Boolean(notice);
  setStatus('idle');
  $('btnPlay').disabled = false;

  $('btnPlay').addEventListener('click', toggle);
  $('btnNext').addEventListener('click', next);
  $('btnPrev').addEventListener('click', prev);
  $('btnFlip').addEventListener('click', flip);
  $('k7Holder').addEventListener('animationend', () => $('k7Holder').classList.remove('flipping'));
  $('btnLoop').addEventListener('click', () => {
    S.repeatOne = !S.repeatOne;
    $('btnLoop').setAttribute('aria-pressed', String(S.repeatOne));
    setStatus(S.status);
    if (S.status === 'playing') prepareNext();
  });

  document.addEventListener('keydown', (e) => {
    if (S.face === 'b' || e.target.closest('button, a, input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.code === 'ArrowRight') next();
    else if (e.code === 'ArrowLeft') prev();
  });

  if ('mediaSession' in navigator) {
    const set = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) { /* non géré */ } };
    set('play', () => { if (!S.wantPlay && S.face === 'a') playIndex(S.index, { resume: true }); });
    set('pause', pause);
    set('nexttrack', next);
    set('previoustrack', prev);
  }

  // On charge déjà le premier son : l'appui sur ▶ démarre sans attendre.
  const first = S.index;
  if (S.face === 'b' || isYt(first)) return;
  try {
    const fr = await getFreshPreview(tape.tracks[first].id);
    if (token !== 0 || loaded[cur]) return;
    if (!fr) { markDead(first); S.index = Math.max(0, step(first, 1)); renderCurrent(); return; }
    mergeInfo(first, fr.track);
    els[cur].src = fr.url;
    loaded[cur] = { index: first, at: fr.at };
  } catch (e) { /* on réessaiera à l'appui sur ▶ */ }
}

init();
