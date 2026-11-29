import { computed, ref } from 'vue';
import { preferenceKey, readAudienceChoice } from './privacyPreferences.js';

let id;
const measurementId = ref(null);
export const ga4Available = computed(() => measurementId.value !== null);

export async function loadGa4Config() {
  if (!import.meta.env?.PROD) return;
  try {
    const response = await fetch('/ga4-config.json', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return;
    const config = await response.json();
    if (typeof config?.measurementId !== 'string' || !/^G-[A-Z0-9]{10}$/.test(config.measurementId)) return;
    id = config.measurementId;
    measurementId.value = id;
  } catch {
    // A missing or unavailable configuration leaves GA4 disabled.
  }
}
const denied = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
};

const gamePaths = {
  login: '/login', register: '/register', hub: '/home',
  'character-creation': '/character-creation', collection: '/collection', decks: '/decks',
  missions: '/missions', 'mission-run': '/missions/run', combat: '/combat',
  coop: '/coop', 'coop-run': '/coop/run', 'deck-duels': '/deck-duels',
};
// Only approved campaign labels can leave the site. Add published campaigns here.
const campaigns = new Set([
  'youtube:organic-video:ninja-cards', 'creator:referral:coop-launch',
]);
const clicks = new Set(['guest_cta_click', 'register_cta_click']);

let tag;
let active = false;
let loaded = false;
let ready = false;
let lastRoute;
let page;
let referrer;
let context;
let exhausted = false;

function gtag() {
  try {
    window.dataLayer.push(arguments);
    return true;
  } catch {
    return false;
  }
}

function referrerOrigin() {
  try {
    const url = new URL(document.referrer);
    if (['https:', 'http:'].includes(url.protocol) && url.origin !== location.origin) {
      return url.origin + '/';
    }
  } catch {
    // Direct visits have no referrer.
  }
  return location.origin + '/';
}

function canMeasure() {
  return ga4Available.value && context?.eligible && context.path &&
    readAudienceChoice() === 'accepted' && !exhausted;
}

function track(name, params) {
  if (!active || !ready || !canMeasure()) return false;
  return gtag('event', name, { ...page, ...params, send_to: id });
}

function sendPage() {
  const { path, query, route } = context;
  if (lastRoute === route) return;
  const url = new URL(path, location.origin);
  const fields = ['utm_source', 'utm_medium', 'utm_campaign'];
  const values = fields.map(field => query[field]);
  if (context.publicPage && values.every(value => typeof value === 'string') &&
    campaigns.has(values.join(':'))) {
    fields.forEach((field, index) => url.searchParams.set(field, values[index]));
  }
  page = {
    page_location: url.href,
    page_referrer: referrer ?? referrerOrigin(),
    page_title: path,
  };
  gtag('set', page);
  if (track('page_view')) {
    lastRoute = route;
    referrer = location.origin + path;
  }
}

function stop() {
  if (!tag) return;
  active = false;
  window[`ga-disable-${id}`] = true;
}

function configure() {
  if (!loaded || ready || !active || !canMeasure()) return;
  ready = true;
  gtag('consent', 'default', denied);
  gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
  gtag('set', 'url_passthrough', false);
  gtag('set', 'ads_data_redaction', true);
  gtag('js', new Date());
  gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: 'none',
    page_location: location.origin + context.path,
    page_referrer: referrerOrigin(),
    page_title: context.path,
  });
}

function refresh() {
  if (!canMeasure()) {
    stop();
    lastRoute = undefined;
    return;
  }
  active = true;
  window[`ga-disable-${id}`] = false;
  if (tag) {
    configure();
    if (ready) sendPage();
    return;
  }
  window.dataLayer = window.dataLayer || [];
  tag = document.createElement('script');
  tag.async = true;
  tag.referrerPolicy = 'no-referrer';
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  tag.addEventListener('load', () => {
    loaded = true;
    refresh();
  }, { once: true });
  document.head.append(tag);
}

export function updateGa4(route, auth) {
  if (!ga4Available.value) return;
  const publicPage = route.meta.publicPage;
  context = {
    eligible: auth.checked && !auth.error && !auth.user?.isAdmin &&
      !auth.user?.isQa && !/^qa[-_]/i.test(auth.user?.username ?? ''),
    path: publicPage?.path ?? (Object.hasOwn(gamePaths, route.name) ? gamePaths[route.name] : null),
    publicPage,
    query: route.query,
    // Use the router path for local deduplication only. It may contain a private ID.
    route: route.path,
  };
  refresh();
}

export function syncGa4Choice() {
  if (exhausted) {
    if (navigator.onLine) location.reload();
    return;
  }
  if (readAudienceChoice() === 'accepted') {
    if (ga4Available.value) refresh();
    return;
  }
  stop();
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.trim().split('=')[0];
    if (!/^_ga(?:_[A-Z0-9]+)?$/.test(name)) continue;
    document.cookie = `${name}=; Max-Age=0; Path=/`;
    const labels = location.hostname.split('.');
    for (let i = 0; i < labels.length - 1; i++) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${labels.slice(i).join('.')}`;
    }
  }
  if (tag && !exhausted) {
    exhausted = true;
    tag.remove();
    if (navigator.onLine) location.reload();
  }
}

export function installGa4Listeners() {
  if (!ga4Available.value) return;
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) syncGa4Choice();
  });
  window.addEventListener('pageshow', syncGa4Choice);
  window.addEventListener('online', syncGa4Choice);
  document.addEventListener('click', event => {
    const name = event.target.closest?.('[data-audience-event]')?.dataset.audienceEvent;
    if (clicks.has(name)) track(name);
  }, true);
}

export function trackAccount(action, method) {
  if (action === 'sign_up' && ['email', 'google'].includes(method)) track('sign_up', { method });
  if (action === 'guest_created' || action === 'guest_converted') track(action);
}

export function trackCharacterCreated() {
  track('character_created');
}

const observedRuns = new Map();

export function observeMission(run, mode, started = false) {
  if (!run?.id || !canMeasure() || !ready) return;
  const key = `${mode}:${run.id}`;
  const previous = observedRuns.get(key);
  if (run.state === 'in_progress') {
    if (previous) return;
    if (started) track('mission_started', { mode });
    if (observedRuns.size >= 64) observedRuns.delete(observedRuns.keys().next().value);
    observedRuns.set(key, 'active');
  } else if (previous === 'active') {
    observedRuns.set(key, 'closed');
    if (run.state === 'victory' || run.state === 'defeat') {
      track('mission_finished', { mode, outcome: run.state });
    }
  }
}
