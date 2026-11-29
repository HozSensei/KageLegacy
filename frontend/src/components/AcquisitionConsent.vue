<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { ga4Available, syncGa4Choice } from '../utils/ga4.js';
import { readAudienceChoice, setAudienceChoice } from '../utils/privacyPreferences.js';

const props = defineProps({ openRequest: { type: Object, default: null } });
const route = useRoute();
const { t } = useI18n();
const choice = ref(null);
const mounted = ref(false);
const opened = ref(false);
const panel = ref(null);
let trigger;
const visible = computed(() => opened.value ||
  (mounted.value && ga4Available.value && route.meta.publicPage && !choice.value));

function updateChoice() {
  choice.value = readAudienceChoice();
}

function choose(value) {
  setAudienceChoice(value);
  updateChoice();
  syncGa4Choice();
  void close();
}

async function close() {
  opened.value = false;
  await nextTick();
  trigger?.focus();
}

watch(() => props.openRequest, async request => {
  if (!request) return;
  trigger = request.trigger;
  opened.value = true;
  await nextTick();
  panel.value?.focus();
});

onMounted(() => {
  updateChoice();
  mounted.value = true;
  window.addEventListener('storage', updateChoice);
  window.addEventListener('pageshow', updateChoice);
});

onBeforeUnmount(() => {
  window.removeEventListener('storage', updateChoice);
  window.removeEventListener('pageshow', updateChoice);
});
</script>

<template>
  <aside
    v-if="visible"
    ref="panel"
    :aria-label="t('audience.title')"
    class="audience panel"
    tabindex="-1"
    @keydown.esc="opened && close()"
  >
    <strong>{{ t('audience.title') }}</strong>
    <p>{{ t('audience.description') }} <router-link
      :to="`/legal#${t('audience.policyAnchor')}`"
    >{{ t('audience.details') }}</router-link></p>
    <p v-if="!ga4Available" role="status">{{ t('audience.unavailable') }}</p>
    <div class="audience__actions">
      <button v-if="ga4Available || choice === 'accepted'" class="btn-secondary btn-sm" @click="choose('refused')">
        {{ t(choice === 'accepted' ? 'audience.withdraw' : 'audience.reject') }}
      </button>
      <button v-if="ga4Available && choice !== 'accepted'" class="btn-secondary btn-sm" @click="choose('accepted')">
        {{ t('audience.accept') }}
      </button>
      <button v-if="opened" class="btn-secondary btn-sm" @click="close">
        {{ t('audience.close') }}
      </button>
    </div>
  </aside>
</template>

<style scoped>
.audience {
  position: fixed;
  z-index: 31;
  inset-inline-end: 1rem;
  bottom: max(1rem, env(safe-area-inset-bottom));
  width: min(22rem, calc(100% - 2rem));
  padding: 0.9rem 1rem;
  border-radius: 0.75rem;
  color: var(--color-ink);
  background: var(--color-bg-card);
  border: 1px solid var(--color-line-strong);
  box-shadow: 0 8px 32px #0006;
  font-size: 0.875rem;
}
.audience p { margin: 0.35rem 0 0.65rem; }
.audience a { text-decoration: underline; }
.audience__actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
</style>
