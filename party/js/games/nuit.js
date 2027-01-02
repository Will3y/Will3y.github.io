// Nuit blanche : des rôles secrets, une seule nuit, des cartes qui s'échangent… puis une discussion et un vote.
// Parmi les invités se cachent des Fantômes. Deux cartes restent au grenier : personne ne sait lesquelles.
// À la fin, c'est la carte que l'on tient au matin qui compte, pas celle reçue au départ.
import * as F from '../fun.js';
import { avatar, pub } from './kit.js';

export const meta = {
  id: 'nuit',
  name: 'Nuit blanche',
  emoji: '🌙',
  color: '#818cf8',
  min: 3,
  tagline: 'Une seule nuit, des rôles secrets, et des Fantômes à démasquer.',
  rules: [
    'Chacun reçoit un rôle secret sur son téléphone. Parmi vous se cachent des Fantômes 👻. Deux cartes restent au grenier : personne ne sait lesquelles.',
    'Une seule nuit : chacun utilise son pouvoir sur son téléphone. Attention, des cartes s\'échangent… tu n\'es peut-être plus celui que tu crois !',
    'Au matin, discutez, bluffez, accusez. Puis chacun vote pour expulser un joueur.',
    'Si un Fantôme est expulsé, les Invités gagnent. Sinon, ce sont les Fantômes. C\'est ta carte du matin qui compte !',
  ],
};

const ATTIC = 2; // cartes mises de côté au grenier
const NIGHT_TIME = 60; // secondes pour agir pendant la nuit
const DAWN_TIME = 35; // secondes pour lire son souvenir de la nuit
const VOTE_TIME = 45;
const END_TIME = 40; // secondes d'affichage de la révélation finale
const talkTime = (n) => (n <= 4 ? 180 : 240); // durée de la discussion

/**
 * Les rôles. `camp` : 'guest' (Invités), 'ghost' (du côté des Fantômes) ou 'solo'.
 * `rank` sert à ranger les rôles dans l'ordre où ils agissent pendant la nuit.
 */
export const ROLES = {
  fantome: { e: '👻', n: 'Fantôme', camp: 'ghost', rank: 1, d: 'Voit les autres Fantômes. S\'il est seul, il regarde une carte du grenier.' },
  complice: { e: '🕯️', n: 'Complice', camp: 'ghost', rank: 2, d: 'Sait qui sont les Fantômes et gagne avec eux, même s\'il est expulsé.' },
  gardien: { e: '🔒', n: 'Gardien', camp: 'guest', rank: 3, d: 'Protège la carte d\'un joueur : personne ne peut la regarder ni l\'échanger cette nuit.' },
  curieux: { e: '🔦', n: 'Curieux', camp: 'guest', rank: 4, d: 'Regarde la carte d\'un joueur en début de nuit, ou les deux cartes du grenier.' },
  pickpocket: { e: '🧤', n: 'Pickpocket', camp: 'guest', rank: 5, d: 'Vole la carte d\'un de ses deux voisins, lui laisse la sienne, et regarde ce qu\'il a pris.' },
  maladroit: { e: '🤕', n: 'Maladroit', camp: 'guest', rank: 6, d: 'Inverse sans le vouloir les cartes de ses deux voisins.' },
  somnambule: { e: '😵', n: 'Somnambule', camp: 'guest', rank: 7, d: 'Échange sa carte avec une carte du grenier, sans la regarder.' },
  detective: { e: '🕵️', n: 'Détective', camp: 'guest', rank: 8, d: 'Désigne un joueur : au matin, il sait si c\'est un Fantôme ou non.' },
  comptable: { e: '🧮', n: 'Comptable', camp: 'guest', rank: 9, d: 'Au matin, il sait combien de Fantômes se trouvent parmi les joueurs.' },
  voisin: { e: '👂', n: 'Voisin attentif', camp: 'guest', rank: 10, d: 'Au matin, il sait s\'il y a un Fantôme parmi ses deux voisins.' },
  leger: { e: '🛏️', n: 'Sommeil léger', camp: 'guest', rank: 11, d: 'Au matin, il sait si sa carte a été échangée pendant la nuit.' },
  jumeau: { e: '👯', n: 'Jumeau', camp: 'guest', rank: 12, d: 'Les deux Jumeaux se reconnaissent.' },
  maire: { e: '📢', n: 'Maire', camp: 'guest', rank: 13, d: 'Son vote compte double.' },
  rancunier: { e: '🏹', n: 'Rancunier', camp: 'guest', rank: 14, d: 'S\'il est expulsé, le joueur pour qui il a voté l\'est aussi.' },
  invite: { e: '🙂', n: 'Simple invité', camp: 'guest', rank: 15, d: 'Aucun pouvoir… mais personne n\'est obligé de le croire.' },
  troublefete: { e: '🃏', n: 'Trouble-fête', camp: 'solo', rank: 16, d: 'Veut se faire expulser : s\'il y arrive, il gagne seul.' },
};
const CAMPS = { guest: '🏠 Invités', ghost: '👻 Fantômes', solo: '🃏 Seul contre tous' };
const label = (role) => `${ROLES[role].e} ${ROLES[role].n}`;

/** Les cartes d'une partie à n joueurs : n pour les joueurs, deux pour le grenier. */
export function compose(n) {
  const total = n + ATTIC;
  const deck = ['fantome', 'fantome'];
  const chance = (p) => Math.random() < p;
  const room = () => total - deck.length;
  if (n >= 7 || (n >= 5 && chance(0.55))) deck.push('complice');
  if (n >= 5 && chance(0.45)) deck.push('troublefete');
  if (n >= 6 && room() >= 5 && chance(0.4)) deck.push('jumeau', 'jumeau');
  const swaps = F.shuffle(['pickpocket', 'maladroit', 'somnambule']);
  const infos = F.shuffle(['curieux', 'detective', 'comptable', 'voisin', 'leger']);
  // Toujours au moins un rôle qui échange des cartes et deux qui renseignent : sans eux, pas d'enquête.
  for (const role of [swaps.pop(), infos.pop(), infos.pop()]) if (room() > 0) deck.push(role);
  const rest = F.shuffle([...swaps, ...infos, 'gardien', 'maire', 'rancunier', 'invite']);
  while (room() > 0) deck.push(rest.length ? rest.pop() : 'invite');
  return deck;
}

const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0] || '');
const plural = (k) => (k > 1 ? 's' : '');
/** « de Bob », mais « d'Alice ». */
const of = (nm) => (/^[aeiouyàâäéèêëîïôöùûüh]/i.test(nm) ? `d'${nm}` : `de ${nm}`);

export function createHost(ctx) {
  const players = F.shuffle(ctx.players); // l'ordre de la table : chacun a un voisin de gauche et un de droite
  const n = players.length;
  const seat = new Map(players.map((p, i) => [p.id, i]));
  // Pour les tests automatiques : un jeu de cartes imposé, dans l'ordre des places puis du grenier.
  const forced = globalThis.__nuitTest?.deck;
  const roles = forced && forced.length === n + ATTIC ? forced.slice() : F.shuffle(compose(n));
  const initial = roles.map((role, uid) => ({ uid, role })); // places 0 à n-1 : les joueurs ; n et n+1 : le grenier
  const cards = initial.slice();
  const inPlay = roles.slice().sort((a, b) => ROLES[a].rank - ROLES[b].rank);
  const left = (i) => (i + n - 1) % n;
  const right = (i) => (i + 1) % n;
  const name = (i) => players[i].name;
  const role0 = (i) => initial[i].role;
  const holders = (role) => players.map((_, i) => i).filter((i) => role0(i) === role);

  let stage = 'night'; // night → dawn → talk → vote → end
  let deadline = 0;
  const picked = new Map(); // place -> choix de la nuit, tel qu'envoyé par le téléphone
  const done = new Set(); // places qui ont validé l'étape en cours
  const memory = Array(n).fill(''); // ce que chacun a appris pendant la nuit
  const votes = new Map(); // place -> place visée, ou 'none'
  let guard = -1; // place dont la carte est protégée
  let clue = 0; // nombre de cartes qui ont changé de place
  let result = null;

  /** Ce que le rôle sait dès le début de la nuit, sans rien faire. */
  function staticInfo(i) {
    const r = role0(i);
    const ghosts = holders('fantome').filter((j) => j !== i).map(name);
    if (r === 'fantome') return ghosts.length ? `${ghosts.length > 1 ? 'Les autres Fantômes sont' : 'L\'autre Fantôme est'} ${listOf(ghosts)}.` : 'Tu es le seul Fantôme parmi les joueurs.';
    if (r === 'complice') return ghosts.length ? `${ghosts.length > 1 ? 'Les Fantômes sont' : 'Le Fantôme est'} ${listOf(ghosts)}. Protège-${ghosts.length > 1 ? 'les' : 'le'} !` : 'Aucun Fantôme parmi les joueurs : si le groupe ne te met pas dehors, tu gagnes.';
    if (r === 'jumeau') {
      const twin = holders('jumeau').find((j) => j !== i);
      return twin != null ? `Ton jumeau est ${name(twin)} : vous pouvez vous faire confiance.` : 'Ton jumeau dort au grenier : personne ne te connaît.';
    }
    if (r === 'maire') return 'Ton vote comptera double.';
    if (r === 'rancunier') return 'Si le groupe te met dehors, la personne pour qui tu as voté partira avec toi.';
    if (r === 'troublefete') return 'Fais-toi accuser… sans que ça se voie !';
    return '';
  }

  /** Ce que le joueur doit choisir pendant la nuit. */
  function need(i) {
    const r = role0(i);
    if (r === 'fantome') return holders('fantome').length > 1 ? { t: 'none' } : { t: 'attic', label: 'Quelle carte du grenier regardes-tu ?' };
    if (r === 'gardien') return { t: 'player', self: true, label: 'Quelle carte protèges-tu ?' };
    if (r === 'curieux') return { t: 'player', attic: true, label: 'Que regardes-tu ?' };
    if (r === 'detective') return { t: 'player', label: 'Sur qui enquêtes-tu ?' };
    if (r === 'pickpocket') return { t: 'neighbor', label: 'À quel voisin voles-tu sa carte ?' };
    if (r === 'somnambule') return { t: 'attic', label: 'Avec quelle carte du grenier échanges-tu la tienne ?' };
    return { t: 'none' };
  }

  /** Le choix envoyé par le téléphone, traduit en place (ou null s'il n'est pas valable). */
  function target(i) {
    const v = picked.get(i);
    const spec = need(i);
    if (v == null) return null;
    if (spec.t === 'attic') return v === 'a0' ? 0 : v === 'a1' ? 1 : null;
    if (spec.t === 'neighbor') return v === 'L' ? left(i) : v === 'R' ? right(i) : null;
    if (spec.t === 'player') {
      if (v === 'attic') return spec.attic ? 'attic' : null;
      const j = seat.get(v);
      return j == null || (j === i && !spec.self) ? null : j;
    }
    return null;
  }

  /** La nuit est finie : on applique les pouvoirs dans l'ordre, et chacun reçoit son souvenir. */
  function resolve() {
    const swap = (a, b) => { const t = cards[a]; cards[a] = cards[b]; cards[b] = t; };
    const each = (role, fn) => holders(role).forEach((i) => { memory[i] = fn(i, target(i)); });
    // 1. Le Gardien protège une carte.
    each('gardien', (i, c) => {
      if (c == null) return 'Tu n\'as protégé personne cette nuit.';
      guard = c;
      return c === i ? 'Tu as protégé ta propre carte.' : `Tu as protégé la carte ${of(name(c))}.`;
    });
    // 2. Un Fantôme seul et le Curieux regardent, avant tout échange.
    each('fantome', (i, c) => {
      if (need(i).t !== 'attic') return staticInfo(i);
      return c == null ? 'Tu es le seul Fantôme, et tu n\'as rien regardé au grenier.' : `Tu es le seul Fantôme. Au grenier, tu as vu : ${label(cards[n + c].role)}.`;
    });
    each('curieux', (i, c) => {
      if (c == null) return 'Tu n\'as rien regardé cette nuit.';
      if (c === 'attic') return `Au grenier, il y a : ${label(cards[n].role)} et ${label(cards[n + 1].role)}.`;
      if (c === guard) return `La carte ${of(name(c))} était protégée : tu n'as rien vu.`;
      return `En début de nuit, ${name(c)} était ${label(cards[c].role)}.`;
    });
    // 3. Le Pickpocket vole un voisin.
    each('pickpocket', (i, c) => {
      if (c == null) return 'Tu n\'as rien volé cette nuit : tu gardes ta carte.';
      if (guard === c || guard === i) return 'Une carte était protégée : ton vol a échoué, tu gardes ta carte.';
      swap(i, c);
      return `Tu as volé la carte ${of(name(c))} : tu es maintenant ${label(cards[i].role)} !`;
    });
    // 4. Le Maladroit inverse les cartes de ses voisins.
    each('maladroit', (i) => {
      const a = left(i);
      const b = right(i);
      if (guard === a || guard === b) return `Tu as failli inverser les cartes ${of(name(a))} et ${of(name(b))}, mais l'une d'elles était protégée.`;
      swap(a, b);
      return `Tu as inversé les cartes ${of(name(a))} et ${of(name(b))}, sans qu'ils le sachent !`;
    });
    // 5. Le Somnambule échange sa carte avec le grenier.
    each('somnambule', (i, c) => {
      if (c == null) return 'Tu as dormi d\'une traite : tu n\'as pas échangé ta carte.';
      if (guard === i) return 'Ta carte était protégée : tu ne l\'as pas échangée.';
      swap(i, n + c);
      return 'Tu as échangé ta carte avec une carte du grenier. Tu ne sais pas ce que tu es devenu !';
    });
    // 6. Au matin : ceux qui apprennent quelque chose une fois les échanges terminés.
    const isGhost = (j) => cards[j].role === 'fantome';
    const ghosts = players.filter((_, j) => isGhost(j)).length;
    each('detective', (i, c) => {
      if (c == null) return 'Tu n\'as enquêté sur personne cette nuit.';
      if (c === guard) return `La carte ${of(name(c))} était protégée : ton enquête n'a rien donné.`;
      return `Ce matin, ${name(c)} ${isGhost(c) ? 'EST un Fantôme' : 'n\'est PAS un Fantôme'}.`;
    });
    each('comptable', () => (ghosts ? `Ce matin, il y a ${ghosts} Fantôme${plural(ghosts)} parmi les joueurs.` : 'Ce matin, il n\'y a AUCUN Fantôme parmi les joueurs.'));
    each('voisin', (i) => `Ce matin, ${isGhost(left(i)) || isGhost(right(i)) ? 'il y a au moins un Fantôme' : 'il n\'y a AUCUN Fantôme'} parmi tes voisins, ${name(left(i))} et ${name(right(i))}.`);
    each('leger', (i) => (cards[i].uid !== initial[i].uid ? 'Quelqu\'un a échangé ta carte cette nuit ! Tu ne sais pas ce que tu es devenu.' : 'Personne n\'a touché à ta carte cette nuit.'));
    // Les autres gardent ce qu'ils savaient au départ.
    players.forEach((_, i) => { if (!memory[i]) memory[i] = staticInfo(i) || 'Tu as dormi comme un loir : rien à signaler.'; });
    clue = cards.filter((c, k) => c.uid !== initial[k].uid).length;
  }

  /** Le dépouillement : qui est expulsé, et qui gagne. */
  function count() {
    const final = (i) => cards[i].role;
    const tally = new Map();
    const received = players.map(() => []);
    for (const [i, t] of votes) {
      tally.set(t, (tally.get(t) || 0) + (final(i) === 'maire' ? 2 : 1));
      if (t !== 'none') received[t].push(i);
    }
    const top = Math.max(0, ...players.map((_, j) => tally.get(j) || 0));
    // Il faut au moins deux voix, et plus que « Personne », pour expulser quelqu'un.
    const out = new Set(top >= 2 && top > (tally.get('none') || 0) ? players.map((_, j) => j).filter((j) => (tally.get(j) || 0) === top) : []);
    let dragged = null;
    for (const j of [...out]) {
      const t = votes.get(j);
      if (final(j) === 'rancunier' && t != null && t !== 'none' && !out.has(t)) { out.add(t); dragged = { by: j, who: t }; }
    }
    const everyone = players.map((_, j) => j);
    const ghosts = everyone.filter((j) => final(j) === 'fantome');
    const helpers = everyone.filter((j) => final(j) === 'complice');
    const jokers = everyone.filter((j) => final(j) === 'troublefete');
    const hit = (list) => list.some((j) => out.has(j));
    const soloWin = hit(jokers);
    let guestsWin;
    let ghostsWin;
    let headline;
    if (ghosts.length) {
      guestsWin = hit(ghosts);
      ghostsWin = !guestsWin && !soloWin;
      headline = guestsWin ? `🏠 Un Fantôme est expulsé : les Invités gagnent !` : ghostsWin ? '👻 Aucun Fantôme expulsé : les Fantômes gagnent !' : '';
    } else if (helpers.length) {
      guestsWin = hit(helpers);
      ghostsWin = !guestsWin && !soloWin;
      headline = guestsWin ? '🏠 Aucun Fantôme cette nuit, et le Complice est expulsé : les Invités gagnent !' : ghostsWin ? '🕯️ Aucun Fantôme cette nuit, mais le Complice s\'en sort : il gagne !' : '';
    } else {
      guestsWin = out.size === 0;
      ghostsWin = false;
      headline = guestsWin ? '🏠 Il n\'y avait aucun Fantôme, et vous n\'avez expulsé personne : les Invités gagnent !' : soloWin ? '' : '😱 Il n\'y avait aucun Fantôme… et vous avez expulsé un innocent. Tout le monde a perdu !';
    }
    if (soloWin) headline = `🃏 ${listOf(jokers.filter((j) => out.has(j)).map(name))} voulait se faire expulser : le Trouble-fête gagne${guestsWin ? ', et les Invités aussi' : ' seul'} !`;
    const winners = everyone.filter((j) => {
      const camp = ROLES[final(j)].camp;
      return camp === 'solo' ? out.has(j) : camp === 'ghost' ? ghostsWin : guestsWin;
    });
    result = {
      out: [...out],
      dragged,
      winners,
      headline,
      table: players.map((p, j) => ({
        ...pub(p), from: role0(j), to: final(j), votes: tally.get(j) || 0, by: received[j].map((k) => pub(players[k])),
        vote: votes.has(j) ? (votes.get(j) === 'none' ? 'Personne' : name(votes.get(j))) : '—',
        out: out.has(j), win: winners.includes(j),
      })),
      attic: [cards[n].role, cards[n + 1].role],
      nobody: tally.get('none') || 0,
    };
  }

  ctx.el.innerHTML = `
    <div class="nb">
      <div class="nb-head"><span id="nbPhase"></span><span class="nb-clock" id="nbClock"></span></div>
      <p class="nb-big" id="nbBig"></p>
      <p class="nb-sub" id="nbSub"></p>
      <div class="nb-ring" id="nbRing"></div>
      <p class="nb-note">↔ Chacun a pour voisins les joueurs à sa gauche et à sa droite. Le premier et le dernier de la ligne sont voisins aussi.</p>
      <p class="nb-clue" id="nbClue"></p>
      <div class="nb-roles" id="nbRoles"></div>
      <div class="nb-table" id="nbTable"></div>
    </div>`;
  const q = (s) => ctx.el.querySelector(s);

  // Les rôles en jeu (grenier compris), dans l'ordre de la nuit. Les doublons sont regroupés.
  const unique = [...new Set(inPlay)];
  q('#nbRoles').innerHTML = `<h3>Les ${n + ATTIC} cartes de cette nuit (dont 2 au grenier)</h3><div class="nb-cards">${unique.map((r) => {
    const k = inPlay.filter((x) => x === r).length;
    return `<div class="nb-role" data-camp="${ROLES[r].camp}"><span class="nb-re">${ROLES[r].e}</span><b>${ROLES[r].n}${k > 1 ? ` ×${k}` : ''}</b><i>${F.esc(ROLES[r].d)}</i></div>`;
  }).join('')}</div>`;

  function paint() {
    const root = q('.nb');
    root.dataset.stage = stage;
    root.dataset.many = n > 6 ? '1' : '0';
    const phase = { night: '🌙 La nuit', dawn: '🌅 Le matin', talk: '💬 La discussion', vote: '🗳️ Le vote', end: '🎭 La révélation' }[stage];
    q('#nbPhase').textContent = phase;
    const big = q('#nbBig');
    const sub = q('#nbSub');
    if (stage === 'night') { big.textContent = 'La nuit tombe…'; sub.textContent = 'Chacun découvre son rôle et agit en secret sur son téléphone. Chut !'; }
    if (stage === 'dawn') { big.textContent = 'Le jour se lève !'; sub.textContent = 'Lisez sur votre téléphone ce dont vous vous souvenez de la nuit.'; }
    if (stage === 'talk') sub.textContent = 'Qui est un Fantôme ? Discutez, bluffez, accusez ! Le vote arrive à la fin du chrono.';
    if (stage === 'vote') { big.textContent = 'Votez !'; sub.textContent = 'Chacun désigne en secret le joueur à expulser… ou personne.'; }
    if (stage === 'end') { big.textContent = result.headline; sub.textContent = result.out.length ? `🚪 Dehors : ${listOf(result.out.map(name))}.${result.dragged ? ` ${name(result.dragged.by)} est rancunier : ${name(result.dragged.who)} part aussi.` : ''}` : 'Personne n\'est mis dehors.'; }
    const tick = { night: '✓ a agi', dawn: '✓ a lu', talk: '✋ prêt', vote: '✓ a voté' }[stage];
    q('#nbRing').innerHTML = players.map((p, i) => {
      const ok = stage === 'vote' ? votes.has(i) : done.has(i);
      return `<div class="nb-p ${ok ? 'ok' : ''}" style="--c:${p.color}">${avatar(p, 'big')}<b>${F.esc(p.name)}</b><span>${ok ? tick : '…'}</span></div>`;
    }).join('<span class="nb-link" aria-hidden="true">↔</span>');
    q('#nbClue').textContent = stage === 'night' ? '' : clue ? `🔎 Indice pour tous : cette nuit, ${clue} carte${plural(clue)} ${clue > 1 ? 'ont' : 'a'} changé de place (grenier compris).` : '🔎 Indice pour tous : cette nuit, aucune carte n\'a changé de place.';
    q('#nbTable').innerHTML = stage === 'end' ? `${result.table.map((t) => `
      <div class="nb-row ${t.out ? 'out' : ''} ${t.win ? 'win' : ''}" style="--c:${t.color}">
        <span class="av" style="--c:${t.color}">${F.esc(t.emoji)}</span><b class="nb-name">${F.esc(t.name)}</b>
        <span class="nb-cardline">${t.from === t.to ? '' : `<s>${label(t.from)}</s> → `}<b class="${t.from === t.to ? '' : 'changed'}" data-camp="${ROLES[t.to].camp}">${label(t.to)}</b></span>
        <span class="nb-votes">${t.votes} voix</span><span class="nb-tag">${t.out ? '🚪 dehors' : ''}${t.win ? ' 🏆' : ''}</span>
      </div>`).join('')}<p class="nb-attic">🏚️ Au grenier : ${label(result.attic[0])} et ${label(result.attic[1])}${result.nobody ? ` · ${result.nobody} voix pour « Personne »` : ''}</p>` : '';
  }

  function go(next, seconds, actions) {
    stage = next;
    done.clear();
    deadline = Date.now() + seconds * 1000;
    ctx.setActions(actions);
    paint();
    ctx.sync();
  }

  function endNight() {
    if (stage !== 'night') return;
    resolve();
    ctx.sfx.correct();
    go('dawn', DAWN_TIME, [{ id: 'next', label: '⏭ Passer à la discussion' }]);
  }
  function startTalk() {
    if (stage !== 'dawn') return;
    ctx.sfx.buzz();
    go('talk', talkTime(n), [{ id: 'next', label: '🗳️ Passer au vote' }]);
  }
  function startVote() {
    if (stage !== 'talk') return;
    ctx.sfx.tick(true);
    go('vote', VOTE_TIME, [{ id: 'next', label: '⏭ Dépouiller les votes' }]);
  }
  function endVote() {
    if (stage !== 'vote') return;
    count();
    if (result.winners.length) { ctx.sfx.fanfare(); ctx.confetti({ count: 160 }); } else ctx.sfx.sadTrombone();
    go('end', END_TIME, [{ id: 'next', label: '➡️ Voir les étoiles' }]);
  }
  function finish() {
    if (stage !== 'end') return;
    stage = 'over';
    ctx.finish({
      headline: result.headline,
      rows: result.table.map((t) => ({
        id: t.id,
        stars: t.win ? (ROLES[t.to].camp === 'solo' ? 3 : 2) : 0,
        note: `${t.from === t.to ? label(t.to) : `${label(t.from)} devenu ${label(t.to)}`}${t.out ? ' · dehors 🚪' : ''}`,
      })).sort((a, b) => b.stars - a.stars),
    });
  }
  const advance = () => ({ night: endNight, dawn: startTalk, talk: startVote, vote: endVote, end: finish }[stage]?.());

  function tick() {
    const el = q('#nbClock');
    if (stage === 'over') return;
    const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const text = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`;
    el.textContent = stage === 'end' ? '' : `⏱ ${text}`;
    el.classList.toggle('hurry', s <= 10);
    if (stage === 'talk') q('#nbBig').textContent = text;
    if (s <= 0) advance();
  }

  /** Tout le monde a validé : on enchaîne, après un instant pour un dernier changement d'avis. */
  function maybeAdvance(size) {
    const s = stage;
    if (size >= n) ctx.after(1300, () => { if (stage === s && (s === 'vote' ? votes.size : done.size) >= n) advance(); });
  }

  return {
    start() {
      deadline = Date.now() + NIGHT_TIME * 1000;
      ctx.setActions([{ id: 'next', label: '⏭ Finir la nuit' }]);
      paint();
      ctx.sync();
      ctx.every(250, tick);
    },
    action(id) { if (id === 'next') advance(); },
    onMsg(id, m) {
      const i = seat.get(id);
      if (i == null) return;
      if (stage === 'night' && m.k === 'pick') {
        picked.set(i, String(m.v));
        if (target(i) == null) { picked.delete(i); return; }
        done.add(i);
      } else if (m.k === 'ok' && ['night', 'dawn', 'talk'].includes(stage)) {
        if (stage === 'night' && need(i).t !== 'none' && target(i) == null) return; // il faut d'abord choisir
        done.add(i);
      } else if (stage === 'vote' && m.k === 'vote') {
        const t = m.v === 'none' ? 'none' : seat.get(String(m.v));
        if (t == null || t === i) return;
        if (!votes.has(i)) ctx.sfx.pop();
        votes.set(i, t);
      } else return;
      paint();
      ctx.sync();
      maybeAdvance(stage === 'vote' ? votes.size : done.size);
    },
    stateFor(id) {
      const i = seat.get(id);
      const base = {
        stage,
        n,
        ms: Math.max(0, deadline - Date.now()),
        roles: inPlay,
        players: players.map(pub),
        count: stage === 'vote' ? votes.size : done.size,
        clue: stage === 'night' ? null : clue,
      };
      if (i == null) return base;
      // Chacun ne reçoit que son propre rôle de départ et son propre souvenir. Tout n'est dévoilé qu'à la fin.
      return {
        ...base,
        seat: i,
        role: role0(i),
        info: staticInfo(i),
        need: stage === 'night' ? need(i) : null,
        left: pub(players[left(i)]),
        right: pub(players[right(i)]),
        pick: picked.get(i) || null,
        done: done.has(i),
        memory: stage === 'night' ? '' : memory[i],
        vote: votes.has(i) ? (votes.get(i) === 'none' ? 'none' : players[votes.get(i)].id) : null,
        end: stage === 'end' ? { headline: result.headline, win: result.winners.includes(i), final: cards[i].role, out: result.out.includes(i), table: result.table, attic: result.attic } : null,
      };
    },
  };
}

export function createPad(ctx) {
  ctx.root.innerHTML = `
    <div class="nbpad">
      <p class="nbp-top"><span id="nbpTop"></span><span id="nbpClock"></span></p>
      <button type="button" class="btn ghost nbp-peek" id="nbpPeek" hidden></button>
      <div class="nbp-secret" id="nbpSecret">
        <div class="nbp-card" id="nbpCard"></div>
        <p class="nbp-memory" id="nbpMemory"></p>
      </div>
      <p class="nbp-info" id="nbpInfo"></p>
      <div class="nbp-choices" id="nbpChoices"></div>
      <button class="btn pink" id="nbpOk" type="button" hidden></button>
      <details class="nbp-roles" id="nbpRoles"><summary>📖 Les rôles de cette nuit</summary><div id="nbpRoleList"></div></details>
    </div>`;
  const q = (s) => ctx.root.querySelector(s);
  const E = ctx.esc;
  let g = null;
  let deadline = 0;
  let open = false; // pendant la discussion, le rôle est caché tant qu'on ne demande pas à le voir
  let listKey = '';

  const timer = setInterval(() => {
    if (!deadline) { q('#nbpClock').textContent = ''; return; }
    const s = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    q('#nbpClock').textContent = `⏱ ${s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`}`;
  }, 250);

  q('#nbpChoices').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b || b.disabled || !g) return;
    ctx.send(g.stage === 'vote' ? { k: 'vote', v: b.dataset.v } : { k: 'pick', v: b.dataset.v });
    ctx.vibrate(15);
  });
  q('#nbpOk').addEventListener('click', () => ctx.send({ k: 'ok' }));
  q('#nbpPeek').addEventListener('click', () => { open = !open; if (g) draw(); });

  const choice = (v, text, on, color) => `<button type="button" class="nbp-c ${on ? 'on' : ''}" data-v="${v}" ${color ? `style="--c:${color}"` : ''}>${text}</button>`;
  const person = (p, on, text) => choice(p.id, `<span>${E(p.emoji)}</span><b>${text || E(p.name)}</b>`, on, p.color);

  function draw() {
    const st = g;
    const r = ROLES[st.role];
    const box = q('.nbpad');
    box.dataset.stage = st.stage;
    deadline = st.stage === 'end' ? 0 : performance.now() + st.ms;
    const secretShown = ['night', 'dawn', 'end'].includes(st.stage) || open;
    q('#nbpTop').textContent = { night: '🌙 La nuit', dawn: '🌅 Le matin', talk: '💬 La discussion', vote: '🗳️ Le vote', end: '🎭 La révélation' }[st.stage] || '';

    // Le rôle et le souvenir : visibles la nuit et au matin, repliés ensuite pour éviter les regards indiscrets.
    const peek = q('#nbpPeek');
    peek.hidden = !['talk', 'vote'].includes(st.stage);
    peek.textContent = open ? '🙈 Cacher mon rôle' : '👁 Revoir mon rôle et mon souvenir';
    q('#nbpSecret').hidden = !secretShown;
    const shownRole = st.stage === 'end' ? st.end.final : st.role;
    const sr = ROLES[shownRole];
    q('#nbpCard').dataset.camp = sr.camp;
    q('#nbpCard').innerHTML = `<span class="nbp-e">${sr.e}</span><div><b>${st.stage === 'end' ? 'Ce matin, tu étais : ' : ''}${sr.n}</b><span class="nbp-camp">${CAMPS[sr.camp]}</span><i>${E(sr.d)}</i></div>`;
    q('#nbpMemory').textContent = st.stage === 'night' ? st.info : st.stage === 'end' ? (shownRole === st.role ? 'Ta carte n\'a pas changé pendant la nuit.' : `Au départ, tu étais ${r.e} ${r.n}.`) : st.memory;
    q('#nbpMemory').hidden = !q('#nbpMemory').textContent;

    const others = st.players.filter((p) => p.id !== ctx.me?.id);
    let info = '';
    let choices = '';
    let ok = '';
    if (st.stage === 'night') {
      const need = st.need || { t: 'none' };
      if (need.t === 'player') {
        const me = st.players.find((p) => p.id === ctx.me?.id);
        choices = `${need.self && me ? person(me, st.pick === me.id, 'Moi') : ''}${others.map((p) => person(p, st.pick === p.id)).join('')}${need.attic ? choice('attic', '<span>🏚️</span><b>Les 2 cartes du grenier</b>', st.pick === 'attic') : ''}`;
      } else if (need.t === 'neighbor') {
        choices = `${choice('L', `<span>⬅️ ${E(st.left.emoji)}</span><b>${E(st.left.name)}</b>`, st.pick === 'L', st.left.color)}${choice('R', `<span>${E(st.right.emoji)} ➡️</span><b>${E(st.right.name)}</b>`, st.pick === 'R', st.right.color)}`;
      } else if (need.t === 'attic') {
        choices = `${choice('a0', '<span>🏚️</span><b>Carte de gauche</b>', st.pick === 'a0')}${choice('a1', '<span>🏚️</span><b>Carte de droite</b>', st.pick === 'a1')}`;
      }
      info = need.t === 'none' ? (st.done ? '😴 Tu dors. On attend les autres…' : 'Rien à faire cette nuit. Touche le bouton, puis fais semblant de réfléchir !')
        : st.pick ? '✔︎ C\'est noté. Tu peux encore changer d\'avis. Le résultat arrive au matin.' : need.label;
      if (need.t === 'none' && !st.done) ok = '😴 Compris, je dors';
    } else if (st.stage === 'dawn') {
      info = st.done ? 'On attend que tout le monde ait lu…' : 'Retiens bien ce souvenir : c\'est tout ce que tu sais.';
      if (!st.done) ok = '✅ J\'ai lu';
    } else if (st.stage === 'talk') {
      info = st.done ? `✋ Prêt à voter (${st.count}/${st.n}).` : 'Discute, bluffe, accuse ! Ta carte a peut-être changé pendant la nuit…';
      if (!st.done) ok = '✋ On peut voter';
    } else if (st.stage === 'vote') {
      choices = `${others.map((p) => person(p, st.vote === p.id)).join('')}${choice('none', '<span>🤷</span><b>Personne</b>', st.vote === 'none')}`;
      info = st.vote ? `✔︎ Vote enregistré (${st.count}/${st.n}). Tu peux encore changer.` : 'Qui veux-tu expulser ?';
    } else if (st.stage === 'end') {
      info = `${st.end.win ? '🏆 Tu as gagné !' : '😵 Perdu…'}${st.end.out ? ' Le groupe t\'a mis dehors 🚪.' : ''} ${st.end.headline}`;
    }
    q('#nbpInfo').textContent = info;
    const list = q('#nbpChoices');
    if (list.dataset.k !== choices) { list.dataset.k = choices; list.innerHTML = choices; }
    list.dataset.n = String((choices.match(/<button/g) || []).length);
    const okBtn = q('#nbpOk');
    okBtn.hidden = !ok;
    okBtn.textContent = ok;

    // L'aide-mémoire des rôles en jeu (grenier compris).
    const key = st.roles.join(',');
    if (key !== listKey) {
      listKey = key;
      q('#nbpRoleList').innerHTML = [...new Set(st.roles)].map((x) => {
        const k = st.roles.filter((y) => y === x).length;
        return `<p data-camp="${ROLES[x].camp}"><b>${ROLES[x].e} ${ROLES[x].n}${k > 1 ? ` ×${k}` : ''}</b> ${E(ROLES[x].d)}</p>`;
      }).join('');
    }
  }

  return {
    update(st) {
      if (st.role == null) return;
      if (g && g.stage !== st.stage) open = false;
      g = st;
      draw();
    },
    destroy() { clearInterval(timer); },
  };
}
