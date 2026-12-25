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
