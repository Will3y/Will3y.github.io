# Le Globe

Site vitrine du food truck **Le Globe**, cuisine réunionnaise autour de Caen. Une seule page, pensée d'abord pour le téléphone.

- En ligne : https://will3y.github.io/leglobe/
- Mentions légales : `mentions-legales.html`

## Ce que fait la page

- **Aujourd'hui** (en haut) : « Ouvert maintenant », « Ouvre dans 40 min » ou « Prochain passage demain… », avec le lieu et les boutons Itinéraire (Google Maps) et Waze. Calculé à l'heure de Paris, mis à jour chaque minute.
- **Où trouver le camion** : les 7 prochains jours, avec les fermetures exceptionnelles.
- **Le menu** : prix, descriptions, petit lexique réunionnais pour ceux qui ne connaissent pas.
- **Commande** : un bouton + sur chaque plat. Le client choisit l'heure de retrait, puis la commande part en message WhatsApp ou SMS déjà rédigé. Rien ne passe par le site : c'est le client qui envoie le message, et la commande est confirmée quand Le Globe répond. Paiement au camion.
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

Couper la commande en ligne : `commande: false`. Couper la rubrique événements : `evenements: false`.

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

## Fichiers

- `index.html` : la page
- `infos.js` : toutes les infos (planning, menu, contact)
- `site.js` : affichage du planning, du menu et de la commande
- `style.css` : couleurs et mise en page (couleurs du logo : bleu océan, jaune curcuma, rouge hibiscus)
- `mentions-legales.html`
- `img/` : logo (original et tailles réduites), icônes, image de partage pour les réseaux
- `fonts/` : Lobster (titres) et Nunito (texte), sous licence SIL Open Font License
