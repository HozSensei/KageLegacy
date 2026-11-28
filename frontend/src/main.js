import { createApp, createSSRApp, watch } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router, { checkSession } from './router'
import { makeI18n } from './i18n'
import { initTheme } from './composables/useTheme.js'
import { pageMetadata } from './publicPages.js'
import { useAuthStore } from './stores/auth.js'
import { writeStoredLocale } from './utils/localeStorage.js'
import './style.css'

const nativeFetch = window.fetch.bind(window)
window.fetch = (input, init = {}) =>
  nativeFetch(input, {
    credentials: 'include',
    ...init,
  })

const mountPoint = document.getElementById('app')
const prerendered = mountPoint.hasChildNodes()
const i18n = prerendered ? makeI18n(document.documentElement.lang) : makeI18n()
const pinia = createPinia()
const app = (prerendered ? createSSRApp : createApp)(App)
app.use(pinia).use(i18n)

router.afterEach((to, from, failure) => {
  if (failure) return
  const page = to.meta.publicPage
  if (page) {
    i18n.global.locale.value = page.lang
    writeStoredLocale(page.lang)
  }
  if (from.matched.length && page === from.meta.publicPage) return
  document.title = page?.title ?? 'Kagekuni'
  document.head.querySelectorAll('[data-page-meta]').forEach(element => element.remove())
  for (const { tag, ...attrs } of pageMetadata(page)) {
    const element = document.createElement(tag)
    element.setAttribute('data-page-meta', '')
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value)
    document.head.append(element)
  }
})
watch(i18n.global.locale, lang => { document.documentElement.lang = lang }, { immediate: true })

app.use(router)
router.isReady().then(() => {
  app.mount(mountPoint)
  initTheme()
  const auth = useAuthStore(pinia)
  async function loadPublicSession(to) {
    if (!to.meta.publicPage) return
    await checkSession(auth)
    if (auth.user && to.meta.publicPage.kind === 'home' && router.currentRoute.value === to) {
      await router.replace({ path: '/home', query: to.query, hash: to.hash })
    }
  }
  router.afterEach((to, _from, failure) => {
    if (!failure) void loadPublicSession(to)
  })
  void loadPublicSession(router.currentRoute.value)
})
