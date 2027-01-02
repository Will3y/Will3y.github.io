// Listes de mots des jeux « L'imposteur », « Le dessin », « À demi-mot », « Petit bac express » et « La balance ».

export const IMPOSTOR_WORDS = {
  Nourriture: ['pizza', 'croissant', 'raclette', 'sushi', 'crêpe', 'hamburger', 'couscous', 'fondue', 'kebab', 'baguette', 'tacos', 'lasagnes'],
  Animaux: ['girafe', 'pingouin', 'requin', 'kangourou', 'hérisson', 'perroquet', 'dauphin', 'chameau', 'écureuil', 'pieuvre', 'flamant rose', 'tortue'],
  Sports: ['tennis', 'rugby', 'pétanque', 'natation', 'escalade', 'judo', 'ski', 'surf', 'boxe', 'golf', 'handball', 'équitation'],
  Lieux: ['plage', 'aéroport', 'bibliothèque', 'camping', 'hôpital', 'cinéma', 'supermarché', 'piscine', 'musée', 'boulangerie', 'stade', 'boîte de nuit'],
  Métiers: ['pompier', 'boulanger', 'dentiste', 'pilote', 'coiffeur', 'facteur', 'plombier', 'professeur', 'cuisinier', 'policier', 'vétérinaire', 'astronaute'],
  Objets: ['parapluie', 'télécommande', 'aspirateur', 'valise', 'brosse à dents', 'lampe torche', 'trottinette', 'réveil', 'ciseaux', 'oreiller', 'casserole', 'lunettes'],
  Vacances: ['valise', 'crème solaire', 'passeport', 'tente', 'bouée', 'carte postale', 'coup de soleil', 'péage', 'tongs', 'moustique', 'glace', 'souvenir'],
  Fêtes: ['Noël', 'mariage', 'anniversaire', 'Halloween', 'carnaval', 'feu d\'artifice', 'réveillon', 'barbecue', 'karaoké', 'crémaillère', 'kermesse', 'fête des voisins'],
  Maison: ['canapé', 'frigo', 'douche', 'escalier', 'grenier', 'balcon', 'machine à laver', 'cheminée', 'garage', 'interphone', 'paillasson', 'lit superposé'],
  Transports: ['métro', 'vélo', 'avion', 'tracteur', 'hélicoptère', 'téléphérique', 'bateau', 'taxi', 'skateboard', 'camping-car', 'montgolfière', 'moto'],
  École: ['cantine', 'cartable', 'récréation', 'dictée', 'tableau', 'bulletin', 'trousse', 'devoirs', 'sonnerie', 'colle', 'bac', 'sortie scolaire'],
  Loisirs: ['jardinage', 'tricot', 'pêche', 'jeux vidéo', 'puzzle', 'bowling', 'randonnée', 'poterie', 'échecs', 'photographie', 'danse', 'bricolage'],
};

export const DRAW_WORDS = [
  'chat', 'chien', 'maison', 'soleil', 'arbre', 'voiture', 'vélo', 'avion', 'bateau', 'fusée',
  'pizza', 'glace', 'gâteau', 'banane', 'pomme', 'carotte', 'fromage', 'baguette', 'croissant', 'hamburger',
  'girafe', 'éléphant', 'serpent', 'poisson', 'papillon', 'escargot', 'tortue', 'lapin', 'pingouin', 'araignée',
  'guitare', 'piano', 'tambour', 'micro', 'casque', 'télévision', 'téléphone', 'ordinateur', 'robot', 'appareil photo',
  'parapluie', 'lunettes', 'chapeau', 'chaussette', 'botte', 'cravate', 'couronne', 'bague', 'montre', 'sac à dos',
  'montagne', 'volcan', 'île', 'cascade', 'arc-en-ciel', 'nuage', 'éclair', 'lune', 'étoile', 'bonhomme de neige',
  'château', 'tente', 'phare', 'pont', 'tour Eiffel', 'église', 'moulin', 'igloo', 'pyramide', 'toboggan',
  'pirate', 'fantôme', 'sorcière', 'dragon', 'licorne', 'sirène', 'vampire', 'cowboy', 'clown', 'astronaute',
  'ballon', 'raquette', 'skateboard', 'trampoline', 'cerf-volant', 'canne à pêche', 'luge', 'bouée', 'médaille', 'trophée',
  'clé', 'ampoule', 'bougie', 'horloge', 'échelle', 'marteau', 'ciseaux', 'brosse à dents', 'cadenas', 'aimant',
  'cactus', 'champignon', 'tournesol', 'palmier', 'sapin', 'feu de camp', 'toile d\'araignée', 'nid', 'os', 'plume',
  'train', 'tracteur', 'hélicoptère', 'sous-marin', 'montgolfière', 'ambulance', 'trottinette', 'feu rouge', 'ancre', 'valise',
  'dinosaure', 'requin', 'baleine', 'crabe', 'hibou', 'chauve-souris', 'coccinelle', 'abeille', 'kangourou', 'dromadaire',
  'cadeau', 'sucette', 'pop-corn', 'tire-bouchon', 'hot-dog', 'œuf au plat', 'tasse', 'fourchette', 'bonbon', 'sandwich',
];

// « À demi-mot » : des mots courts (9 lettres au plus, pour tenir sur un téléphone), souvent à double sens.
export const GRID_WORDS = [
  'glace', 'avocat', 'souris', 'bouchon', 'carte', 'pièce', 'feuille', 'note', 'bureau', 'café',
  'orange', 'pêche', 'tour', 'vol', 'bois', 'mine', 'palais', 'pompe', 'règle', 'rayon',
  'siège', 'table', 'timbre', 'trou', 'vase', 'verre', 'voile', 'bouton', 'canon', 'cellule',
  'chaîne', 'champ', 'charge', 'classe', 'clé', 'col', 'coq', 'corde', 'couronne', 'courant',
  'cuisine', 'dame', 'éclair', 'étoile', 'farce', 'fer', 'figure', 'flûte', 'fort', 'fraise',
  'front', 'grue', 'lentille', 'lettre', 'ligne', 'livre', 'lunettes', 'manche', 'marche', 'marron',
  'membre', 'mémoire', 'menu', 'mode', 'moule', 'mousse', 'nœud', 'numéro', 'œil', 'page',
  'palme', 'papier', 'partie', 'pile', 'pilote', 'plan', 'plante', 'plateau', 'plume', 'point',
  'pôle', 'pomme', 'portable', 'poste', 'radio', 'raie', 'reine', 'robe', 'rose', 'roue',
  'sardine', 'scène', 'sens', 'sol', 'somme', 'talon', 'tambour', 'tapis', 'terre', 'tête',
  'titre', 'toile', 'trait', 'trésor', 'trompe', 'tube', 'vague', 'vis', 'voix', 'volume',
  'ampoule', 'ancre', 'ange', 'anneau', 'arc', 'argent', 'arbre', 'avion', 'bague', 'baguette',
  'baleine', 'balle', 'ballon', 'banane', 'banc', 'bande', 'banque', 'bar', 'barbe', 'bateau',
  'bâton', 'batterie', 'berger', 'bijou', 'billet', 'bombe', 'botte', 'bouche', 'boule', 'bourse',
  'bras', 'brique', 'bulle', 'cabane', 'cadre', 'camion', 'canard', 'canne', 'cap', 'carotte',
  'carreau', 'casque', 'cave', 'cercle', 'chaise', 'chambre', 'chapeau', 'chat', 'château', 'chef',
  'chemin', 'cheval', 'chèvre', 'chien', 'chiffre', 'ciel', 'cinéma', 'cirque', 'citron', 'cloche',
  'clou', 'cœur', 'coffre', 'colle', 'concert', 'cochon', 'corne', 'costume', 'coton', 'coude',
  'coupe', 'cour', 'couteau', 'crayon', 'crème', 'croix', 'cube', 'cygne', 'danse', 'dent',
  'désert', 'diamant', 'docteur', 'doigt', 'dragon', 'drapeau', 'eau', 'échelle', 'école', 'écran',
  'église', 'éponge', 'épée', 'escalier', 'espace', 'feu', 'ferme', 'fête', 'fil', 'film',
  'flèche', 'fleur', 'forêt', 'four', 'fromage', 'fusée', 'gant', 'gare', 'gâteau', 'géant',
  'genou', 'gorge', 'goutte', 'grain', 'guitare', 'herbe', 'hôpital', 'hôtel', 'île', 'jardin',
  'jeu', 'journal', 'jungle', 'lac', 'lait', 'lampe', 'langue', 'lapin', 'laser', 'lion',
  'lit', 'loup', 'lune', 'magie', 'main', 'maison', 'marché', 'mariage', 'marteau', 'masque',
  'médecin', 'mer', 'miel', 'miroir', 'montagne', 'montre', 'moteur', 'mouche', 'mur', 'musée',
  'musique', 'neige', 'nez', 'nid', 'nuage', 'nuit', 'océan', 'œuf', 'oiseau', 'ombre',
  'or', 'oreille', 'os', 'ours', 'pain', 'panier', 'parc', 'patte', 'peau', 'peinture',
  'pelle', 'perle', 'phare', 'piano', 'pied', 'pierre', 'pirate', 'piscine', 'piste', 'place',
  'plage', 'pluie', 'poche', 'poêle', 'poire', 'poison', 'poisson', 'police', 'pont', 'port',
  'porte', 'pot', 'poule', 'poupée', 'prince', 'prison', 'puits', 'queue', 'racine', 'raquette',
  'rat', 'renard', 'requin', 'rideau', 'rivière', 'robot', 'roi', 'rocher', 'route', 'sable',
  'sac', 'salle', 'sang', 'savon', 'sel', 'selle', 'serpent', 'singe', 'ski', 'soleil',
  'sorcière', 'soupe', 'stade', 'sucre', 'taxi', 'temple', 'tente', 'théâtre', 'tigre', 'toit',
  'tonneau', 'tortue', 'train', 'trône', 'tunnel', 'usine', 'vache', 'valise', 'vampire', 'vent',
  'ville', 'vin', 'violon', 'volcan', 'zéro', 'zoo',
];

// « Petit bac express » : les catégories (classiques et farfelues) et les lettres jouables.
export const BAC_CATEGORIES = [
  'Un animal', 'Un prénom', 'Un métier', 'Un pays ou une ville', 'Un fruit ou un légume',
  'Un objet de la maison', 'Une marque', 'Un sport ou un loisir', 'Une célébrité', 'Un film ou une série',
  'Une partie du corps', 'Un vêtement ou un accessoire', 'Un plat ou un aliment', 'Une boisson', 'Un personnage de dessin animé',
  'Un chanteur ou un groupe', 'Un moyen de transport', 'Un jeu ou un jouet', 'Une fleur, un arbre ou une plante', 'Un instrument de musique',
  'Quelque chose qu\'on trouve à la plage', 'Quelque chose qu\'on trouve dans une cuisine', 'Quelque chose qu\'on emporte en vacances', 'Quelque chose de rond', 'Quelque chose de froid',
  'Quelque chose qui coûte cher', 'Quelque chose qui fait peur', 'Quelque chose qui sent mauvais', 'Un truc qu\'on perd tout le temps', 'Un cadeau pourri',
  'Un prénom de chien ou de chat', 'Un super-héros ou un méchant', 'Un surnom affectueux', 'Une insulte rigolote (restez polis !)', 'Une excuse pour arriver en retard',
  'Une raison de faire la fête', 'Un mot qu\'on entend en soirée', 'Un bruit ou une onomatopée', 'Un truc qu\'on trouve dans un sac à main', 'Une chose qu\'on fait le dimanche',
];
export const BAC_LETTERS = 'ABCDEFGHIJLMNOPRSTV';

// « La balance » : les dilemmes. La balance choisit le côté qui colle le mieux au mot secret.
export const DILEMMAS = [
  ['🔥 Chaud', '❄️ Froid'], ['🐘 Gros', '🐜 Petit'], ['🏋️ Lourd', '🪶 Léger'], ['☀️ Jour', '🌙 Nuit'], ['🏙️ Ville', '🌾 Campagne'],
  ['🏖️ Été', '⛄ Hiver'], ['📢 Bruyant', '🤫 Silencieux'], ['⚡ Rapide', '🐌 Lent'], ['👴 Vieux', '✨ Neuf'], ['💎 Cher', '🪙 Pas cher'],
  ['🪨 Dur', '🧸 Mou'], ['🌿 Naturel', '🏭 Fabriqué'], ['🏠 Dedans', '🌳 Dehors'], ['🧒 Enfant', '🧑‍💼 Adulte'], ['💼 Travail', '🌴 Vacances'],
  ['☠️ Dangereux', '😇 Inoffensif'], ['⚪ Rond', '⬛ Carré'], ['💡 Clair', '🌑 Sombre'], ['🏜️ Sec', '💦 Mouillé'], ['⬆️ En haut', '⬇️ En bas'],
  ['🦄 Rare', '🐦 Courant'], ['😍 Beau', '🙈 Moche'], ['🛠️ Utile', '🎈 Inutile'], ['🐷 Salissant', '🧼 Propre'], ['🤡 Drôle', '🧐 Sérieux'],
  ['🌍 Terre', '🌊 Mer'], ['🌅 Matin', '🌃 Soir'], ['🧍 Seul', '👯 À plusieurs'], ['🧘 Calme', '🌪️ Agité'], ['🥚 Fragile', '🧱 Solide'],
  ['🧈 Lisse', '🪵 Rugueux'], ['🚀 Moderne', '🏺 Ancien'], ['🍽️ Ça se mange', '🚫 Ça ne se mange pas'], ['📏 Long', '🤏 Court'], ['🏃 Sportif', '🛋️ Paresseux'],
  ['💘 Romantique', '🧟 Pas romantique du tout'], ['👻 Effrayant', '🤗 Rassurant'], ['🌈 Coloré', '🩶 Terne'], ['🌸 Ça sent bon', '🧦 Ça sent mauvais'], ['😩 Lundi', '🥳 Samedi'],
  ['☁️ Ciel', '⛏️ Sous terre'], ['🧊 Nord', '🌵 Sud'], ['🍕 Pizza', '🍣 Sushi'], ['🐱 Chat', '🐶 Chien'], ['🍵 Thé', '☕ Café'],
  ['🏔️ Montagne', '🏝️ Plage'], ['🎸 Rock', '🎻 Classique'], ['👑 Roi', '🃏 Bouffon'], ['🎁 Cadeau', '🗑️ Poubelle'], ['🙂 Gentil', '😈 Méchant'],
  ['🧠 Intelligent', '🥔 Pas très malin'], ['🎉 Fête', '😴 Sieste'], ['🚗 Voiture', '🚲 Vélo'], ['📱 Écran', '📖 Papier'], ['🦸 Héros', '🦹 Méchant de film'],
  ['🤑 Riche', '🫙 Fauché'], ['🍰 Dessert', '🥗 Entrée'], ['🔔 Ça fait du bruit', '🧽 Ça absorbe'], ['🧲 Ça attire', '🙅 Ça repousse'], ['🪩 Ça brille', '🕳️ Ça disparaît'],
  ['👶 Bébé', '🧓 Papy'], ['🚿 Douche', '🛁 Bain'], ['🎬 Cinéma', '🎭 Théâtre'], ['🏆 Gagnant', '🥄 Perdant'], ['💤 Ennuyeux', '🎢 Excitant'],
  ['🔢 Pair', '🎲 Impair'], ['⬅️ Gauche', '➡️ Droite'], ['🟥 Rouge', '🟦 Bleu'], ['🧃 Ça se boit', '🪑 On s\'assoit dessus'], ['🐾 À poils', '🪶 À plumes'],
];

/* ------------------------------------------------------------------ */
/* « Sur quel ton ? »                                                   */
/* ------------------------------------------------------------------ */

/** Ce qu'il faut jouer : un mot à dire ('say'), un geste à faire ('do') ou un son à produire ('snd'). */
export const TONE_LINES = [
  { k: 'say', t: 'Bonjour' }, { k: 'say', t: 'Merci' }, { k: 'say', t: 'Pardon' }, { k: 'say', t: 'Ah bon ?' },
  { k: 'say', t: 'C\'est pas grave' }, { k: 'say', t: 'J\'arrive' }, { k: 'say', t: 'Tu es sûr ?' }, { k: 'say', t: 'Encore !' },
  { k: 'say', t: 'Non' }, { k: 'say', t: 'Oui' }, { k: 'say', t: 'Félicitations' }, { k: 'say', t: 'Bonne nuit' },
  { k: 'say', t: 'Qui a fait ça ?' }, { k: 'say', t: 'Il est quelle heure ?' }, { k: 'say', t: 'Passe-moi le sel' }, { k: 'say', t: 'C\'est toi ?' },
  { k: 'say', t: 'J\'ai compris' }, { k: 'say', t: 'On y va ?' }, { k: 'say', t: 'Regarde ça' }, { k: 'say', t: 'Bon appétit' },
  { k: 'say', t: 'Allô ?' }, { k: 'say', t: 'À table !' }, { k: 'say', t: 'Ça va ?' }, { k: 'say', t: 'Super' },
  { k: 'say', t: 'Je t\'écoute' }, { k: 'say', t: 'Au revoir' }, { k: 'say', t: 'Tiens, tiens…' }, { k: 'say', t: 'Un, deux, trois' },
  { k: 'say', t: 'Abracadabra' }, { k: 'say', t: 'Il pleut' }, { k: 'say', t: 'C\'est lundi' }, { k: 'say', t: 'Asseyez-vous' },
  { k: 'do', t: 'Un signe de la main' }, { k: 'do', t: 'Un pouce levé' }, { k: 'do', t: 'Un haussement d\'épaules' }, { k: 'do', t: 'Des applaudissements' },
  { k: 'do', t: 'Un coup d\'œil à ta montre' }, { k: 'do', t: 'Un hochement de tête' }, { k: 'do', t: 'Un « non » de la tête' }, { k: 'do', t: 'Trois pas en avant' },
  { k: 'do', t: 'Les bras croisés' }, { k: 'do', t: 'Une gorgée d\'un verre imaginaire' }, { k: 'do', t: 'Une porte imaginaire à ouvrir' }, { k: 'do', t: 'Un doigt pointé vers quelque chose' },
  { k: 'do', t: 'Une révérence' }, { k: 'do', t: 'Une poignée de main dans le vide' }, { k: 'do', t: 'Un coup de téléphone muet' }, { k: 'do', t: 'Se lever, puis se rasseoir' },
  { k: 'snd', t: 'Un soupir' }, { k: 'snd', t: 'Un rire' }, { k: 'snd', t: '« Hmm »' }, { k: 'snd', t: 'Une toux' },
  { k: 'snd', t: 'Un sifflement' }, { k: 'snd', t: '« Oh ! »' }, { k: 'snd', t: '« Aïe ! »' }, { k: 'snd', t: 'Un bâillement' },
  { k: 'snd', t: '« Pssst »' }, { k: 'snd', t: '« Chut ! »' }, { k: 'snd', t: 'Un air fredonné' }, { k: 'snd', t: '« Wouah »' },
  { k: 'snd', t: 'Un claquement de doigts' }, { k: 'snd', t: 'Un grognement' }, { k: 'snd', t: '« Hé ! »' }, { k: 'snd', t: 'Un raclement de gorge' },
];

/**
 * Les situations, à lire après « comme si… ». Elles sont rangées par famille (joie, colère, peur…) :
 * une carte pioche six familles différentes, pour que les six situations ne se ressemblent pas trop.
 */
export const TONE_CONTEXTS = [
  [ // la joie
    'tu venais de gagner au loto',
    'ton équipe venait de marquer à la dernière seconde',
    'tu retrouvais un ami perdu de vue depuis dix ans',
    'on t\'annonçait trois semaines de vacances en plus',
    'tu ouvrais LE cadeau dont tu rêvais',
    'tu venais d\'avoir ton permis au cinquième essai',
  ],
  [ // la colère
    'on venait de rayer ta voiture',
    'quelqu\'un te doublait dans la file d\'attente',
    'tu répétais la même chose pour la dixième fois',
    'ton voisin perçait un mur un dimanche à 7 h',
    'ton téléphone venait de tomber dans les toilettes',
    'on avait fini ton dessert sans te demander',
  ],
  [ // la peur
    'tu entendais un bruit dans la cave en pleine nuit',
    'une énorme araignée descendait vers toi',
    'tu étais poursuivi par un zombie',
    'tu étais coincé dans un ascenseur en panne',
    'tu étais tout en haut du grand huit, juste avant la descente',
    'tu croisais un ours en forêt',
  ],
  [ // le charme
    'tu draguais au comptoir d\'un bar',
    'tu étais à un premier rendez-vous amoureux',
    'tu jouais la grande scène d\'un film romantique',
    'tu faisais du charme pour obtenir un service',
    'tu tournais une publicité pour un parfum',
    'tu croisais ton amour de jeunesse',
  ],
  [ // la tristesse
    'tu assistais à un enterrement',
    'tu disais adieu sur un quai de gare',
    'ton poisson rouge venait de mourir',
    'tu regardais la fin d\'un film très triste',
    'c\'était le dernier jour des vacances',
    'ton équipe venait de perdre la finale',
  ],
  [ // la gêne
    'tu venais d\'envoyer un message à la mauvaise personne',
    'tu avais oublié le prénom de la personne en face',
    'tu découvrais que ta braguette était ouverte depuis ce matin',
    'ton ventre venait de gargouiller en pleine réunion',
    'tu arrivais déguisé à une soirée qui n\'était pas costumée',
    'on te surprenait à fouiller dans le frigo à 3 h du matin',
  ],
  [ // mal en point
    'tu avais fait la fête toute la nuit',
    'tu te réveillais d\'une sieste de trois heures',
    'tu franchissais la ligne d\'arrivée d\'un marathon',
    'tu avais une rage de dents',
    'tu avais un énorme rhume',
    'tu venais de marcher pieds nus sur une petite brique en plastique',
  ],
  [ // l'autorité
    'tu étais un sergent face à ses recrues',
    'tu présentais le journal télévisé',
    'tu étais un juge rendant son verdict',
    'tu étais un professeur très sévère',
    'tu passais un entretien d\'embauche',
    'tu étais un roi devant sa cour',
  ],
  [ // la discrétion
    'tu ne voulais surtout pas réveiller le bébé',
    'tu étais un agent secret en mission',
    'tu trichais pendant un examen',
    'tu préparais un anniversaire surprise',
    'tu étais caché pendant une partie de cache-cache',
    'tu étais dans une bibliothèque',
  ],
  [ // les personnages
    'tu étais un robot',
    'tu parlais à un bébé',
    'tu étais le méchant d\'un dessin animé',
    'tu étais une star sur le tapis rouge',
    'tu étais un commentateur sportif survolté',
    'tu étais un très vieux sage',
  ],
  [ // l'urgence
    'tu avais très envie d\'aller aux toilettes',
    'ton train partait dans trente secondes',
    'tu mourais de faim',
    'tu avais la bouche pleine',
    'tu retenais un fou rire',
    'tu étais gelé, sans manteau, en plein hiver',
  ],
  [ // la mauvaise foi
    'tu mentais très mal',
    'tu t\'ennuyais à mourir',
    'tu faisais semblant d\'adorer un cadeau affreux',
    'tu parlais à quelqu\'un que tu ne supportes pas',
    'tu essayais de vendre une voiture d\'occasion',
    'tu étais vexé, sans vouloir le montrer',
  ],
];

/* ------------------------------------------------------------------ */
/* « Qui de nous ? »                                                    */
/* ------------------------------------------------------------------ */

/** À lire après « Qui de nous est le plus susceptible… » */
export const WHO_QUESTIONS = [
  'de rater son train', 'd\'oublier son propre anniversaire', 'de pleurer devant un dessin animé', 'de survivre à une invasion de zombies',
  'de devenir célèbre', 'de s\'endormir au cinéma', 'de parler à son animal comme à un humain', 'de se perdre même avec un GPS',
  'de manger le dernier morceau sans demander', 'de gagner un jeu télévisé', 'd\'arriver en retard à son propre mariage', 'de rire au pire moment',
  'd\'envoyer un message à la mauvaise personne', 'de partir vivre à l\'autre bout du monde', 'de chanter sous la douche à pleins poumons', 'de se faire remarquer dans un restaurant',
  'd\'adopter dix chats', 'de dépenser tout son argent en une journée', 'de tenir une semaine sans téléphone', 'de craquer en premier pendant un régime',
  'de devenir président de la République', 'de se lever à 5 h pour faire du sport', 'd\'oublier où est garée la voiture', 'de pleurer de rire',
  'de raconter la fin d\'un film sans faire exprès', 'de s\'inscrire à une émission de téléréalité', 'de quitter la soirée en dernier', 'de quitter la soirée en premier',
  'de répondre à un message trois jours plus tard', 'de gagner à un jeu de société… et de s\'en vanter', 'de tricher à un jeu de société', 'de bouder après une défaite',
  'de se faire peur dans le noir', 'de collectionner un truc bizarre', 'd\'apprendre une langue juste pour un voyage', 'de casser quelque chose ce soir',
  'de danser sur la table', 'd\'acheter un truc inutile sur Internet à 2 h du matin', 'de devenir millionnaire', 'de tout plaquer pour élever des chèvres',
  'de rester en pyjama toute la journée', 'de monopoliser la télécommande', 'de connaître par cœur les paroles d\'une chanson ringarde', 'de faire brûler des pâtes',
  'de gagner un concours du plus gros mangeur', 'de faire une blague que personne ne comprend', 'de croire avoir toujours raison', 'de se disputer avec un GPS',
  'de s\'excuser auprès d\'un meuble après s\'être cogné dedans', 'de parler pendant tout un film', 'de prendre 200 photos d\'un coucher de soleil', 'd\'oublier ses clés à l\'intérieur',
  'de se tromper de jour pour un rendez-vous', 'de négocier le prix de n\'importe quoi', 'de se lancer dans un nouveau loisir tous les mois', 'de ne lire le mode d\'emploi qu\'en dernier recours',
  'de se faire un sandwich à 3 h du matin', 'de devenir ami avec tout le monde en dix minutes', 'de garder un secret', 'de ne PAS garder un secret',
  'de pleurer à un mariage', 'de se proposer pour un karaoké', 'de s\'endormir avant minuit un 31 décembre', 'de courir un marathon',
  'd\'appeler quelqu\'un par le mauvais prénom', 'de dire « j\'arrive » en étant encore sous la douche', 'de faire semblant d\'avoir compris', 'de chercher ses symptômes sur Internet et de paniquer',
  'de gagner à cache-cache', 'de survivre sur une île déserte', 'de finir dans le livre des records', 'de commander le plat le plus bizarre du menu',
  'de piquer dans l\'assiette des autres', 'de se réveiller de mauvaise humeur', 'd\'avoir un coup de cœur pour un personnage de série', 'de faire une sieste n\'importe où',
  'de se lancer dans la politique', 'd\'écrire un roman', 'd\'avoir encore un doudou', 'de perdre le fil en plein milieu d\'une phrase',
];

/* ------------------------------------------------------------------ */
/* « Le bluff »                                                         */
/* ------------------------------------------------------------------ */

/**
 * Des questions dont la vraie réponse est peu connue. `a` : la vraie réponse ; `d` : un leurre, ajouté
 * quand il n'y a pas assez de fausses réponses ; `alt` : d'autres façons d'écrire la vraie réponse.
 */
export const BLUFF_QUESTIONS = [
  // Les mots que personne ne connaît
  { q: 'Comment s\'appelle l\'espace entre les deux sourcils ?', a: 'la glabelle', d: 'le sinciput' },
  { q: 'Comment s\'appelle le creux entre le nez et la lèvre supérieure ?', a: 'le philtrum', d: 'le sillon de Cupidon' },
  { q: 'Comment s\'appelle la demi-lune blanche à la base de l\'ongle ?', a: 'la lunule', d: 'la matrice' },
  { q: 'Comment s\'appelle l\'odeur de la terre après la pluie ?', a: 'le pétrichor', d: 'l\'ombrine' },
  { q: 'Comment s\'appelle le petit embout au bout d\'un lacet ?', a: 'le ferret', d: 'l\'aiguillon' },
  { q: 'Comment s\'appelle la tige pointue d\'une boucle de ceinture ?', a: 'l\'ardillon', d: 'le fermail' },
  { q: 'Comment s\'appelle le fil de fer qui retient un bouchon de champagne ?', a: 'le muselet', d: 'la bride' },
  { q: 'Comment s\'appelle le creux au fond d\'une bouteille de vin ?', a: 'la piqûre', d: 'la voûte' },
  { q: 'Comment s\'appelle le signe « & » ?', a: 'l\'esperluette', d: 'la ligature' },
  { q: 'Comment s\'appelle le signe « # », en bon français ?', a: 'le croisillon', d: 'la grille' },
  { q: 'Comment s\'appelle le bruit d\'un ventre qui gargouille ?', a: 'un borborygme', d: 'un gastrophone' },
  { q: 'Comment s\'appelle la peur du nombre 13 ?', a: 'la triskaïdékaphobie', d: 'la tridécaphobie', alt: ['triskaidekaphobie'] },
  { q: 'Comment s\'appelle la science qui étudie les drapeaux ?', a: 'la vexillologie', d: 'la pavillonnerie' },
  { q: 'Comment s\'appelle un collectionneur de capsules de champagne ?', a: 'un placomusophile', d: 'un capsulophile' },
  { q: 'Comment s\'appelle un collectionneur d\'étiquettes de fromage ?', a: 'un tyrosémiophile', d: 'un caséophile' },
  { q: 'Comment s\'appelle un collectionneur de porte-clés ?', a: 'un copocléphile', d: 'un clavophile' },
  { q: 'Comment s\'appelle un collectionneur de fèves de galette des rois ?', a: 'un fabophile', d: 'un épiphanophile' },
  { q: 'Comment s\'appelle un polygone à douze côtés ?', a: 'un dodécagone', d: 'un duodécagone' },
  { q: 'Quel instrument mesure la vitesse du vent ?', a: 'l\'anémomètre', d: 'l\'éolimètre' },
  // Les habitants
  { q: 'Comment appelle-t-on les habitants de Château-Thierry ?', a: 'les Castelthéodoriciens', d: 'les Théodoriciens' },
  { q: 'Comment appelle-t-on les habitants de Pont-à-Mousson ?', a: 'les Mussipontains', d: 'les Pontimoussonnais' },
  { q: 'Comment appelle-t-on les habitants de Saint-Dié-des-Vosges ?', a: 'les Déodatiens', d: 'les Dieudonnais' },
  { q: 'Comment appelle-t-on les habitants de Bourg-la-Reine ?', a: 'les Réginaburgiens', d: 'les Bourg-Reinois' },
  { q: 'Comment appelle-t-on les habitants de Charleville-Mézières ?', a: 'les Carolomacériens', d: 'les Charlemézois' },
  { q: 'Comment appelle-t-on les habitants de Villefranche-sur-Saône ?', a: 'les Caladois', d: 'les Francvillois' },
  { q: 'Comment appelle-t-on les habitants de Saint-Cloud ?', a: 'les Clodoaldiens', d: 'les Saint-Clodiens' },
  { q: 'Comment appelle-t-on les habitants d\'Épernay ?', a: 'les Sparnaciens', d: 'les Épernois' },
  { q: 'Comment appelle-t-on les habitants du Puy-en-Velay ?', a: 'les Ponots', d: 'les Puyzards' },
  { q: 'Comment appelle-t-on les habitants de Saint-Omer ?', a: 'les Audomarois', d: 'les Omériens' },
  { q: 'Comment appelle-t-on les habitants de Fontainebleau ?', a: 'les Bellifontains', d: 'les Fontainebléens' },
  { q: 'Comment appelle-t-on les habitants d\'Évreux ?', a: 'les Ébroïciens', d: 'les Évreusiens' },
  // Les animaux
  { q: 'Quel verbe désigne le cri du chameau ?', a: 'blatérer', d: 'rauquer', alt: ['il blatère', 'blatère'] },
  { q: 'Quel verbe désigne le cri de la perdrix ?', a: 'cacaber', d: 'pirouitter', alt: ['elle cacabe', 'cacabe'] },
  { q: 'Quel verbe désigne le cri de la souris ?', a: 'chicoter', d: 'grisoller', alt: ['elle chicote', 'chicote'] },
  { q: 'Comment s\'appelle le petit du lièvre ?', a: 'le levraut', d: 'le lapereau' },
  { q: 'Comment s\'appelle le petit de l\'anguille ?', a: 'la civelle', d: 'l\'anguillon' },
  { q: 'Comment s\'appelle le petit de l\'oie ?', a: 'l\'oison', d: 'l\'oiselet' },
  { q: 'Quel animal a des empreintes digitales presque identiques aux nôtres ?', a: 'le koala', d: 'le raton laveur' },
  { q: 'Quel est le seul oiseau capable de voler en marche arrière ?', a: 'le colibri', d: 'le martinet' },
  { q: 'Quel est l\'animal national de l\'Écosse ?', a: 'la licorne', d: 'le cerf' },
  { q: 'De quelle couleur est la peau de l\'ours polaire, sous sa fourrure ?', a: 'noire', d: 'rose', alt: ['noir'] },
  { q: 'De quelle couleur est le sang de la pieuvre ?', a: 'bleu', d: 'vert' },
  { q: 'De quel animal vient la laine cachemire ?', a: 'la chèvre', d: 'le lama' },
  // Les chiffres
  { q: 'Combien de marches compte la tour Eiffel, du sol jusqu\'au sommet ?', a: '1 665', d: '1 792' },
  { q: 'Combien d\'os compte le squelette d\'un adulte ?', a: '206', d: '187' },
  { q: 'En quelle année a eu lieu la dernière exécution à la guillotine en France ?', a: '1977', d: '1957' },
  { q: 'Combien d\'années a réellement duré la guerre de Cent Ans ?', a: '116', d: '103' },
  { q: 'En 1896, le Royaume-Uni et Zanzibar se livrent la guerre la plus courte de l\'histoire. Combien de minutes dure-t-elle, environ ?', a: '38', d: '72' },
  { q: 'Combien de jours terrestres dure une seule journée sur Vénus ?', a: '243', d: '88' },
  { q: 'Combien d\'yeux a une abeille ?', a: '5', d: '6', alt: ['cinq'] },
  { q: 'Combien de touches compte un piano classique ?', a: '88', d: '76' },
  { q: 'Combien de cordes a une harpe de concert ?', a: '47', d: '52' },
  { q: 'En quelle année les Suissesses ont-elles obtenu le droit de vote au niveau national ?', a: '1971', d: '1952' },
  { q: 'Le permis de la tour Eiffel ne valait que vingt ans. En quelle année devait-elle être démontée ?', a: '1909', d: '1900' },
  // Le monde
  { q: 'Avec quel pays la France partage-t-elle sa plus longue frontière terrestre ?', a: 'le Brésil', d: 'l\'Espagne' },
  { q: 'Quel pays compte le plus de pyramides au monde ?', a: 'le Soudan', d: 'le Mexique' },
  { q: 'Quel est le plus grand désert du monde ?', a: 'l\'Antarctique', d: 'le Sahara' },
  { q: 'Quel pays utilise le plus grand nombre de fuseaux horaires ?', a: 'la France', d: 'la Russie' },
  { q: 'Quelle est la capitale de l\'Australie ?', a: 'Canberra', d: 'Sydney' },
  { q: 'Dans quel pays est né l\'ancêtre du croissant ?', a: 'l\'Autriche', d: 'la Turquie' },
  { q: 'Comment s\'appelait New York quand elle était hollandaise ?', a: 'La Nouvelle-Amsterdam', d: 'Fort-Orange', alt: ['Nouvelle Amsterdam', 'New Amsterdam'] },
  { q: 'Quelle planète tourne couchée sur le côté ?', a: 'Uranus', d: 'Neptune' },
  { q: 'Quelle est la planète la plus chaude du système solaire ?', a: 'Vénus', d: 'Mercure' },
  { q: 'De quelle couleur est la « boîte noire » d\'un avion ?', a: 'orange', d: 'jaune' },
  { q: 'Quel aliment ne se périme jamais, au point qu\'on en a retrouvé de comestible dans des tombes égyptiennes ?', a: 'le miel', d: 'le sel' },
  { q: 'Quel est le plus petit os du corps humain ?', a: 'l\'étrier', d: 'le pisiforme' },
  { q: 'Quel légume était surtout violet ou blanc avant de devenir orange ?', a: 'la carotte', d: 'le potiron' },
  // Les origines
  { q: 'Que signifie « karaoké » en japonais ?', a: 'orchestre vide', d: 'chanter ensemble' },
  { q: 'Le nom « Lego » vient du danois « leg godt ». Qu\'est-ce que ça veut dire ?', a: 'joue bien', d: 'petites briques', alt: ['jouer bien', 'bien jouer'] },
  { q: 'Que signifie « tsunami » en japonais ?', a: 'vague du port', d: 'grande colère', alt: ['vague de port'] },
  { q: 'Que signifie « Volkswagen » en allemand ?', a: 'voiture du peuple', d: 'voiture solide' },
  { q: 'Que veut dire « vodka » en russe, mot à mot ?', a: 'petite eau', d: 'eau de feu' },
  { q: 'Le mot « robot » vient du tchèque « robota ». Qu\'est-ce que ça veut dire ?', a: 'travail forcé', d: 'homme de fer', alt: ['corvée', 'travail force'] },
  { q: 'Que signifie « origami » en japonais ?', a: 'plier du papier', d: 'oiseau de papier', alt: ['pliage de papier', 'papier plié', 'plier le papier'] },
  { q: 'Quel sport s\'appelait « mintonette » à sa création ?', a: 'le volley-ball', d: 'le badminton', alt: ['volley', 'volleyball'] },
  { q: 'Quel jeu de société s\'appelait à l\'origine « The Landlord\'s Game » ?', a: 'le Monopoly', d: 'le Cluedo' },
];
