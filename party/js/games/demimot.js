// À demi-mot : deux camps. Dans chaque camp, un souffleur donne un mot-indice pour faire trouver plusieurs mots de la grille.
import * as F from '../fun.js';
import { avatar, clamp, normText } from './kit.js';
import { GRID_WORDS } from './words.js';

export const meta = {
  id: 'demimot',
  name: 'À demi-mot',
  emoji: '🤫',
  color: '#4d7cff',
  min: 4,
  tagline: 'Un indice, plusieurs mots à trouver. Gare au mot piégé !',
  rules: [
    'Deux camps. Dans chaque camp, un souffleur voit en secret quels mots de la grille sont ceux de son équipe.',
    'À son tour, le souffleur donne UN mot-indice et un nombre : combien de mots il vise.',
    'Son équipe touche les mots sur ses téléphones. Un mot neutre ou adverse, et le tour passe.',
    'Le premier camp qui trouve tous ses mots gagne 2 ⭐ par joueur. Mais touchez le mot piégé 💣 et c\'est perdu !',
  ],
};

const CAMPS = [
  { name: 'Camp Rose', hex: '#ff4fa3' },
  { name: 'Camp Cyan', hex: '#22d3ee' },
];
const SIZE = 20; // 5 colonnes × 4 lignes
const CLUE_TIME = 90; // secondes pour trouver un indice
const GUESS_TIME = 100; // secondes pour deviner
const MAX_N = 4; // nombre maximal de mots visés par un indice

export function createHost(ctx) {
  const players = F.shuffle(ctx.players);
  const byId = new Map(players.map((p) => [p.id, p]));
  const camps = [[], []];
  players.forEach((p, i) => camps[i % 2].push(p));
  const side = new Map();
  camps.forEach((c, s) => c.forEach((p) => side.set(p.id, s)));
  const coach = [F.pick(camps[0]), F.pick(camps[1])]; // les souffleurs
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
      <div class="dm-grid" id="dmGrid">${words.map((w, i) => `<div class="dm-card" data-i="${i}"><span class="dm-w">${F.esc(w)}</span><span class="dm-picks"></span></div>`).join('')}</div>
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
        const norm = normText(w);
        const err = w.length < 2 ? 'Écris d\'abord ton indice.'
          : /\s/.test(w) ? 'Un seul mot, sans espace !'
            : words.some((x, i) => !shown[i] && normText(x) === norm) ? 'Ce mot est sur la grille : interdit !' : '';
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

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="dmpad">
      <p class="dmp-camp"><span id="dmpCamp"></span><span id="dmpClock"></span></p>
      <p class="dmp-info" id="dmpInfo"></p>
      <div class="dmp-grid" id="dmpGrid"></div>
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

  return {
    msg(m) {
      if (m.k === 'cr') { q('#dmpErr').textContent = m.err; ctx.vibrate([40, 30, 40]); }
    },
    update(st) {
      g = st;
      const box = q('.dmpad');
      box.style.setProperty('--camp', st.hex);
      box.dataset.side = String(st.side);
      box.dataset.role = st.coach ? 'coach' : 'guess';
      deadline = ['clue', 'guess'].includes(st.stage) ? performance.now() + st.ms : 0;
      q('#dmpCamp').textContent = `${st.camp} · ${st.coach ? 'tu souffles les indices 🤫' : `${st.coachName} souffle les indices`}`;

      if (!built) {
        built = true;
        q('#dmpGrid').innerHTML = st.cards.map((c, i) => `<button type="button" class="dmp-card" data-i="${i}"><span>${E(c.w)}</span><i></i></button>`).join('');
      }
      const canPick = !st.coach && st.myTurn && st.stage === 'guess';
      box.dataset.pick = canPick ? '1' : '0';
      q('#dmpGrid').querySelectorAll('.dmp-card').forEach((b, i) => {
        const c = st.cards[i];
        const ps = st.picks.filter((p) => p.i === i);
        b.dataset.s = c.s || '';
        b.dataset.k = !c.s && st.key ? st.key[i] : '';
        b.classList.toggle('mine', ps.some((p) => p.me));
        b.querySelector('i').textContent = ps.filter((p) => !p.me).map((p) => p.e).join('');
        b.disabled = !canPick || !!c.s;
      });

      const clue = st.clue ? `« ${st.clue.w} · ${st.clue.n} »` : '';
      q('#dmpInfo').textContent = st.stage === 'teams' ? (st.coach ? 'Voici la carte secrète : fais deviner les mots de ta couleur, et surtout pas le 💣 !' : `${st.coachName} découvre vos mots en secret…`)
        : st.stage === 'pause' ? 'Le tour passe…'
          : st.stage === 'end' ? (st.won ? '🏆 Victoire de ton camp !' : '😵 Perdu… la revanche ?')
            : st.stage === 'clue' ? (st.myTurn ? (st.coach ? 'À toi ! Écris UN mot-indice et choisis combien de mots il vise.' : `🤫 ${st.coachName} cherche un indice…`) : `Le ${st.turnCamp} cherche un indice…`)
              : st.myTurn ? (st.coach ? `Ton équipe cherche avec ${clue}. Chut, pas un geste ! 🤐` : `Indice ${clue} : touche un mot pour le proposer, puis encore pour valider. Reste ${st.left}.`)
                : `Le ${st.turnCamp} devine avec ${clue}…`;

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
