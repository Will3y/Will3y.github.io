// Catalogue des jeux de la console.
import * as tug from './tug.js';
import * as green from './green.js';
import * as marble from './marble.js';
import * as impostor from './impostor.js';
import * as draw from './draw.js';
import * as demimot from './demimot.js';
import * as bac from './bac.js';
import * as balance from './balance.js';
import * as ton from './ton.js';
import * as qui from './qui.js';
import * as patate from './patate.js';
import * as nuit from './nuit.js';
import * as bluff from './bluff.js';

// Le blind test a son propre déroulé (playlists, animateur…) : ici, seulement sa fiche.
const blindtest = {
  meta: {
    id: 'blindtest',
    name: 'Blind test',
    emoji: '🎵',
    color: '#ff9f1c',
    min: 0,
    tagline: 'Devinez les chansons et buzzez les premiers !',
    rules: [],
  },
};

/** Les familles de jeux : c'est dans cet ordre que le menu les présente, sur la télé comme sur la télécommande. */
export const CATEGORIES = [
  { id: 'ambiance', name: 'Ambiance', emoji: '🎉', games: [blindtest, draw, ton, qui] },
  { id: 'reflexes', name: 'Réflexes', emoji: '⚡', games: [tug, green, marble, patate] },
  { id: 'mots', name: 'Jeux de mots', emoji: '💬', games: [demimot, bac, balance] },
  { id: 'bluff', name: 'Bluff et rôles secrets', emoji: '🎭', games: [impostor, bluff, nuit] },
];
export const GAMES = CATEGORIES.flatMap((c) => c.games);
export const gameById = (id) => GAMES.find((g) => g.meta.id === id);
