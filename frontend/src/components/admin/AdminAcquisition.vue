<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
const label = (key, params) => t(`admin.acquisition.${key}`, params);
const days = ref('30');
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

watch(days, () => {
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
const series = ref('accounts');
const points = computed(() => series.value === 'accounts'
  ? (data.value?.permanent ?? []).map(row => ({ date: row.start, value: row.metrics?.accounts }))
  : (data.value?.guest ?? []).map(row => ({ date: row.day, value: row.guests })));
const maxValue = computed(() => Math.max(1, ...points.value.map(point => point.value ?? 0)));
const registrations = computed(() => {
  const weeks = data.value?.permanent ?? [];
  if (!weeks.length || weeks.some(row => !row.metrics)) return null;
  return weeks.reduce((total, row) => total + row.metrics.accounts, 0);
});
const publishedGuests = computed(() => data.value?.guest?.length
  ? data.value.guest.reduce((total, row) => total + row.guests, 0)
  : null);

function kpi(key) {
  const value = { guests: publishedGuests.value, accounts: registrations.value }[key];
  return value == null ? label('unavailable') : number.value.format(value);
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
      <button class="btn" type="button" :disabled="loading" @click="refresh">{{ label('refresh') }}</button>
    </div>
    <p v-if="loading" role="status">{{ label('loading') }}</p>
    <p v-if="error" class="alert alert--error" role="alert">{{ label('error') }}</p>
    <p v-if="data?.schemaMissing" role="status">{{ label('schemaMissing') }}</p>

    <template v-if="data?.coverage">
      <p>{{ label('coverage', data.coverage) }}</p>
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
            <span>{{ point.value == null ? label('masked') : number.format(point.value) }}</span>
          </li>
        </ul>
      </section>

      <section class="panel acquisition-panel">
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
      <p>{{ label('unavailableDimensions') }}</p>
    </template>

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
