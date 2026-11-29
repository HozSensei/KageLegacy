import { publicPages } from '../publicPages.js';

const views = import.meta.glob([
  '../views/LandingView.vue',
  '../views/RulesView.vue',
  '../views/landing/*Theme.vue',
]);

const viewByKind = {
  home: 'LandingView.vue',
  rules: 'RulesView.vue',
  cards: 'landing/CardsTheme.vue',
  rpg: 'landing/RpgTheme.vue',
  roguelite: 'landing/MissionsTheme.vue',
  multiplayer: 'landing/MultiplayerTheme.vue',
};

export function publicPageEntry(page) {
  return `src/views/${viewByKind[page.kind]}`;
}

export const publicRoutes = publicPages.map(page => ({
  name: page.name,
  path: page.path,
  component: views[publicPageEntry(page).replace('src/', '../')],
  meta: { publicPage: page },
}));
