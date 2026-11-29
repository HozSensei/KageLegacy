<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../ui/AppIcon.vue';
import AcquisitionTrend from './AcquisitionTrend.vue';
import { publicPages, themeLabels } from '../../publicPages.js';

const { t, locale } = useI18n();
const label = (key, params) => t(`admin.acquisition.${key}`, params);
const days = ref('30');
const language = ref('');
const source = ref('');
const landing = ref('');
const kind = ref('guest');
const sourceKeys = ['organic', 'referral', 'campaign', 'direct_or_unknown'];
const landingPages = new Map(publicPages.map(page => [page.path, page]));
const summaryRates = [
  { key: 'converted', kind: 'guest', days: 7, window: 'conversionWindow' },
  { key: 'day1', kind: 'permanent', days: 1, window: 'retentionWindow' },
  { key: 'day7', kind: 'permanent', days: 7, window: 'retentionWindow' },
];

function landingTitle(path) {
  const page = landingPages.get(path);
  if (!page) return path;
  const name = themeLabels[page.kind]?.[locale.value] ?? label(page.kind === 'home' ? 'homePage' : 'rulesPage');
  return `${name} · ${page.lang.toUpperCase()}`;
}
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
const funnelKeys = ['accounts', 'characters', 'started', 'finished'];
const outcomes = ['victories', 'defeats'];
const funnelRows = computed(() => rowsByKind(kind.value));
const funnelTotal = computed(() => sum(funnelRows.value, 'accounts'));
const coveredDays = computed(() => dayRows.value.filter(row => row.complete).length);
const observedDays = computed(() => dayRows.value.filter(row => row.observed).length);
const sourceTotal = computed(() => sum(operational.value?.sources ?? [], 'journeys'));
const rowsByKind = selected => operational.value?.accounts.filter(row => row.kind === selected) ?? [];

function sum(rows, key) {
  if (key === 'finished') return sum(rows, 'victories') + sum(rows, 'defeats');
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
  const days = { characters: 7, started: 14, finished: 21, victories: 21, defeats: 21 }[key];
  const rows = rowsByKind(kind.value).filter(row => maturity(row, days));
  const base = { characters: 'accounts', started: 'characters', finished: 'started', victories: 'started', defeats: 'started' }[key];
  return ratio(sum(rows, key), sum(rows, base));
}

function returnRate({ key, kind, days }) {
  const rows = rowsByKind(kind).filter(row => maturity(row, days));
  const top = sum(rows, key);
  const bottom = sum(rows, 'accounts');
  return {
    value: bottom && !operational.value.incomplete ? percent.value.format(top / bottom) : '—',
    detail: bottom && !operational.value.incomplete
      ? `${number.value.format(top)} / ${number.value.format(bottom)}`
      : label('noMatureCohort'),
  };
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
      <label class="acquisition-field">
        <span>{{ label('period') }}</span>
        <span class="select-wrap">
          <select v-model="days" class="input-field">
            <option v-for="value in ['7', '30', '90']" :key="value" :value="value">{{ label('days', { value }) }}</option>
          </select>
        </span>
      </label>
      <label class="acquisition-field">
        <span>{{ label('language') }}</span>
        <span class="select-wrap">
          <select v-model="language" class="input-field">
            <option value="">{{ label('all') }}</option>
            <option value="fr">Français</option><option value="en">English</option>
          </select>
        </span>
      </label>
      <label class="acquisition-field">
        <span>{{ label('source') }}</span>
        <span class="select-wrap">
          <select v-model="source" class="input-field">
            <option value="">{{ label('all') }}</option>
            <option v-for="key in sourceKeys" :key="key" :value="key">{{ label(key) }}</option>
          </select>
        </span>
      </label>
      <label class="acquisition-field">
        <span>{{ label('entryPage') }}</span>
        <span class="select-wrap">
          <select v-model="landing" class="input-field">
            <option value="">{{ label('all') }}</option>
            <option v-for="[, page] in landingPages" :key="page.path" :value="page.path">{{ landingTitle(page.path) }}</option>
          </select>
        </span>
      </label>
      <button class="btn-secondary acquisition-refresh" type="button" :disabled="loading" @click="refresh">
        <AppIcon name="sync" size="1rem" />{{ label('refresh') }}
      </button>
    </div>
    <p v-if="loading" role="status" class="acquisition-note">{{ label('loading') }}</p>
    <p v-if="error" class="alert alert--error" role="alert">{{ label('error') }}</p>
    <p v-if="data?.schemaMissing" class="acquisition-notice" role="status">{{ label('schemaMissing') }}</p>

    <template v-if="operational">
      <section class="panel acquisition-panel acquisition-summary">
        <div class="acquisition-heading">
          <div>
            <h2>{{ label('overview') }}</h2>
            <p class="acquisition-note">{{ label('operationalRange', operational) }}</p>
          </div>
          <p v-if="data.state === 'disabled'" class="acquisition-notice">{{ label('disabled') }}</p>
        </div>
        <dl class="acquisition-kpis">
          <div v-for="key in kpiKeys" :key="key">
            <dt>{{ label(key) }}</dt>
            <dd>{{ kpi(key) }}</dd>
          </div>
        </dl>
        <dl class="acquisition-rates">
          <div v-for="metric in summaryRates" :key="metric.key">
            <dt>{{ label(metric.key) }}</dt>
            <dd>{{ returnRate(metric).value }}</dd>
            <dd class="acquisition-note">{{ returnRate(metric).detail }} · {{ label(metric.window, { days: metric.days }) }}</dd>
          </div>
        </dl>
        <p v-if="operational.incomplete" class="acquisition-notice" role="status">{{ label('loss') }}</p>
        <p class="acquisition-note" :class="{ 'acquisition-notice': coveredDays < dayRows.length }" role="status">
          {{ label('coverageNote', { complete: coveredDays, observed: observedDays }) }}
        </p>
      </section>

      <section class="panel acquisition-panel">
        <div class="acquisition-heading">
          <h2>{{ label('trend') }}</h2>
          <label class="acquisition-field acquisition-series">
            <span>{{ label('series') }}</span>
            <span class="select-wrap">
              <select v-model="series" class="input-field">
                <option value="views">{{ label('views') }}</option>
                <option value="guests">{{ label('guests') }}</option>
                <option value="accounts">{{ label('accounts') }}</option>
              </select>
            </span>
          </label>
        </div>
        <AcquisitionTrend :points="points" />
      </section>

      <div class="acquisition-grid">
        <section class="panel acquisition-panel">
          <div class="acquisition-heading">
            <h2>{{ label('activation') }}</h2>
            <label class="acquisition-field acquisition-series">
              <span>{{ label('accountType') }}</span>
              <span class="select-wrap">
                <select v-model="kind" class="input-field">
                  <option value="guest">{{ label('guests') }}</option>
                  <option value="permanent">{{ label('accounts') }}</option>
                </select>
              </span>
            </label>
          </div>
          <p v-if="!funnelRows.length" class="acquisition-note">{{ label('noPoints') }}</p>
          <template v-else>
            <ul class="acquisition-bars">
              <li v-for="key in funnelKeys" :key="key">
                <div class="acquisition-bar-heading">
                  <strong>{{ label(key === 'accounts' ? 'created' : key) }}</strong>
                  <span>{{ number.format(sum(funnelRows, key)) }} <small>{{ label('observedShort') }}</small></span>
                </div>
                <div class="acquisition-track" aria-hidden="true">
                  <span :style="{ width: funnelTotal ? `${sum(funnelRows, key) / funnelTotal * 100}%` : '0%' }"></span>
                </div>
                <p v-if="key !== 'accounts'" class="acquisition-note">{{ label('matureRate') }} · {{ activationRate(key) }}</p>
              </li>
            </ul>
            <dl class="acquisition-outcomes">
              <div v-for="key in outcomes" :key="key" :class="key">
                <dt>{{ label(key) }}</dt>
                <dd>{{ number.format(sum(funnelRows, key)) }} <small>{{ label('observedShort') }}</small></dd>
                <dd class="acquisition-note">{{ label('matureRate') }} · {{ activationRate(key) }}</dd>
              </div>
            </dl>
          </template>
          <p class="acquisition-note">{{ label('coopNote') }}</p>
        </section>
        <section class="panel acquisition-panel">
          <div class="acquisition-heading"><h2>{{ label('sources') }}</h2></div>
          <p v-if="!operational.sources.length" class="acquisition-note">{{ label('noPoints') }}</p>
          <ul class="acquisition-bars acquisition-source-bars">
            <li v-for="row in operational.sources" :key="row.source">
              <div class="acquisition-bar-heading">
                <strong>{{ label(row.source) }}</strong>
                <span>{{ number.format(row.journeys) }} <small>· {{ percent.format(row.journeys / sourceTotal) }}</small></span>
              </div>
              <div class="acquisition-track" aria-hidden="true"><span :style="{ width: `${row.journeys / sourceTotal * 100}%` }"></span></div>
            </li>
          </ul>
          <div v-if="operational.domains.length" class="acquisition-domains">
            <h3>{{ label('domains') }}</h3>
            <ul>
              <li v-for="row in operational.domains" :key="row.domain"><span>{{ row.domain }}</span><strong>{{ number.format(row.journeys) }}</strong></li>
            </ul>
          </div>
        </section>
      </div>

      <section v-for="section in segments" :key="section" class="panel acquisition-panel">
        <div class="acquisition-heading"><h2>{{ label(section) }}</h2></div>
        <p v-if="!operational[section].length" class="acquisition-note">{{ label('noPoints') }}</p>
        <template v-else>
          <div class="acquisition-table acquisition-breakdown" tabindex="0" role="region" :aria-label="label(section)">
            <table role="table">
              <thead role="rowgroup"><tr role="row">
                <th v-for="key in ['entry', 'journeys', 'cta', 'attributed', 'matureRate', 'afterGuest', 'afterRegister']" :key="key" scope="col" role="columnheader">{{ label(key) }}</th>
              </tr></thead>
              <tbody role="rowgroup">
                <tr v-for="row in operational[section]" role="row" :key="segmentName(row, section)">
                  <th scope="row" role="rowheader">
                    <template v-if="section === 'pages'">
                      <strong>{{ landingTitle(row.landing) }}</strong>
                      <small class="acquisition-url">{{ row.landing }}</small>
                    </template>
                    <template v-else>{{ segmentName(row, section) }}</template>
                  </th>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('journeys') }}</span>
                    <span>{{ number.format(row.journeys) }}</span>
                  </td>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('cta') }}</span>
                    <span>{{ number.format(row.guestClicks) }} / {{ number.format(row.registerClicks) }} / {{ number.format(row.resumeClicks) }}</span>
                  </td>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('attributed') }}</span>
                    <span>{{ number.format(row.attributed) }}</span>
                  </td>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('matureRate') }}</span>
                    <span>{{ ratio(row.matureAttributed, row.matureJourneys) }}</span>
                  </td>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('afterGuest') }}</span>
                    <span>{{ ratio(row.matureGuestAfter, row.matureGuestClicked) }}</span>
                  </td>
                  <td role="cell">
                    <span class="mobile-label" aria-hidden="true">{{ label('afterRegister') }}</span>
                    <span>{{ ratio(row.matureRegisterAfter, row.matureRegisterClicked) }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <p v-if="section === 'pages' && !language && !source && !landing" class="acquisition-note table-footnote">{{ label('unattributed', { count: sum(operational.accounts, 'unattributed') }) }}</p>
      </section>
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

    <details v-if="data?.health" class="panel acquisition-panel">
      <summary>{{ label('health') }} <small>{{ label(data.state) }}</small></summary>
      <p>{{ label('healthWindow', { started: data.health.processStartedAt }) }}</p>
      <dl class="acquisition-health">
        <div v-for="key in healthKeys" :key="key">
          <dt>{{ label(key) }}</dt>
          <dd>{{ number.format(data.health[key]) }}</dd>
        </div>
      </dl>
    </details>
  </div>
</template>

<style scoped>
.acquisition { display: grid; gap: 1rem; min-width: 0; color: var(--color-ink); }
.acquisition-toolbar {
  display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, .85fr) minmax(0, 1.1fr) minmax(0, 1.4fr) auto;
  align-items: end; gap: .75rem;
}
.acquisition-field { display: grid; gap: .28rem; min-width: 0; color: var(--color-ink-muted); font-size: .8125rem; font-weight: 600; }
.select-wrap { position: relative; min-width: 0; }
.select-wrap::after {
  content: ''; position: absolute; top: 46%; inset-inline-end: .9rem; pointer-events: none;
  width: .45rem; height: .45rem; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg);
}
.select-wrap select { appearance: none; padding-inline-end: 2rem; text-overflow: ellipsis; }
.select-wrap select:focus-visible { outline-color: var(--color-gold); }
.acquisition-refresh { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.75rem; }
.acquisition-panel { min-width: 0; padding: clamp(.9rem, 2vw, 1.35rem); border: 1px solid var(--color-line); }
.acquisition-summary {
  border-top: 2px solid var(--color-gold-fill);
  background: linear-gradient(125deg, color-mix(in srgb, var(--color-gold-tint) 42%, transparent), transparent 52%), var(--color-bg-card);
}
.acquisition-heading {
  display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: .65rem 1rem;
  margin-block-end: 1rem;
}
.acquisition-heading h2 { font: 650 1.325rem/1.13 var(--font-display); }
.acquisition-summary h2 { font-size: clamp(1.4rem, 2.7vw, 1.9rem); }
.acquisition-note, .acquisition-notice, .acquisition-heading .acquisition-note, small {
  color: var(--color-ink-muted); font-size: .8125rem; line-height: 1.45;
}
.acquisition-heading .acquisition-note { margin-block-start: .35rem; }
.acquisition-notice {
  padding: .45rem .7rem; color: var(--color-ink); background: var(--color-gold-tint); border-radius: var(--radius-sm);
}
.acquisition-summary > p { margin-block-start: .7rem; }
.acquisition-kpis, .acquisition-rates, .acquisition-outcomes, .acquisition-health {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
}
.acquisition-rates { grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--color-line); }
.acquisition-kpis > div, .acquisition-rates > div { padding: .72rem clamp(.55rem, 1.7vw, 1.2rem); }
.acquisition-kpis > div + div, .acquisition-rates > div + div { border-inline-start: 1px solid var(--color-line); }
.acquisition-kpis dt, .acquisition-rates dt { font-size: .8125rem; color: var(--color-ink-muted); }
.acquisition-kpis dd, .acquisition-rates dd:first-of-type {
  margin-block: .25rem .15rem; font: 690 clamp(1.45rem, 3.1vw, 2.6rem)/1 var(--font-display);
  letter-spacing: -.04em; font-variant-numeric: tabular-nums;
}
.acquisition-rates dd:first-of-type { font-size: clamp(1.35rem, 2.4vw, 2.15rem); color: var(--color-gold); }
.acquisition-grid { display: grid; gap: 1rem; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
.acquisition-series { min-width: min(11rem, 100%); }
.acquisition-bars { display: grid; gap: .8rem; }
.acquisition-source-bars { gap: 1.15rem; }
.acquisition-bar-heading { display: flex; justify-content: space-between; gap: .55rem; font-size: .875rem; }
.acquisition-bar-heading > span { text-align: end; font-variant-numeric: tabular-nums; }
.acquisition-track {
  height: .45rem; margin-block: .35rem .15rem; background: var(--color-bg-soft); border-radius: 1rem; overflow: hidden;
}
.acquisition-track > span { display: block; height: 100%; border-radius: inherit; background: var(--color-gold-fill); }
.acquisition-outcomes { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .55rem; margin-block: 1rem .7rem; }
.acquisition-outcomes > div { padding: .5rem .65rem; border-inline-start: 2px solid var(--color-line-strong); background: var(--color-bg-soft); border-radius: var(--radius-sm); }
.acquisition-outcomes .victories { border-inline-start-color: var(--color-leaf); }
.acquisition-outcomes .defeats { border-inline-start-color: var(--color-fire); }
.acquisition-outcomes dt { font-size: .8125rem; }
.acquisition-outcomes dd:first-of-type { font-weight: 700; font-variant-numeric: tabular-nums; }
.acquisition-domains { margin-block-start: 1.15rem; border-top: 1px solid var(--color-line); padding-block-start: .8rem; }
.acquisition-domains h3 { font-size: .8125rem; color: var(--color-ink-muted); }
.acquisition-domains li { display: flex; justify-content: space-between; gap: .75rem; padding-block-start: .45rem; overflow-wrap: anywhere; }
.acquisition-table { max-width: 100%; overflow: auto; border: 1px solid var(--color-line); border-radius: var(--radius-sm); }
table { width: 100%; border-collapse: collapse; }
th, td { padding: .67rem .75rem; text-align: start; border-bottom: 1px solid var(--color-line); }
thead th { background: var(--color-bg-soft); color: var(--color-ink-muted); font-size: .75rem; font-weight: 650; }
tbody th, td { font-size: .8125rem; }
tbody tr:last-child > * { border-bottom: none; }
td { font-variant-numeric: tabular-nums; }
.acquisition-table tbody th, .acquisition-table td { white-space: nowrap; }
.acquisition-url { display: block; margin-block-start: .2rem; }
.table-footnote { margin-block-start: .75rem; }
.mobile-label { display: none; }
details > summary { cursor: pointer; font: 650 1rem/1.4 var(--font-display); }
details > summary small { margin-inline-start: .55rem; font: .8125rem/1.4 var(--font-sans); }
details[open] > summary { margin-block-end: .85rem; }
.acquisition-health { gap: .75rem; margin-block-start: .75rem; }
.acquisition-health dt { font-size: .8125rem; }
.acquisition-health dd { font-weight: 650; }
@media (max-width: 780px) {
  .acquisition-toolbar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .acquisition-refresh { justify-self: start; }
  .acquisition-grid { grid-template-columns: minmax(0, 1fr); }
  .acquisition-breakdown { border: 0; overflow: visible; }
  .acquisition-breakdown table, .acquisition-breakdown tbody { display: block; }
  .acquisition-breakdown thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .acquisition-breakdown tbody tr {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-block-end: .6rem;
    border: 1px solid var(--color-line); border-radius: var(--radius-sm); overflow: hidden;
  }
  .acquisition-breakdown tbody th { grid-column: 1 / -1; background: var(--color-bg-soft); white-space: normal; }
  .acquisition-breakdown td { display: grid; align-content: start; gap: .2rem; white-space: normal; }
  .acquisition-breakdown td:nth-child(even) { border-inline-end: 1px solid var(--color-line); }
  .acquisition-breakdown td, .acquisition-breakdown tbody tr:last-child td:not(:nth-last-child(-n + 2)) { border-bottom: 1px solid var(--color-line); }
  .acquisition-breakdown tbody td:nth-last-child(-n + 2) { border-bottom: 0; }
  .acquisition-url { overflow-wrap: anywhere; }
  .mobile-label { display: block; font-size: .72rem; font-weight: 600; color: var(--color-ink-muted); }
}
@media (max-width: 530px) {
  .acquisition-kpis, .acquisition-health { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .acquisition-kpis > div:nth-child(3) { border-inline-start: none; }
  .acquisition-kpis > div:nth-child(n + 3) { border-top: 1px solid var(--color-line); }
  .acquisition-rates > div { padding-inline: .45rem; }
  .acquisition-rates dd.acquisition-note { font-size: .69rem; }
  .acquisition-series { width: 100%; }
}
</style>
