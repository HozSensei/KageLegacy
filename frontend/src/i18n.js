import { createI18n } from 'vue-i18n'
import fr from './locales/fr.json'
import en from './locales/en.json'
import { readStoredLocale } from './utils/localeStorage.js'

export const makeI18n = (locale = readStoredLocale() || 'fr') => createI18n({
  legacy: false,
  locale,
  fallbackLocale: 'en',
  messages: { fr, en },
})
