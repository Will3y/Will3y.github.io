// Petit bac express : une catégorie, une lettre, et chacun dégaine son mot sur son téléphone.
import * as F from '../fun.js';
import { avatar, normText, starsFromScores } from './kit.js';
import { BAC_CATEGORIES, BAC_LETTERS } from './words.js';

export const meta = {
  id: 'bac',
  name: 'Petit bac express',
  emoji: '✍️',
  color: '#ff6b6b',
  min: 2,
  tagline: 'Une catégorie, une lettre : dégaine ton mot avant les autres !',
  rules: [
    'À chaque manche, la télé affiche une catégorie et une lettre.',
    'Écris vite sur ton téléphone un mot de cette catégorie qui commence par la lettre.',
    'Ensuite, tout le monde juge : touche 👎 sur les réponses qui ne tiennent pas la route.',
    'Mot accepté : 2 points (1 seul si quelqu\'un a écrit le même). Le plus rapide gagne 1 point bonus. 8 manches.',
  ],
};

const ROUNDS = 8;
const WRITE_TIME = 25; // secondes pour écrire
const JUDGE_TIME = 15; // secondes pour juger

/** Première lettre du mot, sans accent, en ignorant un article devant (« le crocodile » → C). */
function initial(text) {
  const words = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  while (words.length > 1 && ['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd'].includes(words[0])) words.shift();
  return (words[0] || '').charAt(0).toUpperCase();
}

export function createHost(ctx) {
  const players = ctx.players;
  const n = players.length;
  const byId = new Map(players.map((p) => [p.id, p]));
  const pts = new Map(players.map((p) => [p.id, 0]));
  const cats = F.shuffle(BAC_CATEGORIES).slice(0, ROUNDS);
  const recent = [];
  let round = 0;
  let stage = 'idle'; // show → write → judge → score … → over
  let cat = '';
  let letter = '';
  let answers = new Map(); // joueur -> { text, norm, order }
  let rejects = new Map(); // joueur jugé -> Set des joueurs qui refusent sa réponse
  let done = new Set(); // ceux qui ont fini de juger
  let verdict = new Map(); // joueur -> ok | dup | no
  let gains = new Map();
  let deadline = 0;
  let note = '';

  ctx.el.innerHTML = `
    <div class="bac">
      <div class="bac-head"><span class="bac-round" id="bacRound"></span><span class="bac-clock" id="bacClock"></span></div>
      <div class="bac-ask"><span class="bac-cat" id="bacCat"></span><span class="bac-in">qui commence par</span><span class="bac-letter" id="bacLetter"></span></div>
      <div class="bac-chips" id="bacChips"></div>
      <ul class="bac-list" id="bacList"></ul>
      <p class="bac-msg" id="bacMsg"></p>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  function paint() {
    q('.bac').dataset.stage = stage;
    q('#bacRound').textContent = `Manche ${round} / ${ROUNDS}`;
    q('#bacCat').textContent = cat;
    const el = q('#bacLetter');
    if (el.textContent !== letter) {
      el.textContent = letter;
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    }
    q('#bacChips').innerHTML = ['show', 'write'].includes(stage) ? players.map((p) => {
      const a = answers.get(p.id);
      return `<span class="pchip ${a ? 'done' : ''}" style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b>${a ? `<span class="tick">✓ ${a.order === 1 ? '⚡' : ''}</span>` : ''}</span>`;
    }).join('') : '';
    q('#bacList').innerHTML = ['judge', 'score'].includes(stage) ? [...answers].sort((a, b) => a[1].order - b[1].order).map(([id, a]) => {
      const p = byId.get(id);
      const votes = rejects.get(id)?.size || 0;
      const v = verdict.get(id);
      const badge = stage === 'score'
        ? (v === 'no' ? '<span class="bac-badge no">👎 refusé</span>' : v === 'dup' ? '<span class="bac-badge dup">👯 doublon</span>' : '<span class="bac-badge ok">✅</span>')
        : `${a.dup ? '<span class="bac-badge dup">👯 doublon</span>' : ''}${votes ? `<span class="bac-badge no">👎 ${votes}</span>` : ''}`;
      const gain = stage === 'score' ? `<span class="bac-gain ${gains.get(id) ? '' : 'zero'}">${gains.get(id) ? `+${gains.get(id)}` : '0'}</span>` : '';
      return `<li class="${v === 'no' ? 'no' : ''}" style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b><span class="bac-word">${F.esc(a.text)}</span>${a.order === 1 ? '<span class="bac-fast">⚡</span>' : ''}${badge}${gain}</li>`;
    }).join('') || '<li class="empty">Personne n\'a trouvé… 🦗</li>' : '';
    q('#bacMsg').textContent = note;
  }

  function nextRound() {
    round += 1;
    cat = cats[round - 1];
    do { letter = BAC_LETTERS[Math.floor(Math.random() * BAC_LETTERS.length)]; } while (recent.includes(letter));
    recent.push(letter);
    if (recent.length > 4) recent.shift();
    answers = new Map();
    rejects = new Map();
    done = new Set();
    verdict = new Map();
    gains = new Map();
    stage = 'show';
    deadline = 0;
    note = 'Prêts ? À vos téléphones…';
    ctx.setActions([]);
    paint();
    ctx.sync();
    const r = round;
    ctx.after(2600, () => {
      if (r !== round || stage !== 'show') return;
      stage = 'write';
      deadline = Date.now() + WRITE_TIME * 1000;
      note = 'Écrivez votre mot ! Le plus rapide gagne un point bonus ⚡';
      ctx.sfx.tick(true);
      paint();
      ctx.sync();
    });
  }

  function judge() {
    if (stage !== 'write') return;
    if (!answers.size) { score(); return; }
    const count = new Map();
    for (const a of answers.values()) count.set(a.norm, (count.get(a.norm) || 0) + 1);
    for (const a of answers.values()) a.dup = count.get(a.norm) > 1;
    stage = 'judge';
    deadline = Date.now() + JUDGE_TIME * 1000;
    note = 'On juge ! Touchez 👎 sur vos téléphones pour refuser une réponse.';
    ctx.setActions([{ id: 'next', label: '✅ Valider les réponses' }]);
    ctx.sfx.buzz();
    paint();
    ctx.sync();
  }

  function score() {
    if (!['write', 'judge'].includes(stage)) return;
    stage = 'score';
    deadline = 0;
    ctx.setActions([]);
    // Une réponse est refusée si plus de la moitié des autres joueurs ont voté contre.
    const refused = (id) => (rejects.get(id)?.size || 0) * 2 > n - 1;
    const valid = [...answers].filter(([id]) => !refused(id)).sort((a, b) => a[1].order - b[1].order);
    const count = new Map();
    for (const [, a] of valid) count.set(a.norm, (count.get(a.norm) || 0) + 1);
    for (const [id] of answers) verdict.set(id, 'no');
    valid.forEach(([id, a], i) => {
      const dup = count.get(a.norm) > 1;
      verdict.set(id, dup ? 'dup' : 'ok');
      const gain = (dup ? 1 : 2) + (i === 0 ? 1 : 0); // le plus rapide des mots acceptés gagne 1 point bonus
      gains.set(id, gain);
      pts.set(id, pts.get(id) + gain);
    });
    if (valid.length) {
      const [fid, fa] = valid[0];
      note = `⚡ ${byId.get(fid).name} dégaine « ${fa.text} » en premier !`;
      ctx.sfx.correct();
    } else {
      note = answers.size ? 'Tout a été refusé… Quelle sévérité ! 🙈' : 'Personne n\'a trouvé ! 🦗';
      ctx.sfx.sadTrombone();
    }
    paint();
    ctx.sync();
    ctx.after(4600, () => {
      if (round < ROUNDS) { nextRound(); return; }
      stage = 'over';
      const rows = starsFromScores(players, pts);
      const champ = byId.get(rows[0].id);
      ctx.finish({ headline: rows[0].stars ? `${champ.name} remporte le petit bac express ! ✍️` : 'Personne n\'a marqué… on révise son alphabet ? 😅', rows });
    });
  }

  function tick() {
    const el = q('#bacClock');
    if (!deadline) { el.textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = `⏱ ${s} s`;
    el.classList.toggle('hurry', s <= 5);
    if (s > 0) return;
    if (stage === 'write') judge();
    else if (stage === 'judge') score();
  }

  return {
    start() { nextRound(); ctx.every(250, tick); },
    action(id) { if (id === 'next' && stage === 'judge') score(); },
    onMsg(id, m) {
      if (!byId.has(id)) return;
      if (m.k === 'ans' && stage === 'write' && !answers.has(id)) {
        const text = String(m.text || '').trim().replace(/\s+/g, ' ').slice(0, 30);
        if (!text) return;
        if (initial(text) !== letter) { ctx.send(id, { k: 'no', letter }); return; }
        answers.set(id, { text, norm: normText(text), order: answers.size + 1, dup: false });
        ctx.sfx.pop();
        paint();
        ctx.sync();
        if (answers.size >= n) ctx.after(500, judge);
      } else if (m.k === 'rej' && stage === 'judge') {
        const target = String(m.id);
        if (target === id || !answers.has(target)) return;
        const set = rejects.get(target) || new Set();
        if (m.on) set.add(id); else set.delete(id);
        rejects.set(target, set);
        paint();
        ctx.sync();
      } else if (m.k === 'done' && stage === 'judge') {
        done.add(id);
        ctx.sync();
        if (done.size >= n) ctx.after(300, score);
      }
    },
    stateFor(id) {
      return {
        stage,
        round,
        rounds: ROUNDS,
        cat,
        letter,
        ms: deadline ? Math.max(0, deadline - Date.now()) : 0,
        mine: answers.get(id)?.text || null,
        list: ['judge', 'score'].includes(stage) ? [...answers].sort((a, b) => a[1].order - b[1].order).map(([pid, a]) => ({
          id: pid,
          name: byId.get(pid).name,
          emoji: byId.get(pid).emoji,
          color: byId.get(pid).color,
          text: a.text,
          me: pid === id,
          rejected: !!rejects.get(pid)?.has(id),
          verdict: verdict.get(pid) || null,
        })) : null,
        judged: done.has(id),
        gain: gains.get(id) || 0,
        pts: pts.get(id) || 0,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="bpad" data-v="wait">
      <p class="bp-ask"><span id="bpCat"></span><b id="bpLetter"></b></p>
      <p class="bp-clock" id="bpClock"></p>
      <form id="bpForm" autocomplete="off">
        <input id="bpInput" maxlength="30" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ta réponse">
        <button class="btn pink" type="submit">Envoyer</button>
      </form>
      <p class="bp-fb" id="bpFb"></p>
      <div class="bp-list" id="bpList"></div>
      <button class="btn ghost" id="bpDone" type="button">✅ J'ai fini de juger</button>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let key = '';
  let deadline = 0;

  const timer = setInterval(() => {
    q('#bpClock').textContent = deadline ? `⏱ ${Math.max(0, Math.ceil((deadline - performance.now()) / 1000))} s` : '';
  }, 250);

  q('#bpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!g || g.stage !== 'write' || g.mine) return;
    const text = q('#bpInput').value.trim();
    if (!text) return;
    if (initial(text) !== g.letter) {
      q('#bpFb').textContent = `❌ Ça doit commencer par ${g.letter} !`;
      ctx.vibrate([40, 30, 40]);
      return;
    }
    ctx.send({ k: 'ans', text });
    q('#bpFb').textContent = '…';
  });
  q('#bpList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b || b.disabled || !g || g.stage !== 'judge') return;
    ctx.send({ k: 'rej', id: b.dataset.id, on: !b.classList.contains('off') });
    ctx.vibrate(15);
  });
  q('#bpDone').addEventListener('click', () => ctx.send({ k: 'done' }));

  return {
    msg(m) {
      if (m.k === 'no') { q('#bpFb').textContent = `❌ Ça doit commencer par ${m.letter} !`; ctx.vibrate([40, 30, 40]); }
    },
    update(st) {
      g = st;
      const box = q('.bpad');
      const fresh = key !== `${st.round}`;
      key = `${st.round}`;
      deadline = st.ms ? performance.now() + st.ms : 0;
      q('#bpCat').textContent = st.cat;
      q('#bpLetter').textContent = st.letter;
      if (fresh) { q('#bpInput').value = ''; q('#bpFb').textContent = ''; }
      q('#bpInput').placeholder = `${st.letter}…`;

      const writing = st.stage === 'write' && !st.mine;
      box.dataset.v = st.stage === 'judge' ? 'judge' : st.stage === 'score' ? 'score' : writing ? 'write' : 'wait';
      if (st.stage === 'show') q('#bpFb').textContent = 'Prépare-toi…';
      else if (writing && !q('#bpFb').textContent.startsWith('❌')) q('#bpFb').textContent = 'À toi ! Le plus rapide gagne un point bonus ⚡';
      else if (st.stage === 'write' && st.mine) q('#bpFb').textContent = `✔︎ Envoyé : « ${st.mine} ». On attend les autres…`;
      else if (st.stage === 'score') q('#bpFb').textContent = st.gain ? `+${st.gain} point${st.gain > 1 ? 's' : ''} ! Tu en as ${st.pts}.` : `Pas de point cette fois. Tu en as ${st.pts}.`;
      else if (st.stage === 'judge') q('#bpFb').textContent = 'Touche une réponse pour la refuser 👎';

      q('#bpList').innerHTML = (st.list || []).map((a) => {
        const verdict = st.stage === 'score' ? (a.verdict === 'no' ? ' 👎' : a.verdict === 'dup' ? ' 👯' : ' ✅') : '';
        return `<button type="button" class="bp-item ${a.rejected ? 'off' : ''} ${a.me ? 'me' : ''}" data-id="${a.id}" style="--c:${a.color}" ${a.me || st.stage !== 'judge' ? 'disabled' : ''}>
          <span class="bp-who">${E(a.emoji)} ${a.me ? 'Toi' : E(a.name)}</span><span class="bp-word">${E(a.text)}${verdict}</span>${a.rejected ? '<span class="bp-no">👎</span>' : ''}</button>`;
      }).join('');
      const done = q('#bpDone');
      done.disabled = st.judged;
      done.textContent = st.judged ? '✅ C\'est noté' : '✅ J\'ai fini de juger';
    },
    destroy() { clearInterval(timer); },
  };
}
