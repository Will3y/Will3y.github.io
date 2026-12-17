/*
  LE GLOBE : toutes les infos du site sont dans ce fichier.
  Pour changer un prix, un horaire ou le téléphone, c'est ici, pas dans index.html.
  Garder les guillemets "..." et les virgules en fin de ligne.
*/
window.LE_GLOBE = {
  nom: "Le Globe",

  // true = aperçu : bandeau « exemples » en haut et site caché de Google.
  // Passer à false quand le planning et le téléphone sont les vrais.
  demo: true,

  telephone: "06 39 98 00 00",   // EXEMPLE (numéro réservé aux fictions)
  whatsapp: true,                // ce numéro a WhatsApp : boutons « Envoyer sur WhatsApp »
  email: "",                     // vide = pas de bouton e-mail
  instagram: "",                 // lien complet, ex. "https://www.instagram.com/..."
  facebook: "",

  // Bandeau rouge en haut du site (congés, nouveauté…). Vide = pas de bandeau.
  annonce: "",

  paiements: ["Carte bancaire", "Espèces"],   // EXEMPLE

  // Bouton + sur le menu pour préparer une commande
  commande: true,
  // Adresse du script Google des commandes (se termine par /exec, voir README.md).
  // Rempli : la commande est validée sur le site, sur un créneau libre, et arrive sur la tablette.
  // Vide : la commande part en message WhatsApp ou SMS.
  commandeScript: "",
  // Rubrique « Le Globe à votre fête » (privatisation, devis)
  evenements: true,

  // Planning dans un Google Sheet (facultatif, voir README.md).
  // Si le lien est rempli et que la feuille répond, elle remplace le planning ci-dessous.
  planningGoogleSheet: "",

  // Planning de chaque semaine. Plusieurs passages le même jour : plusieurs lignes.
  // gps (facultatif) : "49.2167,-0.3500" pour un point précis sur la carte.
  // EXEMPLE : à remplacer par les vrais emplacements.
  planning: [
    { jour: "mardi",    debut: "11:30", fin: "14:00", lieu: "Hérouville-Saint-Clair", adresse: "Parking de la mairie" },
    { jour: "mercredi", debut: "18:00", fin: "21:00", lieu: "Ifs",                    adresse: "Place de la mairie" },
    { jour: "jeudi",    debut: "11:30", fin: "14:00", lieu: "Colombelles",            adresse: "Parking de la mairie" },
    { jour: "vendredi", debut: "18:00", fin: "21:30", lieu: "Bretteville-sur-Odon",   adresse: "Place de l'église" },
    { jour: "samedi",   debut: "11:30", fin: "14:00", lieu: "Fleury-sur-Orne",        adresse: "Parking de la mairie" },
    { jour: "samedi",   debut: "18:00", fin: "21:30", lieu: "Ouistreham",             adresse: "Près du port" }
  ],

  // Jours qui ne suivent pas le planning habituel.
  // ferme: true = pas de camion ce jour-là. Sinon, les passages indiqués remplacent ceux de la semaine.
  exceptions: [
    { date: "2026-12-25", ferme: true, note: "Fermé pour Noël" },
    { date: "2027-01-01", ferme: true, note: "Fermé : bonne année !" }
    // { date: "2027-02-14", debut: "18:00", fin: "22:00", lieu: "Caen", adresse: "Salle des fêtes", note: "Soirée spéciale" }
  ],

  // Menu : prix en euros (0.9 pour 0,90 €). unite : texte sous le prix.
  // Les descriptions sont à faire valider.
  menu: [
    {
      titre: "Les plats",
      plats: [
        { nom: "Carry poulet",     prix: 11, description: "Poulet mijoté à la réunionnaise, sauce au curcuma." },
        { nom: "Carry poisson",    prix: 12, description: "Poisson mijoté à la réunionnaise, sauce au curcuma." },
        { nom: "Rougail saucisse", prix: 11, description: "Saucisses fumées mijotées à la tomate, à l'oignon et au gingembre." },
        { nom: "Riz cantonais",    prix: 10, description: "Riz sauté à l'œuf et aux petits légumes." },
        { nom: "Sauté mine",       prix: 10, description: "Nouilles sautées au wok, à la mode réunionnaise." }
      ]
    },
    {
      titre: "À côté",
      note: "Samoussas et bouchons sont vendus à la pièce.",
      plats: [
        { nom: "Achard",               prix: 5,   description: "Légumes croquants marinés au curcuma, servis froids." },
        { nom: "Samoussa porc",        prix: 0.9, unite: "la pièce" },
        { nom: "Samoussa poulet",      prix: 0.9, unite: "la pièce" },
        { nom: "Samoussa thon",        prix: 0.9, unite: "la pièce" },
        { nom: "Samoussa fromage",     prix: 0.9, unite: "la pièce" },
        { nom: "Bouchon porc combava", prix: 0.8, unite: "la pièce", description: "Bouchée vapeur au porc, parfumée au combava." }
      ]
    },
    {
      titre: "Les desserts",
      plats: [
        { nom: "Gâteau patate", prix: 3, description: "Gâteau moelleux à la patate douce." },
        { nom: "Flan coco",     prix: 3, description: "Flan à la noix de coco." }
      ]
    }
  ],

  lexique: [
    ["Carry", "Plat mijoté avec oignon, ail et curcuma. Le plat de tous les jours à La Réunion."],
    ["Rougail", "Plat en sauce tomate, relevé au gingembre et au piment. Le mot désigne aussi un condiment pimenté."],
    ["Sauté mine", "Des nouilles sautées. « Mine » vient de la cuisine chinoise de l'île."],
    ["Achard", "Légumes marinés au curcuma, d'origine indienne."],
    ["Samoussa", "Petit triangle de pâte frit et farci, venu de l'Inde."],
    ["Bouchon", "Bouchée cuite à la vapeur, d'origine chinoise."],
    ["Combava", "Petit agrume bosselé au zeste très parfumé."],
    ["Curcuma", "À La Réunion, on l'appelle « safran péi »."]
  ],

  // Texte de la rubrique « De La Réunion à la Normandie » : un paragraphe par ligne.
  // À remplacer par l'histoire du chef.
  histoire: [
    "Le Globe, ce sont les saveurs de La Réunion servies en Normandie : des carrys et des rougails qui mijotent, des samoussas et des bouchons, comme on les mange sur l'île.",
    "Le camion se déplace autour de Caen. Regardez le planning de la semaine pour savoir où le trouver, et commandez à l'avance par téléphone ou par message pour ne pas attendre."
  ],

  // Photos : les mettre dans le dossier photos/ puis les lister ici.
  // { src: "photos/carry-poulet.jpg", legende: "Carry poulet" }
  photos: [],

  // Mentions légales (obligatoires). Vide = « à compléter ».
  legal: {
    editeur: "",        // nom de l'entreprise ou nom et prénom de l'entrepreneur
    statut: "",         // ex. « Entrepreneur individuel », « SAS au capital de … € »
    siret: "",
    adresse: "",        // adresse du siège
    responsable: ""     // directeur de la publication (en général le gérant)
  }
};
