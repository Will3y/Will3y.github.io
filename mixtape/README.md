# 📼 Mixtape — une cassette de bruits parisiens

Une page à ouvrir en scannant un QR code collé sur une vieille cassette. Un QR code par face : la face A s'écoute, la face B se regarde.

| Page | Adresse | Rôle |
|---|---|---|
| 📼 **Face A, les sons** | `https://will3y.github.io/mixtape/` | Le lecteur : la cassette, les touches, la jaquette avec la liste des sons. |
| 📺 **Face B, la vidéo** | `https://will3y.github.io/mixtape/?b` | La même cassette, retournée : une vidéo à regarder. Le bouton « Face B » en haut de la page fait la même chose. |
| 🖨️ **Les étiquettes** | `…/mixtape/etiquette.html` | Fabrique les deux QR codes et une planche à imprimer (étiquettes 89 × 41 mm, QR seuls de 30, 25 et 20 mm). |

## Changer le contenu

Tout se règle dans `js/tape.js`, sans toucher aux QR codes déjà imprimés.

- **Les sons de la face A** : la liste `DEFAULT_TAPE.tracks`. Chaque ligne est soit un morceau Deezer (`id`, son numéro sur Deezer), soit une vidéo YouTube jouée en entier (`yt`, les 11 caractères après `watch?v=`), avec le titre écrit sur la jaquette.
- **La vidéo de la face B** : `DEFAULT_TAPE.faceB.yt`. Tant que ce champ est vide, la page affiche « La face B est en cours d'enregistrement ».
- **Une tout autre sélection** : une playlist Deezer publique, collée dans la page « étiquettes ». Le QR code mène alors à `…/mixtape/?p=<numéro de la playlist>` ; il n'y a dans ce cas que la face A.

## Vidéos YouTube : à savoir

- La vidéo doit être **publique ou « non répertoriée »**. Une vidéo « privée » est refusée par YouTube : le morceau est alors barré dans la jaquette et sauté, et la face B affiche le message de YouTube.
- L'intégration doit rester autorisée (c'est le réglage par défaut de YouTube).
- Pendant un morceau YouTube de la face A, la vidéo prend la place de la cassette. **La lecture s'arrête si l'écran s'éteint** : c'est une règle de YouTube. Si l'écran est déjà éteint quand la bande arrive à ce morceau, il est sauté et la bande continue.
- **Sur iPhone**, il faut toucher la vidéo pour la lancer ; la page l'indique.
- YouTube peut afficher une publicité avant la vidéo.

## Bon à savoir

- **Extraits de 30 secondes.** L'API publique de Deezer ne donne que des extraits, coupés net. La page les enchaîne avec un fondu et la bande tourne en boucle ; la touche 🔁 fait tourner un seul son en boucle. Le lien sous la jaquette ouvre le morceau complet dans Deezer.
- **Ni compte ni appli** pour la personne qui scanne.
- **Sur iPhone**, les sons s'enchaînent bout à bout, sans fondu : le volume n'y est pas réglable depuis une page web.
- **QR codes statiques** : ils contiennent directement l'adresse de la page, sans service de redirection. Ils ne peuvent pas expirer tant que la page existe à cette adresse.
- **Deux styles de QR code**, au choix dans la page « étiquettes ». « Cassette » : modules arrondis à l'encre bleue, et la lettre de la face dans une pastille au centre. « Classique » : carrés noirs. Les deux se scannent ; le classique reste le plus tolérant si l'impression est très petite ou de mauvaise qualité. Les trois grands repères des coins restent carrés dans les deux styles : arrondis, certains lecteurs ne trouvent plus le code.
- Un son retiré du catalogue Deezer est barré dans la jaquette et sauté.
- Imprimer la planche à **100 %** (le trait de 5 cm sert à vérifier), et tester chaque QR code avec un téléphone avant de coller. Sur les QR codes seuls, la face est écrite sous le code.

## Technique

HTML/CSS/JavaScript sans compilation. Extraits via l'API publique Deezer en JSONP (même principe que le blind test) : le lien d'un extrait expire au bout d'un quart d'heure environ, la page le redemande donc juste avant chaque son. Deux lecteurs audio se passent le relais pour le fondu enchaîné. Vidéos via l'API IFrame de YouTube (`js/youtube.js`), chargée seulement quand un morceau en a besoin. QR codes calculés par [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) et dessinés par `js/qr.js`, police manuscrite [Caveat](https://github.com/googlefonts/caveat) hébergée dans le dossier. Licences : `vendor/LICENSES.txt`.
