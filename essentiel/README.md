# L’Essentiel

Un jeu de révision pour adultes, en un seul fichier : `index.html`.
Il reprend le principe des « missions », en version sobre : pas de minuteur, pas de blocage, une explication après chaque réponse.

## Contenu

22 thèmes, chacun avec trois niveaux (Facile, Moyen, Difficile), soit 66 séances possibles.

- **Français** : homophones, accords, conjugaison, orthographe des mots, vocabulaire (282 lignes rédigées).
- **Maths** : calcul mental, pourcentages, fractions, proportionnalité, géométrie et mesures. Tout est tiré au hasard : les questions changent à chaque séance.
- **Histoire** : six périodes, de l’Antiquité à nos jours (180 questions rédigées, et 106 dates qui servent à fabriquer d’autres questions : « en quelle année ? », « lequel est le plus ancien ? », « remets dans l’ordre »).

- **Anglais** : vocabulaire (156 mots, dans les deux sens), grammaire, verbes irréguliers (89 verbes), faux amis, expressions, et un thème d’**écoute** (mots proches, nombres, années, heures, phrases).

Une **séance mélangée** pioche dans toutes les matières.

En anglais, la voix de l’appareil (synthèse vocale du navigateur) lit les mots et les phrases : bouton « Écouter », lecture lente, accent britannique ou américain au choix. Sans voix sur l’appareil, le thème « Écoute » est désactivé et le reste marche.

## Règles du jeu

- Une séance = 5, 10 ou 15 questions (réglable). Une seule réponse par question, puis la règle ou le repère à retenir.
- Étoiles : 1 à partir de la moitié de bonnes réponses, 2 à partir de 70 %, 3 à partir de 90 %. Le jeu garde le meilleur résultat de chaque niveau.
- Points : 10, 20 ou 30 par bonne réponse selon le niveau. Compteur de jours d’affilée.
- Au clavier : touches 1 à 4 pour répondre, Entrée pour valider et continuer, E pour écouter.
- Apparence claire ou sombre (automatique par défaut).

## Utilisation

- En ligne : https://will3y.github.io/essentiel/
- Hors ligne : `index.html` s’ouvre aussi en double-clic, sans rien d’autre (aucune police ni image à télécharger).
- Sur téléphone : « Sur l’écran d’accueil » ajoute une icône, qui marche ensuite sans Internet (grâce à `sw.js`).

Fichiers en plus de `index.html` (utiles seulement pour la version en ligne) :
`manifest.webmanifest` (nom et icône), `sw.js` (hors ligne), `img/` (icônes).

La progression reste sur chaque appareil (localStorage, clé `essentiel-v1`). Pour la transférer :
Réglages → Sauvegarde → « Copier le code » ou « Enregistrer un fichier », puis « Importer » sur l’autre appareil.

## Pour ajouter des questions

Dans `index.html` :

- Français : tableau `FR`, une ligne par question : `['Phrase avec ___', 'bonne réponse', 'mauvaise|mauvaise', 'explication']`.
- Histoire : tableau `HQ` (même forme) et tableau `DATES` : `[année, 'événement', niveau]`, une seule ligne par année dans chaque période.
- Maths : tableau `MA`, une fonction par type de question.
- Anglais : `VOC` (mots par groupes de sens proche), `IRR` (verbes irréguliers), `EN` (grammaire, faux amis, expressions), `PAIRS`, `HEAR` et `GAPS` (écoute).
