import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import App from './App.vue';
import { makeI18n } from './i18n.js';
import { publicRoutes } from './router/publicRoutes.js';
export { publicPageEntry } from './router/publicRoutes.js';
export { pageMetadata, publicPages, shareImage, siteOrigin } from './publicPages.js';

export async function renderPage(page) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      ...publicRoutes,
      ...['/home', '/legal', '/login', '/register'].map(path => ({ path, component: App })),
    ],
  });
  const app = createSSRApp(App);
  app.use(createPinia()).use(router).use(makeI18n(page.lang));
  await router.push(page.path);
  await router.isReady();
  const context = {};
  const markup = await renderToString(app, context);
  return { markup, panels: context.teleports?.['#slide-panels'] ?? '' };
}
