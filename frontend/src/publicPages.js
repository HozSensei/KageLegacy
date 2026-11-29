export const themeLabels = {
  cards: { fr: 'Cartes et decks', en: 'Cards and decks' },
  rpg: { fr: 'Progression du ninja', en: 'Ninja progression' },
  roguelite: { fr: 'Missions à embranchements', en: 'Branching missions' },
  multiplayer: { fr: 'Coopération et duels', en: 'Co-op and duels' },
};

export const themeKinds = Object.keys(themeLabels);

export const siteOrigin = 'https://kagekuni.com';
export const shareImage = '/social/kagekuni.webp';

export const publicPages = [
  {
    name: 'home-fr', kind: 'home', lang: 'fr', path: '/fr/',
    title: 'Kagekuni — Jeu de cartes ninja en ligne',
    description: 'Crée ton shinobi, collectionne des cartes et construis ton deck pour affronter les missions de Kagekuni. Essaie le jeu gratuitement en invité.',
  },
  {
    name: 'home-en', kind: 'home', lang: 'en', path: '/en/',
    title: 'Kagekuni — Online Ninja Trading Card Game',
    description: 'Create a shinobi, collect cards and build a deck for tactical missions in Kagekuni. Try the browser game with a guest account.',
  },
  {
    name: 'rules-fr', kind: 'rules', lang: 'fr', path: '/fr/regles',
    title: 'Règles du jeu de cartes ninja | Kagekuni',
    description: 'Apprends à construire un deck, maîtriser les voies et les enchaînements, et progresser dans les combats et les missions de Kagekuni.',
  },
  {
    name: 'rules-en', kind: 'rules', lang: 'en', path: '/en/rules',
    title: 'Ninja Trading Card Game Rules | Kagekuni',
    description: 'Learn how to build a legal deck, chain card effects and progress through combat and missions in Kagekuni.',
  },
  {
    name: 'cards-fr', kind: 'cards', lang: 'fr', path: '/fr/jeu-de-cartes-ninja',
    title: 'Jeu de cartes ninja et construction de decks | Kagekuni',
    description: 'Ouvre des parchemins, collectionne des techniques ninja et construis ton deck autour des synergies entre cartes.',
  },
  {
    name: 'cards-en', kind: 'cards', lang: 'en', path: '/en/ninja-card-game',
    title: 'Ninja Card Game and Deck Building | Kagekuni',
    description: 'Open scroll packs, collect ninja techniques and build a deck that chains card effects in battle.',
  },
  {
    name: 'rpg-fr', kind: 'rpg', lang: 'fr', path: '/fr/rpg-ninja',
    title: 'RPG ninja dans le navigateur | Kagekuni',
    description: 'Crée ton ninja, développe ses talents et progresse du rang d’Aspirant à celui de Kage.',
  },
  {
    name: 'rpg-en', kind: 'rpg', lang: 'en', path: '/en/ninja-rpg',
    title: 'Browser Ninja RPG | Kagekuni',
    description: 'Create a ninja, develop your talents and rise from Aspirant to Kage while playing missions for your village.',
  },
  {
    name: 'roguelite-fr', kind: 'roguelite', lang: 'fr', path: '/fr/jeu-de-cartes-roguelite',
    title: 'Jeu de cartes roguelite et missions | Kagekuni',
    description: 'Explore des missions à embranchements, gère tes ressources entre les combats et prépare-toi à affronter les boss.',
  },
  {
    name: 'roguelite-en', kind: 'roguelite', lang: 'en', path: '/en/roguelite-card-game',
    title: 'Roguelite Card Game and Missions | Kagekuni',
    description: 'Take your deck on branching missions, ration your supplies between encounters and prepare for boss fights.',
  },
  {
    name: 'multiplayer-fr', kind: 'multiplayer', lang: 'fr', path: '/fr/jeu-de-cartes-multijoueur',
    title: 'Jeu de cartes multijoueur, coop et duels | Kagekuni',
    description: 'Rejoins une mission coopérative ou affronte le deck d’un autre joueur en duel asynchrone.',
  },
  {
    name: 'multiplayer-en', kind: 'multiplayer', lang: 'en', path: '/en/multiplayer-card-game',
    title: 'Multiplayer Card Game, Co-op and Duels | Kagekuni',
    description: 'Team up for co-op missions or face another player’s deck in an asynchronous duel.',
  },
];

export function publicPath(kind, lang) {
  return publicPages.find(page => page.kind === kind && page.lang === lang)?.path
    ?? publicPages.find(page => page.kind === kind && page.lang === 'fr').path;
}

export function pageMetadata(page) {
  if (!page) return [{ tag: 'meta', name: 'robots', content: 'noindex' }];

  const url = siteOrigin + page.path;
  return [
    { tag: 'meta', name: 'description', content: page.description },
    { tag: 'link', rel: 'canonical', href: url },
    ...publicPages.filter(alternate => alternate.kind === page.kind).map(alternate => ({
      tag: 'link', rel: 'alternate', hreflang: alternate.lang, href: siteOrigin + alternate.path,
    })),
    {
      tag: 'link', rel: 'alternate', hreflang: 'x-default',
      href: siteOrigin + (page.kind === 'home' ? '/' : publicPath(page.kind, 'fr')),
    },
    ...Object.entries({
      title: page.title,
      description: page.description,
      type: 'website',
      url,
      image: siteOrigin + shareImage,
      'image:type': 'image/webp',
      'image:width': '1024',
      'image:height': '576',
      'image:alt': page.lang === 'fr' ? 'Entrée du village ninja de Kagekuni' : 'Entrance to the Kagekuni ninja village',
      locale: page.lang === 'fr' ? 'fr_FR' : 'en_US',
      'locale:alternate': page.lang === 'fr' ? 'en_US' : 'fr_FR',
    }).map(([key, content]) => ({ tag: 'meta', property: 'og:' + key, content })),
  ];
}
