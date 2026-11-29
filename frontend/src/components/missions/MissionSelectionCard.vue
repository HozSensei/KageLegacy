<script setup>
import { useI18n } from 'vue-i18n';
import { missionRankTone } from '../../utils/missionVisuals.js';

defineProps({
  mission: { type: Object, required: true },
  title: { type: String, required: true },
  chapter: { type: String, default: '' },
  pathSummary: { type: String, required: true },
  locked: { type: Boolean, default: false },
});

const { t } = useI18n();
</script>

<template>
  <article
    class="mission-card"
    :class="{ 'mission-card--locked': locked }"
    :data-tone="missionRankTone(mission.rank)"
    :data-testid="`mission-${mission.slug}`"
  >
    <div class="mission-card__rank" :title="`${t('combat.rankLabel')} ${mission.rank}`">
      <span class="mission-card__rank-label">{{ t('combat.rankLabel') }}</span>
      <span class="mission-card__rank-value">{{ mission.rank }}</span>
    </div>
    <div class="mission-card__body">
      <h3 class="mission-card__title">{{ title }}</h3>
      <p v-if="chapter" class="mission-card__chapter">
        {{ chapter }}
      </p>
      <p class="mission-card__desc">{{ t('combat.randomPathHint') }}</p>
      <p class="mission-card__meta">
        <span class="mission-card__pips" aria-hidden="true">
          <span
            v-for="n in mission.encounterCount || 1"
            :key="n"
            class="lozenge"
          />
        </span>
        {{ pathSummary }}
      </p>
      <slot />
    </div>
  </article>
</template>

<style scoped>
.mission-card {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  background: var(--color-bg-card);
  transition: transform var(--dur-base) var(--ease-out-quint);
}

.mission-card:hover {
  transform: translateY(-3px);
}

:slotted(.mission-card__hard-bonus) {
  margin-left: 0.35rem;
  font-weight: 700;
  color: var(--color-ink);
}

.mission-card--locked {
  opacity: 0.72;
}

.mission-card--locked:hover {
  transform: none;
}

:slotted(.mission-card__lock) {
  margin: 0 0 0.5rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-ink-muted);
}

.mission-card__rank {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 0.25rem 0.75rem;
  background: var(--tone-fill);
  color: var(--tone-on);
}

.mission-card__rank-label {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.mission-card__rank-value {
  font-family: var(--font-display);
  font-size: 4rem;
  font-weight: 800;
  font-stretch: 76%;
  line-height: 0.8;
}

.mission-card__body {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 1.1rem 1.15rem 1.15rem;
}

.mission-card__title {
  font-family: var(--font-display);
  font-size: 1.375rem;
  font-weight: 800;
  font-stretch: 80%;
  line-height: 1.05;
  letter-spacing: -0.01em;
  color: var(--color-ink);
}

.mission-card__desc {
  flex: 1;
  margin-top: 0.5rem;
  font-size: 0.9375rem;
  line-height: 1.45;
  color: var(--color-ink-muted);
}

.mission-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-ink);
}

.mission-card__pips {
  display: inline-flex;
  gap: 0.3rem;
  color: var(--tone-fill);
}

.mission-card__chapter {
  margin: 0 0 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-vermilion);
}

:slotted(.mission-card__rewards) {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}

:slotted(.mission-card__cta) {
  align-self: flex-start;
  margin-top: 0.9rem;
}

</style>
