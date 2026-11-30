// Le dessin : un joueur dessine un mot sur son téléphone, les autres devinent en l'écrivant.
import * as F from '../fun.js';
import { avatar, clamp, lev, normText, pub, starsFromScores } from './kit.js';
import { DRAW_WORDS } from './words.js';

export const meta = {
  id: 'draw',
  name: 'Le dessin',
  emoji: '🎨',
  color: '#ffd23f',
  min: 2,
  tagline: 'Dessine sur ton téléphone, les autres devinent !',
  rules: [
    'À tour de rôle, un joueur choisit un mot et le dessine sur son téléphone.',
    'Le dessin s\'affiche en direct sur la télé.',
    'Les autres écrivent leurs propositions sur leur téléphone : plus tu trouves vite, plus tu marques.',
    'Le dessinateur gagne 3 points par joueur qui trouve.',
  ],
};

const DRAW_TIME = 75;
const PICK_TIME = 12;
const MAX_ROUNDS = 8;
const COLORS = ['#1b0b33', '#ff4d6d', '#ff9f1c', '#ffd23f', '#3ddc97', '#4d7cff', '#a259ff', '#8b5a2b'];
const ERASER = '#ffffff';

function drawSeg(c, st, from) {
  const p = st.p;
  c.strokeStyle = st.c;
  c.lineWidth = st.w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  let i = Math.max(0, from - 2);
  c.moveTo(p[i], p[i + 1]);
  if (p.length === 2) c.lineTo(p[0] + 0.1, p[1]);
  for (i += 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
}

const cleanPts = (arr) => (Array.isArray(arr) ? arr.slice(0, 400).map((v) => clamp(Math.round(Number(v) || 0), 0, 1000)) : []);

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const queue = F.shuffle(players).slice(0, MAX_ROUNDS);
  const pts = new Map(players.map((p) => [p.id, 0]));
  const used = new Set();
  let ri = -1;
  let stage = 'idle'; // pick → draw → reveal … → over
  let drawer = null;
  let choices = [];
  let word = '';
  let strokes = [];
  let found = new Map();
  let feed = [];
  let endsAt = 0;
  let shown = new Set(); // lettres dévoilées en indice

  ctx.el.innerHTML = `
    <div class="dr">
      <div class="dr-main">
        <div class="dr-head"><span class="dr-who" id="drWho"></span><span class="dr-hint" id="drHint"></span><span class="dr-clock" id="drClock"></span></div>
        <div class="dr-paper"><canvas id="drCanvas" width="1000" height="1000"></canvas><div class="dr-over" id="drOver" hidden></div></div>
      </div>
      <aside class="dr-side">
        <h3>💬 Propositions</h3>
        <ul class="dr-feed" id="drFeed"></ul>
        <h3>🏅 Points</h3>
        <ul class="dr-pts" id="drPts"></ul>
      </aside>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);
  const c = q('#drCanvas').getContext('2d');
  const redraw = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1000, 1000); strokes.forEach((s) => drawSeg(c, s, 0)); };
  const over = (html) => { q('#drOver').hidden = !html; q('#drOver').innerHTML = html || ''; };

  function hint() {
    return [...word].map((ch, i) => (/[\p{L}]/u.test(ch) && !shown.has(i) ? '_' : ch)).join(' ');
  }
  const letters = () => [...word].filter((ch) => /[\p{L}]/u.test(ch)).length;

  function head() {
    q('#drWho').innerHTML = drawer ? `${avatar(drawer)} <b>${F.esc(drawer.name)}</b> dessine · ${ri + 1}/${queue.length}` : '';
    q('#drHint').textContent = stage === 'draw' ? `${hint()}   (${letters()} lettres)` : stage === 'reveal' ? word.toUpperCase() : '';
  }
  function renderFeed() {
    q('#drFeed').innerHTML = feed.slice(-9).map((f) => `<li class="${f.ok ? 'ok' : f.close ? 'close' : ''}">${avatar(f.p, 'small')}<span>${f.ok ? `<b>${F.esc(f.p.name)}</b> a trouvé ! +${f.gain}` : f.close ? `<b>${F.esc(f.p.name)}</b> brûle… 🔥` : `<b>${F.esc(f.p.name)}</b> : ${F.esc(f.text)} ?`}</span></li>`).join('')
      || '<li class="empty">Écrivez vos propositions sur vos téléphones…</li>';
  }
  function renderPts() {
    q('#drPts').innerHTML = players.slice().sort((a, b) => pts.get(b.id) - pts.get(a.id)).map((p) => `<li class="${found.has(p.id) ? 'ok' : ''} ${drawer && p.id === drawer.id ? 'drawer' : ''}">${avatar(p, 'small')}<b>${F.esc(p.name)}</b>${drawer && p.id === drawer.id ? '<i>✏️</i>' : found.has(p.id) ? '<i>✅</i>' : ''}<span>${pts.get(p.id)}</span></li>`).join('');
  }

  function nextRound() {
    ri += 1;
    if (ri >= queue.length) { finish(); return; }
    drawer = queue[ri];
    const pool = DRAW_WORDS.filter((w) => !used.has(w));
    choices = F.shuffle(pool.length >= 3 ? pool : DRAW_WORDS).slice(0, 3);
    stage = 'pick';
    word = '';
    strokes = [];
    found = new Map();
    feed = [];
    shown = new Set();
    redraw();
    over(`<div class="dr-card">${avatar(drawer, 'big')}<h2>${F.esc(drawer.name)} choisit un mot…</h2><p>Les autres : préparez vos claviers ⌨️</p></div>`);
    q('#drClock').textContent = '';
    head(); renderFeed(); renderPts();
    ctx.sync();
    const r = ri;
    ctx.after(PICK_TIME * 1000, () => { if (r === ri && stage === 'pick') startDraw(F.pick(choices)); });
  }

  function startDraw(w) {
    word = w;
    used.add(w);
    stage = 'draw';
    endsAt = Date.now() + DRAW_TIME * 1000;
    over('');
    ctx.sfx.pop();
    head();
    ctx.sync();
  }

  function tick() {
    if (stage !== 'draw') return;
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    q('#drClock').textContent = `⏱ ${left} s`;
    q('#drClock').classList.toggle('hurry', left <= 10);
    // indices : une lettre à 55 % du temps, une autre à 25 %
    const want = letters() < 4 ? 0 : (left <= DRAW_TIME * 0.25 && letters() >= 6 ? 2 : left <= DRAW_TIME * 0.55 ? 1 : 0);
    if (shown.size < want) {
      const idx = [...word].map((ch, i) => (/[\p{L}]/u.test(ch) && !shown.has(i) ? i : -1)).filter((i) => i >= 0);
      if (idx.length > 1) { shown.add(F.pick(idx)); head(); ctx.sync(); }
    }
    if (left <= 0) endRound();
  }

  function endRound() {
    if (stage !== 'draw') return;
    stage = 'reveal';
    const count = found.size;
    over(`<div class="dr-card"><p>Le mot était</p><h2>${F.esc(word.toUpperCase())}</h2><p>${count ? `${count} joueur${count > 1 ? 's ont' : ' a'} trouvé 👏` : 'Personne n\'a trouvé… 😅'}</p></div>`);
    if (count) ctx.sfx.correct(); else ctx.sfx.sadTrombone();
    head(); renderPts();
    ctx.sync();
    ctx.after(4800, nextRound);
  }

  function finish() {
    stage = 'over';
    const rows = starsFromScores(players, pts);
    const champ = players.find((p) => p.id === rows[0].id);
    ctx.finish({ headline: rows[0].stars ? `${champ.name} remporte le concours de dessin ! 🎨` : 'Personne n\'a marqué… des artistes incompris 😅', rows });
  }

  return {
    start() { nextRound(); ctx.every(250, tick); },
    onMsg(id, m) {
      if (!pts.has(id)) return;
      if (m.k === 'pick' && stage === 'pick' && drawer.id === id) {
        const w = choices[Number(m.i)];
        if (w) startDraw(w);
      } else if (m.k === 'd' && stage === 'draw' && drawer.id === id) {
        if (m.a === 'b') {
          if (strokes.length >= 1500) return;
          const color = COLORS.includes(m.c) || m.c === ERASER ? m.c : COLORS[0];
          const st = { c: color, w: clamp(Number(m.w) || 10, 2, 70), p: cleanPts(m.p) };
          if (st.p.length < 2) return;
          strokes.push(st);
          drawSeg(c, st, 0);
        } else if (m.a === 'm') {
          const st = strokes[strokes.length - 1];
          const more = cleanPts(m.p);
          if (!st || more.length < 2 || st.p.length > 6000) return;
          const from = st.p.length;
          st.p.push(...more);
          drawSeg(c, st, from);
        } else if (m.a === 'u') { strokes.pop(); redraw(); } else if (m.a === 'x') { strokes = []; redraw(); }
      } else if (m.k === 'guess' && stage === 'draw' && drawer.id !== id && !found.has(id)) {
        const raw = String(m.text || '').trim().slice(0, 40);
        if (!raw) return;
        const p = players.find((x) => x.id === id);
        const a = normText(raw);
        const b = normText(word);
        if (a === b) {
          const gain = [10, 8, 6][found.size] || 5;
          found.set(id, gain);
          pts.set(id, pts.get(id) + gain);
          pts.set(drawer.id, pts.get(drawer.id) + 3);
          feed.push({ p, ok: true, gain });
          ctx.send(id, { k: 'gr', ok: 1, gain });
          ctx.sfx.correct();
          renderFeed(); renderPts();
          ctx.sync();
          if (found.size >= n - 1) ctx.after(700, endRound);
        } else {
          const close = lev(a, b) <= (b.length >= 8 ? 2 : 1);
          feed.push({ p, text: raw, close });
          ctx.send(id, { k: 'gr', ok: 0, close: close ? 1 : 0 });
          renderFeed();
        }
      }
    },
    stateFor(id) {
      const me = !!drawer && drawer.id === id;
      return {
        stage,
        round: ri + 1,
        rounds: queue.length,
        drawer: drawer ? pub(drawer) : null,
        me,
        choices: stage === 'pick' && me ? choices : null,
        word: (stage === 'draw' && me) || stage === 'reveal' ? word : null,
        hint: stage === 'draw' ? hint() : null,
        found: found.has(id),
        gain: found.get(id) || 0,
        pts: pts.get(id) || 0,
        left: stage === 'draw' ? Math.max(0, endsAt - Date.now()) : 0,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="dpad" data-v="wait">
      <div class="dp-wait" id="dpWait"></div>
      <div class="dp-pick"><p>À toi de dessiner ! Choisis ton mot :</p><div class="dp-choices" id="dpChoices"></div></div>
      <div class="dp-draw">
        <p class="dp-word"><span id="dpWord"></span><span class="dp-clock" id="dpClockA"></span></p>
        <canvas id="dpCanvas" width="600" height="600"></canvas>
        <div class="dp-tools" id="dpTools">
          ${COLORS.map((col, i) => `<button type="button" class="dp-col ${i === 0 ? 'on' : ''}" data-c="${col}" style="--c:${col}" aria-label="Couleur"></button>`).join('')}
          <button type="button" class="dp-col eraser" data-c="${ERASER}" aria-label="Gomme">🧽</button>
          <button type="button" class="dp-tool" data-t="size" aria-label="Taille du trait">●</button>
          <button type="button" class="dp-tool" data-t="undo" aria-label="Annuler le dernier trait">↩︎</button>
          <button type="button" class="dp-tool" data-t="clear" aria-label="Tout effacer">🗑️</button>
        </div>
      </div>
      <div class="dp-guess">
        <p class="dp-who" id="dpWho"></p>
        <p class="dp-hint" id="dpHint"></p>
        <p class="dp-clock" id="dpClockB"></p>
        <form id="dpForm" autocomplete="off">
          <input id="dpInput" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ta proposition…" aria-label="Ta proposition">
          <button class="btn pink" type="submit">Envoyer</button>
        </form>
        <p class="dp-fb" id="dpFb"></p>
      </div>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const box = q('.dpad');
  const cv = q('#dpCanvas');
  const c = cv.getContext('2d');
  c.scale(0.6, 0.6); // on dessine dans un repère 1000 × 1000, comme sur la télé
  let strokes = [];
  let cur = null;
  let sentLen = 0;
  let color = COLORS[0];
  let big = false;
  let key = '';
  let deadline = 0;
  let g = null;

  const redraw = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1000, 1000); strokes.forEach((s) => drawSeg(c, s, 0)); };
  const width = () => (color === ERASER ? 60 : big ? 26 : 10);
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return [clamp(Math.round((e.clientX - r.left) * 1000 / r.width), 0, 1000), clamp(Math.round((e.clientY - r.top) * 1000 / r.height), 0, 1000)];
  };
  const flush = () => {
    if (cur && cur.p.length > sentLen) { ctx.send({ k: 'd', a: 'm', p: cur.p.slice(sentLen) }); sentLen = cur.p.length; }
  };
  const timer = setInterval(() => {
    flush();
    if (deadline) {
      const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      q('#dpClockA').textContent = `⏱ ${left} s`;
      q('#dpClockB').textContent = `⏱ ${left} s`;
    }
  }, 60);

  cv.addEventListener('pointerdown', (e) => {
    if (box.dataset.v !== 'draw') return;
    e.preventDefault();
    cv.setPointerCapture?.(e.pointerId);
    const [x, y] = pos(e);
    cur = { c: color, w: width(), p: [x, y] };
    strokes.push(cur);
    sentLen = 2;
    ctx.send({ k: 'd', a: 'b', c: cur.c, w: cur.w, p: [x, y] });
    drawSeg(c, cur, 0);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!cur) return;
    const [x, y] = pos(e);
    const p = cur.p;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 5) return;
    p.push(x, y);
    drawSeg(c, cur, p.length - 2);
  });
  const stop = () => { flush(); cur = null; };
  cv.addEventListener('pointerup', stop);
  cv.addEventListener('pointercancel', stop);

  q('#dpTools').addEventListener('click', (e) => {
    const col = e.target.closest('[data-c]');
    const tool = e.target.closest('[data-t]');
    if (col) {
      color = col.dataset.c;
      ctx.root.querySelectorAll('.dp-col').forEach((b) => b.classList.toggle('on', b === col));
    } else if (tool?.dataset.t === 'size') {
      big = !big;
      tool.classList.toggle('big', big);
    } else if (tool?.dataset.t === 'undo') {
      strokes.pop(); redraw(); ctx.send({ k: 'd', a: 'u' });
    } else if (tool?.dataset.t === 'clear') {
      strokes = []; redraw(); ctx.send({ k: 'd', a: 'x' });
    }
  });

  q('#dpChoices').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b) ctx.send({ k: 'pick', i: Number(b.dataset.i) });
  });

  q('#dpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = q('#dpInput');
    const text = input.value.trim();
    if (!text || !g || g.found) return;
    ctx.send({ k: 'guess', text });
    input.value = '';
    q('#dpFb').textContent = '…';
  });

  return {
    msg(m) {
      if (m.k !== 'gr') return;
      const fb = q('#dpFb');
      if (m.ok) { fb.textContent = `✅ Trouvé ! +${m.gain} points`; fb.dataset.s = 'ok'; ctx.vibrate([40, 30, 80]); }
      else if (m.close) { fb.textContent = '🔥 Tu brûles ! Presque…'; fb.dataset.s = 'close'; }
      else { fb.textContent = '❌ Ce n\'est pas ça…'; fb.dataset.s = 'no'; ctx.vibrate(30); }
    },
    update(st) {
      g = st;
      const E = ctx.esc;
      const k = `${st.round}|${st.stage}|${st.me}`;
      const fresh = k !== key;
      key = k;
      deadline = st.stage === 'draw' ? performance.now() + st.left : 0;
      if (st.stage === 'pick' && st.me) {
        box.dataset.v = 'pick';
        if (fresh) q('#dpChoices').innerHTML = st.choices.map((w, i) => `<button class="btn ghost btn-big" type="button" data-i="${i}">${E(w)}</button>`).join('');
      } else if (st.stage === 'draw' && st.me) {
        box.dataset.v = 'draw';
        if (fresh) { strokes = []; cur = null; redraw(); ctx.send({ k: 'd', a: 'x' }); }
        q('#dpWord').textContent = `Dessine : ${st.word.toUpperCase()}`;
      } else if (st.stage === 'draw') {
        box.dataset.v = 'guess';
        if (fresh) { q('#dpInput').value = ''; q('#dpFb').textContent = ''; q('#dpFb').dataset.s = ''; }
        q('#dpWho').textContent = `${st.drawer.emoji} ${st.drawer.name} dessine sur la télé`;
        q('#dpHint').textContent = st.hint;
        q('#dpInput').disabled = st.found;
        if (st.found) { q('#dpFb').textContent = `✅ Trouvé ! +${st.gain} points. Chut, ne dis rien 🤫`; q('#dpFb').dataset.s = 'ok'; }
      } else {
        box.dataset.v = 'wait';
        q('#dpWait').innerHTML = st.stage === 'pick' ? `<p class="dp-bigemoji">${E(st.drawer?.emoji || '🎨')}</p><p>${E(st.drawer?.name || '')} choisit un mot…</p><p>Prépare ton clavier ⌨️</p>`
          : st.stage === 'reveal' ? `<p class="dp-bigemoji">🎨</p><p>Le mot était « <b>${E(st.word || '')}</b> »</p><p>Tu as ${st.pts} point${st.pts > 1 ? 's' : ''}</p>`
            : '<p class="dp-bigemoji">🎨</p><p>Regarde la télé 📺</p>';
      }
    },
    destroy() { clearInterval(timer); },
  };
}
