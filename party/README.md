# 🛋️ Canapé Party — la console de soirée

La télé affiche les jeux, les téléphones servent de manettes. Rien à installer : tout se passe dans le navigateur.

> « Canapé Party » est un nom provisoire. Il se change dans les trois pages HTML (`index.html`, `manette.html`, `animateur.html`) et dans `manifest.webmanifest`.

| Écran | Page | Rôle |
|---|---|---|
| 📺 **Télé** (PC branché en HDMI) | `https://will3y.github.io/party/` | Le menu des jeux, les jeux, les résultats et le classement de la soirée. |
| 📱 **Téléphones** | `…/party/manette.html` (via le QR code) | La manette de chaque joueur : elle change selon le jeu. |
| 🎙️ **Animateur** (facultatif) | `…/party/animateur.html` (bouton « Page animateur ») | Pour le blind test : la réponse en avance et les boutons pour juger. Sert aussi de télécommande. |

## Les jeux

| Jeu | Joueurs | La manette | Étoiles ⭐ |
|---|---|---|---|
| 🎵 **Blind test** | équipes ou solo | Un gros buzzer. | 5 / 3 / 2 pour le podium, 1 pour les autres équipes qui ont marqué. |
| 🪢 **Tir à la corde** | 2+ | Deux boutons 👈 👉 à tapoter en alternance. Deux camps tirés au sort. | 2 par joueur du camp gagnant (1 chacun en cas d'égalité). |
| 🚦 **Feu vert** | 1+ | L'écran du téléphone passe au vert : on tape le plus vite possible. Attention au faux départ et au piège orange. 5 manches. | 3 / 2 / 1 |
| 🔮 **La bille** | 2+ | On incline le téléphone (ou joystick tactile) pour pousser les autres hors du plateau qui rétrécit. 3 manches. | 3 / 2 / 1 |
| 🕵️ **L'imposteur** | 3+ | Le mot secret s'affiche en maintenant le doigt appuyé. Indices à voix haute, puis vote sur le téléphone. | Innocents : 2 chacun. Imposteur : 3 s'il s'en sort, 2 s'il est démasqué mais devine le mot. |
| 🎨 **Le dessin** | 2+ | Le dessinateur dessine avec le doigt, les autres écrivent leurs propositions. | 3 / 2 / 1 |
| 🤫 **À demi-mot** | 2+ | Une grille de 25 mots. **À 4 et plus** : deux camps (9 mots à trouver pour le camp qui commence, 8 pour l'autre, 7 neutres, 1 piégé). Dans chaque camp, un joueur 💡 voit la carte secrète et écrit un mot-indice et un nombre ; son équipe touche les mots de la grille (une fois pour proposer, deux fois pour valider), autant que le nombre annoncé plus un mot bonus. Un mot neutre ou adverse fait passer le tour, le mot piégé 💣 fait perdre. **À 2 ou 3 (mode coopératif)** : un seul joueur donne les indices et fait deviner les autres. 9 mots à trouver, 3 pièges. On part avec 10 points et chaque indice en coûte 1 : moins on donne d'indices, plus le score est élevé. Tant que c'est juste, on peut continuer au-delà du nombre annoncé. | Deux camps : 2 par joueur du camp gagnant. Coopératif, pour tout le monde : 3 avec 6 points ou plus (4 indices au plus), 2 avec 4 ou 5 points, 1 avec 1 à 3 points, 0 si c'est perdu. |
| ✍️ **Petit bac express** | 2+ | Une catégorie et une lettre : on écrit son mot au clavier. Ensuite, chacun touche 👎 sur les réponses à refuser. 8 manches. | 3 / 2 / 1 |
| ⚖️ **La balance** | 2+ | En coopération. La balance voit le mot secret, caché parmi 16 mots, et choisit un côté de chaque dilemme ; les autres touchent les mots à éliminer (4, puis 3, 3, 2, 2 et 1). Chacun son tour à la balance, 3 manches au plus. | 1 par manche réussie, pour tout le monde. |
| 🎭 **Sur quel ton ?** | 2+ | En coopération. À tour de rôle, un joueur reçoit un mot à dire, un geste ou un son à faire, et une situation secrète parmi les six affichées sur la télé. Il la joue devant tout le monde ; les autres votent pour la situation reconnue. 6 à 10 tours selon le nombre de joueurs. | Pour tout le monde : 3 avec les trois quarts de bonnes réponses, 2 avec la moitié, 1 avec 30 %. |
| 👉 **Qui de nous ?** | 3+ | « Qui de nous est le plus susceptible de… ? » Chacun vote en secret pour un joueur (soi-même compris), puis les votes sont dévoilés. 1 point si on a voté comme la majorité, 2 si tout le monde est d'accord. 10 questions. | 3 / 2 / 1 |
| 🥔 **La patate chaude** | 2+ | Une catégorie s'affiche. Celui qui tient la patate dit un mot à voix haute, puis touche le nom du joueur à qui il la passe. Elle explose au hasard (entre 16 et 40 secondes) : une brûlure pour celui qui la tient. 6 manches. | 3 / 2 / 1 pour ceux qui ont le moins de brûlures. |
| 🌙 **Nuit blanche** | 3+ | Rôles secrets en une seule nuit. Chacun reçoit une carte ; deux autres restent au grenier. La nuit, chacun utilise son pouvoir sur son téléphone, et des cartes s'échangent. Au matin, chacun lit son souvenir, puis on discute (3 ou 4 minutes) et on vote. Si un Fantôme est expulsé, les Invités gagnent ; sinon, les Fantômes. C'est la carte du matin qui compte. 16 rôles, tirés au hasard à chaque partie. | 2 pour les gagnants, 3 pour le Trouble-fête s'il gagne. |
| 🤥 **Le bluff** | 3+ | Une question dont presque personne ne connaît la réponse. Chacun écrit une fausse réponse crédible, puis tout le monde vote parmi les mensonges et la vérité. 2 points pour la vérité, 1 point par joueur piégé par son mensonge. 6 questions tirées parmi 76. | 3 / 2 / 1 |

Les étoiles s'additionnent toute la soirée (bouton « Nouvelle soirée » pour repartir de zéro).

**Choisir qui donne les indices dans À demi-mot** : l'écran des règles propose une case « 💡 Je veux donner les indices » sur chaque téléphone (on peut aussi cliquer sur un nom sur la télé). À 4 joueurs et plus, les volontaires sont placés dans des camps opposés ; sans volontaire, c'est le tirage au sort. À 2 ou 3, le volontaire donne les indices ; sans volontaire, on change à chaque partie. La case réapparaît à l'écran des résultats pour la partie suivante.

### Les rôles de Nuit blanche

La télé et les téléphones affichent les cartes tirées pour la partie (celles du grenier comprises). Les pouvoirs s'appliquent dans cet ordre :

| Rôle | Camp | Pouvoir |
|---|---|---|
| 👻 Fantôme (×2) | Fantômes | Voit les autres Fantômes. S'il est seul, il regarde une carte du grenier. |
| 🕯️ Complice | Fantômes | Sait qui sont les Fantômes et gagne avec eux, même s'il est expulsé. |
| 🔒 Gardien | Invités | Protège la carte d'un joueur : personne ne peut la regarder ni l'échanger cette nuit. |
| 🔦 Curieux | Invités | Regarde la carte d'un joueur en début de nuit, ou les deux cartes du grenier. |
| 🧤 Pickpocket | Invités | Vole la carte d'un de ses deux voisins, lui laisse la sienne, et regarde ce qu'il a pris. |
| 🤕 Maladroit | Invités | Inverse sans le vouloir les cartes de ses deux voisins. |
| 😵 Somnambule | Invités | Échange sa carte avec une carte du grenier, sans la regarder. |
| 🕵️ Détective | Invités | Désigne un joueur : au matin, il sait si c'est un Fantôme ou non. |
| 🧮 Comptable | Invités | Au matin, il sait combien de Fantômes se trouvent parmi les joueurs. |
| 👂 Voisin attentif | Invités | Au matin, il sait s'il y a un Fantôme parmi ses deux voisins. |
| 🛏️ Sommeil léger | Invités | Au matin, il sait si sa carte a été échangée pendant la nuit. |
| 👯 Jumeau (×2) | Invités | Les deux Jumeaux se reconnaissent. |
| 📢 Maire | Invités | Son vote compte double. |
| 🏹 Rancunier | Invités | S'il est expulsé, le joueur pour qui il a voté l'est aussi. |
| 🙂 Simple invité | Invités | Aucun pouvoir. |
| 🃏 Trouble-fête | Seul | Veut se faire expulser : s'il y arrive, il gagne seul. |

Les « voisins » sont les joueurs placés à gauche et à droite sur la télé. Il y a toujours deux cartes Fantôme, au moins un rôle qui échange des cartes et deux qui renseignent ; le Complice et le Trouble-fête apparaissent à partir de 5 joueurs, les Jumeaux à partir de 6.

Le vote : le joueur qui reçoit le plus de voix est expulsé (tous, en cas d'égalité), à condition d'avoir au moins deux voix et plus de voix que « Personne ». S'il n'y a aucun Fantôme parmi les joueurs, les Invités gagnent en n'expulsant personne (ou en expulsant le Complice, s'il y en a un).

## Déroulé

1. Sur le PC, ouvre la page (Chrome ou Edge), branche la télé et clique une fois sur la page pour activer le son. `F` = plein écran.
2. Chaque joueur scanne le QR code et choisit un pseudo, une couleur et une mascotte.
3. Le premier joueur connecté reçoit la **télécommande** 👑 : il choisit et lance les jeux depuis son téléphone. On peut aussi tout faire à la souris sur le PC (`Entrée` = bouton principal), et donner la couronne à quelqu'un d'autre en cliquant sur son nom.
4. Chaque jeu commence par ses règles, puis se termine par les résultats et le classement de la soirée.
5. Pour le blind test : clique sur sa tuile, choisis les playlists sur le PC, puis lance. Les raccourcis de l'animateur sont décrits dans `../blindtest/README.md`.

## Bon à savoir

- Tout le monde a besoin d'Internet (Wi-Fi de la maison conseillé).
- Un joueur qui arrive pendant un jeu participe au suivant.
- Si la page de la télé est rechargée, les joueurs et les étoiles sont conservés (le jeu en cours, lui, est arrêté). Les téléphones se reconnectent seuls.
- **La bille sur iPhone** : il faut appuyer sur « Activer l'inclinaison » et accepter la demande du téléphone. Sinon, le joystick tactile fait l'affaire.
- **Mode test sans téléphone** : ouvre `index.html?local=1`, puis le lien affiché sous le QR code dans d'autres onglets du même navigateur (un onglet = un joueur).

## Technique

HTML/CSS/JavaScript sans compilation, sur la même base que `../blindtest/` (connexion WebRTC via [PeerJS](https://peerjs.com), extraits Deezer pour le blind test).

- `js/host.js` : la télé (menu, déroulé des mini-jeux, blind test).
- `js/pad.js` : le téléphone (inscription, buzzer, télécommande, manette du jeu en cours).
- `js/games/*.js` : un fichier par mini-jeu, avec sa partie télé (`createHost`) et sa partie manette (`createPad`). `index.js` est le catalogue : pour ajouter un jeu, on crée son fichier et on l'ajoute à la liste.
- `js/games/words.js` : les mots de l'imposteur, du dessin et d'À demi-mot, les catégories du petit bac, les dilemmes de La balance, les mots, gestes, sons et situations de Sur quel ton ?, les questions de Qui de nous ? et celles du bluff (avec leur vraie réponse).
