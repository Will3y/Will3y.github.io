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

export const GAMES = [blindtest, tug, green, marble, impostor, draw, demimot, bac, balance, ton, qui, patate];
export const gameById = (id) => GAMES.find((g) => g.meta.id === id);
