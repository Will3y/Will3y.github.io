# Les missions de Willyam

Petit jeu d'exercices CE1 → CE2 (maths, français, anglais et logique), en un seul fichier : `index.html`.

138 missions (51 en maths, 47 en français, 19 en anglais, 21 en logique), dont 2 missions « Bonus » facultatives. Une « mission surprise » mélange deux missions déjà réussies : elle est cachée par défaut et s’affiche depuis l’espace parent.
Dans une mission, les questions sont du même type (deux types au plus, l’un après l’autre) et le changement est annoncé : « Attention, nouvelle règle ! ».
Les problèmes en 2 étapes posent une seule question à la fois (l’énoncé et le résultat de l’étape 1 restent à l’écran). Les additions et les soustractions à retenue sont posées en colonnes : on écrit les chiffres de droite à gauche, et on peut noter une retenue ou casser une dizaine en touchant l’écran.
Après une première erreur, un coup de pouce rappelle la méthode (sans donner la réponse). Après deux erreurs, la réponse est montrée avec la règle. En orthographe, les mauvaises réponses sont de vrais mots : aucun mot mal écrit n’est affiché.
Chaque mission finit par un défi crayon très court, sur une feuille : quelques mots, un calcul ou un petit dessin. Un adulte le valide (+1 étoile).
Les problèmes, les textes de lecture et les pauses parlent souvent de l’espace, des dinosaures et des blocs de construction (aucun personnage ni marque existante).
En anglais, les mots et les phrases sont prononcés par la voix de l'appareil (synthèse vocale du navigateur, `en-GB`).
Dans l’espace parent : récompenses, étoiles bonus et retraits (bon comportement, effort, règle non respectée…), temps de jeu par jour, longueur des missions (5, 8 ou 10 questions), mission surprise, confort (animations calmes sans confettis, voix anglaise automatique ou sur demande), code parent, sauvegarde.
Le jeu n’a ni bruitage ni musique, et rien ne clignote.

- En ligne : https://will3y.github.io/willyam/
- Hors ligne : `index.html` s'ouvre aussi en double-clic, sans rien d'autre.
- Sur iPhone : Safari → Partager → « Sur l'écran d'accueil ». Ensuite l'icône marche sans Internet (grâce à `sw.js`).

Fichiers en plus de `index.html` (utiles seulement pour la version en ligne) :
`manifest.webmanifest` (nom et icône sur l'écran d'accueil), `sw.js` (hors ligne), `img/` (icônes).

La progression reste sur chaque appareil (localStorage). Pour la transférer :
Espace parent → Sauvegarde → « Copier le code » ou « Enregistrer un fichier », puis « Importer » sur l'autre appareil.
