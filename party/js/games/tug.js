// Tir à la corde : deux camps, on tapote en alternant gauche / droite.
import * as F from '../fun.js';
import { avatar, clamp } from './kit.js';

export const meta = {
  id: 'tug',
  name: 'Tir à la corde',
  emoji: '🪢',
  color: '#ff4fa3',
  min: 2,
  tagline: 'Deux camps, une corde. Tapotez plus vite qu\'eux !',
  rules: [
    'Les joueurs sont répartis au hasard en deux camps.',
    'Sur ton téléphone, tape en alternant 👈 et 👉 le plus vite possible.',
    'Le camp qui amène le fanion de son côté gagne 2 ⭐ par joueur.',
  ],
};

const CAMPS = [
  { name: 'Camp Rose', hex: '#ff4fa3' },
  { name: 'Camp Cyan', hex: '#22d3ee' },
];
const DURATION = 30; // secondes
const STEP = 0.03; // déplacement du fanion par tape (divisé par la taille du camp)

export function createHost(ctx) {
  const players = F.shuffle(ctx.players);
  const camps = [[], []];
  players.forEach((p, i) => camps[i % 2].push(p));
  const side = new Map();
  camps.forEach((c, s) => c.forEach((p) => side.set(p.id, s)));
  const taps = new Map(players.map((p) => [p.id, 0]));
  const lastTap = new Map();
  let stage = 'camps'; // camps → play → over
  let x = 0; // -1 : le camp 0 gagne … +1 : le camp 1 gagne
  let startAt = 0;
  let winner = null;

  const campHtml = (s) => `
    <div class="tug-camp" style="--c:${CAMPS[s].hex}">
      <h3>${CAMPS[s].name}</h3>
      <div class="tug-members">${camps[s].map((p) => `<span class="tug-m" data-id="${p.id}">${avatar(p)}<i>${F.esc(p.name)}</i></span>`).join('')}</div>
    </div>`;

  ctx.el.innerHTML = `
    <div class="tug">
      <div class="tug-top">${campHtml(0)}<div class="tug-clock" id="tugClock">${DURATION}</div>${campHtml(1)}</div>
      <div class="tug-field" id="tugField">
        <div class="tug-zone z0"></div><div class="tug-zone z1"></div><div class="tug-line"></div>
        <div class="tug-rope" id="tugRope">
          <span class="tug-pull">${camps[0].map((p) => F.esc(p.emoji)).join('')}</span>
          <span class="tug-cord"><span class="tug-flag">🚩</span></span>
          <span class="tug-pull">${camps[1].map((p) => F.esc(p.emoji)).join('')}</span>
        </div>
      </div>
      <p class="tug-msg" id="tugMsg">Les camps sont formés ! Regardez votre téléphone pour connaître le vôtre…</p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);
  const msg = (t) => { q('#tugMsg').textContent = t; };

  function tick() {
    const now = performance.now();
    const left = Math.max(0, DURATION - (now - startAt) / 1000);
    q('#tugClock').textContent = Math.ceil(left);
    q('#tugRope').style.transform = `translateX(calc(-50% + ${x * q('#tugField').clientWidth * 0.3}px))`;
    ctx.el.querySelectorAll('.tug-m').forEach((el) => {
      el.classList.toggle('pulling', now - (lastTap.get(el.dataset.id) || 0) < 350);
    });
    if (stage !== 'play') return;
    if (Math.abs(x) >= 1) end(x < 0 ? 0 : 1);
    else if (left <= 0) end(Math.abs(x) < 0.04 ? null : x < 0 ? 0 : 1);
  }

  function end(w) {
    stage = 'over';
    winner = w;
    msg(w === null ? 'Égalité parfaite ! 🤝' : `${CAMPS[w].name} l'emporte ! 🏆`);
    ctx.el.querySelector('.tug').dataset.win = w === null ? 'draw' : String(w);
    ctx.sfx.correct();
    ctx.confetti({ count: 160, colors: w === null ? undefined : [CAMPS[w].hex, '#ffffff', '#ffd23f'] });
    ctx.sync();
    ctx.after(3000, () => {
      const top = players.slice().sort((a, b) => taps.get(b.id) - taps.get(a.id))[0];
      ctx.finish({
        headline: `${w === null ? 'Égalité, tout le monde gagne 1 ⭐' : `${CAMPS[w].name} gagne le tir à la corde !`} 🏅 Meilleur tapoteur : ${top.name} (${taps.get(top.id)} tapes)`,
        rows: players.map((p) => ({
          id: p.id,
          stars: w === null ? 1 : side.get(p.id) === w ? 2 : 0,
          note: `${CAMPS[side.get(p.id)].name} · ${taps.get(p.id)} tapes`,
        })),
      });
    });
  }

  return {
    start() {
      ctx.sync();
      ctx.after(3500, async () => {
        if (!(await ctx.countdown(3))) return;
        stage = 'play';
        startAt = performance.now();
        msg('TIREZ ! Alternez 👈 👉 le plus vite possible !');
        ctx.sync();
        ctx.every(50, tick);
      });
    },
    onMsg(id, m) {
      if (stage !== 'play' || m.k !== 't' || !side.has(id)) return;
      const n = clamp(Math.floor(Number(m.n) || 0), 0, 8);
      if (!n) return;
      const s = side.get(id);
      taps.set(id, taps.get(id) + n);
      lastTap.set(id, performance.now());
      x = clamp(x + (s === 0 ? -1 : 1) * n * STEP / camps[s].length, -1, 1);
    },
    stateFor(id) {
      const s = side.get(id);
      return {
        stage,
        side: s,
        camp: CAMPS[s].name,
        hex: CAMPS[s].hex,
        mates: camps[s].filter((p) => p.id !== id).map((p) => p.name),
        won: winner === null ? null : winner === s,
        draw: stage === 'over' && winner === null,
        taps: taps.get(id),
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="tugpad" data-stage="camps">
      <p class="tp-camp" id="tpCamp"></p>
      <div class="tp-pads">
        <button class="tp-btn next" data-s="l" type="button" aria-label="Gauche">👈</button>
        <button class="tp-btn next" data-s="r" type="button" aria-label="Droite">👉</button>
      </div>
      <p class="tp-info" id="tpInfo"></p>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const box = q('.tugpad');
  const btns = [...ctx.root.querySelectorAll('.tp-btn')];
  let stage = 'camps';
  let last = null;
  let pending = 0;
  let total = 0;

  const timer = setInterval(() => {
    if (pending) { ctx.send({ k: 't', n: pending }); pending = 0; }
  }, 120);

  btns.forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (stage !== 'play') return;
      const s = b.dataset.s;
      if (s === last) {
        b.classList.add('nope');
        setTimeout(() => b.classList.remove('nope'), 160);
        return;
      }
      last = s;
      pending += 1;
      total += 1;
      btns.forEach((x) => x.classList.toggle('next', x !== b));
      q('#tpInfo').textContent = `${total} tapes 💪`;
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  return {
    update(g) {
      stage = g.stage;
      box.dataset.stage = g.stage;
      box.style.setProperty('--camp', g.hex);
      q('#tpCamp').textContent = `Tu es dans le ${g.camp}${g.mates.length ? ` avec ${g.mates.join(', ')}` : ''}`;
      if (g.stage === 'camps') q('#tpInfo').textContent = 'Prépare tes deux pouces… 👍👍';
      else if (g.stage === 'play' && !total) q('#tpInfo').textContent = 'Alterne 👈 👉 le plus vite possible !';
      else if (g.stage === 'over') q('#tpInfo').textContent = g.draw ? 'Égalité ! 🤝' : g.won ? `Victoire ! 🏆 (${g.taps} tapes)` : `Perdu… 😵 (${g.taps} tapes)`;
    },
    destroy() { clearInterval(timer); },
  };
}
