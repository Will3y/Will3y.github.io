// La patate chaude : une patate brûlante passe de téléphone en téléphone.
// Celui qui l'a dit un mot de la catégorie à voix haute, puis la passe… avant qu'elle n'explose.
import * as F from '../fun.js';
import { avatar, pub, starsFromScores } from './kit.js';
import { BAC_CATEGORIES } from './words.js';

export const meta = {
  id: 'patate',
  name: 'La patate chaude',
  emoji: '🥔',
  color: '#ef4444',
  min: 2,
  tagline: 'Un mot, et on passe la patate… avant qu\'elle n\'explose !',
  rules: [
    'La télé affiche une catégorie, et une patate brûlante 🥔 arrive sur le téléphone d\'un joueur.',
    'Celui qui l\'a dit à voix haute un mot de la catégorie, sans répéter un mot déjà dit, puis la passe à qui il veut sur son téléphone.',
    'La patate explose au hasard 💥 : celui qui la tient à ce moment-là prend une brûlure.',
    '6 manches. Ceux qui ont le moins de brûlures gagnent 3, 2 et 1 ⭐.',
  ],
};

const ROUNDS = 6;
const READY_TIME = 3500; // la catégorie s'affiche avant que la patate ne parte
const FUSE_MIN = 16; // durée d'une manche, en secondes, tirée au hasard entre ces deux bornes
const FUSE_MAX = 40;
const LOCK = 1200; // délai avant de pouvoir repasser la patate : le temps de dire un mot
const BOOM_TIME = 4800;

export function createHost(ctx) {
  const players = F.shuffle(ctx.players);
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const burns = new Map(players.map((p) => [p.id, 0]));
  const cats = F.shuffle(BAC_CATEGORIES).slice(0, ROUNDS);
  let round = 0;
  let stage = 'idle'; // ready → hot → boom … → over
  let cat = '';
  let holder = F.pick(players);
  let from = null; // celui qui vient de passer la patate : pas de retour à l'envoyeur
  let since = 0;
  let fuse = 0; // instant de l'explosion : il ne quitte jamais la télé
  let passes = 0;
  let note = '';

  const plural = (k) => (k > 1 ? 's' : '');
  const canGive = (to) => to !== holder.id && byId.has(to) && (n < 3 || to !== from?.id);

  ctx.el.innerHTML = `
    <div class="pt">
      <div class="pt-head"><span id="ptRound"></span><span id="ptPasses"></span></div>
      <p class="pt-lead">Dis un mot de cette catégorie, puis passe la patate !</p>
      <p class="pt-cat" id="ptCat"></p>
      <div class="pt-ring" id="ptRing"></div>
      <p class="pt-msg" id="ptMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    q('.pt').dataset.stage = stage;
    q('.pt').dataset.many = n > 6 ? '1' : '0';
    q('#ptRound').textContent = `Manche ${round} / ${ROUNDS}`;
    q('#ptPasses').textContent = stage === 'ready' ? '' : `${passes} passe${plural(passes)}`;
    q('#ptCat').textContent = cat;
    q('#ptRing').innerHTML = players.map((p) => {
      const b = burns.get(p.id);
      const has = p.id === holder.id;
      const cls = has ? (stage === 'boom' ? 'boom' : 'hot') : '';
      return `<div class="pt-p ${cls}" style="--c:${p.color}">
        <span class="pt-potato">${has ? (stage === 'boom' ? '💥' : '🥔') : ''}</span>
        ${avatar(p, 'big')}<b>${F.esc(p.name)}</b>
        <span class="pt-burns">${b ? '🔥'.repeat(Math.min(b, 6)) : '&nbsp;'}</span>
      </div>`;
    }).join('');
    q('#ptMsg').textContent = note;
  }

  function nextRound() {
    round += 1;
    cat = cats[round - 1];
    from = null;
    passes = 0;
    stage = 'ready';
    note = `Attention… la patate part chez ${holder.name} !`;
    ctx.setActions([]);
    paint();
    ctx.sync();
    const r = round;
    ctx.after(READY_TIME, () => {
      if (r !== round || stage !== 'ready') return;
      stage = 'hot';
      since = Date.now();
      fuse = since + (FUSE_MIN + Math.random() * (FUSE_MAX - FUSE_MIN)) * 1000;
      note = `${holder.name}, un mot, et passe-la vite !`;
      ctx.setActions([{ id: 'pass', label: '⏭ Faire passer la patate' }]);
      ctx.sfx.buzz();
      paint();
      ctx.sync();
    });
  }

  function give(to) {
    from = holder;
    holder = byId.get(to);
    since = Date.now();
    passes += 1;
    note = `🥔 ${from.name} la passe à ${holder.name} !`;
    ctx.sfx.pop();
    paint();
    ctx.sync();
  }

  function boom() {
    stage = 'boom';
    burns.set(holder.id, burns.get(holder.id) + 1);
    note = `💥 BOUM ! Ça explose dans les mains de ${holder.name}, après ${passes} passe${plural(passes)}.`;
    ctx.setActions([]);
    ctx.sfx.boom();
    paint();
    ctx.sync();
    const r = round;
    ctx.after(BOOM_TIME, () => {
      if (r !== round || stage !== 'boom') return;
      if (round < ROUNDS) { nextRound(); return; } // celui qui vient de se brûler relance
      stage = 'over';
      const score = new Map(players.map((p) => [p.id, ROUNDS - burns.get(p.id)]));
      const rows = starsFromScores(players, score, (p) => (burns.get(p.id) ? `${burns.get(p.id)} brûlure${plural(burns.get(p.id))} 🔥` : 'aucune brûlure 😎'));
      const least = Math.min(...burns.values());
      const best = players.filter((p) => burns.get(p.id) === least).map((p) => p.name);
      ctx.finish({
        headline: best.length === 1 ? `${best[0]} garde les mains fraîches ! 🥔` : best.length === n ? 'Tout le monde s\'est brûlé autant : égalité parfaite ! 🥔' : `${best.slice(0, -1).join(', ')} et ${best[best.length - 1]} s'en sortent le mieux ! 🥔`,
        rows,
      });
    });
  }

  let beat = 0;
  function tick() {
    if (stage !== 'hot') return;
    if (Date.now() >= fuse) { boom(); return; }
    beat += 1;
    if (beat % 5 === 0) ctx.sfx.tick(); // un tic-tac régulier : rien n'annonce l'explosion
  }

  return {
    start() { nextRound(); ctx.every(100, tick); },
    action(id) {
      // Secours depuis la télécommande, si le téléphone de celui qui tient la patate ne répond plus.
      if (id !== 'pass' || stage !== 'hot') return;
      const others = players.filter((p) => canGive(p.id));
      if (others.length) give(F.pick(others).id);
    },
    onMsg(id, m) {
      if (stage !== 'hot' || m.k !== 'pass' || id !== holder.id) return;
      if (Date.now() - since < LOCK) return;
      const to = String(m.to);
      if (canGive(to)) give(to);
    },
    stateFor(id) {
      return {
        stage,
        round,
        rounds: ROUNDS,
        cat,
        players: players.map((p) => ({ ...pub(p), burns: burns.get(p.id) })),
        holder: holder.id,
        holderName: holder.name,
        me: id === holder.id,
        blocked: n >= 3 && from ? from.id : null,
        lockMs: stage === 'hot' ? Math.max(0, since + LOCK - Date.now()) : 0,
        passes,
        burns: burns.get(id) || 0,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="ptpad">
      <p class="ptp-top"><span id="ptpTop"></span><span id="ptpBurns"></span></p>
      <p class="ptp-cat" id="ptpCat"></p>
      <div class="ptp-potato" id="ptpPotato" aria-hidden="true">🥔</div>
      <p class="ptp-info" id="ptpInfo"></p>
      <div class="ptp-targets" id="ptpTargets"></div>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let had = false;
  let unlock = null;

  q('#ptpTargets').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b || b.disabled || !g || !g.me || g.stage !== 'hot') return;
    ctx.send({ k: 'pass', to: b.dataset.id });
    ctx.vibrate(20);
  });

  function drawTargets(locked) {
    q('#ptpTargets').dataset.many = g.players.length > 5 ? '1' : '0';
    q('#ptpTargets').innerHTML = g.me && g.stage === 'hot' ? g.players.filter((p) => p.id !== ctx.me?.id).map((p) => {
      const back = g.blocked === p.id;
      return `<button type="button" class="ptp-t" data-id="${p.id}" style="--c:${p.color}" ${locked || back ? 'disabled' : ''}>
        <span>${E(p.emoji)}</span><b>${E(p.name)}</b>${back ? '<i>pas de retour !</i>' : ''}</button>`;
    }).join('') : '';
  }

  return {
    update(st) {
      g = st;
      const box = q('.ptpad');
      const mine = st.me && ['hot', 'ready'].includes(st.stage);
      box.dataset.stage = st.stage;
      box.dataset.me = st.me ? '1' : '0';
      q('#ptpTop').textContent = `🥔 Manche ${st.round}/${st.rounds}`;
      q('#ptpBurns').textContent = st.burns ? '🔥'.repeat(Math.min(st.burns, 6)) : 'aucune brûlure';
      q('#ptpCat').textContent = st.cat;
      q('#ptpPotato').textContent = st.stage === 'boom' && st.me ? '💥' : '🥔';
      q('#ptpInfo').textContent = st.stage === 'ready' ? (st.me ? 'Elle arrive chez toi… Prépare ton mot !' : `Elle part chez ${st.holderName}. Prépare ton mot !`)
        : st.stage === 'hot' ? (st.me ? 'Tu l\'as ! Dis un mot à voix haute, puis passe-la à :' : `Elle est chez ${st.holderName}… Prépare ton mot !`)
          : st.stage === 'boom' ? (st.me ? '💥 BOUM ! Une brûlure pour toi…' : `💥 Ça a explosé chez ${st.holderName}. Ouf !`) : '';

      // Elle vient d'arriver : le téléphone vibre, et les boutons restent bloqués un instant (le temps de dire un mot).
      const has = st.me && st.stage === 'hot';
      if (has && !had) ctx.vibrate([90, 50, 90]);
      if (st.me && st.stage === 'boom' && had) ctx.vibrate(500);
      had = has;
      clearTimeout(unlock);
      drawTargets(st.lockMs > 0);
      if (has && st.lockMs > 0) unlock = setTimeout(() => { if (g && g.me && g.stage === 'hot') drawTargets(false); }, st.lockMs + 30);
      box.classList.toggle('mine', mine);
    },
    destroy() { clearTimeout(unlock); },
  };
}
