// La cassette : soit la sélection par défaut ci-dessous, soit une playlist
// Deezer publique passée dans l'adresse (…/mixtape/?p=1234567890).

import { getPlaylist, getPlaylistTracks, parsePlaylistInput } from './deezer.js';

/** Adresse publique de la page : c'est elle qui est encodée dans le QR code. */
export const PUBLIC_URL = 'https://will3y.github.io/mixtape/';

/**
 * Cassette par défaut : une balade dans Paris, entre la pluie, les bouchons et le métro.
 * `id` = identifiant du morceau sur Deezer (deezer.com/track/<id>).
 * `yt` = à la place, identifiant d'une vidéo YouTube (youtube.com/watch?v=<yt>),
 *        publique ou « non répertoriée » : elle est jouée en entier, à l'écran.
 * `title` = ce qui est écrit sur la jaquette.
 * Pour changer la sélection : modifier cette liste, ou passer par une playlist Deezer (?p=…).
 *
 * `faceB` = la vidéo à regarder quand on retourne la cassette (…/mixtape/?b).
 *           Tant que `yt` est vide, la page affiche « en cours d'enregistrement ».
 */
export const DEFAULT_TAPE = {
  title: 'Best of Paris - Vol.1',
  by: '',
  rain: true,
  tracks: [
    { id: 1684600057, title: 'Pluie sur les toits en zinc' },
    { id: 16852054, title: 'Une rue à Paris' },
    { id: 109794380, title: 'Bouchons et klaxons' },
    { id: 124315578, title: 'Sirène de police' },
    { id: 70226138, title: 'La circulation, la nuit' },
    { id: 2403664225, title: 'Averse sur le boulevard' },
    { id: 16852041, title: 'Sur le quai du métro' },
    { id: 1960677047, title: 'Ligne 14, un accordéon dans la rame' },   // titre choisi ; l'enregistrement vient de la ligne 12
    { id: 1960677007, title: 'Au comptoir, rue du Poteau' },
    { id: 1684600027, title: 'La pluie à la fenêtre' },
    { id: 70226127, title: 'Place de la Concorde' },
    { id: 70226139, title: 'Une sirène passe' },
    { id: 16852050, title: "Le marché d'Aligre" },
    { id: 70226136, title: 'Café de Flore' },
    { id: 1684600037, title: 'Les gouttières dans la cour' },
    { id: 1960677057, title: 'Les cloches du Sacré-Cœur' },
    { yt: 'f632thBdiKI', title: 'À suivre…' },
  ],
  faceB: { yt: 'f632thBdiKI', title: 'À regarder' },
};

export function playlistIdFromLocation() {
  const raw = new URLSearchParams(location.search).get('p');
  return raw ? parsePlaylistInput(raw) : null;
}

/**
 * Renvoie { tape, notice }. `notice` explique pourquoi on est retombé sur
 * la cassette par défaut quand la playlist demandée n'a pas pu être lue.
 */
export async function loadTape() {
  const id = playlistIdFromLocation();
  if (!id) return { tape: cloneDefault(), notice: '' };
  try {
    const [pl, tracks] = await Promise.all([getPlaylist(id), getPlaylistTracks(id)]);
    if (!tracks.length) {
      return { tape: cloneDefault(), notice: 'Cette playlist Deezer est vide : voici la cassette par défaut.' };
    }
    return { tape: { title: pl.title || 'Mixtape', by: pl.by, rain: false, playlistId: id, tracks }, notice: '' };
  } catch (e) {
    const why = e && e.dzType
      ? 'Cette playlist Deezer est introuvable ou privée'
      : 'Deezer ne répond pas pour cette playlist';
    return { tape: cloneDefault(), notice: `${why} : voici la cassette par défaut.` };
  }
}

function cloneDefault() {
  return {
    ...DEFAULT_TAPE,
    tracks: DEFAULT_TAPE.tracks.map((t) => ({
      artist: '',
      cover: '',
      link: t.yt ? `https://www.youtube.com/watch?v=${t.yt}` : `https://www.deezer.com/track/${t.id}`,
      ...t,
    })),
  };
}
