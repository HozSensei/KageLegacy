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
      href: siteOrigin + (page.kind === 'home' ? '/' : publicPath('rules', 'fr')),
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
