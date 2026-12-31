// Qui de nous ? : « Qui est le plus susceptible de… ? » Chacun vote pour un joueur, puis on dévoile.
// On marque en votant comme la majorité.
import * as F from '../fun.js';
import { avatar, pub, starsFromScores } from './kit.js';
import { WHO_QUESTIONS } from './words.js';

export const meta = {
  id: 'qui',
  name: 'Qui de nous ?',
  emoji: '👉',
  color: '#14b8a6',
  min: 3,
  tagline: 'Qui est le plus susceptible de… ? Votez, et assumez !',
  rules: [
    'La télé pose une question : « Qui de nous est le plus susceptible de… ? »',
    'Chacun vote en secret sur son téléphone pour un joueur. On a le droit de voter pour soi !',
    'Les votes sont dévoilés. Ceux qui ont voté comme la majorité gagnent 1 point, et 2 points si tout le monde est d\'accord.',
    '10 questions. Ceux qui devinent le mieux ce que pense le groupe gagnent 3, 2 et 1 ⭐.',
  ],
};

const ROUNDS = 10;
const VOTE_TIME = 30; // secondes pour voter
const REVEAL_TIME = 7000; // durée d'affichage des votes

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const pts = new Map(players.map((p) => [p.id, 0]));
  const received = new Map(players.map((p) => [p.id, 0])); // votes reçus sur toute la partie
  const deck = F.shuffle(WHO_QUESTIONS).slice(0, ROUNDS);
  let round = 0;
  let stage = 'idle'; // vote → reveal … → over
  let question = '';
  let votes = new Map(); // votant -> joueur désigné
  let counts = new Map();
  let winners = [];
  let gains = new Map();
  let deadline = 0;
  let note = '';

  const plural = (k) => (k > 1 ? 's' : '');
  const namesOf = (ids) => {
    const list = ids.map((id) => byId.get(id).name);
    return list.length > 1 ? `${list.slice(0, -1).join(', ')} et ${list[list.length - 1]}` : list[0] || '';
  };

  ctx.el.innerHTML = `
    <div class="qn">
      <div class="qn-head"><span id="qnRound"></span><span class="qn-clock" id="qnClock"></span></div>
      <p class="qn-lead">Qui de nous est le plus susceptible…</p>
      <p class="qn-q" id="qnQ"></p>
      <div class="qn-row" id="qnRow"></div>
      <p class="qn-msg" id="qnMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    const shown = stage === 'reveal';
    q('.qn').dataset.stage = stage;
    q('.qn').dataset.many = n > 6 ? '1' : '0';
    q('#qnRound').textContent = `Question ${round} / ${ROUNDS}`;
    q('#qnQ').textContent = `… ${question} ?`;
    q('#qnRow').innerHTML = players.map((p) => {
      const c = counts.get(p.id) || 0;
      const who = shown ? [...votes].filter(([, target]) => target === p.id).map(([voter]) => avatar(byId.get(voter), 'small')).join('') : '';
      const cls = shown ? (winners.includes(p.id) ? 'win' : c ? '' : 'dim') : (votes.has(p.id) ? 'voted' : '');
      return `<div class="qn-p ${cls}" style="--c:${p.color}">
        ${avatar(p, 'big')}<b>${F.esc(p.name)}</b>
        ${shown ? `<span class="qn-count">${c} vote${plural(c)}</span><span class="qn-who">${who}</span>` : `<span class="qn-state">${votes.has(p.id) ? '✓ a voté' : '…'}</span>`}
      </div>`;
    }).join('');
    q('#qnMsg').textContent = note;
  }

  function nextRound() {
    round += 1;
    question = deck[round - 1];
    votes = new Map();
    counts = new Map();
    winners = [];
    gains = new Map();
    stage = 'vote';
    deadline = Date.now() + VOTE_TIME * 1000;
    note = 'Votez en secret sur vos téléphones !';
    ctx.setActions([{ id: 'reveal', label: '⏭ Dévoiler les votes' }]);
    ctx.sfx.tick(true);
    paint();
    ctx.sync();
  }

  function reveal() {
    if (stage !== 'vote') return;
    stage = 'reveal';
    deadline = 0;
    counts = new Map();
    for (const target of votes.values()) counts.set(target, (counts.get(target) || 0) + 1);
    for (const [id, c] of counts) received.set(id, received.get(id) + c);
    const max = Math.max(0, ...counts.values());
    // Il faut au moins deux votes pour parler de majorité.
    winners = max >= 2 ? [...counts].filter(([, c]) => c === max).map(([id]) => id) : [];
    const unanimous = winners.length === 1 && max === votes.size && votes.size >= 3;
    for (const [voter, target] of votes) {
      if (!winners.includes(target)) continue;
      const gain = unanimous ? 2 : 1;
      gains.set(voter, gain);
      pts.set(voter, pts.get(voter) + gain);
    }
    if (!votes.size) {
      note = 'Personne n\'a voté… 🦗';
      ctx.sfx.sadTrombone();
    } else if (unanimous) {
      note = `😱 Unanimité ! Tout le monde désigne ${namesOf(winners)} : 2 points chacun.`;
      ctx.sfx.correct();
      ctx.confetti({ count: 120 });
    } else if (winners.length === 1) {
      note = `👉 C'est ${namesOf(winners)}, avec ${max} votes ! 1 point pour ceux qui l'avaient vu venir.`;
      ctx.sfx.correct();
    } else if (winners.length > 1) {
      note = `Égalité entre ${namesOf(winners)}, avec ${max} votes chacun ! 1 point pour leurs électeurs.`;
      ctx.sfx.correct();
    } else {
      note = 'Chacun son avis : aucune majorité, aucun point ! 🤷';
      ctx.sfx.wrong();
    }
    ctx.setActions([]);
    paint();
    ctx.sync();
    const r = round;
    ctx.after(REVEAL_TIME, () => {
      if (r !== round || stage !== 'reveal') return;
      if (round < ROUNDS) { nextRound(); return; }
      stage = 'over';
      const rows = starsFromScores(players, pts, (p, score) => `${score} pt${plural(score)} · ${received.get(p.id)} vote${plural(received.get(p.id))} reçu${plural(received.get(p.id))}`);
      const star = players.slice().sort((a, b) => received.get(b.id) - received.get(a.id))[0];
      const top = rows.filter((x) => x.stars && x.stars === rows[0].stars).map((x) => x.id);
      ctx.finish({
        headline: `${top.length ? `${namesOf(top)} ${top.length > 1 ? 'lisent' : 'lit'} dans les pensées du groupe ! ` : ''}👉 La cible préférée de la soirée : ${star.name}, avec ${received.get(star.id)} vote${plural(received.get(star.id))}.`,
        rows,
      });
    });
  }

  function tick() {
    const el = q('#qnClock');
    if (!deadline) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 5);
    if (s <= 0) reveal();
  }

  return {
    start() { nextRound(); ctx.every(250, tick); },
    action(id) { if (id === 'reveal') reveal(); },
    onMsg(id, m) {
      if (!byId.has(id) || stage !== 'vote' || m.k !== 'vote') return;
      const target = String(m.id);
      if (!byId.has(target)) return;
      if (!votes.has(id)) ctx.sfx.pop();
      votes.set(id, target);
      paint();
      ctx.sync();
      // Tout le monde a voté : on laisse une seconde pour changer d'avis, puis on dévoile.
      const r = round;
      if (votes.size >= n) ctx.after(1500, () => { if (r === round && stage === 'vote' && votes.size >= n) reveal(); });
    },
    stateFor(id) {
      const shown = stage === 'reveal';
      return {
        stage,
        round,
        rounds: ROUNDS,
        question,
        players: players.map((p) => ({ ...pub(p), count: shown ? counts.get(p.id) || 0 : null, win: shown && winners.includes(p.id) })),
        vote: votes.get(id) || null,
        voted: votes.size,
        n,
        gain: shown ? gains.get(id) || 0 : null,
        forMe: shown ? counts.get(id) || 0 : null,
        pts: pts.get(id) || 0,
        ms: deadline ? Math.max(0, deadline - Date.now()) : 0,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="qnpad">
      <p class="qnp-top"><span id="qnpTop"></span><span id="qnpClock"></span></p>
      <p class="qnp-q">Qui de nous est le plus susceptible <b id="qnpQ"></b></p>
      <div class="qnp-grid" id="qnpGrid"></div>
      <p class="qnp-info" id="qnpInfo"></p>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let deadline = 0;

  const timer = setInterval(() => {
    q('#qnpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  q('#qnpGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (!b || b.disabled || !g || g.stage !== 'vote') return;
    ctx.send({ k: 'vote', id: b.dataset.id });
    ctx.vibrate(15);
  });

  return {
    update(st) {
      g = st;
      const shown = st.stage === 'reveal';
      q('.qnpad').dataset.stage = st.stage;
      deadline = st.ms ? performance.now() + st.ms : 0;
      q('#qnpTop').textContent = `👉 Question ${st.round}/${st.rounds} · ${st.pts} pt${st.pts > 1 ? 's' : ''}`;
      q('#qnpQ').textContent = `${st.question} ?`;
      q('#qnpGrid').innerHTML = st.players.map((p) => {
        const me = p.id === ctx.me?.id;
        const cls = [st.vote === p.id ? 'mine' : '', p.win ? 'win' : ''].join(' ');
        return `<button type="button" class="qnp-p ${cls}" data-id="${p.id}" style="--c:${p.color}" ${shown ? 'disabled' : ''}>
          <span class="qnp-e">${E(p.emoji)}</span><span class="qnp-n">${me ? 'Moi' : E(p.name)}</span>${shown ? `<span class="qnp-c">${p.count}</span>` : ''}</button>`;
      }).join('');
      let info = '';
      if (shown) {
        const mine = st.forMe ? ` ${st.forMe} vote${st.forMe > 1 ? 's' : ''} pour toi 😏` : '';
        info = `${st.gain ? `✅ +${st.gain} point${st.gain > 1 ? 's' : ''} : tu as voté comme la majorité !` : st.vote ? '❌ Pas de point cette fois.' : '⏱ Trop tard pour voter…'}${mine}`;
      } else {
        info = st.vote ? `✔︎ Vote enregistré (${st.voted}/${st.n}). Tu peux encore changer.` : 'Touche un joueur pour voter. Personne ne voit ton choix… pour l\'instant.';
      }
      q('#qnpInfo').textContent = info;
    },
    destroy() { clearInterval(timer); },
  };
}
