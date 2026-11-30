// L'imposteur : tout le monde connaît le mot secret, sauf un joueur qui doit bluffer.
import * as F from '../fun.js';
import { avatar, chip, pub } from './kit.js';
import { IMPOSTOR_WORDS } from './words.js';

export const meta = {
  id: 'impostor',
  name: 'L\'imposteur',
  emoji: '🕵️',
  color: '#a259ff',
  min: 3,
  tagline: 'Un mot secret, un imposteur qui bluffe. Qui est-ce ?',
  rules: [
    'Chaque téléphone affiche le mot secret… sauf celui de l\'imposteur, qui ne connaît que la catégorie.',
    'Chacun son tour, à voix haute, on dit UN mot en rapport avec le mot secret (2 tours).',
    'Ensuite, tout le monde vote sur son téléphone pour désigner l\'imposteur.',
    'Démasqué, l\'imposteur a une dernière chance : deviner le mot secret.',
  ],
};

const TOURS = 2;
const GUESS_TIME = 20;

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const impostor = F.pick(players);
  const category = F.pick(Object.keys(IMPOSTOR_WORDS));
  const word = F.pick(IMPOSTOR_WORDS[category]);
  const guessOpts = F.shuffle([word, ...F.shuffle(IMPOSTOR_WORDS[category].filter((w) => w !== word)).slice(0, 5)]);
  const order = F.shuffle(players);
  if (n >= 3 && order[0].id === impostor.id) {
    // L'imposteur ne parle jamais en premier : il lui faut au moins un indice.
    const j = 1 + Math.floor(Math.random() * (n - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  const seen = new Set();
  const votes = new Map();
  let stage = 'roles'; // roles → clues → vote → reveal → verdict → (guess) → end
  let turn = 0;
  let accused = null;
  let tie = false;
  let guess = null;
  let outcome = null; // caught | stolen | escaped
  let guessLeft = GUESS_TIME;

  const speaker = () => order[turn % n];
  const up = (w) => F.esc(w.toUpperCase());

  function view() {
    let html = '';
    if (stage === 'roles') {
      html = `
        <div class="imp-emoji">🤫</div>
        <h2>Regardez discrètement votre téléphone</h2>
        <p class="imp-sub">Tout le monde a le même mot secret… sauf <b>l'imposteur</b>, qui ne connaît que la catégorie.</p>
        <div class="imp-chips">${players.map((p) => chip(p, seen.has(p.id) ? '<span class="tick">✓</span>' : '', seen.has(p.id) ? 'done' : '')).join('')}</div>`;
    } else if (stage === 'clues') {
      const sp = speaker();
      const done = turn % n;
      html = `
        <p class="imp-step">Tour ${Math.floor(turn / n) + 1} / ${TOURS} · Catégorie : <b>${F.esc(category)}</b></p>
        <div class="imp-speaker" style="--c:${sp.color}">${avatar(sp, 'big')}<span>${F.esc(sp.name)}</span></div>
        <h2>dit UN mot en rapport avec le mot secret</h2>
        <p class="imp-sub">Pas trop évident : l'imposteur écoute… 👂</p>
        <div class="imp-chips">${order.map((p, i) => chip(p, '', i < done ? 'done' : i === done ? 'now' : '')).join('<span class="imp-arrow">›</span>')}</div>`;
    } else if (stage === 'vote') {
      html = `
        <div class="imp-emoji">🗳️</div>
        <h2>Qui est l'imposteur ?</h2>
        <p class="imp-sub">Votez sur vos téléphones · ${votes.size} / ${n} votes</p>
        <div class="imp-chips">${players.map((p) => chip(p, votes.has(p.id) ? '<span class="tick">✓</span>' : '', votes.has(p.id) ? 'done' : '')).join('')}</div>`;
    } else if (stage === 'reveal') {
      const tally = players.map((p) => ({ p, voters: players.filter((v) => votes.get(v.id) === p.id) }))
        .filter((r) => r.voters.length).sort((a, b) => b.voters.length - a.voters.length);
      html = `
        <h2>Le résultat des votes</h2>
        <ul class="imp-tally">${tally.map((r) => `
          <li style="--c:${r.p.color}">${avatar(r.p)}<b>${F.esc(r.p.name)}</b>
            <span class="imp-voters">${r.voters.map((v) => avatar(v, 'small')).join('')}</span>
            <span class="imp-count">${r.voters.length}</span></li>`).join('') || '<li class="empty">Personne n\'a voté 🤷</li>'}
        </ul>`;
    } else if (stage === 'verdict') {
      const acc = accused && byId.get(accused);
      const caught = accused === impostor.id;
      html = tie || !acc ? `
        <div class="imp-emoji">⚖️</div>
        <h2>Égalité ! Personne n'est démasqué…</h2>
        <p class="imp-late">L'imposteur était <b>${F.esc(impostor.name)}</b> ${F.esc(impostor.emoji)} 🕵️</p>` : `
        <div class="imp-speaker" style="--c:${acc.color}">${avatar(acc, 'big')}<span>${F.esc(acc.name)}</span></div>
        <h2>était…</h2>
        <p class="imp-late ${caught ? 'good' : 'bad'}">${caught ? '🕵️ L\'IMPOSTEUR !' : `😇 INNOCENT ! L'imposteur était ${F.esc(impostor.name)} ${F.esc(impostor.emoji)}`}</p>`;
    } else if (stage === 'guess') {
      html = `
        <div class="imp-speaker" style="--c:${impostor.color}">${avatar(impostor, 'big')}<span>${F.esc(impostor.name)}</span></div>
        <h2>Dernière chance !</h2>
        <p class="imp-sub">L'imposteur tente de deviner le mot secret sur son téléphone…</p>
        <div class="imp-clock" id="impClock">${guessLeft}</div>`;
    } else if (stage === 'end') {
      const line = outcome === 'caught' ? '😇 Les innocents gagnent !'
        : outcome === 'stolen' ? `🕵️ ${F.esc(impostor.name)} a deviné le mot : victoire volée !`
          : `🕵️ ${F.esc(impostor.name)} s'en sort : l'imposteur gagne !`;
      html = `
        <p class="imp-step">Le mot secret était</p>
        <div class="imp-word">${up(word)}</div>
        <h2>${line}</h2>
        ${guess && outcome === 'caught' ? `<p class="imp-sub">L'imposteur a proposé « ${F.esc(guess)} ». Raté !</p>` : ''}`;
    }
    ctx.el.innerHTML = `<div class="imp" data-stage="${stage}">${html}</div>`;
  }

  function go(next) {
    stage = next;
    ctx.setActions(next === 'roles' ? [{ id: 'next', label: 'Tout le monde a vu ➡️' }]
      : next === 'clues' ? [{ id: 'next', label: '⏭ Joueur suivant' }]
        : next === 'vote' ? [{ id: 'next', label: '🗳️ Clore le vote' }] : []);
    view();
    ctx.sync();
  }

  function advance() {
    if (stage === 'roles') { turn = 0; go('clues'); ctx.sfx.pop(); }
    else if (stage === 'clues') {
      turn += 1;
      ctx.sfx.pop();
      if (turn >= n * TOURS) go('vote'); else go('clues');
    } else if (stage === 'vote') tally();
  }

  function tally() {
    if (stage !== 'vote') return;
    const counts = new Map();
    for (const target of votes.values()) counts.set(target, (counts.get(target) || 0) + 1);
    const max = Math.max(0, ...counts.values());
    const top = [...counts.entries()].filter(([, c]) => c === max).map(([id]) => id);
    tie = top.length !== 1;
    accused = tie ? null : top[0];
    go('reveal');
    ctx.after(3600, () => {
      go('verdict');
      const caught = accused === impostor.id;
      ctx.after(1500, () => (caught ? ctx.sfx.correct() : ctx.sfx.sadTrombone()));
      ctx.after(5200, () => {
        if (!caught) { finishWith('escaped'); return; }
        guessLeft = GUESS_TIME;
        go('guess');
        ctx.every(1000, () => {
          if (stage !== 'guess') return;
          guessLeft -= 1;
          const el = ctx.el.querySelector('#impClock');
          if (el) el.textContent = Math.max(0, guessLeft);
          if (guessLeft <= 0) finishWith('caught');
        });
      });
    });
  }

  function finishWith(result) {
    if (stage === 'end') return;
    outcome = result;
    go('end');
    if (result === 'caught') { ctx.sfx.correct(); ctx.confetti({ count: 160 }); } else ctx.sfx.wrong();
    ctx.after(5500, () => {
      const votedRight = (p) => votes.get(p.id) === impostor.id;
      ctx.finish({
        headline: result === 'caught' ? `Les innocents ont démasqué ${impostor.name} ! Le mot était « ${word} ».`
          : result === 'stolen' ? `Les autres ont démasqué ${impostor.name}… qui a quand même deviné « ${word} » !`
            : `${impostor.name} était l'imposteur et s'en sort ! Le mot était « ${word} ».`,
        rows: players.map((p) => {
          const imp = p.id === impostor.id;
          const stars = result === 'caught' ? (imp ? 0 : 2)
            : result === 'stolen' ? (imp ? 2 : 1)
              : (imp ? 3 : votedRight(p) ? 1 : 0);
          const target = byId.get(votes.get(p.id));
          return { id: p.id, stars, note: imp ? '🕵️ l\'imposteur' : target ? `a voté ${target.name}${votedRight(p) ? ' ✓' : ''}` : 'n\'a pas voté' };
        }),
      });
    });
  }

  return {
    start() { go('roles'); },
    action(id) { if (id === 'next') advance(); },
    onMsg(id, m) {
      if (!byId.has(id)) return;
      if (m.k === 'seen' && stage === 'roles') {
        seen.add(id);
        view();
        ctx.sync();
        if (seen.size >= n) ctx.after(700, () => { if (stage === 'roles') advance(); });
      } else if (m.k === 'said' && stage === 'clues') {
        if (speaker().id === id && m.turn === turn) advance();
      } else if (m.k === 'vote' && stage === 'vote') {
        const target = String(m.id);
        if (!byId.has(target) || target === id) return;
        votes.set(id, target);
        view();
        ctx.sync();
        if (votes.size >= n) ctx.after(900, tally);
      } else if (m.k === 'guess' && stage === 'guess' && id === impostor.id && guess === null) {
        guess = String(m.w).slice(0, 40);
        finishWith(guess === word ? 'stolen' : 'caught');
      }
    },
    stateFor(id) {
      const imp = id === impostor.id;
      const sp = stage === 'clues' ? speaker() : null;
      return {
        stage,
        imp,
        word: imp ? null : word,
        category,
        seen: seen.has(id),
        turn,
        tour: Math.floor(turn / n) + 1,
        tours: TOURS,
        speaker: sp ? pub(sp) : null,
        myTurn: !!sp && sp.id === id,
        cands: stage === 'vote' ? players.filter((p) => p.id !== id).map(pub) : null,
        voted: votes.get(id) || null,
        opts: stage === 'guess' && imp ? guessOpts : null,
        outcome,
        finalWord: stage === 'end' ? word : null,
        impName: ['guess', 'end'].includes(stage) ? impostor.name : null,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="ipad">
      <button class="ip-card" id="ipCard" type="button">
        <span class="ip-front">👆 Maintiens appuyé<br>pour voir ton rôle</span>
        <span class="ip-back" id="ipBack"></span>
      </button>
      <div class="ip-body" id="ipBody"></div>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const card = q('#ipCard');
  const body = q('#ipBody');
  let g = null;
  let key = '';

  const show = (on) => card.classList.toggle('show', on);
  card.addEventListener('pointerdown', (e) => { e.preventDefault(); show(true); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => card.addEventListener(ev, () => show(false)));
  card.addEventListener('contextmenu', (e) => e.preventDefault());

  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || !g) return;
    const a = b.dataset.a;
    if (a === 'seen') ctx.send({ k: 'seen' });
    else if (a === 'said') ctx.send({ k: 'said', turn: g.turn });
    else if (a === 'vote') ctx.send({ k: 'vote', id: b.dataset.id });
    else if (a === 'guess') ctx.send({ k: 'guess', w: b.dataset.w });
    ctx.vibrate(20);
  });

  return {
    update(st) {
      g = st;
      const E = ctx.esc;
      q('#ipBack').innerHTML = st.imp
        ? `<b>🕵️ Tu es l'imposteur !</b><small>Catégorie : ${E(st.category)}</small><small>Bluffe sans te faire repérer…</small>`
        : `<small>Le mot secret est</small><b>${E(st.word.toUpperCase())}</b><small>Catégorie : ${E(st.category)}</small>`;
      card.hidden = !['roles', 'clues', 'vote'].includes(st.stage);
      const k = [st.stage, st.seen, st.turn, st.myTurn, st.voted, st.outcome].join('|');
      if (k === key) return;
      key = k;
      let html = '';
      if (st.stage === 'roles') {
        html = st.seen ? '<p>C\'est noté ! On attend que tout le monde ait regardé… 🤫</p>'
          : '<p>Regarde ton rôle en cachette, puis valide.</p><button class="btn pink btn-big" data-a="seen">✅ J\'ai vu</button>';
      } else if (st.stage === 'clues') {
        html = st.myTurn
          ? `<p class="ip-turn">🎤 À TOI !</p><p>Dis UN mot à voix haute, en rapport avec le mot secret${st.imp ? ' (bluffe !)' : ''}.</p><button class="btn pink btn-big" data-a="said">✔️ C'est dit</button>`
          : `<p>Tour ${st.tour} / ${st.tours}</p><p class="ip-turn">${E(st.speaker?.emoji || '')} ${E(st.speaker?.name || '')} parle…</p><p>Écoute bien : qui a l'air de bluffer ? 🤔</p>`;
      } else if (st.stage === 'vote') {
        html = `<p class="ip-turn">🗳️ Qui est l'imposteur ?</p>
          <div class="ip-list">${st.cands.map((c) => `<button class="ip-opt ${st.voted === c.id ? 'on' : ''}" data-a="vote" data-id="${c.id}" style="--c:${c.color}"><span>${E(c.emoji)}</span>${E(c.name)}</button>`).join('')}</div>
          <p class="ip-small">${st.voted ? 'Vote enregistré. Tu peux encore changer d\'avis.' : 'Touche un joueur pour voter.'}</p>`;
      } else if (st.stage === 'reveal' || st.stage === 'verdict') {
        html = '<p class="ip-turn">👀</p><p>Regarde la télé !</p>';
      } else if (st.stage === 'guess') {
        html = st.imp
          ? `<p class="ip-turn">Dernière chance !</p><p>Quel était le mot secret ?</p><div class="ip-list">${st.opts.map((w) => `<button class="ip-opt" data-a="guess" data-w="${E(w)}">${E(w)}</button>`).join('')}</div>`
          : `<p class="ip-turn">😬</p><p>${E(st.impName)} tente de deviner le mot secret…</p>`;
      } else if (st.stage === 'end') {
        const won = st.imp ? st.outcome !== 'caught' : st.outcome === 'caught';
        html = `<p class="ip-turn">${won ? '🏆 Gagné !' : '😵 Perdu…'}</p><p>Le mot était « ${E(st.finalWord)} ».</p>`;
      }
      body.innerHTML = html;
    },
    destroy() {},
  };
}
