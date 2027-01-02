// Le bluff : une question dont presque personne ne connaît la réponse. Chacun invente une fausse réponse
// crédible, puis tout le monde vote parmi les mensonges et la vérité.
import * as F from '../fun.js';
import { avatar, lev, normText, starsFromScores } from './kit.js';
import { BLUFF_QUESTIONS } from './words.js';

export const meta = {
  id: 'bluff',
  name: 'Le bluff',
  emoji: '🤥',
  color: '#f59e0b',
  min: 3,
  tagline: 'Inventez une fausse réponse… et piégez les autres !',
  rules: [
    'La télé pose une question dont presque personne ne connaît la réponse.',
    'Chacun invente en secret une fausse réponse crédible sur son téléphone.',
    'Toutes les réponses s\'affichent, la vraie cachée parmi les mensonges. Chacun vote pour celle qu\'il croit vraie.',
    'Trouver la vérité rapporte 2 points. Et chaque joueur piégé par ton mensonge te rapporte 1 point ! 6 questions.',
  ],
};

const ROUNDS = 6;
const WRITE_TIME = 55; // secondes pour inventer un mensonge
const VOTE_TIME = 35;
const REVEAL_TIME = 10000;
const MIN_OPTIONS = 4; // en dessous, la télé ajoute un leurre
const LETTERS = 'ABCDEFGHIJKL';

const digits = (t) => String(t).replace(/\D/g, '');
/** Deux réponses sont-elles la même (accents, articles, pluriel et petite faute de frappe ignorés) ? */
function same(a, b) {
  const x = normText(a);
  const y = normText(b);
  if (!x || !y) return false;
  if (x === y || x.replace(/e$/, '') === y.replace(/e$/, '')) return true; // « bleu » et « bleue »
  if (/\d/.test(a) || /\d/.test(b)) return digits(a) !== '' && digits(a) === digits(b);
  const long = Math.max(x.length, y.length);
  return long >= 7 && lev(x, y) <= (long >= 12 ? 2 : 1);
}
/** Tout s'affiche en capitales sans accents : impossible de repérer la vraie réponse à sa façon d'être écrite. */
const show = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const pts = new Map(players.map((p) => [p.id, 0]));
  const fooled = new Map(players.map((p) => [p.id, 0])); // joueurs piégés sur toute la partie
  const found = new Map(players.map((p) => [p.id, 0])); // vérités trouvées
  // Pour les tests automatiques : des questions imposées.
  const forced = globalThis.__bluffTest?.questions;
  const deck = forced && forced.length ? forced.slice() : F.shuffle(BLUFF_QUESTIONS).slice(0, ROUNDS);
  const TOTAL = Math.min(ROUNDS, deck.length);
  let round = 0;
  let stage = 'idle'; // write → vote → reveal … → over
  let quest = null;
  let lies = new Map(); // joueur -> son mensonge
  let options = []; // { text, truth, decoy, authors: [ids], voters: [ids] }
  let votes = new Map(); // joueur -> numéro de l'option
  let gains = new Map();
  let deadline = 0;
  let note = '';

  const plural = (k) => (k > 1 ? 's' : '');
  const isTruth = (text) => [quest.a, ...(quest.alt || [])].some((t) => same(t, text));
  const names = (ids) => {
    const list = ids.map((id) => byId.get(id).name);
    return list.length > 1 ? `${list.slice(0, -1).join(', ')} et ${list[list.length - 1]}` : list[0] || '';
  };

  ctx.el.innerHTML = `
    <div class="bf">
      <div class="bf-head"><span id="bfRound"></span><span class="bf-clock" id="bfClock"></span></div>
      <p class="bf-q" id="bfQ"></p>
      <div class="bf-chips" id="bfChips"></div>
      <div class="bf-opts" id="bfOpts"></div>
      <p class="bf-msg" id="bfMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    const shown = stage === 'reveal';
    q('.bf').dataset.stage = stage;
    q('#bfRound').textContent = `Question ${round} / ${TOTAL}`;
    q('#bfQ').textContent = quest.q;
    q('#bfChips').innerHTML = stage === 'reveal' ? '' : players.map((p) => {
      const ok = stage === 'write' ? lies.has(p.id) : votes.has(p.id);
      return `<span class="pchip ${ok ? 'done' : ''}" style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b>${ok ? '<span class="tick">✓</span>' : ''}</span>`;
    }).join('');
    q('#bfOpts').dataset.n = String(options.length);
    q('#bfOpts').innerHTML = stage === 'write' ? '' : options.map((o, i) => {
      const who = shown ? o.voters.map((id) => avatar(byId.get(id), 'small')).join('') : '';
      const tag = !shown ? '' : o.truth ? '<span class="bf-tag">✅ la vérité</span>'
        : o.decoy ? '<span class="bf-tag">🤖 leurre de la télé</span>' : `<span class="bf-tag">🤥 ${F.esc(names(o.authors))}</span>`;
      return `<div class="bf-opt ${shown ? (o.truth ? 'truth' : 'lie') : ''}"><span class="bf-l">${LETTERS[i]}</span><span class="bf-t">${F.esc(show(o.text))}</span>${tag}<span class="bf-who">${who}</span></div>`;
    }).join('');
    q('#bfMsg').textContent = note;
  }

  function nextRound() {
    round += 1;
    quest = deck[round - 1];
    lies = new Map();
    options = [];
    votes = new Map();
    gains = new Map();
    stage = 'write';
    deadline = Date.now() + WRITE_TIME * 1000;
    note = 'Inventez une fausse réponse crédible sur vos téléphones. Chut, personne ne la dit tout haut !';
    ctx.setActions([{ id: 'next', label: '⏭ Passer au vote' }]);
    ctx.sfx.tick(true);
    paint();
    ctx.sync();
  }

  function startVote() {
    if (stage !== 'write') return;
    // Les mensonges identiques sont regroupés : leurs auteurs se partagent les joueurs piégés.
    const fakes = [];
    for (const [id, text] of lies) {
      const twin = fakes.find((o) => same(o.text, text));
      if (twin) twin.authors.push(id); else fakes.push({ text, truth: false, decoy: false, authors: [id], voters: [] });
    }
    if (fakes.length + 1 < MIN_OPTIONS && !fakes.some((o) => same(o.text, quest.d))) fakes.push({ text: quest.d, truth: false, decoy: true, authors: [], voters: [] });
    options = F.shuffle([...fakes, { text: quest.a, truth: true, decoy: false, authors: [], voters: [] }]);
    stage = 'vote';
    deadline = Date.now() + VOTE_TIME * 1000;
    note = 'Une seule de ces réponses est vraie. Laquelle ? Votez sur vos téléphones !';
    ctx.setActions([{ id: 'next', label: '⏭ Révéler la vérité' }]);
    ctx.sfx.buzz();
    paint();
    ctx.sync();
  }

  function reveal() {
    if (stage !== 'vote') return;
    stage = 'reveal';
    deadline = 0;
    for (const [id, i] of votes) options[i].voters.push(id);
    const add = (id, k) => { gains.set(id, (gains.get(id) || 0) + k); pts.set(id, pts.get(id) + k); };
    for (const o of options) {
      if (o.truth) o.voters.forEach((id) => { add(id, 2); found.set(id, found.get(id) + 1); });
      else o.authors.forEach((id) => { if (o.voters.length) { add(id, o.voters.length); fooled.set(id, fooled.get(id) + o.voters.length); } });
    }
    const truth = options.find((o) => o.truth);
    const best = options.filter((o) => !o.truth && !o.decoy && o.voters.length).sort((a, b) => b.voters.length - a.voters.length)[0];
    const right = truth.voters.length;
    note = `La vérité : ${quest.a}. ${right ? `${right} joueur${plural(right)} l'${right > 1 ? 'ont' : 'a'} trouvée.` : 'Personne ne l\'a trouvée !'}${best ? ` 🤥 ${names(best.authors)} ${best.authors.length > 1 ? 'piègent' : 'piège'} ${best.voters.length} joueur${plural(best.voters.length)} !` : ''}`;
    ctx.setActions([]);
    if (right) ctx.sfx.correct(); else ctx.sfx.sadTrombone();
    paint();
    ctx.sync();
    const r = round;
    ctx.after(REVEAL_TIME, () => {
      if (r !== round || stage !== 'reveal') return;
      if (round < TOTAL) { nextRound(); return; }
      stage = 'over';
      const rows = starsFromScores(players, pts, (p, score) => `${score} pt${plural(score)} · ${found.get(p.id)} vérité${plural(found.get(p.id))} trouvée${plural(found.get(p.id))} · ${fooled.get(p.id)} joueur${plural(fooled.get(p.id))} piégé${plural(fooled.get(p.id))}`);
      const liar = players.slice().sort((a, b) => fooled.get(b.id) - fooled.get(a.id))[0];
      const top = rows.filter((x) => x.stars && x.stars === rows[0].stars).map((x) => x.id);
      ctx.finish({
        headline: `${top.length ? `${names(top)} remporte${top.length > 1 ? 'nt' : ''} le bluff ! ` : ''}${fooled.get(liar.id) ? `🤥 Le plus beau menteur : ${liar.name}, ${fooled.get(liar.id)} joueur${plural(fooled.get(liar.id))} piégé${plural(fooled.get(liar.id))}.` : 'Personne ne s\'est fait piéger : bravo à tous !'}`,
        rows,
      });
    });
  }

  function tick() {
    const el = q('#bfClock');
    if (!deadline) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 10);
    if (s > 0) return;
    if (stage === 'write') startVote(); else if (stage === 'vote') reveal();
  }

  return {
    start() { nextRound(); ctx.every(250, tick); },
    action(id) { if (id !== 'next') return; if (stage === 'write') startVote(); else if (stage === 'vote') reveal(); },
    onMsg(id, m) {
      if (!byId.has(id)) return;
      const r = round;
      if (m.k === 'lie' && stage === 'write' && !lies.has(id)) {
        const text = String(m.text || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        if (text.length < 1) return;
        if (isTruth(text)) { ctx.send(id, { k: 'no', why: '😲 C\'est la vraie réponse ! Garde-la pour toi, et invente autre chose.' }); return; }
        lies.set(id, text);
        ctx.sfx.pop();
        paint();
        ctx.sync();
        if (lies.size >= n) ctx.after(800, () => { if (r === round && stage === 'write') startVote(); });
      } else if (m.k === 'vote' && stage === 'vote') {
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < options.length) || options[i].authors.includes(id)) return; // pas de vote pour son propre mensonge
        if (!votes.has(id)) ctx.sfx.pop();
        votes.set(id, i);
        paint();
        ctx.sync();
        if (votes.size >= n) ctx.after(1300, () => { if (r === round && stage === 'vote' && votes.size >= n) reveal(); });
      }
    },
    stateFor(id) {
      const shown = stage === 'reveal';
      const mine = options.findIndex((o) => o.authors.includes(id));
      const picked = votes.has(id) ? options[votes.get(id)] : null;
      return {
        stage,
        round,
        rounds: TOTAL,
        q: quest.q,
        lie: lies.get(id) || null,
        // Pendant le vote, rien ne distingue la vérité des mensonges : ce n'est dévoilé qu'à la fin.
        options: stage === 'write' ? [] : options.map((o, i) => ({ text: show(o.text), mine: i === mine, truth: shown ? o.truth : null, by: shown && !o.truth ? (o.decoy ? 'la télé' : names(o.authors)) : null, n: shown ? o.voters.length : null })),
        vote: votes.has(id) ? votes.get(id) : null,
        count: stage === 'write' ? lies.size : votes.size,
        n,
        answer: shown ? quest.a : null,
        ok: shown && picked ? picked.truth : null,
        trap: shown && picked && !picked.truth ? (picked.decoy ? 'la télé' : names(picked.authors)) : null,
        caught: shown && mine >= 0 ? options[mine].voters.length : 0,
        gain: shown ? gains.get(id) || 0 : null,
        pts: pts.get(id) || 0,
        ms: deadline ? Math.max(0, deadline - Date.now()) : 0,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="bfpad">
      <p class="bfp-top"><span id="bfpTop"></span><span id="bfpClock"></span></p>
      <p class="bfp-q" id="bfpQ"></p>
      <form id="bfpForm" autocomplete="off">
        <input id="bfpInput" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ta fausse réponse" aria-label="Ta fausse réponse">
        <button class="btn pink" type="submit">🤥 Envoyer mon mensonge</button>
      </form>
      <p class="bfp-info" id="bfpInfo"></p>
      <div class="bfp-list" id="bfpList"></div>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let key = '';
  let deadline = 0;
  let refused = '';

  const timer = setInterval(() => {
    q('#bfpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  q('#bfpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!g || g.stage !== 'write' || g.lie) return;
    const text = q('#bfpInput').value.trim();
    if (!text) return;
    refused = '';
    ctx.send({ k: 'lie', text });
  });
  q('#bfpList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b || b.disabled || !g || g.stage !== 'vote') return;
    ctx.send({ k: 'vote', i: Number(b.dataset.i) });
    ctx.vibrate(15);
  });

  function draw() {
    const st = g;
    const shown = st.stage === 'reveal';
    const box = q('.bfpad');
    box.dataset.v = st.stage === 'write' && !st.lie ? 'write' : st.stage;
    q('#bfpTop').textContent = `🤥 Question ${st.round}/${st.rounds} · ${st.pts} pt${st.pts > 1 ? 's' : ''}`;
    q('#bfpQ').textContent = st.q;
    q('#bfpList').dataset.many = st.options.length > 6 ? '1' : '0';
    q('#bfpList').innerHTML = st.options.map((o, i) => {
      const cls = [st.vote === i ? 'picked' : '', o.mine ? 'mine' : '', shown ? (o.truth ? 'truth' : 'lie') : ''].join(' ');
      const extra = o.mine ? '<i>ton mensonge</i>' : shown && !o.truth ? `<i>🤥 ${E(o.by)}</i>` : shown ? '<i>✅ la vérité</i>' : '';
      return `<button type="button" class="bfp-o ${cls}" data-i="${i}" ${o.mine || shown ? 'disabled' : ''}><span class="bfp-l">${LETTERS[i]}</span><span class="bfp-t">${E(o.text)}${extra}</span>${shown ? `<span class="bfp-n">${o.n}</span>` : ''}</button>`;
    }).join('');
    let info = '';
    if (st.stage === 'write') {
      info = refused || (st.lie ? `✔︎ Mensonge envoyé : « ${st.lie} ». On attend les autres (${st.count}/${st.n})…` : 'Invente une réponse fausse, mais crédible. Les autres devront la prendre pour la vraie !');
    } else if (st.stage === 'vote') {
      info = st.vote === null ? 'Laquelle est la vraie réponse ?' : `✔︎ Vote enregistré (${st.count}/${st.n}). Tu peux encore changer.`;
    } else if (shown) {
      const first = st.ok ? '✅ Tu as trouvé la vérité : +2 !' : st.trap ? `❌ Raté ! Mensonge signé ${st.trap}.` : '⏱ Tu n\'as pas voté.';
      const second = st.caught ? ` 🤥 Ton mensonge a piégé ${st.caught} joueur${st.caught > 1 ? 's' : ''} : +${st.caught} !` : '';
      info = `${first}${second} La vraie réponse : ${st.answer}.`;
    }
    q('#bfpInfo').textContent = info;
  }

  return {
    msg(m) {
      if (m.k === 'no') { refused = m.why; ctx.vibrate([40, 30, 40]); q('#bfpInput').value = ''; if (g) draw(); }
    },
    update(st) {
      const fresh = key !== `${st.round}`;
      key = `${st.round}`;
      g = st;
      deadline = st.ms ? performance.now() + st.ms : 0;
      if (fresh) { q('#bfpInput').value = ''; refused = ''; }
      if (st.lie) refused = '';
      draw();
    },
    destroy() { clearInterval(timer); },
  };
}
