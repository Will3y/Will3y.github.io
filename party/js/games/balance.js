// La balance : un joueur connaît le mot secret et répond à des dilemmes farfelus.
// Les autres éliminent, ensemble, les mots de la grille qui ne collent pas… sans éliminer le mot secret.
import * as F from '../fun.js';
import { avatar, pub } from './kit.js';
import { DILEMMAS, GRID_WORDS } from './words.js';

export const meta = {
  id: 'balance',
  name: 'La balance',
  emoji: '⚖️',
  color: '#8bd450',
  min: 2,
  tagline: 'Un mot secret, des dilemmes farfelus. Éliminez les bons mots !',
  rules: [
    'Vous jouez ensemble. Un joueur, la balance ⚖️, connaît le mot secret caché dans la grille.',
    'À chaque tour, un dilemme tombe (« plutôt chaud ou froid ? ») : la balance choisit le côté qui colle le mieux au mot secret.',
    'Les autres éliminent alors les mots qui ne collent pas. Si le mot secret est éliminé, la manche est perdue !',
    'S\'il ne reste que le mot secret, c\'est gagné : chaque manche réussie rapporte 1 ⭐ à tout le monde.',
  ],
};

const COUNT = 12; // mots sur la grille (4 × 3)
const QUOTAS = [3, 3, 2, 2, 1]; // mots à éliminer à chaque tour : à la fin, il n'en reste qu'un
const ANSWER_TIME = 45; // secondes pour répondre au dilemme
const CUT_TIME = 120; // secondes pour éliminer

export function createHost(ctx) {
  const players = F.shuffle(ctx.players);
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const MANCHES = Math.min(n, 3); // chacun son tour à la balance, 3 manches au plus
  const deck = F.shuffle(DILEMMAS);
  const pool = F.shuffle([...new Set(GRID_WORDS)]);
  let manche = 0;
  let wins = 0;
  let stage = 'idle'; // intro → ask ⇄ cut (→ pause) … → end
  let words = [];
  let secret = -1;
  let out = [];
  let marks = new Set(); // mots que l'équipe s'apprête à éliminer
  let turn = 0;
  let dilemma = null;
  let choice = null;
  let history = [];
  let joker = true;
  let deadline = 0;
  let outcome = null;
  let note = '';

  const balance = () => players[(manche - 1) % n];
  const quota = () => QUOTAS[turn] || 0;
  const plural = (k) => (k > 1 ? 's' : '');

  ctx.el.innerHTML = `
    <div class="bl">
      <div class="bl-main">
        <div class="bl-dilemma" id="blDilemma"></div>
        <div class="bl-grid" id="blGrid"></div>
        <p class="bl-msg" id="blMsg"></p>
      </div>
      <aside class="bl-panel">
        <p class="bl-manche" id="blManche"></p>
        <div class="bl-who" id="blWho"></div>
        <h3>Ses réponses</h3>
        <ol class="bl-hist" id="blHist"></ol>
        <p class="bl-clock" id="blClock"></p>
      </aside>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    const b = balance();
    q('.bl').dataset.stage = stage;
    q('#blManche').textContent = `Manche ${manche} / ${MANCHES} · ${wins} réussie${plural(wins)}`;
    q('#blWho').innerHTML = `${avatar(b, 'big')}<span><b>${F.esc(b.name)}</b> est la balance ⚖️</span>`;
    q('#blDilemma').innerHTML = dilemma && stage !== 'intro'
      ? `<span class="bl-opt ${choice === 'a' ? 'on' : choice ? 'off' : ''}">${F.esc(dilemma.a)}</span><span class="bl-or">ou</span><span class="bl-opt ${choice === 'b' ? 'on' : choice ? 'off' : ''}">${F.esc(dilemma.b)}</span>`
      : '<span class="bl-or">🤫 La balance découvre le mot secret…</span>';
    q('#blGrid').innerHTML = words.map((w, i) => {
      const cls = [out[i] ? 'out' : '', marks.has(i) ? 'marked' : '', stage === 'end' && i === secret ? 'secret' : ''].join(' ');
      return `<div class="bl-card ${cls}"><span>${F.esc(w)}</span></div>`;
    }).join('');
    q('#blHist').innerHTML = history.map((h) => `<li><b>${F.esc(h.choice === 'a' ? h.a : h.b)}</b><span>plutôt que ${F.esc(h.choice === 'a' ? h.b : h.a)}</span></li>`).join('')
      || '<li class="empty">Aucune pour l\'instant.</li>';
    q('#blMsg').textContent = note;
  }

  function startManche() {
    manche += 1;
    words = pool.splice(0, COUNT);
    secret = Math.floor(Math.random() * COUNT);
    out = Array(COUNT).fill(false);
    marks = new Set();
    turn = 0;
    history = [];
    joker = true;
    outcome = null;
    dilemma = null;
    choice = null;
    deadline = 0;
    stage = 'intro';
    note = `${balance().name} est la balance ⚖️ et découvre le mot secret sur son téléphone…`;
    ctx.setActions([]);
    paint();
    ctx.sync();
    ctx.after(5000, () => { if (stage === 'intro') ask(); });
  }

  function ask() {
    const d = deck.pop() || F.pick(DILEMMAS);
    dilemma = { a: d[0], b: d[1] };
    choice = null;
    marks = new Set();
    stage = 'ask';
    deadline = Date.now() + ANSWER_TIME * 1000;
    note = `${balance().name}, le mot secret, c'est plutôt… ?`;
    ctx.setActions([{ id: 'skip', label: '🔀 Changer de dilemme' }]);
    paint();
    ctx.sync();
  }

  function answer(side) {
    choice = side;
    history.push({ a: dilemma.a, b: dilemma.b, choice: side });
    stage = 'cut';
    marks = new Set();
    deadline = Date.now() + CUT_TIME * 1000;
    const k = quota();
    note = `Plutôt ${side === 'a' ? dilemma.a : dilemma.b} ! Éliminez ${k} mot${plural(k)} qui ne colle${k > 1 ? 'nt' : ''} pas.`;
    ctx.setActions([]);
    ctx.sfx.buzz();
    paint();
    ctx.sync();
  }

  function cut() {
    const list = [...marks];
    marks = new Set();
    list.forEach((i) => { out[i] = true; });
    if (list.includes(secret)) { end(false); return; }
    turn += 1;
    const left = out.filter((x) => !x).length;
    if (left <= 1 || turn >= QUOTAS.length) { end(true); return; }
    stage = 'pause';
    deadline = 0;
    note = `Ouf, le mot secret est toujours là ! Il reste ${left} mots.`;
    ctx.sfx.correct();
    paint();
    ctx.sync();
    ctx.after(2800, () => { if (stage === 'pause') ask(); });
  }

  function end(won) {
    stage = 'end';
    outcome = won ? 'win' : 'lose';
    deadline = 0;
    const w = words[secret].toUpperCase();
    if (won) {
      wins += 1;
      note = `🎉 Bravo ! Le mot secret était bien ${w}.`;
      ctx.sfx.correct();
      ctx.confetti({ count: 160 });
    } else {
      note = `💥 Aïe ! Vous avez éliminé le mot secret : ${w}.`;
      ctx.sfx.sadTrombone();
    }
    ctx.setActions([]);
    paint();
    ctx.sync();
    ctx.after(6000, () => {
      if (manche < MANCHES) { startManche(); return; }
      ctx.finish({
        headline: wins === MANCHES ? `Sans faute ! ${wins} mot${plural(wins)} secret${plural(wins)} sur ${MANCHES} ⚖️`
          : wins ? `${wins} mot${plural(wins)} secret${plural(wins)} trouvé${plural(wins)} sur ${MANCHES} ⚖️` : 'Aucun mot secret trouvé… La balance a encore des progrès à faire 😅',
        rows: players.map((p) => ({ id: p.id, stars: wins, note: `${wins} manche${plural(wins)} réussie${plural(wins)} sur ${MANCHES}` })),
      });
    });
  }

  function tick() {
    const el = q('#blClock');
    if (!deadline) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 10);
    if (s > 0) return;
    if (stage === 'ask') {
      ctx.toast('⏱ Trop long ! On change de dilemme.');
      ask();
    } else if (stage === 'cut') {
      // Le temps est écoulé : le hasard complète la sélection.
      const free = F.shuffle(words.map((_, i) => i).filter((i) => !out[i] && !marks.has(i)));
      while (marks.size < quota() && free.length) marks.add(free.pop());
      ctx.toast('⏱ Trop tard ! Le hasard a choisi pour vous…');
      cut();
    }
  }

  return {
    start() { startManche(); ctx.every(250, tick); },
    action(id) { if (id === 'skip' && stage === 'ask') ask(); },
    onMsg(id, m) {
      if (!byId.has(id)) return;
      const mine = balance().id === id;
      if (m.k === 'side' && stage === 'ask' && mine) {
        if (m.s === 'a' || m.s === 'b') answer(m.s);
      } else if (m.k === 'skip' && stage === 'ask' && mine && joker) {
        joker = false;
        ask();
      } else if (m.k === 'mark' && stage === 'cut' && !mine) {
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < COUNT) || out[i]) return;
        if (marks.has(i)) marks.delete(i);
        else if (marks.size < quota()) marks.add(i);
        else return;
        ctx.sfx.pop();
        paint();
        ctx.sync();
      } else if (m.k === 'cut' && stage === 'cut' && !mine && marks.size === quota()) {
        cut();
      }
    },
    stateFor(id) {
      const b = balance();
      const mine = b.id === id;
      return {
        stage,
        manche,
        manches: MANCHES,
        wins,
        balance: pub(b),
        me: mine,
        words: words.map((w, i) => ({ w, out: out[i], mark: marks.has(i) })),
        secret: mine || stage === 'end' ? secret : null, // le mot secret ne part que chez la balance
        dilemma,
        choice,
        quota: quota(),
        marked: marks.size,
        joker,
        ms: deadline ? Math.max(0, deadline - Date.now()) : 0,
        outcome,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="blpad">
      <p class="blp-top"><span id="blpTop"></span><span id="blpClock"></span></p>
      <p class="blp-info" id="blpInfo"></p>
      <div class="blp-choice" id="blpChoice" hidden>
        <button type="button" class="blp-side" data-s="a"></button>
        <button type="button" class="blp-side" data-s="b"></button>
      </div>
      <button class="btn ghost" id="blpSkip" type="button" hidden>🔀 Aucun des deux ne colle : changer (1 fois)</button>
      <div class="blp-grid" id="blpGrid"></div>
      <button class="btn pink" id="blpCut" type="button" hidden></button>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let deadline = 0;

  const timer = setInterval(() => {
    q('#blpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  q('#blpChoice').addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]');
    if (b) { ctx.send({ k: 'side', s: b.dataset.s }); ctx.vibrate(20); }
  });
  q('#blpSkip').addEventListener('click', () => ctx.send({ k: 'skip' }));
  q('#blpGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b || b.disabled) return;
    ctx.send({ k: 'mark', i: Number(b.dataset.i) });
    ctx.vibrate(15);
  });
  q('#blpCut').addEventListener('click', () => ctx.send({ k: 'cut' }));

  return {
    update(st) {
      g = st;
      const box = q('.blpad');
      box.dataset.role = st.me ? 'balance' : 'guess';
      box.dataset.stage = st.stage;
      deadline = st.ms ? performance.now() + st.ms : 0;
      const word = st.secret != null ? st.words[st.secret].w.toUpperCase() : '';
      q('#blpTop').textContent = st.me ? `⚖️ Tu es la balance · mot secret : ${word}` : `⚖️ La balance : ${st.balance.name} · manche ${st.manche}/${st.manches}`;

      const canMark = !st.me && st.stage === 'cut';
      q('#blpGrid').innerHTML = st.words.map((c, i) => `<button type="button" data-i="${i}"
        class="blp-card ${c.out ? 'out' : ''} ${c.mark ? 'marked' : ''} ${st.secret === i ? 'secret' : ''}" ${!canMark || c.out ? 'disabled' : ''}>${E(c.w)}</button>`).join('');

      const asking = st.me && st.stage === 'ask';
      q('#blpChoice').hidden = !asking;
      if (asking && st.dilemma) {
        const [a, b] = ctx.root.querySelectorAll('.blp-side');
        a.textContent = st.dilemma.a;
        b.textContent = st.dilemma.b;
      }
      q('#blpSkip').hidden = !(asking && st.joker);
      const cut = q('#blpCut');
      cut.hidden = !canMark;
      cut.disabled = st.marked !== st.quota;
      cut.textContent = st.marked === st.quota ? `✂️ Éliminer ces ${st.quota} mot${st.quota > 1 ? 's' : ''}` : `✂️ Choisis ${st.quota} mot${st.quota > 1 ? 's' : ''} à éliminer (${st.marked}/${st.quota})`;

      const pick = st.dilemma && st.choice ? (st.choice === 'a' ? st.dilemma.a : st.dilemma.b) : '';
      q('#blpInfo').textContent = st.stage === 'intro' ? (st.me ? `Chut ! Ton mot secret est ${word}. Ne le montre à personne 🤫` : `${st.balance.name} découvre le mot secret…`)
        : st.stage === 'ask' ? (st.me ? `${word}, c'est plutôt… ?` : `${st.balance.name} hésite entre « ${st.dilemma.a} » et « ${st.dilemma.b} »…`)
          : st.stage === 'cut' ? (st.me ? `Tu as dit « ${pick} ». Regarde-les éliminer… sans rien dire ! 🤐` : `Plutôt « ${pick} » : touche les mots qui ne collent pas.`)
            : st.stage === 'pause' ? 'Ouf ! Le mot secret est toujours là.'
              : st.stage === 'end' ? (st.outcome === 'win' ? '🎉 Gagné ! Bien joué l\'équipe.' : '💥 Le mot secret a été éliminé…') : '';
    },
    destroy() { clearInterval(timer); },
  };
}
