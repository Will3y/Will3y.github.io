# Le Globe

Site vitrine du food truck **Le Globe**, cuisine réunionnaise autour de Caen. Une seule page, pensée d'abord pour le téléphone.

- En ligne : https://will3y.github.io/leglobe/
- Mentions légales : `mentions-legales.html`

## Ce que fait la page

- **Aujourd'hui** (en haut) : « Ouvert maintenant », « Ouvre dans 40 min » ou « Prochain passage demain… », avec le lieu et les boutons Itinéraire (Google Maps) et Waze. Calculé à l'heure de Paris, mis à jour chaque minute.
- **Où trouver le camion** : les 7 prochains jours, avec les fermetures exceptionnelles.
- **Le menu** : prix, descriptions, petit lexique réunionnais pour ceux qui ne connaissent pas.
- **Commande** : un bouton + sur chaque plat, puis deux façons de faire selon `commandeScript` dans `infos.js` :
  - **en ligne** (script Google installé) : le client choisit un créneau libre, donne son prénom et son téléphone, valide, et reçoit un numéro de commande. La commande arrive sur la tablette du camion ;
  - **par message** (pas de script, ou script qui ne répond pas) : la commande part en message WhatsApp ou SMS déjà rédigé.
  Paiement au camion dans les deux cas.
- **Le Globe à votre fête** : demande de devis (mariage, entreprise…) envoyée par WhatsApp, SMS ou e-mail.
- **Contact** : téléphone, WhatsApp, e-mail, Instagram, Facebook, moyens de paiement.
- Mode sombre automatique. Pas de cookies, pas de statistiques, polices hébergées sur le site.

## Tout se change dans `infos.js`

Pas besoin de toucher à `index.html`. Dans `infos.js` :

| Pour changer… | Modifier |
|---|---|
| Le téléphone, l'e-mail, les réseaux | `telephone`, `email`, `instagram`, `facebook` |
| Un bandeau rouge (congés, nouveauté) | `annonce` |
| Les emplacements de la semaine | `planning` (une ligne par passage) |
| Un jour fermé ou un emplacement inhabituel | `exceptions` |
| Un plat ou un prix | `menu` (prix en euros, `0.9` pour 0,90 €) |
| Le texte « De La Réunion à la Normandie » | `histoire` |
| Les photos | mettre les fichiers dans `photos/`, puis les lister dans `photos` |
| Les mentions légales | `legal` (SIRET, adresse…) |

Couper la commande (plus de bouton +) : `commande: false`. Couper la rubrique événements : `evenements: false`.

## Planning dans un Google Sheet (facultatif)

Pour que le planning se change depuis le téléphone, sans toucher au site :

1. Créer un Google Sheet avec ces colonnes, en première ligne : `jour`, `debut`, `fin`, `lieu`, `adresse`, `note` (et `gps` si besoin).
2. Une ligne par passage :
   - `jour` = un jour de la semaine (`mardi`) pour le planning habituel ;
   - `jour` = une date (`25/12/2026`) pour un jour exceptionnel. Avec `fermé` dans `lieu`, pas de camion ce jour-là ;
   - `jour` = `annonce` et le texte dans `lieu` pour le bandeau rouge.
3. Fichier → Partager → **Publier sur le web** → choisir la feuille, format **CSV** → Publier. Copier le lien.
4. Coller ce lien dans `planningGoogleSheet` de `infos.js`.

Le site lit alors la feuille à chaque visite (Google met parfois quelques minutes à publier une modification). Si la feuille ne répond pas, le site garde le planning de `infos.js`.

## Commandes en ligne et tablette du camion

### Comment ça marche

- Chaque quart d'heure accepte un nombre maximum de commandes (4 au départ). Sur le site, les créneaux pleins sont grisés : l'heure choisie par le client tient compte des commandes déjà prises.
- Retrait au plus tôt 20 minutes après la commande (réglable). On commande pour le prochain passage du camion.
- Le site refuse une commande sans prénom ou sans téléphone, et plus de deux commandes en cours pour un même numéro.
- Les commandes sont rangées dans un **Google Sheet** (onglet « Commandes »), effacées automatiquement 30 jours après la date de retrait.
- Si le service Google ne répond pas, le site repasse tout seul en commande par WhatsApp ou SMS.

### La tablette (`camion/`)

Adresse : https://will3y.github.io/leglobe/camion/ (protégée par le code de l'onglet « Réglages »).

- Les commandes du jour, rangées par heure de retrait, avec le nombre de places prises par créneau. Mise à jour toutes les 15 secondes.
- **Un son et un message à chaque nouvelle commande.** Le son ne marche qu'après un premier toucher sur l'écran (règle des navigateurs) : toucher « Son » en arrivant.
- **À préparer** : le total des plats des commandes pas encore prêtes (ex. « 6 Carry poulet »).
- Boutons de chaque commande : En préparation → Prête → Retirée. « Prévenir » ouvre WhatsApp avec « votre commande est prête » (WhatsApp du Globe installé sur la tablette). « Annuler » demande une confirmation et libère la place.
- **Commandes en ligne : ouvertes / en pause** : en pause, le site ne prend plus de commandes et affiche « appelez-nous ».
- **Par quart d'heure − / +** : le nombre de commandes acceptées par créneau.
- **+ Commande téléphone** : pour ajouter à la liste une commande prise au téléphone ou au camion.
- **Garder l'écran allumé** (Android/Chrome, iPad récent). Sinon, régler la mise en veille de la tablette sur « Jamais ».
- Flèches ‹ › : voir les commandes d'un autre jour (le chiffre sur › = commandes à venir).
- Il faut du réseau dans le camion (tablette 4G ou partage de connexion du téléphone). Sur la tablette, « Ajouter à l'écran d'accueil » donne une icône qui ouvre la page en plein écran.

### Installation (une fois, environ 10 minutes)

Avec le compte Google qui gardera les commandes (celui du Globe, de préférence) :

1. Créer un Google Sheet vide, par exemple « Le Globe · Commandes ».
2. Menu **Extensions → Apps Script**. Effacer tout le code affiché, coller le contenu de [`commandes/Code.gs`](commandes/Code.gs), puis enregistrer (icône disquette).
3. Dans la liste des fonctions en haut, choisir **installer**, puis **Exécuter**. Google demande une autorisation : choisir le compte, puis « Paramètres avancés » → « Accéder au projet (non sécurisé) » → « Autoriser ». C'est normal : le script est le vôtre et n'a pas été vérifié par Google.
4. Le **code de la tablette** s'affiche dans le journal d'exécution, et dans l'onglet « Réglages » du Google Sheet.
5. Bouton **Déployer → Nouveau déploiement** → icône roue dentée → **Application Web**. « Exécuter en tant que » : **Moi**. « Qui a accès » : **Tout le monde**. Cliquer sur **Déployer**, puis copier l'**URL de l'application Web** (elle finit par `/exec`).
6. Coller cette adresse dans `commandeScript` de `infos.js`, puis mettre le site en ligne.
7. Sur la tablette : ouvrir l'adresse `…/leglobe/camion/`, taper le code, toucher « Son » et « Garder l'écran allumé », puis « Ajouter à l'écran d'accueil ».

Plus tard, si `Code.gs` change : le recoller dans Apps Script, puis **Déployer → Gérer les déploiements** → crayon → Version : **Nouvelle version** → Déployer. L'adresse `/exec` ne change pas.

Les réglages (code, commandes par quart d'heure, délai, pause) se changent aussi directement dans l'onglet « Réglages ». Pour changer le code de la tablette : écrire le nouveau code dans cet onglet, puis « Changer de code » en bas de la page de la tablette.

### Limites à connaître

- Sans paiement en ligne, quelqu'un peut commander et ne pas venir. Le téléphone obligatoire, la limite de deux commandes par numéro et le maximum par créneau limitent les dégâts ; « Annuler » libère la place.
- Une nouvelle commande met jusqu'à 15 secondes pour apparaître sur la tablette, et le service Google répond en 1 à 3 secondes.

## Avant la vraie mise en ligne

- [ ] Vrais emplacements et horaires (`planning`)
- [ ] Vrai téléphone (l'actuel 06 39 98 00 00 est un numéro réservé aux fictions)
- [ ] Moyens de paiement réellement acceptés
- [ ] Descriptions des plats relues par le chef, prix vérifiés (samoussa porc : 0,90 € ? le chiffre était raturé)
- [ ] Texte `histoire` avec l'histoire du chef
- [ ] Mentions légales : nom, statut, SIRET, adresse, e-mail, directeur de la publication
- [ ] Quelques photos dans `photos/`
- [ ] `demo: false` : retire le bandeau « exemples » et laisse Google indexer la page
- [ ] Nom de domaine (ex. `leglobe-caen.fr`) : mettre à jour l'adresse de `og:image` dans `index.html`
- [ ] Fiche Google Business Profile, avec le lien du site
- [ ] Commandes en ligne : installer le script Google (voir plus haut), remplir `commandeScript`, préparer la tablette

## Fichiers

- `index.html` : la page
- `infos.js` : toutes les infos (planning, menu, contact)
- `site.js` : affichage du planning, du menu et de la commande
- `style.css` : couleurs et mise en page (couleurs du logo : bleu océan, jaune curcuma, rouge hibiscus)
- `mentions-legales.html`
- `commandes/Code.gs` : le script Google des commandes (à coller dans Apps Script)
- `camion/` : la page de la tablette du camion
- `img/` : logo (original et tailles réduites), icônes, image de partage pour les réseaux
- `fonts/` : Lobster (titres) et Nunito (texte), sous licence SIL Open Font License
