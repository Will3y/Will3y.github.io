// Dessin des QR codes en SVG, en deux styles.
//
// « classique » : carrés noirs, niveau de correction M.
// « cassette »  : modules arrondis à l'encre bleue, et la lettre de la face
//                 dans une pastille au centre.
//
// La pastille recouvre une partie du code : le style « cassette » utilise donc
// un niveau de correction élevé (Q, jusqu'à 25 % du code illisible), et ne
// touche ni aux trois grands repères ni à la marge blanche. Tout ce qui sert
// à la lecture reste foncé sur fond blanc.
//
// Ces réglages (taille, niveau Q, pastille de 5 modules, repères carrés) ont
// été retenus après des essais de lecture en conditions dégradées avec trois
// décodeurs : ils se lisent presque aussi bien que le style classique.

import qrcode from '../vendor/qrcode.mjs';

export const MARGIN = 4;      // marge blanche obligatoire autour d'un QR code, en modules
const INK = '#1f2a44';        // l'encre de l'étiquette
const BADGE = '#e0532b';      // la pastille de la face
const ROUND = 0.45;           // arrondi d'un module (0,5 = rond)
const HOLE = 7;               // côté de la zone dégagée au centre, en modules
const EYE = 0.95;             // arrondi du cœur des trois grands repères

function matrix(text, level, type) {
  const build = (t) => {
    const qr = qrcode(t, level);
    qr.addData(text);
    qr.make();
    return qr;
  };
  if (!type) return build(0);
  try {
    return build(type);   // taille fixe : les deux faces ont le même nombre de modules
  } catch (e) {
    return build(0);      // adresse trop longue pour cette taille : on laisse grandir
  }
}

const svg = (size, label, body, crisp) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${crisp ? ' shape-rendering="crispEdges"' : ''} role="img" aria-label="${label}"><rect width="${size}" height="${size}" fill="#fff"/>${body}</svg>`;

function classic(text) {
  const qr = matrix(text, 'M', 0);
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let w = 1;
      while (c + w < n && qr.isDark(r, c + w)) w++;
      d += `M${c + MARGIN} ${r + MARGIN}h${w}v1h-${w}z`;
      c += w - 1;
    }
  }
  return svg(n + MARGIN * 2, 'QR code', `<path d="${d}" fill="#000"/>`, true);
}

const f = (x) => +x.toFixed(3);

/** Rectangle aux coins arrondis, en tracé (sens horaire). */
function roundRect(x, y, w, h, r) {
  return `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f(h - 2 * r)}a${r} ${r} 0 0 1 -${r} ${r}h${f(-(w - 2 * r))}a${r} ${r} 0 0 1 -${r} -${r}v${f(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} -${r}z`;
}

function cassette(text, letter) {
  const qr = matrix(text, 'Q', 4);
  const n = qr.getModuleCount();
  const hole = letter ? HOLE : 0;
  const h0 = (n - hole) / 2;
  const inFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const inHole = (r, c) => hole > 0 && r >= h0 && r < h0 + hole && c >= h0 && c < h0 + hole;
  const on = (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c) && !inFinder(r, c) && !inHole(r, c);

  // Chaque module est un carré dont un coin n'est arrondi que s'il est libre :
  // les modules voisins se fondent en formes continues.
  let d = '';
  const R = ROUND;
  const E = 0.03;   // léger recouvrement entre voisins, pour éviter un filet blanc à l'impression
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      const up = on(r - 1, c);
      const down = on(r + 1, c);
      const left = on(r, c - 1);
      const right = on(r, c + 1);
      const x0 = c + MARGIN;
      const y0 = r + MARGIN;
      const x1 = x0 + 1 + (right ? E : 0);
      const y1 = y0 + 1 + (down ? E : 0);
      const tl = !up && !left ? R : 0;
      const tr = !up && !right ? R : 0;
      const br = !down && !right ? R : 0;
      const bl = !down && !left ? R : 0;
      d += `M${f(x0 + tl)} ${y0}L${f(x1 - tr)} ${y0}`;
      if (tr) d += `A${R} ${R} 0 0 1 ${f(x1)} ${f(y0 + tr)}`;
      d += `L${f(x1)} ${f(y1 - br)}`;
      if (br) d += `A${R} ${R} 0 0 1 ${f(x1 - br)} ${f(y1)}`;
      d += `L${f(x0 + bl)} ${f(y1)}`;
      if (bl) d += `A${R} ${R} 0 0 1 ${x0} ${f(y1 - bl)}`;
      d += `L${x0} ${f(y0 + tl)}`;
      if (tl) d += `A${R} ${R} 0 0 1 ${f(x0 + tl)} ${y0}`;
      d += 'Z';
    }
  }

  // Les trois grands repères. L'anneau reste carré, comme dans la norme : arrondi,
  // certains lecteurs ne trouvent plus le code (essais à l'appui). Seul le cœur est adouci,
  // ce qui ne change rien à la lecture.
  let eyes = '';
  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const x = c + MARGIN;
    const y = r + MARGIN;
    eyes += `<path fill-rule="evenodd" d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}h5v5h-5z"/>`;
    eyes += `<path d="${roundRect(x + 2, y + 2, 3, 3, EYE)}"/>`;
  }

  let badge = '';
  if (letter) {
    const b = h0 + 1 + MARGIN;                 // pastille de 5 modules, entourée d'un module de blanc
    const mid = b + (HOLE - 2) / 2;
    badge = `<path d="${roundRect(b, b, HOLE - 2, HOLE - 2, 1.2)}" fill="${BADGE}"/>`
      + `<text x="${mid}" y="${f(mid + 1.32)}" font-family="Arial, Helvetica, sans-serif" font-size="3.7" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text>`;
  }

  const label = letter ? `QR code de la face ${letter}` : 'QR code';
  return svg(n + MARGIN * 2, label, `<g fill="${INK}"><path d="${d}"/>${eyes}</g>${badge}`, false);
}

/**
 * QR code en SVG, marge comprise.
 * `style` : 'cassette' ou 'classique'. `letter` : la face, écrite au centre en style cassette.
 */
export function qrSvg(text, { style = 'cassette', letter = '' } = {}) {
  return style === 'classique' ? classic(text) : cassette(text, letter);
}
