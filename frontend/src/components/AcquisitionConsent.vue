<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { rememberAudienceClick } from '../utils/audienceClick.js';
import { useAuthStore } from '../stores/auth.js';
import { readAudienceChoice, setAudienceChoice } from '../utils/privacyPreferences.js';

const props = defineProps({ openRequest: { type: Object, default: null } });

const endpoint = '/api/acquisition-analytics';
const route = useRoute();
const auth = useAuthStore();
const { t } = useI18n();
const enabled = ref(false);
const granted = ref(false);
const canWithdraw = ref(false);
const choice = ref(null);
const refused = computed(() => Boolean(choice.value));
const pending = computed(() => choice.value?.startsWith('pending:'));
const opened = ref(false);
const busy = ref(false);
const error = ref(false);
const panel = ref(null);
let trigger = null;
const page = computed(() => route.meta.publicPage?.path);
const visible = computed(() => pending.value || opened.value ||
  (enabled.value && page.value && !granted.value && !refused.value));
let lastPage;
let statusRevision = 0;
let domains = [];
let campaigns = [];
let retryTimer;
let pendingEvent = Promise.resolve();
let documentReferrerUsed = false;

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

function writeChoice(value) {
  choice.value = value;
  setAudienceChoice(value);
}

async function synchronizeRevocation() {
  if (!pending.value || busy.value) return;
  await choose(false);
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

  } catch {
    if (revision === statusRevision) granted.value = false;
  }
}

function send(type) {
  if (!granted.value || pending.value || refused.value || !page.value || !globalThis.crypto?.randomUUID) return;
  const data = { type, page: page.value, id: crypto.randomUUID() };
  if (type === 'public_page_view') {
    if (!documentReferrerUsed && document.referrer) {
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
    documentReferrerUsed = true;
    const fields = ['utm_source', 'utm_medium', 'utm_campaign'];
    const values = fields.map(field => route.query[field]);
    if (values.every(value => typeof value === 'string') && campaigns.includes(values.join(':'))) {
      fields.forEach((field, index) => { data[field] = values[index]; });
    }
  }
  const submission = pendingEvent.then(() => {
    if (!granted.value || pending.value || refused.value) return;
    return request('/event', data, true);
  });
  pendingEvent = submission.catch(() => {});
  if (type === 'guest_cta_click' || type === 'register_cta_click') rememberAudienceClick(submission);
  else void submission.catch(() => {});
}

function onClick(event) {
  const type = event.target instanceof Element
    ? event.target.closest('[data-audience-event]')?.dataset.audienceEvent : null;
  if (type) send(type);
}

function syncChoice() {
  choice.value = readAudienceChoice();
  // Storage writes also refresh the request guard in this tab.
  setAudienceChoice(choice.value);
  if (pending.value) {
    granted.value = false;
    void synchronizeRevocation();
    return;
  }
  void refreshStatus();
}

async function choose(value) {
  if (busy.value || (value && pending.value)) return;
  clearTimeout(retryTimer);
  ++statusRevision;
  const revoke = pending.value || granted.value || (opened.value && canWithdraw.value);
  const scope = pending.value ? choice.value.slice('pending:'.length) : String(auth.user?.id ?? 'browser');
  const finishingPending = pending.value;
  busy.value = true;
  error.value = false;
  if (!value) {
    granted.value = false;
    writeChoice(revoke ? `pending:${scope}` : 'refused');
  }
  try {
    if (value || revoke) await request('/consent', { granted: value, ...(revoke && !value && { scope }) });
    writeChoice(value ? null : 'refused');
    granted.value = value;
    canWithdraw.value = value;
    opened.value = false;
    await nextTick();
    trigger?.focus();
  } catch {
    opened.value = true;
    error.value = !pending.value;
    if (pending.value) retryTimer = setTimeout(synchronizeRevocation, 30000);
  } finally {
    busy.value = false;
    if (finishingPending && !pending.value) void refreshStatus();
  }
}

async function close() {
  if (!opened.value || busy.value || pending.value) return;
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
  syncChoice();
  document.addEventListener('click', onClick, true);
  window.addEventListener('storage', syncChoice);
  window.addEventListener('online', syncChoice);
});

onBeforeUnmount(() => {
  clearTimeout(retryTimer);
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
    <p>{{ t('audience.description') }} <router-link
      :to="`/legal#${t('audience.policyAnchor')}`"
    >{{ t('audience.details') }}</router-link></p>
    <p v-if="pending" role="status">{{ t('audience.pending') }}</p>
    <p v-else-if="error" role="status">{{ t('audience.error') }}</p>
    <p v-else-if="opened && !enabled && !canWithdraw" role="status">{{ t('audience.unavailable') }}</p>
    <div class="audience__actions">
      <button v-if="enabled || canWithdraw || pending" class="btn-secondary btn-sm" :disabled="busy"
        @click="choose(false)">
        {{ t(pending ? 'audience.retry' : granted || (opened && canWithdraw) ? 'audience.withdraw' : 'audience.reject') }}
      </button>
      <button v-if="enabled && !granted && !pending" class="btn-secondary btn-sm" :disabled="busy"
        @click="choose(true)">
        {{ t('audience.accept') }}
      </button>
      <button v-if="opened && !pending" class="btn-secondary btn-sm" :disabled="busy" @click="close">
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
