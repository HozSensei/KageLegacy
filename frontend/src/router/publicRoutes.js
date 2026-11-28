import { publicPages } from '../publicPages.js';

export const publicRoutes = publicPages.map(page => ({
  name: page.name,
  path: page.path,
  component: page.kind === 'home'
    ? () => import('../views/LandingView.vue')
    : () => import('../views/RulesView.vue'),
  meta: { publicPage: page },
}));
