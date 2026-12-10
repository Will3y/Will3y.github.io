# 📼 Mixtape — une cassette de bruits parisiens

Une page à ouvrir en scannant un QR code collé sur une vieille cassette : on appuie sur lecture, la bande tourne.

| Page | Adresse | Rôle |
|---|---|---|
| 📼 **La cassette** | `https://will3y.github.io/mixtape/` | Le lecteur : la cassette, les touches, la jaquette avec la liste des sons. |
| 🖨️ **L'étiquette** | `…/mixtape/etiquette.html` | Fabrique le QR code et une planche à imprimer (étiquette 89 × 41 mm, QR seuls de 30, 25 et 20 mm). |

## Changer les sons

Deux façons, sans toucher au QR code déjà imprimé :

- **Avec une playlist Deezer** (le plus simple) : crée une playlist publique dans Deezer (compte gratuit), colle son lien dans la page « étiquette ». Le QR code mène alors à `…/mixtape/?p=<numéro de la playlist>`. La playlist se modifie ensuite dans Deezer, la page suit.
- **Dans le code** : la cassette par défaut, « Best of Paris - Vol.1 », est la liste `DEFAULT_TAPE` de `js/tape.js` (numéro Deezer du morceau + titre écrit sur la jaquette).

## Bon à savoir

- **Extraits de 30 secondes.** L'API publique de Deezer ne donne que des extraits, coupés net. La page les enchaîne avec un fondu et la bande tourne en boucle ; la touche 🔁 fait tourner un seul son en boucle. Le lien sous la jaquette ouvre le morceau complet dans Deezer.
- **Ni compte ni appli** pour la personne qui scanne, et pas de publicité.
- **Sur iPhone**, les sons s'enchaînent bout à bout, sans fondu : le volume n'y est pas réglable depuis une page web.
- **QR code statique** : il contient directement l'adresse de la page, sans service de redirection. Il ne peut pas expirer tant que la page existe à cette adresse.
- Un son retiré du catalogue Deezer est barré dans la jaquette et sauté.
- Imprimer la planche à **100 %** (le trait de 5 cm sert à vérifier), et tester le QR code avec un téléphone avant de coller.

## Technique

HTML/CSS/JavaScript sans compilation. Extraits via l'API publique Deezer en JSONP (même principe que le blind test) : le lien d'un extrait expire au bout d'un quart d'heure environ, la page le redemande donc juste avant chaque son. Deux lecteurs audio se passent le relais pour le fondu enchaîné. QR code via [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), police manuscrite [Caveat](https://github.com/googlefonts/caveat) hébergée dans le dossier. Licences : `vendor/LICENSES.txt`.
