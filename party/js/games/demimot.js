// À demi-mot : on fait deviner plusieurs mots de la grille avec un seul mot-indice.
//  - À 4 joueurs et plus : deux camps s'affrontent, avec un souffleur par camp.
//  - À 2 ou 3 joueurs : mode duo, tout le monde joue ensemble et souffle à tour de rôle.
import * as F from '../fun.js';
import { avatar, clamp, normText } from './kit.js';
import { GRID_WORDS } from './words.js';

const SIZE = 20; // 5 colonnes × 4 lignes
const CLUE_TIME = 90; // secondes pour trouver un indice
const GUESS_TIME = 100; // secondes pour deviner
const MAX_N = 4; // nombre maximal de mots visés par un indice
const CLASSIC_MIN = 4; // en dessous, on passe en mode duo
const DUO_TURNS = 9; // nombre d'indices autorisés en mode duo
const DUO_TRAPS = 2; // mots piégés sur la carte de chaque joueur
const GREEN = '#3ddc97';

const CAMPS = [
  { name: 'Camp Rose', hex: '#ff4fa3' },
  { name: 'Camp Cyan', hex: '#22d3ee' },
];

const DUO_RULES = [
  'Mode duo : vous jouez ENSEMBLE. Chacun voit sur son téléphone les mots qu\'il doit faire deviner aux autres… et les pièges 💣 à leur faire éviter.',
  'À tour de rôle, un joueur donne UN mot-indice et un nombre. Les autres touchent les mots sur leur téléphone.',
  'Un mot neutre, et le tour s\'arrête. Un mot piégé 💣, et c\'est perdu pour tout le monde !',
  `Trouvez les 12 mots en ${DUO_TURNS} indices pour gagner 2 ⭐ chacun (3 ⭐ s'il vous reste au moins 2 indices).`,
];

export const meta = {
  id: 'demimot',
  name: 'À demi-mot',
  emoji: '🤫',
  color: '#4d7cff',
  min: 2,
  tagline: 'Un indice, plusieurs mots à trouver. Gare au mot piégé !',
  rules: [
    'Deux camps. Dans chaque camp, un souffleur voit en secret quels mots de la grille sont ceux de son équipe.',
    'À son tour, le souffleur donne UN mot-indice et un nombre : combien de mots il vise.',
    'Son équipe touche les mots sur ses téléphones. Un mot neutre ou adverse, et le tour passe.',
    'Le premier camp qui trouve tous ses mots gagne 2 ⭐ par joueur. Mais touchez le mot piégé 💣 et c\'est perdu !',
  ],
  /** Case à cocher proposée avant la partie à deux camps : qui veut souffler les indices ? */
  optIn: {
    min: CLASSIC_MIN,
    label: '🤫 Je veux souffler les indices',
    title: '🤫 Qui souffle les indices ?',
    hint: 'Cochez la case sur votre téléphone, ou cliquez sur un nom ici. Il y a un souffleur par camp : sans volontaire, c\'est le tirage au sort.',
  },
  /** Les règles affichées dépendent du nombre de joueurs connectés. */
  variant(n) {
    return n < CLASSIC_MIN
      ? { tagline: 'Mode duo : à 2 ou 3, on joue ensemble contre le compte à rebours !', rules: DUO_RULES }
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
  return ctx.players.length < CLASSIC_MIN ? createDuoHost(ctx) : createCampsHost(ctx);
}

/* ------------------------------------------------------------------ */
/* Deux camps (4 joueurs et plus)                                       */
/* ------------------------------------------------------------------ */

function createCampsHost(ctx) {
  const players = F.shuffle(ctx.players);
  const byId = new Map(players.map((p) => [p.id, p]));
  // Les volontaires (case « Je veux souffler ») passent en tête : les deux premiers sont séparés et soufflent.
  // S'il en manque, on tire au sort dans le camp. S'ils sont plus de deux, le hasard en retient deux.
  const isVol = (p) => !!ctx.volunteers?.has(p.id);
  const vol = players.filter(isVol);
  const camps = [[], []];
  [...vol, ...players.filter((p) => !isVol(p))].forEach((p, i) => camps[i % 2].push(p));
  const coach = [vol[0] || F.pick(camps[0]), vol[1] || F.pick(camps[1])]; // les souffleurs
  if (Math.random() < 0.5) { camps.reverse(); coach.reverse(); } // pour que le premier volontaire ne soit pas toujours dans le même camp
  const side = new Map();
  camps.forEach((c, s) => c.forEach((p) => side.set(p.id, s)));
  const first = Math.random() < 0.5 ? 0 : 1;
  const words = F.shuffle([...new Set(GRID_WORDS)]).slice(0, SIZE);
  // La carte secrète : 7 mots pour le camp qui commence, 6 pour l'autre, 6 neutres ('n') et 1 piégé ('x').
  const types = F.shuffle([...Array(7).fill(`c${first}`), ...Array(6).fill(`c${1 - first}`), ...Array(6).fill('n'), 'x']);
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
      <div class="dm-members">${camps[s].map((p) => `<span class="dm-m ${coach[s].id === p.id ? 'coach' : ''}">${avatar(p)}<i>${coach[s].id === p.id ? '🤫 ' : ''}${F.esc(p.name)}</i></span>`).join('')}</div>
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
      : stage === 'clue' ? `<span class="dm-wait" style="--c:${c.hex}">🤫 ${F.esc(coach[turn].name)} cherche un indice…</span>` : '';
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
      else if (left <= 0) pass(`✅ ${w} ! Indice bouclé, le tour passe.`);
      else {
        note = `✅ ${w} ! Encore ${left} mot${left > 1 ? 's' : ''} à trouver avec cet indice.`;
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
        note: `${CAMPS[side.get(p.id)].name} · ${isCoach(p.id) ? 'a soufflé les indices 🤫' : 'a deviné'}`,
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
      note = 'Les camps sont formés ! Les souffleurs 🤫 découvrent leurs mots en secret sur leur téléphone…';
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
        note = `Le ${CAMPS[turn].name} cherche ${n} mot${n > 1 ? 's' : ''} : touchez une carte pour la proposer, puis encore une fois pour valider.`;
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
        key: mine ? types : null, // la carte secrète ne part que chez les souffleurs
        blocked: [],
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
/* Mode duo (2 ou 3 joueurs) : tout le monde joue ensemble              */
/* ------------------------------------------------------------------ */

function createDuoHost(ctx) {
  const players = F.shuffle(ctx.players);
  const n = players.length;
  const idx = new Map(players.map((p, i) => [p.id, i]));
  const PER = Math.floor(12 / n); // mots à faire deviner par joueur : 6 à deux, 4 à trois
  const TOTAL = PER * n;
  const words = F.shuffle([...new Set(GRID_WORDS)]).slice(0, SIZE);
  // Chaque carte a un seul rôle : mot que le joueur p doit faire deviner ('t'),
  // piège quand c'est p qui souffle ('x', visible seulement sur la carte de p), ou neutre ('n').
  const roles = F.shuffle([
    ...players.flatMap((_, p) => [
      ...Array.from({ length: PER }, () => ({ t: 't', p })),
      ...Array.from({ length: DUO_TRAPS }, () => ({ t: 'x', p })),
    ]),
    ...Array.from({ length: SIZE - n * (PER + DUO_TRAPS) }, () => ({ t: 'n', p: -1 })),
  ]);
  const shown = Array(SIZE).fill(null); // null | 'f' trouvé | 'n' neutre | 'x' piège touché
  const misses = players.map(() => new Set()); // à trois : cartes déjà tentées à tort avec ce souffleur
  const picks = new Map();
  let stage = 'teams'; // teams → clue ⇄ guess (→ pause) … → end
  let sp = 0; // le joueur qui souffle
  let turnNo = 0;
  let turnsLeft = DUO_TURNS;
  let clue = null;
  let left = 0;
  let made = 0;
  let deadline = 0;
  let outcome = null; // win | lose
  let note = '';
  let lastShown = -1;

  const remainingOf = (p) => roles.filter((r, i) => r.t === 't' && r.p === p && !shown[i]).length;
  const found = () => shown.filter((s) => s === 'f').length;
  const plural = (k) => (k > 1 ? 's' : '');

  ctx.el.innerHTML = `
    <div class="dm duo">
      <div class="dm-top">
        <div class="dm-camp active" style="--c:${GREEN}">
          <h3>🤝 Ensemble</h3>
          <p class="dm-left"><b id="duoFound">0</b> / ${TOTAL} trouvés</p>
          <div class="dm-members" id="duoMembers"></div>
        </div>
        <div class="dm-mid"><p class="dm-clue" id="dmClue"></p><p class="dm-clock" id="dmClock"></p></div>
        <div class="dm-camp active" style="--c:#ffd23f">
          <h3>⏳ Indices restants</h3>
          <p class="dm-left"><b id="duoTurns">${DUO_TURNS}</b></p>
          <div class="duo-tokens" id="duoTokens"></div>
        </div>
      </div>
      ${gridHtml(words)}
      <p class="dm-msg" id="dmMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    q('.dm').dataset.stage = stage;
    q('#duoFound').textContent = found();
    q('#duoTurns').textContent = turnsLeft;
    q('#duoTokens').textContent = '⏳'.repeat(turnsLeft) + '·'.repeat(DUO_TURNS - turnsLeft);
    const live = ['clue', 'guess'].includes(stage);
    q('#duoMembers').innerHTML = players.map((p, i) => `<span class="dm-m ${live && i === sp ? 'coach' : ''}">${avatar(p)}<i>${live && i === sp ? '🤫 ' : ''}${F.esc(p.name)} · ${remainingOf(i)}</i></span>`).join('');
    const who = players[sp];
    q('#dmClue').innerHTML = stage === 'guess' && clue
      ? `<span class="dm-clue-word" style="--c:${who.color}">${F.esc(clue.w)}</span><span class="dm-clue-n">${clue.n}</span>`
      : stage === 'clue' ? `<span class="dm-wait" style="--c:${who.color}">🤫 ${F.esc(who.name)} cherche un indice…</span>` : '';
    ctx.el.querySelectorAll('.dm-card').forEach((el) => {
      const i = Number(el.dataset.i);
      el.dataset.s = shown[i] || '';
      el.dataset.k = stage === 'end' && !shown[i] && roles[i].t !== 'n' ? roles[i].t : ''; // fin : on dévoile ce qui restait
      el.classList.toggle('just', i === lastShown);
      el.classList.toggle('missed', live && misses[sp].has(i));
      const by = [...picks].filter(([, ci]) => ci === i).map(([pid]) => players[idx.get(pid)]);
      el.classList.toggle('picked', by.length > 0);
      el.querySelector('.dm-picks').innerHTML = by.map((p) => avatar(p, 'small')).join('');
    });
    q('#dmMsg').textContent = note;
  }

  function startClue() {
    if (found() >= TOTAL) { end('win'); return; }
    if (turnsLeft <= 0) { end('out'); return; }
    for (let k = 0; k < n && remainingOf(sp) === 0; k++) sp = (sp + 1) % n; // on saute ceux qui ont tout fait deviner
    stage = 'clue';
    turnNo += 1;
    clue = null;
    left = 0;
    made = 0;
    lastShown = -1;
    picks.clear();
    deadline = Date.now() + CLUE_TIME * 1000;
    note = `${players[sp].name} souffle : un mot-indice et un nombre.`;
    ctx.setActions([{ id: 'next', label: '⏭ Passer le tour' }]);
    paint();
    ctx.sync();
  }

  /** Au joueur suivant de souffler. `burn` : le tour est perdu sans qu'un indice ait été donné. */
  function pass(text, burn = false) {
    if (stage === 'end' || stage === 'pause') return;
    if (burn) turnsLeft = Math.max(0, turnsLeft - 1);
    stage = 'pause';
    picks.clear();
    sp = (sp + 1) % n;
    note = text;
    paint();
    ctx.sync();
    ctx.after(2800, () => { if (stage === 'pause') startClue(); });
  }

  function reveal(i) {
    const r = roles[i];
    const w = words[i].toUpperCase();
    made += 1;
    picks.clear();
    lastShown = i;
    if (r.t === 't' && r.p === sp) {
      shown[i] = 'f';
      left -= 1;
      ctx.sfx.correct();
      if (found() >= TOTAL) end('win');
      else if (left <= 0) pass(`✅ ${w} ! Indice bouclé, on change de souffleur.`);
      else {
        note = `✅ ${w} ! Encore ${left} mot${plural(left)} à trouver avec cet indice.`;
        paint();
        ctx.sync();
      }
    } else if (r.t === 'x' && r.p === sp) {
      shown[i] = 'x';
      ctx.sfx.sadTrombone();
      end('trap', w);
    } else if (r.t === 'n') {
      shown[i] = 'n';
      ctx.sfx.pop();
      pass(`😶 ${w} est un mot neutre : le tour s'arrête.`);
    } else {
      // À trois : la carte est liée à un autre joueur. Elle reste en jeu, mais ce n'était pas le mot visé.
      misses[sp].add(i);
      lastShown = -1;
      ctx.sfx.wrong();
      pass(`🙅 ${w} n'était pas visé par ${players[sp].name}. Le mot reste en jeu.`);
    }
  }

  function end(kind, w) {
    stage = 'end';
    outcome = kind === 'win' ? 'win' : 'lose';
    picks.clear();
    const stars = kind === 'win' ? (turnsLeft >= 2 ? 3 : 2) : 0;
    const missing = TOTAL - found();
    note = kind === 'win' ? `🏆 Bravo ! Les ${TOTAL} mots sont trouvés${turnsLeft ? `, avec ${turnsLeft} indice${plural(turnsLeft)} d'avance` : ' au tout dernier indice'} !`
      : kind === 'trap' ? `💣 ${w} était un mot piégé… C'est perdu !`
        : `⏳ Plus d'indices ! Il manquait ${missing} mot${plural(missing)}.`;
    ctx.setActions([]);
    if (kind === 'win') ctx.confetti({ count: 200 });
    paint();
    ctx.sync();
    ctx.after(7000, () => ctx.finish({
      headline: kind === 'win' ? `Mission réussie à demi-mot ! ${note}` : `Raté pour cette fois… ${note}`,
      rows: players.map((p, i) => ({
        id: p.id,
        stars,
        note: `a fait deviner ${PER - remainingOf(i)} mot${plural(PER - remainingOf(i))} sur ${PER}`,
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
    if (stage === 'clue') pass('⏱ Temps écoulé : un indice de perdu.', true);
    else pass('⏱ Temps écoulé ! On change de souffleur.');
  }

  return {
    start() {
      note = 'Mode duo : vous jouez ensemble ! Regardez votre téléphone : vos mots à faire deviner et vos pièges 💣 y sont affichés.';
      paint();
      ctx.sync();
      ctx.every(250, tick);
      ctx.after(7000, () => { if (stage === 'teams') startClue(); });
    },
    action(id) {
      if (id !== 'next') return;
      if (stage === 'clue') pass('⏭ Tour passé : un indice de perdu.', true);
      else if (stage === 'guess') pass('⏭ Tour passé.');
    },
    onMsg(id, m) {
      if (!idx.has(id)) return;
      const me = idx.get(id);
      if (m.k === 'clue') {
        if (stage !== 'clue' || me !== sp) return;
        const w = String(m.w || '').trim().slice(0, 24);
        const k = clamp(Math.round(Number(m.n) || 1), 1, Math.min(MAX_N, remainingOf(sp)));
        const err = clueError(w, words, (i) => !shown[i]);
        if (err) { ctx.send(id, { k: 'cr', err }); return; }
        clue = { w: w.toUpperCase(), n: k };
        turnsLeft -= 1; // chaque indice donné en consomme un
        stage = 'guess';
        left = k;
        made = 0;
        deadline = Date.now() + GUESS_TIME * 1000;
        note = `${k} mot${plural(k)} à trouver : touchez une carte pour la proposer, puis encore une fois pour valider.`;
        ctx.sfx.buzz();
        ctx.speak(`Indice : ${w}, ${k}`);
        paint();
        ctx.sync();
      } else if (m.k === 'pick') {
        if (stage !== 'guess' || me === sp) return;
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < SIZE) || shown[i]) return;
        if (roles[i].p === me || misses[sp].has(i)) return; // ses propres cartes, ou un mot déjà tenté à tort
        if (picks.get(id) === i) reveal(i);
        else {
          picks.set(id, i);
          ctx.sfx.pop();
          paint();
          ctx.sync();
        }
      } else if (m.k === 'stop') {
        if (stage !== 'guess' || me === sp || made < 1) return;
        pass('✋ On s\'arrête là pour cet indice.');
      }
    },
    stateFor(id) {
      const me = idx.get(id);
      const over = stage === 'end';
      return {
        mode: 'duo',
        stage,
        turnNo,
        side: 0,
        camp: '🤝 Ensemble',
        hex: GREEN,
        coach: me === sp,
        coachName: players[sp].name,
        myTurn: true,
        turnCamp: '',
        cards: words.map((w, i) => ({ w, s: shown[i] })),
        // Chacun ne reçoit que sa propre carte secrète (tout est dévoilé à la fin).
        key: roles.map((r) => (r.t !== 'n' && (over || r.p === me) ? r.t : null)),
        blocked: [...misses[sp]],
        clue,
        left,
        made,
        max: Math.min(MAX_N, remainingOf(me)),
        picks: [...picks].map(([pid, i]) => ({ i, e: players[idx.get(pid)].emoji, me: pid === id })),
        ms: Math.max(0, deadline - Date.now()),
        won: outcome === null ? null : outcome === 'win',
        turnsLeft,
        found: found(),
        total: TOTAL,
        mine: remainingOf(me),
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
      <p class="dmp-legend" id="dmpLegend" hidden>■ tes mots à faire deviner · 💣 tes pièges à faire éviter</p>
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
      return st.coach ? 'À toi ! Écris UN mot-indice et choisis combien de mots il vise.' : `🤫 ${st.coachName} cherche un indice…`;
    }
    if (!st.myTurn) return `Le ${st.turnCamp} devine avec ${clue}…`;
    return st.coach ? `Ton équipe cherche avec ${clue}. Chut, pas un geste ! 🤐`
      : `Indice ${clue} : touche un mot pour le proposer, puis encore pour valider. Reste ${st.left}.`;
  }

  function infoDuo(st, clue) {
    if (st.stage === 'teams') return 'Vous jouez ensemble ! Tes mots colorés sont à faire deviner, tes 💣 sont à faire éviter.';
    if (st.stage === 'pause') return 'On change de souffleur…';
    if (st.stage === 'end') return st.won ? '🏆 Gagné, bravo l\'équipe !' : '😵 Perdu… on retente ?';
    if (st.stage === 'clue') return st.coach ? 'À toi de souffler ! Écris UN mot-indice et choisis combien de tes mots il vise.' : `🤫 ${st.coachName} cherche un indice… Prépare le tien en attendant !`;
    return st.coach ? `On cherche tes mots avec ${clue}. Chut, pas un geste ! 🤐`
      : `Indice ${clue} : touche un mot pour le proposer, puis encore pour valider. Reste ${st.left}.`;
  }

  return {
    msg(m) {
      if (m.k === 'cr') { q('#dmpErr').textContent = m.err; ctx.vibrate([40, 30, 40]); }
    },
    update(st) {
      g = st;
      const duo = st.mode === 'duo';
      const box = q('.dmpad');
      box.style.setProperty('--camp', st.hex);
      box.dataset.mode = st.mode;
      box.dataset.side = String(st.side);
      box.dataset.role = st.coach ? 'coach' : 'guess';
      box.dataset.stage = st.stage;
      deadline = ['clue', 'guess'].includes(st.stage) ? performance.now() + st.ms : 0;
      q('#dmpCamp').textContent = duo
        ? `🤝 Ensemble · ${st.found}/${st.total} · ⏳ ${st.turnsLeft} indice${st.turnsLeft > 1 ? 's' : ''}`
        : `${st.camp} · ${st.coach ? 'tu souffles les indices 🤫' : `${st.coachName} souffle les indices`}`;
      q('#dmpLegend').hidden = !duo || st.stage === 'end';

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
        const blocked = !c.s && st.blocked.includes(i);
        b.dataset.s = c.s || '';
        b.dataset.k = known || '';
        b.classList.toggle('mine', ps.some((p) => p.me));
        b.classList.toggle('blocked', blocked);
        b.querySelector('i').textContent = ps.filter((p) => !p.me).map((p) => p.e).join('');
        b.disabled = !canPick || !!c.s || blocked || (duo && !!known);
      });

      const clue = st.clue ? `« ${st.clue.w} · ${st.clue.n} »` : '';
      q('#dmpInfo').textContent = duo ? infoDuo(st, clue) : infoCamps(st, clue);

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
