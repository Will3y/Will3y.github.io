// Lecteur YouTube intégré (API IFrame officielle), pour un « morceau » de la
// cassette hébergé sur YouTube. La vidéo doit être publique ou « non
// répertoriée » : une vidéo privée est refusée par YouTube (erreur 100 ou 150).
//
// Deux limites qui viennent de YouTube, pas de la page :
// - la lecture s'arrête quand l'écran du téléphone s'éteint ;
// - sur iPhone, il faut toucher la vidéo pour la lancer.

export const YT_ENDED = 0;
export const YT_PLAYING = 1;
export const YT_PAUSED = 2;
export const YT_BUFFERING = 3;

export const isVideoId = (id) => /^[\w-]{11}$/.test(id || '');

let api = null;

function loadApi(timeout = 12000) {
  if (api) return api;
  api = new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) { resolve(window.YT); return; }
    const timer = setTimeout(() => reject(new Error('timeout')), timeout);
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      if (typeof before === 'function') before();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { clearTimeout(timer); reject(new Error('network')); };
    document.head.appendChild(s);
  });
  api.catch(() => { api = null; });   // on pourra réessayer plus tard
  return api;
}

/**
 * Crée un lecteur à la place de l'élément `mount`.
 * La promesse est tenue quand la vidéo est prête, rompue si YouTube la refuse.
 * `onError` n'est appelé que pour une erreur survenue après coup.
 */
export async function createPlayer(mount, videoId, { onState, onError }) {
  const YT = await loadApi();
  return new Promise((resolve, reject) => {
    let settled = false;
    let player = null;
    const timer = setTimeout(() => { if (!settled) { settled = true; reject(new Error('timeout')); } }, 12000);
    const ok = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(player); } };
    player = new YT.Player(mount, {
      width: '100%',
      height: '100%',
      videoId,
      host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          // Une vidéo privée s'annonce « prête » puis signale son erreur : on lui laisse un instant.
          if (player.getDuration() > 0) ok();
          else setTimeout(ok, 2500);
        },
        onError: (e) => {
          if (settled) { onError(e.data); return; }
          settled = true;
          clearTimeout(timer);
          const err = new Error('youtube');
          err.ytCode = e.data;
          reject(err);
        },
        onStateChange: (e) => onState(e.data),
      },
    });
  });
}

/** Lecteur simple, sans pilotage : pour la face B, que l'on regarde. */
export function embedFrame(videoId, title) {
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`;
  f.title = title;
  f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  return f;
}
