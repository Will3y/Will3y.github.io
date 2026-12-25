// À demi-mot : on fait deviner plusieurs mots de la grille avec un seul mot-indice.
//  - À 4 joueurs et plus : deux camps s'affrontent ; dans chaque camp, un joueur donne les indices.
//  - À 2 ou 3 joueurs : mode coopératif, un seul joueur donne les indices et fait deviner les autres avec le moins d'indices possible.
import * as F from '../fun.js';
import { avatar, clamp, normText } from './kit.js';
import { GRID_WORDS } from './words.js';

const SIZE = 25; // 5 colonnes × 5 lignes
const CLUE_TIME = 90; // secondes pour trouver un indice
const GUESS_TIME = 100; // secondes pour deviner
const MAX_N = 4; // nombre maximal de mots visés par un indice
const CLASSIC_MIN = 4; // en dessous, on passe en mode coopératif
const COOP_TARGETS = 9; // mots à faire deviner en mode coopératif
const COOP_TRAPS = 3; // mots piégés en mode coopératif
const COOP_POINTS = 10; // points de départ : chaque indice en coûte 1
const COOP_CLUE_TIME = 120; // on laisse plus de temps ici : on cherche l'indice qui vise le plus de mots
const GREEN = '#3ddc97';

const CAMPS = [
  { name: 'Camp Rose', hex: '#ff4fa3' },
  { name: 'Camp Cyan', hex: '#22d3ee' },
];

/** Étoiles du mode coopératif : 3 ⭐ en 4 indices ou moins, 2 ⭐ en 5 ou 6, 1 ⭐ au-delà. */
const coopStars = (points) => (points >= 6 ? 3 : points >= 4 ? 2 : points >= 1 ? 1 : 0);

const coopRules = (n) => [
  `Vous jouez ENSEMBLE : un joueur donne les indices 💡, ${n > 2 ? 'les autres devinent' : 'l\'autre devine'}. Lui seul voit sur son téléphone les ${COOP_TARGETS} mots à faire trouver… et les ${COOP_TRAPS} mots piégés 💣.`,
  `Il donne UN mot-indice et un nombre : combien de mots il vise. ${n > 2 ? 'Les autres touchent' : 'L\'autre touche'} les mots sur son téléphone.`,
  'Tant que c\'est juste, on peut continuer. Un mot neutre, et l\'indice s\'arrête. Un mot piégé 💣, et c\'est perdu !',
  `Vous partez avec ${COOP_POINTS} points et chaque indice en coûte 1 (${COOP_POINTS - 1} indices au plus) : moins vous en donnez, plus votre score est élevé !`,
];

// Pour alterner : sans volontaire, celui qui donnait les indices à la partie précédente passe la main.
let lastCoachId = null;
// Meilleur score coopératif depuis l'ouverture de la page.
let coopBest = 0;

export const meta = {
  id: 'demimot',
  name: 'À demi-mot',
  emoji: '🤫',
  color: '#4d7cff',
  min: 2,
  tagline: 'Un indice, plusieurs mots à trouver. Gare au mot piégé !',
  rules: [
    'Deux camps. Dans chaque camp, un joueur donne les indices 💡 : lui seul voit en secret quels mots de la grille sont ceux de son équipe.',
    'À son tour, il donne UN mot-indice et un nombre : combien de mots il vise.',
    'Son équipe touche les mots sur ses téléphones : autant que le nombre annoncé, plus un mot bonus si elle veut. Un mot neutre ou adverse, et le tour passe.',
    'Le premier camp qui trouve tous ses mots gagne 2 ⭐ par joueur. Mais touchez le mot piégé 💣 et c\'est perdu !',
  ],
  /** Case à cocher proposée avant la partie : qui veut donner les indices ? */
  optIn: {
    min: 2,
    label: '💡 Je veux donner les indices',
    title: '💡 Qui donne les indices ?',
    hint: 'Cochez la case sur votre téléphone, ou cliquez sur un nom ici. Un joueur par camp donne les indices : sans volontaire, c\'est le tirage au sort.',
  },
  /** Les règles affichées dépendent du nombre de joueurs connectés. */
  variant(n) {
    return n < CLASSIC_MIN
      ? {
        tagline: 'À 2 ou 3, on joue ensemble : trouvez tout avec le moins d\'indices possible !',
        rules: coopRules(n),
        optHint: 'Cochez la case sur votre téléphone, ou cliquez sur un nom ici. Un seul joueur donne les indices : sans volontaire, on change à chaque partie.',
      }
      : null;
  },
};

/** Vérifie un indice : un seul mot, qui n'est pas visible sur la grille. Renvoie le message d'erreur, ou ''. */
function clueError(w, words, isHidden) {
  if (w.length < 2) return 'Écris d\'abord ton indice.';
  if (/\s/.test(w)) return 'Un seul mot, sans espace !';
  const norm = normText(w);
  if (words.some((x, i) => isHidden(i) && normText(x) === norm)) return 'Ce mot est sur la grille : interdit !';
  return '';
}

const gridHtml = (words) => `<div class="dm-grid" id="dmGrid">${words.map((w, i) => `<div class="dm-card" data-i="${i}"><span class="dm-w">${F.esc(w)}</span><span class="dm-picks"></span></div>`).join('')}</div>`;

export function createHost(ctx) {
  return ctx.players.length < CLASSIC_MIN ? createCoopHost(ctx) : createCampsHost(ctx);
}

/* ------------------------------------------------------------------ */
/* Deux camps (4 joueurs et plus)                                       */
/* ------------------------------------------------------------------ */

function createCampsHost(ctx) {
  const players = F.shuffle(ctx.players);
  const byId = new Map(players.map((p) => [p.id, p]));
  // Les volontaires (case « Je veux donner les indices ») passent en tête : les deux premiers sont séparés et donnent les indices.
  // S'il en manque, on tire au sort dans le camp. S'ils sont plus de deux, le hasard en retient deux.
  const isVol = (p) => !!ctx.volunteers?.has(p.id);
  const vol = players.filter(isVol);
  const camps = [[], []];
  [...vol, ...players.filter((p) => !isVol(p))].forEach((p, i) => camps[i % 2].push(p));
  const coach = [vol[0] || F.pick(camps[0]), vol[1] || F.pick(camps[1])]; // ceux qui donnent les indices, un par camp
  if (Math.random() < 0.5) { camps.reverse(); coach.reverse(); } // pour que le premier volontaire ne soit pas toujours dans le même camp
  const side = new Map();
  camps.forEach((c, s) => c.forEach((p) => side.set(p.id, s)));
  const first = Math.random() < 0.5 ? 0 : 1;
  const words = F.shuffle([...new Set(GRID_WORDS)]).slice(0, SIZE);
  // La carte secrète : 9 mots pour le camp qui commence, 8 pour l'autre, 7 neutres ('n') et 1 piégé ('x').
  const types = F.shuffle([...Array(9).fill(`c${first}`), ...Array(8).fill(`c${1 - first}`), ...Array(7).fill('n'), 'x']);
  const shown = Array(SIZE).fill(false);
  const picks = new Map(); // joueur -> carte qu'il propose
  let stage = 'teams'; // teams → clue ⇄ guess (→ pause) … → end
  let turn = first;
  let turnNo = 0;
  let clue = null;
  let left = 0;
  let made = 0;
  let deadline = 0;
  let winner = null;
  let note = '';
  let lastShown = -1;

  const remaining = (s) => types.filter((t, i) => t === `c${s}` && !shown[i]).length;
  const isCoach = (id) => coach[side.get(id)]?.id === id;

  const campHtml = (s) => `
    <div class="dm-camp" data-side="${s}" style="--c:${CAMPS[s].hex}">
      <h3>${CAMPS[s].name}</h3>
      <p class="dm-left"><b id="dmLeft${s}">0</b> à trouver</p>
      <div class="dm-members">${camps[s].map((p) => `<span class="dm-m ${coach[s].id === p.id ? 'coach' : ''}">${avatar(p)}<i>${coach[s].id === p.id ? '💡 ' : ''}${F.esc(p.name)}</i></span>`).join('')}</div>
    </div>`;

  ctx.el.innerHTML = `
    <div class="dm">
      <div class="dm-top">
        ${campHtml(0)}
        <div class="dm-mid"><p class="dm-clue" id="dmClue"></p><p class="dm-clock" id="dmClock"></p></div>
        ${campHtml(1)}
      </div>
      ${gridHtml(words)}
      <p class="dm-msg" id="dmMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    const root = q('.dm');
    root.dataset.stage = stage;
    [0, 1].forEach((s) => {
      q(`#dmLeft${s}`).textContent = remaining(s);
      q(`.dm-camp[data-side="${s}"]`).classList.toggle('active', stage === 'end' ? winner === s : turn === s && ['clue', 'guess'].includes(stage));
    });
    const c = CAMPS[turn];
    q('#dmClue').innerHTML = stage === 'guess' && clue
      ? `<span class="dm-clue-word" style="--c:${c.hex}">${F.esc(clue.w)}</span><span class="dm-clue-n">${clue.n}</span>`
      : stage === 'clue' ? `<span class="dm-wait" style="--c:${c.hex}">💡 ${F.esc(coach[turn].name)} cherche un indice…</span>` : '';
    ctx.el.querySelectorAll('.dm-card').forEach((el) => {
      const i = Number(el.dataset.i);
      el.dataset.s = shown[i] ? types[i] : '';
      el.dataset.k = stage === 'end' && !shown[i] ? types[i] : ''; // fin de partie : on dévoile la carte secrète
      el.classList.toggle('just', i === lastShown);
      const who = [...picks].filter(([, ci]) => ci === i).map(([pid]) => byId.get(pid));
      el.classList.toggle('picked', who.length > 0);
      el.querySelector('.dm-picks').innerHTML = who.map((p) => avatar(p, 'small')).join('');
    });
    q('#dmMsg').textContent = note;
  }

  function startClue() {
    stage = 'clue';
    turnNo += 1;
    clue = null;
    left = 0;
    made = 0;
    lastShown = -1;
    picks.clear();
    deadline = Date.now() + CLUE_TIME * 1000;
    note = `Au ${CAMPS[turn].name} de jouer : ${coach[turn].name} donne un mot-indice et un nombre.`;
    ctx.setActions([{ id: 'next', label: '⏭ Passer le tour' }]);
    paint();
    ctx.sync();
  }

  /** Le tour passe à l'autre camp, après une courte pause pour lire ce qui s'est passé. */
  function pass(text) {
    if (stage === 'end' || stage === 'pause') return;
    stage = 'pause';
    picks.clear();
    turn = 1 - turn;
    note = text;
    paint();
    ctx.sync();
    ctx.after(2800, () => { if (stage === 'pause') startClue(); });
  }

  function reveal(i) {
    shown[i] = true;
    lastShown = i;
    made += 1;
    picks.clear();
    const t = types[i];
    const w = words[i].toUpperCase();
    if (t === 'x') {
      ctx.sfx.sadTrombone();
      end(1 - turn, `💣 ${w} était le mot piégé !`);
    } else if (t === `c${turn}`) {
      left -= 1;
      ctx.sfx.correct();
      if (remaining(turn) === 0) end(turn, `Le ${CAMPS[turn].name} a trouvé tous ses mots !`);
      else if (left < 0) pass(`✅ ${w} ! Mot bonus trouvé, le tour passe.`);
      else {
        // Le nombre annoncé est atteint : l'équipe a encore droit à un mot bonus, si elle veut le tenter.
        note = left > 0 ? `✅ ${w} ! Encore ${left} mot${left > 1 ? 's' : ''} à trouver avec cet indice.`
          : `✅ ${w} ! Indice bouclé : tentez un mot bonus… ou arrêtez-vous ✋.`;
        paint();
        ctx.sync();
      }
    } else if (t === 'n') {
      ctx.sfx.pop();
      pass(`😶 ${w} est un mot neutre : le tour passe.`);
    } else {
      ctx.sfx.wrong();
      if (remaining(1 - turn) === 0) end(1 - turn, `${w} était le dernier mot du ${CAMPS[1 - turn].name}, offert par l'adversaire !`);
      else pass(`😬 ${w} appartient au ${CAMPS[1 - turn].name} ! Le tour passe.`);
    }
  }

  function end(w, text) {
    stage = 'end';
    winner = w;
    picks.clear();
    note = `${text} 🏆 Victoire du ${CAMPS[w].name} !`;
    ctx.setActions([]);
    ctx.confetti({ count: 180, colors: [CAMPS[w].hex, '#ffffff', '#ffd23f'] });
    paint();
    ctx.sync();
    ctx.after(7000, () => ctx.finish({
      headline: `Le ${CAMPS[w].name} gagne à demi-mot ! ${text}`,
      rows: players.map((p) => ({
        id: p.id,
        stars: side.get(p.id) === w ? 2 : 0,
        note: `${CAMPS[side.get(p.id)].name} · ${isCoach(p.id) ? 'a donné les indices 💡' : 'a deviné'}`,
      })),
    }));
  }

  function tick() {
    const el = q('#dmClock');
    if (!['clue', 'guess'].includes(stage)) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 10);
    if (s <= 0) { ctx.sfx.wrong(); pass('⏱ Temps écoulé ! Le tour passe.'); }
  }

  return {
    start() {
      note = `Les camps sont formés ! ${coach[0].name} et ${coach[1].name} donnent les indices 💡 : ils découvrent leurs mots en secret sur leur téléphone…`;
      paint();
      ctx.sync();
      ctx.every(250, tick);
      ctx.after(6000, () => { if (stage === 'teams') startClue(); });
    },
    action(id) { if (id === 'next' && ['clue', 'guess'].includes(stage)) pass('⏭ Tour passé.'); },
    onMsg(id, m) {
      if (!side.has(id)) return;
      const s = side.get(id);
      if (m.k === 'clue') {
        if (stage !== 'clue' || s !== turn || !isCoach(id)) return;
        const w = String(m.w || '').trim().slice(0, 24);
        const n = clamp(Math.round(Number(m.n) || 1), 1, Math.min(MAX_N, remaining(turn)));
        const err = clueError(w, words, (i) => !shown[i]);
        if (err) { ctx.send(id, { k: 'cr', err }); return; }
        clue = { w: w.toUpperCase(), n };
        stage = 'guess';
        left = n;
        made = 0;
        deadline = Date.now() + GUESS_TIME * 1000;
        note = `Le ${CAMPS[turn].name} cherche ${n} mot${n > 1 ? 's' : ''} (plus 1 bonus) : touchez une carte pour la proposer, puis encore une fois pour valider.`;
        ctx.sfx.buzz();
        ctx.speak(`Indice : ${w}, ${n}`);
        paint();
        ctx.sync();
      } else if (m.k === 'pick') {
        if (stage !== 'guess' || s !== turn || isCoach(id)) return;
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < SIZE) || shown[i]) return;
        if (picks.get(id) === i) reveal(i);
        else {
          picks.set(id, i);
          ctx.sfx.pop();
          paint();
          ctx.sync();
        }
      } else if (m.k === 'stop') {
        if (stage !== 'guess' || s !== turn || isCoach(id) || made < 1) return;
        pass(`✋ Le ${CAMPS[turn].name} s'arrête là.`);
      }
    },
    stateFor(id) {
      const s = side.get(id);
      const mine = isCoach(id);
      return {
        mode: 'camps',
        stage,
        turnNo,
        side: s,
        camp: CAMPS[s].name,
        hex: CAMPS[s].hex,
        coach: mine,
        coachName: coach[s].name,
        turn,
        myTurn: turn === s,
        turnCamp: CAMPS[turn].name,
        cards: words.map((w, i) => ({ w, s: shown[i] || stage === 'end' ? types[i] : null })),
        key: mine ? types : null, // la carte secrète ne part que chez ceux qui donnent les indices
        clue,
        left,
        made,
        max: Math.min(MAX_N, remaining(s)),
        picks: [...picks].map(([pid, i]) => ({ i, e: byId.get(pid).emoji, me: pid === id })),
        ms: Math.max(0, deadline - Date.now()),
        won: winner === null ? null : winner === s,
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Mode coopératif (2 ou 3 joueurs) : un joueur donne les indices, les autres devinent */
/* ------------------------------------------------------------------ */

function createCoopHost(ctx) {
  const players = F.shuffle(ctx.players);
  const byId = new Map(players.map((p) => [p.id, p]));
  // Qui donne les indices : un volontaire (case à cocher) s'il y en a, sinon on alterne d'une partie à l'autre.
  const vol = players.filter((p) => ctx.volunteers?.has(p.id));
  const base = vol.length ? vol : players;
  const pool = base.length > 1 ? base.filter((p) => p.id !== lastCoachId) : base;
  const coach = F.pick(pool.length ? pool : base);
  lastCoachId = coach.id;
  const guessers = players.filter((p) => p.id !== coach.id);
  const words = F.shuffle([...new Set(GRID_WORDS)]).slice(0, SIZE);
  // La carte secrète : les mots à faire deviner ('t'), les mots piégés ('x'), et les neutres ('n').
  const types = F.shuffle([...Array(COOP_TARGETS).fill('t'), ...Array(COOP_TRAPS).fill('x'), ...Array(SIZE - COOP_TARGETS - COOP_TRAPS).fill('n')]);
  const shown = Array(SIZE).fill(null); // null | 'f' trouvé | 'n' neutre | 'x' piège touché
  const picks = new Map(); // joueur -> carte qu'il propose
  let stage = 'teams'; // teams → clue ⇄ guess (→ pause) … → end
  let turnNo = 0;
  let points = COOP_POINTS;
  let clue = null;
  let left = 0;
  let made = 0;
  let deadline = 0;
  let outcome = null; // win | lose
  let note = '';
  let lastShown = -1;

  const found = () => shown.filter((x) => x === 'f').length;
  const remaining = () => COOP_TARGETS - found();
  const plural = (k) => (k > 1 ? 's' : '');
  const guessNames = guessers.map((p) => p.name).join(' et ');

  ctx.el.innerHTML = `
    <div class="dm coop">
      <div class="dm-top">
        <div class="dm-camp active" style="--c:${GREEN}">
          <h3>🤝 Ensemble</h3>
          <p class="dm-left"><b id="coopFound">0</b> / ${COOP_TARGETS} trouvés</p>
          <div class="dm-members">${players.map((p) => `<span class="dm-m ${p.id === coach.id ? 'coach' : ''}">${avatar(p)}<i>${p.id === coach.id ? '💡 ' : ''}${F.esc(p.name)}</i></span>`).join('')}</div>
        </div>
        <div class="dm-mid"><p class="dm-clue" id="dmClue"></p><p class="dm-clock" id="dmClock"></p></div>
        <div class="dm-camp active" style="--c:#ffd23f">
          <h3>🎯 Score</h3>
          <p class="dm-left"><b id="coopPoints">${COOP_POINTS}</b> <span id="coopUnit">points</span></p>
          <div class="coop-sub" id="coopSub"></div>
        </div>
      </div>
      ${gridHtml(words)}
      <p class="dm-msg" id="dmMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    q('.dm').dataset.stage = stage;
    q('#coopFound').textContent = found();
    q('#coopPoints').textContent = points;
    q('#coopUnit').textContent = `point${plural(points)}`;
    q('#coopSub').textContent = `−1 point par indice${coopBest ? ` · record : ${coopBest}` : ''}`;
    q('#dmClue').innerHTML = stage === 'guess' && clue
      ? `<span class="dm-clue-word" style="--c:${coach.color}">${F.esc(clue.w)}</span><span class="dm-clue-n">${clue.n}</span>`
      : stage === 'clue' ? `<span class="dm-wait" style="--c:${coach.color}">💡 ${F.esc(coach.name)} cherche un indice…</span>` : '';
    ctx.el.querySelectorAll('.dm-card').forEach((el) => {
      const i = Number(el.dataset.i);
      el.dataset.s = shown[i] || '';
      el.dataset.k = stage === 'end' && !shown[i] ? types[i] : ''; // fin de partie : on dévoile la carte secrète
      el.classList.toggle('just', i === lastShown);
      const by = [...picks].filter(([, ci]) => ci === i).map(([pid]) => byId.get(pid));
      el.classList.toggle('picked', by.length > 0);
      el.querySelector('.dm-picks').innerHTML = by.map((p) => avatar(p, 'small')).join('');
    });
    q('#dmMsg').textContent = note;
  }

  function startClue() {
    stage = 'clue';
    turnNo += 1;
    clue = null;
    left = 0;
    made = 0;
    lastShown = -1;
    picks.clear();
    deadline = Date.now() + COOP_CLUE_TIME * 1000;
    note = `${coach.name} donne un mot-indice et un nombre. Chaque indice coûte 1 point.`;
    ctx.setActions([]);
    paint();
    ctx.sync();
  }

  /** Il faut 1 point pour payer le prochain indice, et il doit en rester au moins 1 à la fin : sinon, c'est perdu. */
  function broke() {
    if (points > 1) return false;
    points = 0;
    end('out');
    return true;
  }

  /** L'indice en cours est terminé : on passe au suivant, s'il reste de quoi le payer. */
  function endClue(text) {
    if (stage === 'end' || stage === 'pause') return;
    picks.clear();
    if (broke()) return;
    stage = 'pause';
    note = text;
    ctx.setActions([]);
    paint();
    ctx.sync();
    ctx.after(2600, () => { if (stage === 'pause') startClue(); });
  }

  function reveal(i) {
    const t = types[i];
    const w = words[i].toUpperCase();
    made += 1;
    picks.clear();
    lastShown = i;
    if (t === 't') {
      shown[i] = 'f';
      left -= 1;
      ctx.sfx.correct();
      if (remaining() === 0) { end('win'); return; }
      note = left > 0 ? `✅ ${w} ! Encore ${left} mot${plural(left)} visé${plural(left)} par cet indice.`
        : `✅ ${w} ! Indice bouclé : arrêtez-vous ✋… ou tentez un mot de plus.`;
      paint();
      ctx.sync();
    } else if (t === 'x') {
      shown[i] = 'x';
      ctx.sfx.sadTrombone();
      end('trap', w);
    } else {
      shown[i] = 'n';
      ctx.sfx.pop();
      endClue(`😶 ${w} est un mot neutre : l'indice s'arrête là.`);
    }
  }

  function end(kind, w) {
    stage = 'end';
    outcome = kind === 'win' ? 'win' : 'lose';
    picks.clear();
    const used = COOP_POINTS - points;
    if (kind !== 'win') points = 0; // perdu : le score retombe à zéro
    const score = points;
    const stars = coopStars(score);
    const record = score > coopBest;
    if (record) coopBest = score;
    const missing = remaining();
    note = kind === 'win' ? `🏆 Tout est trouvé en ${used} indice${plural(used)} : ${score} point${plural(score)} !${record ? ' 🏅 Nouveau record !' : ''}`
      : kind === 'trap' ? `💣 ${w} était un mot piégé… C'est perdu !`
        : `😵 Plus assez de points pour un nouvel indice ! Il manquait ${missing} mot${plural(missing)}.`;
    ctx.setActions([]);
    if (kind === 'win') ctx.confetti({ count: 200 });
    paint();
    ctx.sync();
    ctx.after(7000, () => ctx.finish({
      headline: kind === 'win' ? `Mission réussie à demi-mot ! ${note}` : `Raté pour cette fois… ${note}`,
      rows: players.map((p) => ({
        id: p.id,
        stars,
        note: `${p.id === coach.id ? 'a donné les indices 💡' : 'a deviné'} · ${score} point${plural(score)}`,
      })),
    }));
  }

  function tick() {
    const el = q('#dmClock');
    if (!['clue', 'guess'].includes(stage)) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 10);
    if (s > 0) return;
    ctx.sfx.wrong();
    if (stage === 'guess') { endClue('⏱ Temps écoulé ! L\'indice s\'arrête là.'); return; }
    // Trop de réflexion pour trouver l'indice : cela coûte un point, comme un indice.
    points -= 1;
    if (broke()) return;
    ctx.toast('⏱ Trop long ! 1 point de perdu.');
    startClue();
  }

  return {
    start() {
      note = `${coach.name} donne les indices 💡 et découvre la carte secrète sur son téléphone. ${guessNames} ${guessers.length > 1 ? 'devinent' : 'devine'} !`;
      paint();
      ctx.sync();
      ctx.every(250, tick);
      ctx.after(6000, () => { if (stage === 'teams') startClue(); });
    },
    action(id) { if (id === 'next' && stage === 'guess') endClue('⏭ Indice terminé.'); },
    onMsg(id, m) {
      if (!byId.has(id)) return;
      const mine = id === coach.id;
      if (m.k === 'clue') {
        if (stage !== 'clue' || !mine) return;
        const w = String(m.w || '').trim().slice(0, 24);
        const k = clamp(Math.round(Number(m.n) || 1), 1, Math.min(MAX_N, remaining()));
        const err = clueError(w, words, (i) => !shown[i]);
        if (err) { ctx.send(id, { k: 'cr', err }); return; }
        clue = { w: w.toUpperCase(), n: k };
        points -= 1; // chaque indice coûte un point
        stage = 'guess';
        left = k;
        made = 0;
        deadline = Date.now() + GUESS_TIME * 1000;
        note = `${k} mot${plural(k)} à trouver : touchez une carte pour la proposer, puis encore une fois pour valider.`;
        ctx.setActions([{ id: 'next', label: '⏭ Finir cet indice' }]);
        ctx.sfx.buzz();
        ctx.speak(`Indice : ${w}, ${k}`);
        paint();
        ctx.sync();
      } else if (m.k === 'pick') {
        if (stage !== 'guess' || mine) return;
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < SIZE) || shown[i]) return;
        if (picks.get(id) === i) reveal(i);
        else {
          picks.set(id, i);
          ctx.sfx.pop();
          paint();
          ctx.sync();
        }
      } else if (m.k === 'stop') {
        if (stage !== 'guess' || mine || made < 1) return;
        endClue('✋ On s\'arrête là pour cet indice.');
      }
    },
    stateFor(id) {
      const mine = id === coach.id;
      return {
        mode: 'coop',
        stage,
        turnNo,
        side: 0,
        camp: '🤝 Ensemble',
        hex: GREEN,
        coach: mine,
        coachName: coach.name,
        myTurn: true,
        turnCamp: '',
        cards: words.map((w, i) => ({ w, s: shown[i] })),
        key: mine || stage === 'end' ? types : null, // la carte secrète ne part que chez celui qui donne les indices
        clue,
        left,
        made,
        max: Math.min(MAX_N, remaining()),
        picks: [...picks].map(([pid, i]) => ({ i, e: byId.get(pid).emoji, me: pid === id })),
        ms: Math.max(0, deadline - Date.now()),
        won: outcome === null ? null : outcome === 'win',
        points,
        found: found(),
        total: COOP_TARGETS,
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/* La manette (les deux modes)                                          */
/* ------------------------------------------------------------------ */

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="dmpad">
      <p class="dmp-camp"><span id="dmpCamp"></span><span id="dmpClock"></span></p>
      <p class="dmp-info" id="dmpInfo"></p>
      <div class="dmp-grid" id="dmpGrid"></div>
      <p class="dmp-legend" id="dmpLegend" hidden><i class="dmp-dot"></i> à faire deviner · 💣 à faire éviter</p>
      <form class="dmp-form" id="dmpForm" autocomplete="off" hidden>
        <input id="dmpInput" maxlength="24" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ton indice (un seul mot)" aria-label="Ton indice">
        <div class="dmp-nums"><span>Mots visés :</span><span id="dmpNums"></span></div>
        <button class="btn pink" type="submit">📣 Envoyer l'indice</button>
        <p class="dmp-err" id="dmpErr" role="alert"></p>
      </form>
      <button class="btn ghost" id="dmpStop" type="button" hidden>✋ On s'arrête là</button>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let built = false;
  let num = 2;
  let formTurn = -1;
  let deadline = 0;

  const timer = setInterval(() => {
    q('#dmpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  const drawNums = () => {
    const max = g ? Math.max(1, g.max) : MAX_N;
    if (num > max) num = max;
    q('#dmpNums').innerHTML = Array.from({ length: max }, (_, i) => `<button type="button" class="dmp-num ${num === i + 1 ? 'on' : ''}" data-n="${i + 1}">${i + 1}</button>`).join('');
  };

  q('#dmpGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b || b.disabled) return;
    ctx.send({ k: 'pick', i: Number(b.dataset.i) });
    ctx.vibrate(15);
  });
  q('#dmpNums').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    num = Number(b.dataset.n);
    drawNums();
  });
  q('#dmpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    q('#dmpErr').textContent = '';
    ctx.send({ k: 'clue', w: q('#dmpInput').value.trim(), n: num });
  });
  q('#dmpStop').addEventListener('click', () => ctx.send({ k: 'stop' }));

  function infoCamps(st, clue) {
    if (st.stage === 'teams') return st.coach ? 'Voici la carte secrète : fais deviner les mots de ta couleur, et surtout pas le 💣 !' : `${st.coachName} découvre vos mots en secret…`;
    if (st.stage === 'pause') return 'Le tour passe…';
    if (st.stage === 'end') return st.won ? '🏆 Victoire de ton camp !' : '😵 Perdu… la revanche ?';
    if (st.stage === 'clue') {
      if (!st.myTurn) return `Le ${st.turnCamp} cherche un indice…`;
      return st.coach ? 'À toi ! Écris UN mot-indice et choisis combien de mots il vise.' : `💡 ${st.coachName} cherche un indice…`;
    }
    if (!st.myTurn) return `Le ${st.turnCamp} devine avec ${clue}…`;
    if (st.coach) return `Ton équipe cherche avec ${clue}. Chut, pas un geste ! 🤐`;
    return st.left > 0 ? `Indice ${clue} : touche un mot pour le proposer, puis encore pour valider. Reste ${st.left}.`
      : `Indice ${clue} bouclé ! Tente un mot bonus… ou arrête-toi ✋.`;
  }

  function infoCoop(st, clue) {
    if (st.stage === 'teams') return st.coach ? 'Tu donnes les indices 💡 ! Fais deviner les mots verts, et surtout pas les 💣.' : `${st.coachName} découvre la carte secrète… C'est toi qui devines !`;
    if (st.stage === 'pause') return 'Indice suivant…';
    if (st.stage === 'end') return st.won ? `🏆 Gagné : ${st.points} point${st.points > 1 ? 's' : ''} !` : '😵 Perdu… on retente ?';
    if (st.stage === 'clue') return st.coach ? 'À toi ! Écris UN mot-indice et le nombre de mots visés. Chaque indice coûte 1 point.' : `💡 ${st.coachName} cherche un indice…`;
    if (st.coach) return `On cherche avec ${clue}. Chut, pas un geste ! 🤐`;
    return st.left > 0 ? `Indice ${clue} : touche un mot pour le proposer, puis encore pour valider. Reste ${st.left}.`
      : `Indice ${clue} bouclé ! Arrête-toi ✋… ou tente un mot de plus.`;
  }

  return {
    msg(m) {
      if (m.k === 'cr') { q('#dmpErr').textContent = m.err; ctx.vibrate([40, 30, 40]); }
    },
    update(st) {
      g = st;
      const coop = st.mode === 'coop';
      const box = q('.dmpad');
      box.style.setProperty('--camp', st.hex);
      box.dataset.mode = st.mode;
      box.dataset.side = String(st.side);
      box.dataset.role = st.coach ? 'coach' : 'guess';
      box.dataset.stage = st.stage;
      deadline = ['clue', 'guess'].includes(st.stage) ? performance.now() + st.ms : 0;
      q('#dmpCamp').textContent = coop
        ? `🤝 ${st.found}/${st.total} trouvés · 🎯 ${st.points} point${st.points > 1 ? 's' : ''}`
        : `${st.camp} · ${st.coach ? 'tu donnes les indices 💡' : `${st.coachName} donne les indices`}`;
      q('#dmpLegend').hidden = !coop || !st.coach || st.stage === 'end';

      if (!built) {
        built = true;
        q('#dmpGrid').innerHTML = st.cards.map((c, i) => `<button type="button" class="dmp-card" data-i="${i}"><span>${E(c.w)}</span><i></i></button>`).join('');
      }
      const canPick = !st.coach && st.myTurn && st.stage === 'guess';
      box.dataset.pick = canPick ? '1' : '0';
      q('#dmpGrid').querySelectorAll('.dmp-card').forEach((b, i) => {
        const c = st.cards[i];
        const ps = st.picks.filter((p) => p.i === i);
        const known = !c.s && st.key ? st.key[i] : null; // ce que ma carte secrète dit de ce mot
        b.dataset.s = c.s || '';
        b.dataset.k = known || '';
        b.classList.toggle('mine', ps.some((p) => p.me));
        b.querySelector('i').textContent = ps.filter((p) => !p.me).map((p) => p.e).join('');
        b.disabled = !canPick || !!c.s;
      });

      const clue = st.clue ? `« ${st.clue.w} · ${st.clue.n} »` : '';
      q('#dmpInfo').textContent = coop ? infoCoop(st, clue) : infoCamps(st, clue);

      const showForm = st.coach && st.myTurn && st.stage === 'clue';
      q('#dmpForm').hidden = !showForm;
      if (showForm && formTurn !== st.turnNo) {
        formTurn = st.turnNo;
        num = Math.min(2, Math.max(1, st.max));
        q('#dmpInput').value = '';
        q('#dmpErr').textContent = '';
      }
      if (showForm) drawNums();
      q('#dmpStop').hidden = !canPick;
      q('#dmpStop').disabled = st.made < 1;
    },
    destroy() { clearInterval(timer); },
  };
}
