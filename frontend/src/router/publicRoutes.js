import { publicPages } from '../publicPages.js';

export const publicRoutes = publicPages.map(page => ({
  name: page.name,
  path: page.path,
  component: page.kind === 'rules'
    ? () => import('../views/RulesView.vue')
    : () => import('../views/LandingView.vue'),
  meta: { publicPage: page },
}));
