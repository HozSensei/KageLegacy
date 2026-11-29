<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({ points: { type: Array, required: true } });
const { t, locale } = useI18n();
const label = key => t(`admin.acquisition.${key}`);
const plot = ref(null);
const width = ref(640);
const active = ref(null);
const baseline = 210;
const top = 16;
const height = 244;
let resize;

onMounted(() => {
  resize = new ResizeObserver(([entry]) => { width.value = Math.round(entry.contentRect.width) || 640; });
  resize.observe(plot.value);
});
onBeforeUnmount(() => resize?.disconnect());
watch(() => props.points, () => { active.value = null; });

const number = computed(() => new Intl.NumberFormat(locale.value));
const compact = computed(() => new Intl.NumberFormat(locale.value, { notation: 'compact' }));
const shortDate = computed(() => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', timeZone: 'UTC' }));
const longDate = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }));
const peak = computed(() => Math.max(1, ...props.points.map(point => point.value ?? 0)));
const step = computed(() => {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, peak.value / 4)));
  return ([1, 2, 5, 10].find(value => value * unit >= peak.value / 4)) * unit;
});
const ceiling = computed(() => Math.ceil(peak.value / step.value) * step.value);
const left = computed(() => Math.max(38, compact.value.format(ceiling.value).length * 8 + 10));
const right = computed(() => width.value - 24);
const dots = computed(() => props.points.map((point, index) => ({
  ...point,
  x: left.value + (props.points.length === 1 ? 0.5 : index / (props.points.length - 1)) * (right.value - left.value),
  y: baseline - (point.value / ceiling.value) * (baseline - top),
})));
const visible = computed(() => dots.value.filter(point => point.value != null));
const ticks = computed(() => Array.from({ length: Math.round(ceiling.value / step.value) + 1 }, (_, index) => {
  const value = step.value * index;
  return { value, y: baseline - (value / ceiling.value) * (baseline - top) };
}));
const dates = computed(() => {
  const count = Math.min(dots.value.length, width.value < 440 ? 3 : 6);
  if (count <= 1) return dots.value;
  return Array.from({ length: count }, (_, index) =>
    dots.value[Math.round(index * (dots.value.length - 1) / (count - 1))]);
});
const segments = computed(() => {
  const paths = [];
  let current = [];
  for (const point of dots.value) {
    if (point.complete && point.value != null) current.push(point);
    else if (current.length) {
      paths.push(current);
      current = [];
    }
  }
  if (current.length) paths.push(current);
  return paths.filter(segment => segment.length > 1).map(segment => ({
    key: segment[0].date,
    line: segment.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' '),
    first: segment[0].x,
    last: segment.at(-1).x,
  }));
});

function valueText(point) {
  if (point.value == null) return label('unavailable');
  return point.complete ? number.value.format(point.value) : `${number.value.format(point.value)} · ${label('partial')}`;
}
</script>

<template>
  <div ref="plot" class="trend-plot" :style="{ '--plot-height': height + 'px' }">
    <svg v-if="points.length" :viewBox="`0 0 ${width} ${height}`" :aria-label="label('trend')">
      <g aria-hidden="true">
        <g v-for="tick in ticks" :key="tick.value">
          <line :x1="left" :x2="right" :y1="tick.y" :y2="tick.y" />
          <text :x="left - 9" :y="tick.y" text-anchor="end" dominant-baseline="middle">{{ compact.format(tick.value) }}</text>
        </g>
        <text v-for="point in dates" :key="point.date" :x="point.x" y="232" text-anchor="middle">
          {{ shortDate.format(new Date(point.date)) }}
        </text>
        <g v-for="segment in segments" :key="segment.key">
          <path class="trend-area" :d="`${segment.line} L${segment.last},${baseline} L${segment.first},${baseline} Z`" />
          <path class="trend-line" :d="segment.line" />
        </g>
      </g>
      <g
        v-for="point in visible"
        :key="point.date"
        class="trend-point"
        :class="{ 'trend-partial': !point.complete }"
        tabindex="0"
        :aria-label="`${longDate.format(new Date(point.date))}, ${valueText(point)}`"
        @pointerenter="active = point"
        @pointerleave="active = null"
        @pointerdown="active = point"
        @focus="active = point"
        @blur="active = null"
        @keydown.esc="active = null"
      >
        <circle :cx="point.x" :cy="point.y" r="9" class="trend-target" />
        <circle :cx="point.x" :cy="point.y" :r="point.complete ? 3 : 4.5" />
      </g>
    </svg>
    <div v-if="active" class="trend-tooltip" aria-hidden="true" :style="{ left: `${Math.min(Math.max(active.x, 84), width - 84)}px`, top: `${Math.max(0, active.y - 59)}px` }">
      <strong>{{ valueText(active) }}</strong>
      <span>{{ longDate.format(new Date(active.date)) }}</span>
    </div>
    <p v-if="!visible.length" class="trend-empty">{{ label('noPoints') }}</p>
  </div>
  <div v-if="points.length" class="trend-footer">
    <span v-if="visible.some(point => !point.complete)" class="trend-key">{{ label('partialDay') }}</span>
    <details>
      <summary>{{ label('graphData') }}</summary>
      <ul>
        <li v-for="point in points" :key="point.date">
          <time :datetime="point.date">{{ longDate.format(new Date(point.date)) }}</time>
          <span>{{ valueText(point) }}</span>
        </li>
      </ul>
    </details>
  </div>
</template>

<style scoped>
.trend-plot { position: relative; width: 100%; min-height: var(--plot-height); }
svg { display: block; width: 100%; height: var(--plot-height); overflow: visible; }
svg text { fill: var(--color-ink-muted); font-size: 12px; }
svg line { stroke: var(--color-line); }
.trend-area { fill: color-mix(in srgb, var(--color-gold-fill) 12%, transparent); }
.trend-line { fill: none; stroke: var(--color-gold); stroke-width: 2.4; stroke-linejoin: round; }
.trend-point { cursor: default; outline: none; }
.trend-point circle { fill: var(--color-gold); stroke: var(--color-bg-card); stroke-width: 1.5; }
.trend-point .trend-target { fill: transparent; stroke: transparent; }
.trend-partial circle + circle { fill: var(--color-bg-card); stroke: var(--color-gold); stroke-width: 2; }
.trend-point:is(:focus-visible, :hover) .trend-target { stroke: var(--color-gold); stroke-width: 1; }
.trend-tooltip {
  position: absolute; z-index: 1; transform: translateX(-50%); pointer-events: none;
  display: grid; padding: .35rem .65rem; white-space: nowrap; font-size: .75rem;
  background: var(--color-bg-card); border: 1px solid var(--color-line-strong); border-radius: .5rem;
}
.trend-empty { position: absolute; inset: 44% 0 auto; text-align: center; color: var(--color-ink-muted); }
.trend-footer { display: flex; justify-content: space-between; gap: .75rem; flex-wrap: wrap; color: var(--color-ink-muted); font-size: .8125rem; }
.trend-key::before { content: ''; display: inline-block; width: .55rem; height: .55rem; margin-inline-end: .4rem; border: 2px solid var(--color-gold); border-radius: 50%; }
details { flex: 1; }
summary { width: fit-content; margin-inline-start: auto; cursor: pointer; }
ul { max-height: 16rem; overflow: auto; margin-block-start: .5rem; }
li { display: flex; justify-content: space-between; padding: .35rem .5rem; border-top: 1px solid var(--color-line); }
</style>
