<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
const label = (key, params) => t(`admin.acquisition.${key}`, params);
const days = ref('30');
const language = ref('');
const source = ref('');
const landing = ref('');
const kind = ref('guest');
const sourceKeys = ['organic', 'referral', 'campaign', 'direct_or_unknown'];
const landingPaths = [
  '/fr/', '/en/', '/fr/regles', '/en/rules', '/fr/jeu-de-cartes-ninja', '/en/ninja-card-game',
  '/fr/rpg-ninja', '/en/ninja-rpg', '/fr/jeu-de-cartes-roguelite', '/en/roguelite-card-game',
  '/fr/jeu-de-cartes-multijoueur', '/en/multiplayer-card-game',
];
const data = ref(null);
const loading = ref(false);
const error = ref(false);
let request;

async function refresh() {
  request?.abort();
  const controller = new AbortController();
  request = controller;
  loading.value = true;
  error.value = false;
  try {
    const query = new URLSearchParams({ days: days.value });
    for (const [key, value] of Object.entries({ language, source, landing })) {
      if (value.value) query.set(key, value.value);
    }
    const base = import.meta.env.VITE_API_URL || '';
    const response = await fetch(`${base}/api/admin/acquisition?${query}`, {
      credentials: 'include',
      signal: controller.signal,
    });
    const result = await response.json();
    if (request !== controller) return;
    if (!response.ok) error.value = true;
    data.value = response.ok || response.status === 503 ? result : null;
  } catch {
    if (request === controller && !controller.signal.aborted) {
      error.value = true;
      data.value = null;
    }
  } finally {
    if (request === controller) loading.value = false;
  }
}

watch([days, language, source, landing], () => {
  data.value = null;
  void refresh();
}, { immediate: true });
onScopeDispose(() => request?.abort());

const number = computed(() => new Intl.NumberFormat(locale.value));
const percent = computed(() => new Intl.NumberFormat(locale.value, {
  style: 'percent', maximumFractionDigits: 1,
}));
const healthKeys = ['pending', 'capacity', 'accepted', 'completed', 'failed', 'dropped', 'requestErrors', 'purgeErrors'];
const permanentColumns = ['accounts', 'character', 'started', 'finished', 'victory', 'defeat', 'day1', 'day7'];
const kpiKeys = ['views', 'journeys', 'guests', 'accounts'];
const series = ref('views');
const operational = computed(() => data.value?.operational);
const dayRows = computed(() => {
  if (!operational.value) return [];
  const { start, today, coverage, accounts, views, entries } = operational.value;
  const covered = new Map(coverage.map(row => [row.day, row]));
  const rows = [];
  for (const day = new Date(start); day.toISOString().slice(0, 10) <= today; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    const status = covered.get(date);
    const dayAccounts = accounts.filter(row => row.day === date);
    const complete = Number(status?.minutes) === 1440 && !status.incomplete && !operational.value.incomplete;
    const counts = {
      views: Number(views.find(row => row.day === date)?.views ?? 0),
      journeys: entries.find(row => row.day === date)?.journeys ?? 0,
      guests: sum(dayAccounts.filter(row => row.kind === 'guest'), 'accounts'),
      accounts: sum(dayAccounts.filter(row => row.kind === 'permanent'), 'accounts'),
    };
    rows.push({ date, complete, counts, observed: !!status || Object.values(counts).some(Boolean) });
  }
  return rows;
});
const points = computed(() => dayRows.value.map(row => ({
  date: row.date, value: row.complete || row.counts[series.value] ? row.counts[series.value] : null,
  complete: row.complete,
})));
const maxValue = computed(() => Math.max(1, ...points.value.map(point => point.value ?? 0)));
const funnelKeys = ['accounts', 'characters', 'started', 'victories', 'defeats'];
const sourceTotal = computed(() => sum(operational.value?.sources ?? [], 'journeys'));
const rowsByKind = selected => operational.value?.accounts.filter(row => row.kind === selected) ?? [];

function sum(rows, key) {
  return rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);
}

function kpi(key) {
  const count = dayRows.value.reduce((total, row) => total + row.counts[key], 0);
  return count || dayRows.value.some(row => row.complete) ? number.value.format(count) : label('unavailable');
}

function maturity(row, followingDays) {
  if (operational.value.incomplete) return false;
  const index = dayRows.value.findIndex(day => day.date === row.day);
  if (index < 0) return false;
  const window = dayRows.value.slice(index, index + followingDays + 1);
  return window.length === followingDays + 1 && window.every(day => day.complete);
}

function ratio(top, bottom) {
  if (!bottom || operational.value?.incomplete) return label('unavailable');
  return `${number.value.format(top)} / ${number.value.format(bottom)} · ${percent.value.format(top / bottom)}`;
}

function activationRate(key) {
  const days = { characters: 7, started: 14, victories: 21, defeats: 21 }[key];
  const rows = rowsByKind(kind.value).filter(row => maturity(row, days));
  const base = { characters: 'accounts', started: 'characters', victories: 'started', defeats: 'started' }[key];
  return ratio(sum(rows, key), sum(rows, base));
}

function returnRate(key, selected, days) {
  const rows = rowsByKind(selected).filter(row => maturity(row, days));
  return ratio(sum(rows, key), sum(rows, 'accounts'));
}

const segments = ['pages', 'campaigns'];
function segmentName(row, section) {
  return section === 'pages' ? row.landing : [row.utmSource, row.utmMedium, row.campaign].join(' / ');
}

function cell(metrics, key) {
  if (!metrics) return label('masked');
  const finished = metrics.victory + metrics.defeat;
  const count = key === 'finished' ? finished : metrics[key];
  const base = {
    character: metrics.accounts, started: metrics.character, finished: metrics.started,
    victory: finished, defeat: finished, day1: metrics.accounts, day7: metrics.accounts,
  }[key];
  if (key === 'accounts') return number.value.format(count);
  if (!base) return `${number.value.format(count)} · ${label('unavailable')}`;
  return `${number.value.format(count)} / ${number.value.format(base)} · ${percent.value.format(count / base)}`;
}
</script>

<template>
  <div class="acquisition" :aria-busy="loading">
    <div class="acquisition-toolbar">
      <label>
        {{ label('period') }}
        <select v-model="days">
          <option v-for="value in ['7', '30', '90']" :key="value" :value="value">
            {{ label('days', { value }) }}
          </option>
        </select>
      </label>
      <label>
        {{ label('language') }}
        <select v-model="language">
          <option value="">{{ label('all') }}</option>
          <option value="fr">Français</option><option value="en">English</option>
        </select>
      </label>
      <label>
        {{ label('source') }}
        <select v-model="source">
          <option value="">{{ label('all') }}</option>
          <option v-for="key in sourceKeys" :key="key" :value="key">{{ label(key) }}</option>
        </select>
      </label>
      <label>
        {{ label('entryPage') }}
        <select v-model="landing">
          <option value="">{{ label('all') }}</option>
          <option v-for="path in landingPaths" :key="path">{{ path }}</option>
        </select>
      </label>
      <button class="btn" type="button" :disabled="loading" @click="refresh">{{ label('refresh') }}</button>
    </div>
    <p v-if="loading" role="status">{{ label('loading') }}</p>
    <p v-if="error" class="alert alert--error" role="alert">{{ label('error') }}</p>
    <p v-if="data?.schemaMissing" role="status">{{ label('schemaMissing') }}</p>

    <template v-if="operational">
      <p>{{ label('operationalRange', operational) }}</p>
      <p>{{ label('coverageNote', { complete: dayRows.filter(row => row.complete).length, observed: dayRows.filter(row => row.observed).length }) }}</p>
      <p v-if="operational.incomplete" class="alert alert--error" role="status">{{ label('loss') }}</p>
      <dl class="acquisition-kpis">
        <div v-for="key in kpiKeys" :key="key" class="panel acquisition-panel">
          <dt>{{ label(key) }}</dt>
          <dd>{{ kpi(key) }}</dd>
        </div>
      </dl>

      <section class="panel acquisition-panel">
        <h2>{{ label('trend') }}</h2>
        <label>
          {{ label('series') }}
          <select v-model="series">
            <option value="views">{{ label('views') }}</option>
            <option value="accounts">{{ label('accounts') }}</option>
            <option value="guests">{{ label('guests') }}</option>
          </select>
        </label>
        <p v-if="!points.length">{{ label('noPoints') }}</p>
        <ul v-else class="acquisition-chart">
          <li v-for="point in points" :key="point.date">
            <time :datetime="point.date">{{ point.date }}</time>
            <span class="acquisition-track" aria-hidden="true">
              <span v-if="point.value != null" :style="{ width: `${point.value / maxValue * 100}%` }"></span>
            </span>
            <span>{{ point.value == null ? label('unavailable') : number.format(point.value) }}<small v-if="!point.complete && point.value != null"> · {{ label('partial') }}</small></span>
          </li>
        </ul>
      </section>

      <div class="acquisition-grid">
        <section class="panel acquisition-panel">
          <h2>{{ label('activation') }}</h2>
          <label>
            {{ label('accountType') }}
            <select v-model="kind">
              <option value="guest">{{ label('guests') }}</option>
              <option value="permanent">{{ label('accounts') }}</option>
            </select>
          </label>
          <table>
            <thead><tr><th scope="col">{{ label('stage') }}</th><th scope="col">{{ label('observed') }}</th><th scope="col">{{ label('matureRate') }}</th></tr></thead>
            <tbody>
              <tr v-for="key in funnelKeys" :key="key">
                <th scope="row">{{ label(key === 'accounts' ? 'created' : key) }}</th>
                <td>{{ rowsByKind(kind).length ? number.format(sum(rowsByKind(kind), key)) : label('unavailable') }}</td>
                <td>{{ key === 'accounts' ? '—' : activationRate(key) }}</td>
              </tr>
            </tbody>
          </table>
          <p>{{ label('coopNote') }}</p>
        </section>
        <section class="panel acquisition-panel">
          <h2>{{ label('returns') }}</h2>
          <dl>
            <dt>{{ label('converted') }}</dt><dd>{{ returnRate('converted', 'guest', 7) }}</dd>
            <dt>{{ label('day1') }}</dt><dd>{{ returnRate('day1', 'permanent', 1) }}</dd>
            <dt>{{ label('day7') }}</dt><dd>{{ returnRate('day7', 'permanent', 7) }}</dd>
          </dl>
          <p>{{ label('returnNote') }}</p>
        </section>
        <section class="panel acquisition-panel">
          <h2>{{ label('sources') }}</h2>
          <p v-if="!operational.sources.length">{{ label('noPoints') }}</p>
          <ul class="acquisition-chart">
            <li v-for="row in operational.sources" :key="row.source">
              <span>{{ label(row.source) }}</span>
              <span class="acquisition-track" aria-hidden="true"><span :style="{ width: `${row.journeys / sourceTotal * 100}%` }"></span></span>
              <span>{{ number.format(row.journeys) }} · {{ percent.format(row.journeys / sourceTotal) }}</span>
            </li>
          </ul>
          <p v-if="operational.domains.length">{{ label('domains') }}</p>
          <ul><li v-for="row in operational.domains" :key="row.domain">{{ row.domain }} · {{ number.format(row.journeys) }}</li></ul>
        </section>
        <section v-for="section in segments" :key="section" class="panel acquisition-panel">
          <h2>{{ label(section) }}</h2>
          <p v-if="!operational[section].length">{{ label('noPoints') }}</p>
          <div v-else class="acquisition-table" tabindex="0" role="region" :aria-label="label(section)">
            <table>
              <thead><tr>
                <th v-for="key in ['entry', 'journeys', 'cta', 'attributed', 'matureRate', 'afterGuest', 'afterRegister']" :key="key" scope="col">{{ label(key) }}</th>
              </tr></thead>
              <tbody>
                <tr v-for="row in operational[section]" :key="segmentName(row, section)">
                  <th scope="row">{{ segmentName(row, section) }}</th>
                  <td>{{ number.format(row.journeys) }}</td>
                  <td>{{ number.format(row.guestClicks) }} / {{ number.format(row.registerClicks) }} / {{ number.format(row.resumeClicks) }}</td>
                  <td>{{ number.format(row.attributed) }}</td>
                  <td>{{ ratio(row.matureAttributed, row.matureJourneys) }}</td>
                  <td>{{ ratio(row.matureGuestAfter, row.matureGuestClicked) }}</td>
                  <td>{{ ratio(row.matureRegisterAfter, row.matureRegisterClicked) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="section === 'pages' && !language && !source && !landing">{{ label('unattributed', { count: sum(operational.accounts, 'unattributed') }) }}</p>
        </section>
      </div>
    </template>
    <details v-if="data?.coverage" class="panel acquisition-panel">
      <summary>{{ label('historical') }}</summary>
      <p>{{ label('historicFilters') }}</p>
      <ul v-if="operational?.history.length">
        <li v-for="row in operational.history" :key="row.start">{{ row.start }} · {{ label('views') }} {{ number.format(row.views) }} · {{ label('journeys') }} {{ number.format(row.journeys) }}</li>
      </ul>
      <section class="acquisition-panel">
        <h2>{{ label('permanentTitle') }}</h2>
        <p>{{ label('permanentDescription', data.coverage) }}</p>
        <p v-if="!data.permanent.length">{{ label('noHistory') }}</p>
        <div v-else class="acquisition-table" tabindex="0" role="region" :aria-label="label('permanentTitle')">
          <table>
            <thead>
              <tr>
                <th scope="col">{{ label('week') }}</th>
                <th v-for="key in permanentColumns" :key="key" scope="col">{{ label(key) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in data.permanent" :key="row.start">
                <th scope="row">{{ row.start }}</th>
                <td v-if="row.metrics === null" :colspan="permanentColumns.length">{{ label('masked') }}</td>
                <template v-else>
                  <td v-for="key in permanentColumns" :key="key">{{ cell(row.metrics, key) }}</td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel acquisition-panel">
        <h2>{{ label('guestTitle') }}</h2>
        <p>{{ label('guestDescription', data.coverage) }}</p>
        <p v-if="!data.guest.length">{{ label('noGuestHistory') }}</p>
        <table v-else>
          <thead><tr><th scope="col">{{ label('day') }}</th><th scope="col">{{ label('converted') }}</th></tr></thead>
          <tbody>
            <tr v-for="row in data.guest" :key="row.day">
              <th scope="row">{{ row.day }}</th>
              <td>{{ number.format(row.converted) }} / {{ number.format(row.guests) }} · {{ percent.format(row.converted / row.guests) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </details>

    <section v-if="data?.health" class="panel acquisition-panel">
      <h2>{{ label('health') }}</h2>
      <p role="status">{{ label(data.state) }}</p>
      <p>{{ label('healthWindow', { started: data.health.processStartedAt }) }}</p>
      <dl class="acquisition-health">
        <div v-for="key in healthKeys" :key="key">
          <dt>{{ label(key) }}</dt>
          <dd>{{ number.format(data.health[key]) }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.acquisition { display: grid; gap: 1rem; min-width: 0; }
.acquisition-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 1rem; }
.acquisition-kpis, .acquisition-health {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 0.75rem;
}
.acquisition-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr)); }
.acquisition-panel { min-width: 0; padding: 1rem; }
.acquisition-table { max-width: 100%; overflow: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 0.5rem; text-align: start; border-bottom: 1px solid currentColor; }
.acquisition-chart { display: grid; gap: 0.5rem; margin-top: 1rem; }
.acquisition-chart li { display: grid; grid-template-columns: auto minmax(2rem, 1fr) minmax(3rem, auto); gap: 0.75rem; align-items: center; }
.acquisition-track { display: block; height: 0.5rem; }
.acquisition-track > span { display: block; height: 100%; border-radius: 1rem; background: var(--color-gold, #b58132); }
td { font-variant-numeric: tabular-nums; }
dd { margin: 0.25rem 0 0; font-weight: 700; overflow-wrap: anywhere; }
</style>
