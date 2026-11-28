<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { publicPath } from '../../publicPages.js'
import { useI18n } from 'vue-i18n'
import { useLocaleSwitch } from '../../composables/useLocaleSwitch.js'

defineOptions({ name: 'LocaleSwitcher' })

defineProps({
  /** Compact chip row for landing / auth headers */
  compact: { type: Boolean, default: true },
})

const route = useRoute()
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const emit = defineEmits(['change'])

const { t } = useI18n()
const { locale, applyLocale } = useLocaleSwitch()

function setLang(lang) {
  if (locale.value === lang) return
  applyLocale(lang)
  emit('change', lang)
}
</script>

<template>
  <div class="locale-switch" :class="{ 'locale-switch--compact': compact }" role="group" :aria-label="t('profile.language')">
    <template v-if="route.meta.publicPage">
      <router-link
        v-for="lang in ['fr', 'en']"
        :key="lang"
        class="chip"
        :to="{ path: publicPath(route.meta.publicPage.kind, lang), query: mounted ? route.query : {}, hash: mounted ? route.hash : '' }"
        :hreflang="lang"
        :lang="lang"
        :data-testid="'locale-switch-' + lang"
      >
        {{ lang.toUpperCase() }}
      </router-link>
    </template>
    <template v-else>
      <button
        type="button"
        class="chip"
        data-testid="locale-switch-fr"
        :aria-pressed="locale === 'fr'"
        @click="setLang('fr')"
      >
        {{ t('locale.fr') }}
      </button>
      <button
        type="button"
        class="chip"
        data-testid="locale-switch-en"
        :aria-pressed="locale === 'en'"
        @click="setLang('en')"
      >
        {{ t('locale.en') }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.locale-switch {
  display: inline-flex;
  gap: 0.35rem;
}

.locale-switch--compact :deep(.chip) {
  min-width: 2.25rem;
  padding-inline: 0.55rem;
}
</style>
