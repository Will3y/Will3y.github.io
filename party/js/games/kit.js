// Petits outils partagés par les mini-jeux.
import { esc } from '../fun.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Classement « compétition » : les ex æquo partagent le même rang. */
export function ranks(list, scoreOf) {
  const sorted = list.slice().sort((a, b) => scoreOf(b) - scoreOf(a));
  let rank = 0;
  let prev = null;
  return sorted.map((item, i) => {
    const score = scoreOf(item);
    if (score !== prev) { rank = i + 1; prev = score; }
    return { item, rank, score };
  });
}

/** Étoiles de fin de jeu : 3 / 2 / 1 pour les trois premiers (avec au moins 1 point). */
export function starsFromScores(players, scores, noteOf, table = [3, 2, 1]) {
  return ranks(players, (p) => scores.get(p.id) || 0).map(({ item, rank, score }) => ({
    id: item.id,
    stars: score > 0 ? (table[rank - 1] || 0) : 0,
    note: noteOf ? noteOf(item, score, rank) : `${score} pt${score > 1 ? 's' : ''}`,
  }));
}

export const pub = (p) => ({ id: p.id, name: p.name, color: p.color, emoji: p.emoji });

export const avatar = (p, cls = '') => `<span class="av ${cls}" style="--c:${p.color}" title="${esc(p.name)}">${esc(p.emoji)}</span>`;

export const chip = (p, extra = '', cls = '') => `<span class="pchip ${cls}" data-id="${p.id}" style="--c:${p.color}">${avatar(p)}<b>${esc(p.name)}</b>${extra}</span>`;

/** Texte simplifié pour comparer une proposition à un mot (accents, articles, pluriels). */
export function normText(s) {
  const words = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
    .filter((w) => w && !['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd'].includes(w));
  return words.map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join('');
}

/** Distance de Levenshtein (nombre de fautes de frappe entre deux mots). */
export function lev(a, b) {
  if (a === b) return 0;
  if (!a.length || !b.length) return Math.max(a.length, b.length);
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}
