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

## Les devoirs de Willyam (sur ordinateur)

`devoirs/index.html` est un espace à part pour écrire au clavier, en un seul fichier lui aussi.

- **Dictée** : un adulte prépare les mots ou les phrases dans l’espace parent (une ligne par mot ou par phrase). La voix de l’ordinateur dicte, un par un. Une phrase longue se réécoute morceau par morceau. Rien n’est souligné en rouge et rien n’est corrigé tout seul.
- Correction douce : après un premier essai, les mots à regarder sont soulignés, sans donner la réponse. Après un deuxième essai (ou avec le bouton « montre-moi »), la bonne écriture est montrée. Ni note, ni chronomètre. À la fin : les mots à revoir, et une feuille à imprimer.
- Il peut s’arrêter au milieu : la dictée en cours l’attend sur l’accueil.
- **Feuille blanche** : pour les autres devoirs. Le texte est enregistré tout seul, se relit à voix haute, s’imprime avec le prénom et la date.
- Espace parent : dictées, résultats, voix (choix, vitesse, ponctuation dite ou non), correction (majuscules et ponctuation comptées ou non), taille du texte, code parent, sauvegarde (code `DEVOIRS1-…` ou fichier).

- En ligne : https://will3y.github.io/willyam/devoirs/
- Hors ligne : `devoirs/index.html` s'ouvre aussi en double-clic. La voix est celle de l’ordinateur (synthèse vocale du navigateur, en français).
- Sur PC : dans Chrome ou Edge, le menu propose « Installer » pour avoir une icône sur le bureau.
- Les données restent sur l’ordinateur (localStorage, clé `willyam-devoirs-v1`), séparées de celles du jeu.

## Fichiers

Fichiers en plus de `index.html` (utiles seulement pour la version en ligne) :
`manifest.webmanifest` (nom et icône sur l'écran d'accueil), `sw.js` (hors ligne), `img/` (icônes).
Le dossier `devoirs/` a aussi son `manifest.webmanifest` et ses icônes ; il partage `sw.js` avec le jeu.

La progression reste sur chaque appareil (localStorage). Pour la transférer :
Espace parent → Sauvegarde → « Copier le code » ou « Enregistrer un fichier », puis « Importer » sur l'autre appareil.
