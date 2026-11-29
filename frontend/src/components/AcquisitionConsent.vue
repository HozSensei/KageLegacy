<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const endpoint = '/api/acquisition-analytics';
const refusalKey = 'kage-audience-v1-choice';
const route = useRoute();
const auth = useAuthStore();
const { t } = useI18n();
const enabled = ref(false);
const granted = ref(false);
const canWithdraw = ref(false);
const refused = ref(false);
const opened = ref(false);
const busy = ref(false);
const error = ref(false);
const panel = ref(null);
const trigger = ref(null);
const page = computed(() => route.meta.publicPage?.path);
const visible = computed(() => opened.value ||
  (enabled.value && page.value && !granted.value && !refused.value));
let lastPage;
let statusRevision = 0;
let domains = [];
let campaigns = [];

async function request(path, body, keepalive = false) {
  const res = await fetch(endpoint + path, {
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive,
    }),
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error('Audience measurement unavailable');
  return res;
}

function readChoice() {
  try {
    return localStorage.getItem(refusalKey) === 'refused';
  } catch {
    return false;
  }
}

function storeChoice() {
  try {
    if (refused.value) localStorage.setItem(refusalKey, 'refused');
    else localStorage.removeItem(refusalKey);
  } catch {
    // The current tab still honors the choice when storage is unavailable.
  }
}

async function refreshStatus() {
  const revision = ++statusRevision;
  try {
    const status = await (await request('/status')).json();
    if (revision !== statusRevision || busy.value) return;
    domains = status.domains ?? [];
    campaigns = status.campaigns ?? [];
    enabled.value = status.enabled;
    canWithdraw.value = status.canWithdraw;
    granted.value = status.granted && !refused.value;
    if (refused.value && status.canWithdraw) await choose(false, false);
  } catch {
    if (revision === statusRevision) granted.value = false;
  }
}

function send(type) {
  if (!granted.value || refused.value || !page.value || !globalThis.crypto?.randomUUID) return;
  const data = { type, page: page.value, id: crypto.randomUUID() };
  if (type === 'public_page_view') {
    if (document.referrer) {
      try {
        const referrer = new URL(document.referrer);
        if (referrer.hostname !== window.location.hostname && ['http:', 'https:'].includes(referrer.protocol)) {
          data.externalReferrer = true;
          const domain = referrer.hostname.toLowerCase().replace(/^www\./, '');
          if (domains.includes(domain)) data.domain = domain;
        }
      } catch {
        // Ignore invalid referrers.
      }
    }
    const fields = ['utm_source', 'utm_medium', 'utm_campaign'];
    const values = fields.map(field => route.query[field]);
    if (values.every(value => typeof value === 'string') && campaigns.includes(values.join(':'))) {
      fields.forEach((field, index) => { data[field] = values[index]; });
    }
  }
  void request('/event', data, true).catch(() => {});
}

function onClick(event) {
  const type = event.target instanceof Element
    ? event.target.closest('[data-audience-event]')?.dataset.audienceEvent : null;
  if (type) send(type);
}

function syncChoice() {
  refused.value = readChoice();
  void refreshStatus();
}

async function choose(value, restoreFocus = true) {
  if (busy.value) return;
  ++statusRevision;
  const revoke = canWithdraw.value || granted.value;
  busy.value = true;
  error.value = false;
  if (!value) {
    refused.value = true;
    granted.value = false;
    storeChoice();
  }
  try {
    if (value || revoke) await request('/consent', { granted: value });
    if (value) {
      refused.value = false;
      storeChoice();
      granted.value = true;
    }
    canWithdraw.value = value;
    opened.value = false;
    if (restoreFocus) {
      await nextTick();
      trigger.value?.focus();
    }
  } catch {
    opened.value = true;
    error.value = true;
  } finally {
    busy.value = false;
  }
}

async function close() {
  if (!opened.value || busy.value) return;
  opened.value = false;
  await nextTick();
  trigger.value?.focus();
}

async function open() {
  opened.value = true;
  await nextTick();
  panel.value?.focus();
}

watch([page, granted], ([current, allowed]) => {
  if (!current || !allowed) {
    lastPage = undefined;
    return;
  }
  if (current === lastPage) return;
  lastPage = current;
  send('public_page_view');
});
watch(() => auth.user?.id, () => { void refreshStatus(); });

onMounted(() => {
  refused.value = readChoice();
  void refreshStatus();
  document.addEventListener('click', onClick, true);
  window.addEventListener('storage', syncChoice);
  window.addEventListener('online', syncChoice);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onClick, true);
  window.removeEventListener('storage', syncChoice);
  window.removeEventListener('online', syncChoice);
});
</script>

<template>
  <aside
    v-if="visible"
    ref="panel"
    :aria-label="t('audience.title')"
    class="audience panel"
    tabindex="-1"
    @keydown.esc="close"
  >
    <strong>{{ t('audience.title') }}</strong>
    <p>{{ t('audience.description') }} <router-link to="/legal">{{ t('audience.details') }}</router-link></p>
    <p v-if="error" role="status">{{ t('audience.error') }}</p>
    <div class="audience__actions">
      <button v-if="enabled && !granted" class="btn-secondary btn-sm" :disabled="busy" @click="choose(true)">
        {{ t('audience.accept') }}
      </button>
      <button class="btn-secondary btn-sm" :disabled="busy" @click="choose(false)">
        {{ t(granted || (opened && canWithdraw) ? 'audience.withdraw' : 'audience.reject') }}
      </button>
      <button v-if="opened" class="btn-secondary btn-sm" :disabled="busy" @click="close">
        {{ t('audience.close') }}
      </button>
    </div>
  </aside>
  <button
    v-else-if="enabled || canWithdraw"
    ref="trigger"
    class="audience audience--trigger btn-secondary btn-sm"
    @click="open"
  >
    {{ t('audience.preferences') }}
  </button>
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
.audience--trigger { width: auto; padding: 0.35rem 0.7rem; }
</style>
