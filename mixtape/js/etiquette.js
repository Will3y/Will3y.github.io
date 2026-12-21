// Fabrique des étiquettes : un QR code « statique » par face (il contient
// directement l'adresse de la page, aucun service de redirection qui pourrait
// expirer) et une planche à imprimer aux dimensions d'une cassette.
//
// Face A : les sons (…/mixtape/, ou …/mixtape/?p=<playlist Deezer>).
// Face B : la vidéo (…/mixtape/?b), seulement pour la cassette par défaut.

import qrcode from '../vendor/qrcode.mjs';
import { getPlaylist, parsePlaylistInput, isShortLink } from './deezer.js';
import { DEFAULT_TAPE, PUBLIC_URL } from './tape.js';

const $ = (id) => document.getElementById(id);

// En ligne, on encode l'adresse du dossier courant ; en local (essais), l'adresse publique.
const BASE = /(^|\.)github\.io$/.test(location.hostname) ? new URL('./', location.href).href : PUBLIC_URL;
const MARGIN = 4;   // marge blanche obligatoire autour d'un QR code, en modules

const S = {
  id: null,          // playlist Deezer validée
  autoTitle: DEFAULT_TAPE.title,
  valid: true,
};

const hasB = () => !S.id && Boolean(DEFAULT_TAPE.faceB);
const urlOf = (face) => (face === 'b' ? `${BASE}?b` : (S.id ? `${BASE}?p=${S.id}` : BASE));
const pageOf = (face) => (face === 'b' ? './?b' : (S.id ? `./?p=${S.id}` : './'));

/** QR code en SVG (niveau de correction M), marge comprise. */
function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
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
  const size = n + MARGIN * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/** Réduit le titre manuscrit jusqu'à ce qu'il tienne dans la hauteur prévue (15,5 mm). */
function fitTitle(el) {
  const maxPx = (15.5 * 96) / 25.4;
  let size = 7.6;
  el.style.fontSize = `${size}mm`;
  while (el.offsetHeight > maxPx && size > 4.4) {
    size -= 0.4;
    el.style.fontSize = `${size.toFixed(1)}mm`;
  }
}

function render() {
  document.body.classList.toggle('no-b', !hasB());

  const title = $('inTitle').value.trim() || S.autoTitle;
  const subs = { a: $('inSubA').value.trim(), b: $('inSubB').value.trim() };
  for (const face of ['a', 'b']) {
    const svg = qrSvg(urlOf(face));
    document.querySelectorAll(`.sheet [data-face="${face}"] .qr`).forEach((el) => { el.innerHTML = svg; });
    const lbl = document.querySelector(`.sheet .label[data-face="${face}"]`);
    lbl.querySelector('.label-title').textContent = title;
    lbl.querySelector('.label-sub').textContent = subs[face];
    if (face === 'a' || hasB()) fitTitle(lbl.querySelector('.label-title'));
  }

  for (const [face, id] of [['a', 'targetA'], ['b', 'targetB']]) {
    $(id).textContent = urlOf(face).replace(/^https?:\/\//, '');
    $(id).href = pageOf(face);
  }
  $('backLink').href = pageOf('a');
  $('inTitle').placeholder = S.autoTitle;

  $('sheet').classList.toggle('stale', !S.valid);
  for (const id of ['btnPrint', 'btnPngA', 'btnPngB']) $(id).disabled = !S.valid;
}

function setLinkStatus(text, kind = '') {
  const el = $('linkStatus');
  el.textContent = text;
  el.className = `hint ${kind}`.trim();
}

let checkSeq = 0;
async function checkLink() {
  const my = ++checkSeq;
  const raw = $('inLink').value.trim();

  if (!raw) {
    S.id = null; S.autoTitle = DEFAULT_TAPE.title; S.valid = true;
    setLinkStatus(`Laisse vide pour utiliser la cassette « ${DEFAULT_TAPE.title} ».`);
    return render();
  }

  S.id = null; S.valid = false;
  if (isShortLink(raw)) {
    setLinkStatus("Ce lien court ne marche pas ici. Ouvre-le dans ton navigateur, puis copie l'adresse complète (deezer.com/…/playlist/123…).", 'warn');
    return render();
  }
  const id = parsePlaylistInput(raw);
  if (!id) {
    setLinkStatus('Je ne reconnais pas ce lien. Il doit ressembler à deezer.com/fr/playlist/1234567890.', 'warn');
    return render();
  }

  setLinkStatus('Je cherche la playlist…');
  render();
  try {
    const pl = await getPlaylist(id);
    if (my !== checkSeq) return;
    if (!pl.nb) {
      setLinkStatus(`« ${pl.title} » est vide : ajoute des sons dans Deezer, puis recolle le lien.`, 'warn');
      return render();
    }
    S.id = id; S.valid = true; S.autoTitle = pl.title || DEFAULT_TAPE.title;
    setLinkStatus(`Playlist trouvée : « ${pl.title} », ${pl.nb} titre${pl.nb > 1 ? 's' : ''}${pl.by ? `, par ${pl.by}` : ''}. Avec une playlist, il n'y a que la face A.`, 'ok');
  } catch (e) {
    if (my !== checkSeq) return;
    setLinkStatus(e && e.dzType
      ? 'Playlist introuvable ou privée. Dans Deezer, vérifie qu’elle est bien publique.'
      : 'Deezer ne répond pas. Vérifie ta connexion et réessaie.', 'warn');
  }
  render();
}

function downloadPng(face) {
  const svg = qrSvg(urlOf(face));
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 1200;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = S.id ? `qr-mixtape-${S.id}.png` : `qr-mixtape-face-${face}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

let debounce = 0;
$('inLink').addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(checkLink, 450);
});
for (const id of ['inTitle', 'inSubA', 'inSubB']) $(id).addEventListener('input', render);
$('form').addEventListener('submit', (e) => e.preventDefault());
$('btnPrint').addEventListener('click', () => window.print());
$('btnPngA').addEventListener('click', () => downloadPng('a'));
$('btnPngB').addEventListener('click', () => downloadPng('b'));

const initial = new URLSearchParams(location.search).get('p');
if (initial && parsePlaylistInput(initial)) {
  $('inLink').value = `https://www.deezer.com/playlist/${parsePlaylistInput(initial)}`;
  checkLink();
} else {
  render();
}
// Les titres se recalent une fois la police manuscrite chargée.
if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
