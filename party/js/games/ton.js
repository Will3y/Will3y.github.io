// Sur quel ton ? : un joueur reçoit un mot, un geste ou un son à faire, et une situation secrète.
// Il le joue devant tout le monde ; les autres votent pour la situation qu'ils ont reconnue.
import * as F from '../fun.js';
import { avatar, pub } from './kit.js';
import { TONE_CONTEXTS, TONE_LINES } from './words.js';

export const meta = {
  id: 'ton',
  name: 'Sur quel ton ?',
  emoji: '🎭',
  color: '#d946ef',
  min: 2,
  tagline: 'Un mot, un geste ou un son… à jouer selon une situation secrète !',
  rules: [
    'Vous jouez ensemble. À tour de rôle, un joueur 🎭 reçoit un mot à dire, un geste ou un son à faire, et la télé affiche six situations.',
    'Son téléphone lui indique en secret laquelle jouer : « Bonjour »… mais comme si tu venais de gagner au loto, ou comme si tu croisais un ours ?',
    'Il joue devant tout le monde, sans rien ajouter. Les autres votent sur leur téléphone pour la situation reconnue, sans se concerter.',
    'Chaque bonne réponse rapporte 1 point à l\'équipe. La moitié de bonnes réponses : 2 ⭐ pour tout le monde, les trois quarts : 3 ⭐ !',
  ],
};

const CHOICES = 6; // situations affichées à chaque tour
const TURN_TIME = 75; // secondes pour jouer et voter
const REVEAL_TIME = 6500; // durée d'affichage de la réponse
const KINDS = {
  say: { icon: '🗣️', label: 'Dis', verb: 'Dis' },
  do: { icon: '🙌', label: 'Fais ce geste', verb: 'Fais' },
  snd: { icon: '🔊', label: 'Fais ce son', verb: 'Fais' },
};

/** Nombre de passages par joueur, pour une partie de 6 à 10 tours. */
const roundsFor = (n) => (n <= 2 ? 4 : n === 3 ? 3 : n <= 5 ? 2 : 1);
/** Étoiles pour tout le monde, selon la part de bonnes réponses. */
const starsFor = (ratio) => (ratio >= 0.75 ? 3 : ratio >= 0.5 ? 2 : ratio >= 0.3 ? 1 : 0);
const lineText = (card) => (card.k === 'say' ? `« ${card.t} »` : card.t);

export function createHost(ctx) {
  const players = F.shuffle(ctx.players);
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const TURNS = n * roundsFor(n);
  let deck = [];
  let turn = 0;
  let stage = 'idle'; // play → reveal … → over
  let actor = players[0];
  let card = null;
  let secret = -1;
  let votes = new Map(); // joueur -> numéro de situation choisi
  let swapped = false;
  let deadline = 0;
  let good = 0;
  let possible = 0;
  let note = '';
  const guessed = new Map(players.map((p) => [p.id, 0])); // situations reconnues par chacun
  const conveyed = new Map(players.map((p) => [p.id, 0])); // bonnes réponses obtenues en jouant

  const guessers = () => players.filter((p) => p.id !== actor.id);
  const plural = (k) => (k > 1 ? 's' : '');

  /** Une carte : une chose à jouer, et six situations tirées dans six familles différentes. */
  function draw() {
    if (!deck.length) deck = F.shuffle(TONE_LINES);
    const line = deck.pop();
    const sits = F.shuffle(F.shuffle(TONE_CONTEXTS).slice(0, CHOICES).map((family) => F.pick(family)));
    card = { k: line.k, t: line.t, sits };
    secret = Math.floor(Math.random() * CHOICES);
  }

  ctx.el.innerHTML = `
    <div class="tn">
      <div class="tn-head"><span id="tnTurn"></span><span id="tnScore"></span><span class="tn-clock" id="tnClock"></span></div>
      <div class="tn-body">
        <div class="tn-card">
          <div class="tn-actor" id="tnActor"></div>
          <p class="tn-kind" id="tnKind"></p>
          <p class="tn-line" id="tnLine"></p>
          <p class="tn-as">comme si…</p>
          <div class="tn-voters" id="tnVoters"></div>
        </div>
        <ol class="tn-sits" id="tnSits"></ol>
      </div>
      <p class="tn-msg" id="tnMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    if (!card) return;
    const shown = stage === 'reveal';
    q('.tn').dataset.stage = stage;
    q('#tnTurn').textContent = `Tour ${turn} / ${TURNS}`;
    q('#tnScore').textContent = possible ? `${good} bonne${plural(good)} réponse${plural(good)} sur ${possible}` : '';
    q('#tnActor').innerHTML = `${avatar(actor, 'big')}<span><b>${F.esc(actor.name)}</b> joue 🎭</span>`;
    q('#tnKind').textContent = `${KINDS[card.k].icon} ${KINDS[card.k].label}`;
    q('#tnLine').textContent = lineText(card);
    q('#tnVoters').innerHTML = guessers().map((p) => `<span class="pchip ${votes.has(p.id) ? 'done' : ''}" style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b>${votes.has(p.id) ? '<span class="tick">✓</span>' : ''}</span>`).join('');
    q('#tnSits').innerHTML = card.sits.map((text, i) => {
      const who = shown ? [...votes].filter(([, v]) => v === i).map(([id]) => avatar(byId.get(id), 'small')).join('') : '';
      return `<li class="${shown ? (i === secret ? 'good' : 'dim') : ''}"><span class="tn-n">${i + 1}</span><span class="tn-t">${F.esc(text)}</span><span class="tn-votes">${who}</span></li>`;
    }).join('');
    q('#tnMsg').textContent = note;
  }

  function nextTurn() {
    turn += 1;
    actor = players[(turn - 1) % n];
    votes = new Map();
    swapped = false;
    draw();
    stage = 'play';
    deadline = Date.now() + TURN_TIME * 1000;
    note = `${actor.name}, joue ta situation secrète ! Les autres : votez sur vos téléphones, sans vous concerter.`;
    ctx.setActions([{ id: 'reveal', label: '⏭ Révéler la réponse' }]);
    ctx.sfx.tick(true);
    paint();
    ctx.sync();
  }

  function reveal() {
    if (stage !== 'play') return;
    stage = 'reveal';
    deadline = 0;
    const list = guessers();
    const hits = list.filter((p) => votes.get(p.id) === secret);
    good += hits.length;
    possible += list.length;
    hits.forEach((p) => guessed.set(p.id, guessed.get(p.id) + 1));
    conveyed.set(actor.id, conveyed.get(actor.id) + hits.length);
    const answer = `n° ${secret + 1}`;
    if (hits.length === list.length) {
      note = list.length > 1 ? `🎉 Tout le monde a reconnu la situation ${answer} ! Quel talent, ${actor.name} !` : `🎉 ${list[0].name} a reconnu la situation ${answer} ! Quel talent, ${actor.name} !`;
      ctx.sfx.correct();
      ctx.confetti({ count: 90 });
    } else if (hits.length) {
      note = `C'était la situation ${answer} : ${hits.length} sur ${list.length} l'${hits.length > 1 ? 'ont' : 'a'} reconnue.`;
      ctx.sfx.correct();
    } else {
      note = `C'était la situation ${answer}… Personne ne l'a reconnue ! 🙈`;
      ctx.sfx.sadTrombone();
    }
    ctx.setActions([]);
    paint();
    ctx.sync();
    const t = turn;
    ctx.after(REVEAL_TIME, () => {
      if (t !== turn || stage !== 'reveal') return;
      if (turn < TURNS) { nextTurn(); return; }
      stage = 'over';
      const ratio = possible ? good / possible : 0;
      const stars = starsFor(ratio);
      const pct = Math.round(ratio * 100);
      ctx.finish({
        headline: `${ratio >= 0.5 ? 'Mission réussie 🎭' : 'Pas facile de se comprendre… 😅'} ${good} bonne${plural(good)} réponse${plural(good)} sur ${possible}, soit ${pct} %.`,
        rows: players.map((p) => ({
          id: p.id,
          stars,
          note: `a reconnu ${guessed.get(p.id)} situation${plural(guessed.get(p.id))} · ses mises en scène ont fait mouche ${conveyed.get(p.id)} fois`,
        })),
      });
    });
  }

  function tick() {
    const el = q('#tnClock');
    if (!deadline) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 10);
    if (s <= 0) reveal();
  }

  return {
    start() { nextTurn(); ctx.every(250, tick); },
    action(id) { if (id === 'reveal') reveal(); },
    onMsg(id, m) {
      if (!byId.has(id) || stage !== 'play') return;
      const mine = id === actor.id;
      if (m.k === 'vote' && !mine) {
        const i = Math.floor(Number(m.i));
        if (!(i >= 0 && i < CHOICES)) return;
        if (!votes.has(id)) ctx.sfx.pop();
        votes.set(id, i);
        paint();
        ctx.sync();
        // Tout le monde a voté : on laisse une seconde pour changer d'avis, puis on dévoile.
        const t = turn;
        if (votes.size >= n - 1) ctx.after(1500, () => { if (t === turn && stage === 'play' && votes.size >= n - 1) reveal(); });
      } else if (m.k === 'swap' && mine && !swapped && votes.size === 0) {
        swapped = true;
        draw();
        deadline = Date.now() + TURN_TIME * 1000;
        ctx.toast(`🔀 ${actor.name} change de carte.`);
        paint();
        ctx.sync();
      }
    },
    stateFor(id) {
      const mine = id === actor.id;
      const shown = stage === 'reveal';
      return {
        stage,
        turn,
        turns: TURNS,
        actor: pub(actor),
        me: mine,
        card,
        secret: mine || shown ? secret : null, // la situation secrète ne part que chez celui qui joue
        vote: votes.has(id) ? votes.get(id) : null,
        voted: votes.size,
        voters: n - 1,
        canSwap: mine && stage === 'play' && !swapped && votes.size === 0,
        hits: shown ? [...votes.values()].filter((v) => v === secret).length : null,
        ms: deadline ? Math.max(0, deadline - Date.now()) : 0,
        good,
        possible,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="tnpad">
      <p class="tnp-top"><span id="tnpTop"></span><span id="tnpClock"></span></p>
      <p class="tnp-do"><span id="tnpKind"></span><b id="tnpLine"></b><span>comme si…</span></p>
      <div class="tnp-secret" id="tnpSecret" hidden><span id="tnpNum"></span><b id="tnpText"></b></div>
      <p class="tnp-info" id="tnpInfo"></p>
      <div class="tnp-list" id="tnpList"></div>
      <button class="btn ghost" id="tnpSwap" type="button" hidden>🔀 Changer de carte (1 seule fois)</button>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let deadline = 0;

  const timer = setInterval(() => {
    q('#tnpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  q('#tnpList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b || b.disabled || !g || g.stage !== 'play' || g.me) return;
    ctx.send({ k: 'vote', i: Number(b.dataset.i) });
    ctx.vibrate(15);
  });
  q('#tnpSwap').addEventListener('click', () => ctx.send({ k: 'swap' }));

  return {
    update(st) {
      g = st;
      if (!st.card) return;
      const box = q('.tnpad');
      const shown = st.stage === 'reveal';
      box.dataset.role = st.me ? 'actor' : 'guess';
      box.dataset.stage = st.stage;
      deadline = st.ms ? performance.now() + st.ms : 0;
      q('#tnpTop').textContent = st.me ? `🎭 À toi de jouer · tour ${st.turn}/${st.turns}` : `🎭 ${st.actor.name} joue · tour ${st.turn}/${st.turns}`;
      q('#tnpKind').textContent = `${KINDS[st.card.k].icon} ${KINDS[st.card.k].label}`;
      q('#tnpLine').textContent = lineText(st.card);

      // Celui qui joue voit sa situation secrète en grand ; les autres ne la reçoivent qu'à la révélation.
      const secretBox = q('#tnpSecret');
      secretBox.hidden = !st.me;
      if (st.me) {
        q('#tnpNum').textContent = `Situation n° ${st.secret + 1}`;
        q('#tnpText').textContent = st.card.sits[st.secret];
      }
      q('#tnpSwap').hidden = !st.canSwap;

      q('#tnpList').innerHTML = st.me ? '' : st.card.sits.map((text, i) => {
        const cls = [st.vote === i ? 'mine' : '', shown && i === st.secret ? 'good' : '', shown && st.vote === i && i !== st.secret ? 'bad' : ''].join(' ');
        return `<button type="button" class="tnp-item ${cls}" data-i="${i}" ${shown ? 'disabled' : ''}><span class="tnp-n">${i + 1}</span><span>${E(text)}</span></button>`;
      }).join('');

      let info = '';
      if (st.me) {
        info = shown ? (st.hits === st.voters ? '🎉 Tout le monde a compris. Bravo !' : st.hits ? `${st.hits} sur ${st.voters} ${st.hits > 1 ? 'ont' : 'a'} compris.` : '🙈 Personne n\'a compris…')
          : st.voted ? `${st.voted} vote${st.voted > 1 ? 's' : ''} sur ${st.voters}… Tu peux rejouer la scène !`
            : 'Joue-la devant tout le monde, sans rien ajouter. Ne montre pas ton écran 🙈';
      } else if (shown) {
        info = st.vote === st.secret ? '✅ Bien vu !' : st.vote === null ? '⏱ Trop tard pour voter…' : '❌ Raté !';
      } else {
        info = st.vote === null ? `Regarde ${st.actor.name}, puis touche la situation reconnue.` : '✔︎ Vote enregistré. Tu peux encore changer.';
      }
      q('#tnpInfo').textContent = info;
    },
    destroy() { clearInterval(timer); },
  };
}
