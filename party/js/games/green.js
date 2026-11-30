// Feu vert : un jeu de réflexes. On tape dès que le feu passe au vert… et pas avant.
import * as F from '../fun.js';
import { avatar, clamp, starsFromScores } from './kit.js';

export const meta = {
  id: 'green',
  name: 'Feu vert',
  emoji: '🚦',
  color: '#3ddc97',
  min: 1,
  tagline: 'Tape dès que c\'est vert. Pas avant !',
  rules: [
    'Regarde ton téléphone : il est rouge, puis il passe au VERT.',
    'Tape le plus vite possible dès qu\'il est vert. Trop tôt = faux départ !',
    'Attention au feu orange : c\'est un piège, on ne tape pas.',
    '5 manches. Les 3 plus rapides de chaque manche marquent 3, 2 et 1 points.',
  ],
};

const ROUNDS = 5;

export function createHost(ctx) {
  const players = ctx.players;
  const pts = new Map(players.map((p) => [p.id, 0]));
  const best = new Map();
  let round = 0;
  let stage = 'idle'; // wait → go → result … → over
  let light = 'off';
  let res = new Map(); // id -> { ms } | { early: true }

  ctx.el.innerHTML = `
    <div class="gl">
      <div class="gl-light" id="glLight" data-l="off"><i class="r"></i><i class="o"></i><i class="g"></i></div>
      <div class="gl-side">
        <p class="gl-round" id="glRound"></p>
        <p class="gl-msg" id="glMsg"></p>
        <ul class="gl-list" id="glList"></ul>
      </div>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);
  const msg = (t) => { q('#glMsg').textContent = t; };
  const setLight = (l) => { light = l; q('#glLight').dataset.l = l; };

  function list(gains) {
    const order = stage === 'result'
      ? players.slice().sort((a, b) => (res.get(a.id)?.ms ?? 1e9) - (res.get(b.id)?.ms ?? 1e9))
      : players;
    q('#glList').innerHTML = order.map((p) => {
      const r = res.get(p.id);
      const status = r?.early ? '<span class="gl-st bad">🙈 faux départ</span>'
        : r?.ms != null ? `<span class="gl-st ok">⚡ ${stage === 'result' ? `${r.ms} ms` : 'tapé !'}</span>`
          : `<span class="gl-st">${stage === 'result' ? '😴 trop lent' : '…'}</span>`;
      const gain = gains?.get(p.id) ? `<span class="gl-gain">+${gains.get(p.id)}</span>` : '';
      return `<li style="--c:${p.color}">${avatar(p)}<b>${F.esc(p.name)}</b>${status}${gain}<span class="gl-pts">${pts.get(p.id)}</span></li>`;
    }).join('');
  }

  function startRound() {
    round += 1;
    const r = round;
    res = new Map();
    stage = 'wait';
    setLight('red');
    q('#glRound').textContent = `Manche ${round} / ${ROUNDS}`;
    msg('Attention… tapez dès que c\'est VERT !');
    list();
    ctx.sync();
    const delay = 2200 + Math.random() * 3500;
    if (round >= 2 && Math.random() < 0.5) {
      // Le piège : un petit coup d'orange avant le vert.
      const at = 700 + Math.random() * (delay - 1700);
      ctx.after(at, () => {
        if (r !== round || stage !== 'wait') return;
        setLight('orange');
        ctx.sendAll({ k: 'decoy', on: 1, r });
        ctx.after(650, () => {
          if (r !== round || stage !== 'wait') return;
          setLight('red');
          ctx.sendAll({ k: 'decoy', on: 0, r });
        });
      });
    }
    ctx.after(delay, () => go(r));
  }

  function go(r) {
    if (r !== round || stage !== 'wait') return;
    stage = 'go';
    setLight('green');
    msg('TAPEZ !!!');
    ctx.sfx.tick(true);
    ctx.sendAll({ k: 'go', r });
    ctx.sync();
    ctx.after(3000, () => endRound(r));
  }

  function endRound(r) {
    if (r !== round || !['wait', 'go'].includes(stage)) return;
    stage = 'result';
    setLight('off');
    const valid = players.filter((p) => res.get(p.id)?.ms != null).sort((a, b) => res.get(a.id).ms - res.get(b.id).ms);
    const gains = new Map();
    valid.forEach((p, i) => {
      const gain = [3, 2, 1][i] || 0;
      if (gain) { gains.set(p.id, gain); pts.set(p.id, pts.get(p.id) + gain); }
      const ms = res.get(p.id).ms;
      if (!best.has(p.id) || ms < best.get(p.id)) best.set(p.id, ms);
    });
    if (valid.length) {
      msg(`⚡ ${valid[0].name} : ${res.get(valid[0].id).ms} ms !`);
      ctx.sfx.correct();
    } else {
      msg('Personne ?! 🦗');
      ctx.sfx.sadTrombone();
    }
    list(gains);
    ctx.sync();
    ctx.after(4500, () => (round >= ROUNDS ? finish() : startRound()));
  }

  function finish() {
    stage = 'over';
    const record = [...best.entries()].sort((a, b) => a[1] - b[1])[0];
    const recName = record ? players.find((p) => p.id === record[0])?.name : null;
    const rows = starsFromScores(players, pts, (p, score) => `${score} pt${score > 1 ? 's' : ''}${best.has(p.id) ? ` · record ${best.get(p.id)} ms` : ''}`);
    const win = players.find((p) => p.id === rows[0].id);
    ctx.finish({
      headline: `${rows[0].stars ? `${win.name} a les meilleurs réflexes !` : 'Personne n\'a marqué… 😅'}${recName ? ` ⚡ Record : ${recName} en ${record[1]} ms` : ''}`,
      rows,
    });
  }

  return {
    start() { ctx.after(600, startRound); },
    onMsg(id, m) {
      if (!pts.has(id) || m.r !== round || res.has(id)) return;
      if (m.k === 'rt' && stage === 'go') {
        res.set(id, { ms: clamp(Math.round(Number(m.ms) || 0), 1, 9999) });
        list();
        if (players.every((p) => res.has(p.id))) ctx.after(300, () => endRound(round));
      } else if (m.k === 'early' && ['wait', 'go'].includes(stage)) {
        res.set(id, { early: true });
        ctx.sfx.pop();
        list();
        if (players.every((p) => res.has(p.id))) ctx.after(600, () => endRound(round));
      }
    },
    stateFor(id) {
      return { round, rounds: ROUNDS, stage, light, mine: res.get(id) || null, pts: pts.get(id) || 0 };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <button class="gpad" id="gPad" data-s="idle" type="button">
      <span class="gp-big" id="gpBig">🚦</span>
      <span class="gp-sub" id="gpSub">Prépare-toi…</span>
    </button>`;
  const el = ctx.root.querySelector('#gPad');
  const big = ctx.root.querySelector('#gpBig');
  const sub = ctx.root.querySelector('#gpSub');
  let round = 0;
  let s = 'idle';
  let t0 = 0;

  function show(state, b, t) {
    s = state;
    el.dataset.s = state;
    big.textContent = b;
    sub.textContent = t;
  }

  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (s === 'go') {
      const ms = Math.max(1, Math.round(performance.now() - t0));
      ctx.send({ k: 'rt', r: round, ms });
      show('done', `⚡ ${ms} ms`, 'Bien joué ! On attend les autres…');
      ctx.vibrate(30);
    } else if (s === 'wait' || s === 'decoy') {
      ctx.send({ k: 'early', r: round });
      show('early', '🙈', 'Faux départ ! Tu passes ton tour pour cette manche.');
      ctx.vibrate([60, 40, 60]);
    }
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  const goNow = (r) => { round = r; t0 = performance.now(); show('go', 'TAPE !', ''); };

  return {
    msg(m) {
      if (m.k === 'go') {
        if (s === 'wait' || s === 'decoy' || s === 'idle') goNow(m.r);
      } else if (m.k === 'decoy' && m.r === round) {
        if (m.on && s === 'wait') show('decoy', 'PAS ENCORE !', '🟠 C\'est un piège…');
        else if (!m.on && s === 'decoy') show('wait', 'ATTENDS…', 'Tape dès que c\'est VERT');
      }
    },
    update(g) {
      if (g.stage === 'wait') {
        if (g.round !== round || s === 'idle' || s === 'result') {
          round = g.round;
          if (g.mine?.early) show('early', '🙈', 'Faux départ ! Tu passes ton tour pour cette manche.');
          else show('wait', 'ATTENDS…', 'Tape dès que c\'est VERT');
        }
      } else if (g.stage === 'go') {
        if (g.mine?.early) show('early', '🙈', 'Faux départ !');
        else if (g.mine?.ms != null) { if (s !== 'done') show('done', `⚡ ${g.mine.ms} ms`, 'On attend les autres…'); }
        else if (s !== 'go' && s !== 'done' && s !== 'early') goNow(g.round);
      } else if (g.stage === 'result' || g.stage === 'over') {
        const m = g.mine;
        show('result', m?.ms != null ? `⚡ ${m.ms} ms` : m?.early ? '🙈' : '😴', `Tu as ${g.pts} point${g.pts > 1 ? 's' : ''} · manche ${g.round}/${g.rounds}`);
      }
    },
    destroy() {},
  };
}
