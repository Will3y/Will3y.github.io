// La bille : on incline son téléphone pour faire rouler sa bille et pousser les autres hors du plateau.
import * as F from '../fun.js';
import { avatar, clamp, starsFromScores } from './kit.js';

export const meta = {
  id: 'marble',
  name: 'La bille',
  emoji: '🔮',
  color: '#22d3ee',
  min: 2,
  tagline: 'Incline ton téléphone et pousse les autres dans le vide !',
  rules: [
    'Chaque joueur a une bille sur le plateau.',
    'Incline ton téléphone pour la faire rouler (ou utilise le joystick tactile).',
    'Pousse les autres hors du plateau… qui rétrécit ! Le dernier dessus gagne la manche.',
    '3 manches : 3 points au vainqueur, 2 et 1 pour les suivants.',
  ],
};

const MANCHES = 3;
const ACC = 2.1; // accélération à inclinaison maximale (rayons du plateau / s²)
const DAMP = 1.15; // frottement
const BOUNCE = 1.1; // rebond entre billes
const TILT = 26; // degrés d'inclinaison pour l'accélération maximale

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const BR = n > 8 ? 0.06 : n > 5 ? 0.07 : 0.085; // rayon d'une bille
  const pts = new Map(players.map((p) => [p.id, 0]));
  const input = new Map(players.map((p) => [p.id, { x: 0, y: 0 }]));
  const balls = new Map();
  let manche = 0;
  let stage = 'idle'; // count → play → pause … → over
  let arenaR = 1;
  let t = 0;
  let outOrder = [];

  ctx.el.innerHTML = `
    <div class="mb">
      <div class="mb-arena"><canvas id="mbCanvas"></canvas></div>
      <div class="mb-side">
        <p class="mb-round" id="mbRound"></p>
        <p class="mb-msg" id="mbMsg"></p>
        <ul class="mb-list" id="mbList"></ul>
      </div>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);
  const cv = q('#mbCanvas');
  const c = cv.getContext('2d');
  const msg = (text) => { q('#mbMsg').textContent = text; };

  function list(gains) {
    const order = players.slice().sort((a, b) => pts.get(b.id) - pts.get(a.id));
    q('#mbList').innerHTML = order.map((p) => {
      const b = balls.get(p.id);
      const gain = gains?.get(p.id) ? `<span class="mb-gain">+${gains.get(p.id)}</span>` : '';
      return `<li class="${b && !b.alive ? 'out' : ''}" style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b>${b && !b.alive ? '<span class="mb-st">💥</span>' : ''}${gain}<span class="mb-pts">${pts.get(p.id)}</span></li>`;
    }).join('');
  }

  function reset() {
    arenaR = 1;
    t = 0;
    outOrder = [];
    players.forEach((p, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      balls.set(p.id, { p, x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.55, vx: 0, vy: 0, alive: true, fall: 0 });
    });
  }

  async function startManche() {
    manche += 1;
    reset();
    stage = 'count';
    q('#mbRound').textContent = `Manche ${manche} / ${MANCHES}`;
    msg('Tenez vos téléphones bien à plat…');
    list();
    ctx.sync();
    if (!(await ctx.countdown(3))) return;
    stage = 'play';
    msg('Poussez-vous ! Le plateau rétrécit… 😈');
    ctx.sync();
  }

  function physics(dt) {
    t += dt;
    if (t > 10) arenaR = Math.max(0.42, 1 - (t - 10) * 0.022);
    const alive = [...balls.values()].filter((b) => b.alive);
    for (const b of alive) {
      const inp = input.get(b.p.id);
      b.vx += inp.x * ACC * dt;
      b.vy += inp.y * ACC * dt;
      const d = Math.exp(-DAMP * dt);
      b.vx *= d;
      b.vy *= d;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i];
        const b = alive[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        if (dist >= BR * 2) continue;
        const nx = dx / dist;
        const ny = dy / dist;
        const push = (BR * 2 - dist) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          const imp = rel * (1 + BOUNCE) / 2;
          a.vx -= imp * nx; a.vy -= imp * ny;
          b.vx += imp * nx; b.vy += imp * ny;
          if (rel > 0.5) ctx.sfx.pop();
        }
      }
    }
    let fell = false;
    for (const b of alive) {
      if (Math.hypot(b.x, b.y) > arenaR) {
        b.alive = false;
        outOrder.push(b.p.id);
        fell = true;
      }
    }
    if (fell) { ctx.sfx.wrong(); list(); ctx.sync(); }
    const still = alive.filter((b) => b.alive);
    if (still.length <= 1 || t > 45) endManche(still);
  }

  function endManche(still) {
    stage = 'pause';
    still.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    const order = [...still.map((b) => b.p.id), ...outOrder.slice().reverse()];
    const gains = new Map();
    order.forEach((id, i) => {
      const gain = i < n - 1 ? ([3, 2, 1][i] || 0) : 0;
      if (gain) { gains.set(id, gain); pts.set(id, pts.get(id) + gain); }
    });
    const win = players.find((p) => p.id === order[0]);
    msg(win ? `Manche pour ${win.name} ! 🏆` : 'Tout le monde est tombé ! 😂');
    ctx.sfx.correct();
    list(gains);
    ctx.sync();
    ctx.after(3800, () => {
      if (manche >= MANCHES) {
        stage = 'over';
        const rows = starsFromScores(players, pts);
        const champ = players.find((p) => p.id === rows[0].id);
        ctx.finish({ headline: `${champ.name} règne sur le plateau ! 🔮`, rows });
      } else startManche();
    });
  }

  function draw() {
    const size = cv.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (size && cv.width !== Math.round(size * dpr)) { cv.width = Math.round(size * dpr); cv.height = cv.width; }
    const W = cv.width;
    const s = W / 2 / 1.16;
    const cx = W / 2;
    c.clearRect(0, 0, W, W);
    // l'ancien bord, pour voir le plateau rétrécir
    if (arenaR < 0.995) {
      c.beginPath(); c.arc(cx, cx, s, 0, Math.PI * 2);
      c.setLineDash([W * 0.012, W * 0.012]); c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = W * 0.004; c.stroke(); c.setLineDash([]);
    }
    const grad = c.createRadialGradient(cx - s * 0.3, cx - s * 0.3, s * 0.1, cx, cx, arenaR * s);
    grad.addColorStop(0, '#7b45d6');
    grad.addColorStop(1, '#3a1680');
    c.beginPath(); c.arc(cx, cx, arenaR * s, 0, Math.PI * 2);
    c.fillStyle = grad; c.fill();
    c.lineWidth = W * 0.012; c.strokeStyle = arenaR < 0.995 ? '#ff4fa3' : '#22d3ee'; c.stroke();
    c.textAlign = 'center';
    for (const b of balls.values()) {
      if (b.fall >= 1) continue;
      const r = BR * s * (1 - b.fall * 0.85);
      const x = cx + b.x * s;
      const y = cx + b.y * s;
      c.globalAlpha = 1 - b.fall;
      c.beginPath(); c.arc(x + r * 0.12, y + r * 0.2, r, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = b.p.color; c.fill();
      c.lineWidth = r * 0.12; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
      c.font = `${r * 1.15}px serif`; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText(b.p.emoji, x, y + r * 0.08);
      if (b.alive) {
        c.font = `600 ${Math.max(11, s * 0.036)}px Fredoka, sans-serif`; c.textBaseline = 'top'; c.fillStyle = '#fff';
        c.fillText(b.p.name.length > 14 ? `${b.p.name.slice(0, 13)}…` : b.p.name, x, y + r * 1.15);
      }
    }
    c.globalAlpha = 1;
  }

  return {
    start() {
      startManche();
      ctx.frame((dt) => {
        if (stage === 'play') physics(dt);
        for (const b of balls.values()) {
          if (!b.alive && b.fall < 1) { b.fall = Math.min(1, b.fall + dt * 2.2); b.x += b.vx * dt; b.y += b.vy * dt; }
        }
        draw();
      });
    },
    onMsg(id, m) {
      if (m.k !== 'v' || !input.has(id)) return;
      input.set(id, { x: clamp(Number(m.x) || 0, -1, 1), y: clamp(Number(m.y) || 0, -1, 1) });
    },
    stateFor(id) {
      const b = balls.get(id);
      return { stage, manche, manches: MANCHES, alive: b ? b.alive : false, pts: pts.get(id) || 0 };
    },
  };
}

let tiltGranted = false; // autorisation iPhone déjà donnée pendant cette visite

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="mpad" data-mode="tilt">
      <p class="mp-title" id="mpTitle"></p>
      <div class="mp-ring" id="mpRing"><div class="mp-dot" id="mpDot"></div></div>
      <p class="mp-info" id="mpInfo"></p>
      <div class="mp-btns">
        <button class="btn pink" id="mpPerm" type="button" hidden>📱 Activer l'inclinaison</button>
        <button class="btn ghost" id="mpMode" type="button"></button>
        <button class="btn ghost" id="mpCenter" type="button">🎯 Recentrer</button>
      </div>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const box = q('.mpad');
  const ring = q('#mpRing');
  const dot = q('#mpDot');
  let mode = 'tilt';
  let vx = 0;
  let vy = 0;
  let raw = null;
  let neutral = null;
  let gotTilt = false;
  let autoStick = false; // joystick choisi faute de capteur (et non par le joueur)
  let stage = '';
  let sent = { x: 9, y: 9, at: 0 };

  function setVec(x, y) {
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    vx = x; vy = y;
    dot.style.left = `${50 + x * 38}%`;
    dot.style.top = `${50 + y * 38}%`;
  }

  function onOri(e) {
    if (e.beta == null || e.gamma == null) return;
    if (!gotTilt) { gotTilt = true; q('#mpPerm').hidden = true; } // le capteur répond : pas besoin d'autorisation
    if (autoStick && mode === 'stick') { autoStick = false; setMode('tilt'); }
    const ang = typeof window.orientation === 'number' ? window.orientation : (screen.orientation?.angle || 0);
    let x = e.gamma;
    let y = e.beta;
    if (ang === 90) { x = e.beta; y = -e.gamma; }
    else if (ang === -90 || ang === 270) { x = -e.beta; y = e.gamma; }
    else if (ang === 180) { x = -e.gamma; y = -e.beta; }
    raw = { x, y };
    if (!neutral) neutral = raw;
    if (mode === 'tilt') setVec((x - neutral.x) / TILT, (y - neutral.y) / TILT);
  }

  function setMode(m) {
    mode = m;
    box.dataset.mode = m;
    q('#mpMode').textContent = m === 'tilt' ? '🕹️ Joystick tactile' : '📱 Inclinaison';
    setVec(0, 0);
  }

  // Le capteur d'inclinaison : selon le téléphone, il marche tout seul ou il faut une autorisation
  // (bouton « Activer l'inclinaison »). En attendant, ou à défaut, on joue au joystick tactile.
  const DOE = window.DeviceOrientationEvent;
  const canAsk = !!DOE && typeof DOE.requestPermission === 'function';
  if (DOE) window.addEventListener('deviceorientation', onOri);
  if (canAsk && !tiltGranted) {
    setMode('stick');
    autoStick = true;
    q('#mpPerm').hidden = false;
  } else {
    setMode(DOE ? 'tilt' : 'stick');
    setTimeout(() => { if (!gotTilt && mode === 'tilt') { setMode('stick'); autoStick = true; } }, 1500);
  }

  async function askTilt() {
    try {
      if (await DOE.requestPermission() === 'granted') {
        tiltGranted = true;
        q('#mpPerm').hidden = true;
        autoStick = false;
        setMode('tilt');
      }
    } catch (err) { /* refusé : on reste au joystick */ }
  }
  q('#mpPerm').addEventListener('click', askTilt);

  q('#mpMode').addEventListener('click', () => {
    autoStick = false;
    if (mode === 'stick' && !gotTilt && canAsk && !tiltGranted) { askTilt(); return; }
    setMode(mode === 'tilt' ? 'stick' : 'tilt');
  });
  q('#mpCenter').addEventListener('click', () => { neutral = raw; setVec(0, 0); });

  // Joystick tactile : on glisse le doigt dans le cercle.
  let dragging = false;
  const stick = (e) => {
    const r = ring.getBoundingClientRect();
    setVec((e.clientX - (r.left + r.width / 2)) / (r.width * 0.38), (e.clientY - (r.top + r.height / 2)) / (r.height * 0.38));
  };
  ring.addEventListener('pointerdown', (e) => { if (mode !== 'stick') return; e.preventDefault(); dragging = true; ring.setPointerCapture?.(e.pointerId); stick(e); });
  ring.addEventListener('pointermove', (e) => { if (dragging && mode === 'stick') stick(e); });
  const release = () => { if (dragging) { dragging = false; setVec(0, 0); } };
  ring.addEventListener('pointerup', release);
  ring.addEventListener('pointercancel', release);

  const timer = setInterval(() => {
    const now = Date.now();
    if (Math.abs(vx - sent.x) < 0.02 && Math.abs(vy - sent.y) < 0.02 && now - sent.at < 400) return;
    sent = { x: vx, y: vy, at: now };
    ctx.send({ k: 'v', x: Math.round(vx * 100) / 100, y: Math.round(vy * 100) / 100 });
  }, 50);

  return {
    update(g) {
      if (g.stage !== stage && (g.stage === 'count' || g.stage === 'play')) neutral = raw; // on recentre au départ
      stage = g.stage;
      box.dataset.alive = g.alive ? '1' : '0';
      q('#mpTitle').textContent = `Manche ${g.manche} / ${g.manches} · ${g.pts} pt${g.pts > 1 ? 's' : ''}`;
      const how = mode === 'tilt' ? 'Incline ton téléphone' : 'Glisse ton doigt dans le cercle';
      q('#mpInfo').textContent = g.stage === 'count' ? (mode === 'tilt' ? 'Tiens ton téléphone bien à plat…' : 'Prépare ton doigt…')
        : g.stage === 'play' ? (g.alive ? `${how} pour rouler. Pousse les autres ! 💥` : '💥 Tombé ! Tu reviens à la prochaine manche.')
          : 'Regarde la télé 📺';
    },
    destroy() {
      clearInterval(timer);
      window.removeEventListener('deviceorientation', onOri);
    },
  };
}
