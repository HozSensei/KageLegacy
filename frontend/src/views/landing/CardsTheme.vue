<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CardDisplay from '../../components/cards/CardDisplay.vue';
import AppIcon from '../../components/ui/AppIcon.vue';
import { themeCopy } from '../../content/themeCopy.js';
import { themeCards } from '../../content/themeCards.js';
import { localizedDescription } from '../../utils/localeContent.js';
import LandingView from '../LandingView.vue';
import './themeLanding.css';

defineOptions({ name: 'CardsTheme' });

const { locale } = useI18n();
const copy = computed(() => themeCopy.cards[locale.value]);
const [lance, strike, guard, illusion, elixir, storm] = themeCards;
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <div class="cards-fan">
        <CardDisplay class="cards-fan__left" :card="illusion" :interactive="false" aria-hidden="true" />
        <CardDisplay class="cards-fan__right" :card="strike" :interactive="false" aria-hidden="true" />
        <CardDisplay class="cards-fan__center" :card="lance" :interactive="false" />
      </div>
    </template>

    <section class="theme-section cards-combo" data-theme-section>
      <h2>{{ copy.combo }}</h2>
      <ol class="cards-combo__steps">
        <li>
          <CardDisplay :card="lance" :interactive="false" />
          <p>{{ copy.setup }}</p>
        </li>
        <li>
          <CardDisplay :card="strike" :interactive="false" />
          <p>{{ copy.payoff }}</p>
        </li>
      </ol>
    </section>

    <section class="theme-section" data-theme-section>
      <h2 id="technique-selection">{{ copy.showcase }}</h2>
      <p>{{ copy.showcaseLead }}</p>
      <p id="technique-scroll" class="card-selection__hint">{{ copy.scrollHint }}</p>
      <ul class="card-selection" tabindex="0" aria-labelledby="technique-selection" aria-describedby="technique-scroll">
        <li v-for="card in [guard, illusion, elixir, storm]" :key="card.slug">
          <CardDisplay :card="card" :interactive="false" />
          <p>{{ localizedDescription(card, locale) }}</p>
        </li>
      </ul>
    </section>

    <section class="theme-section cards-collection" data-theme-section>
      <AppIcon name="collection" class="theme-icon" size="2.5rem" />
      <div>
        <h2>{{ copy.collection }}</h2>
        <p>{{ copy.collectionLead }}</p>
      </div>
    </section>
  </LandingView>
</template>

<style scoped>
.cards-fan {
  position: relative;
  display: grid;
  justify-items: center;
  isolation: isolate;
  padding-block: clamp(0.9rem, 2vw, 1.65rem);
}

.cards-fan::before {
  position: absolute;
  z-index: -1;
  inset: 9% 6%;
  border: 1px solid color-mix(in srgb, var(--theme-accent) 36%, transparent);
  border-radius: 50%;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--theme-accent) 25%, transparent), transparent 67%);
  content: '';
}

.cards-fan :deep(.card-display) {
  grid-area: 1 / 1;
  width: min(54%, 16.5rem);
}

.cards-fan__left {
  transform: translate(-34%, 3%) rotate(-12deg) scale(0.92);
}

.cards-fan__right {
  transform: translate(34%, 3%) rotate(12deg) scale(0.92);
}

.cards-fan__center {
  z-index: 1;
}

.cards-combo__steps {
  display: grid;
  gap: clamp(1rem, 4vw, 3rem);
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
  counter-reset: combo;
}

.cards-combo__steps li {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.9rem;
  min-width: 0;
  padding: clamp(0.8rem, 3vw, 2rem);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-bg-soft);
  counter-increment: combo;
}

.cards-combo__steps :deep(.card-display) {
  width: min(100%, 15.5rem);
}

.cards-combo__steps p {
  display: flex;
  align-items: start;
  gap: 0.75rem;
  max-width: 34ch;
}

.cards-combo__steps p::before {
  display: grid;
  flex: 0 0 1.65rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  color: var(--color-ink);
  font-weight: 800;
  content: counter(combo);
}

.card-selection__hint {
  font-size: 0.85rem;
}

.card-selection {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: max(13.5rem, calc((100% - 3rem) / 4));
  gap: 1rem;
  margin: 1.25rem 0 0;
  padding: 0.25rem 0.15rem 0.85rem;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-snap-type: inline proximity;
  list-style: none;
}

.card-selection li {
  min-width: 0;
  scroll-snap-align: start;
}

.card-selection li p {
  font-size: 0.85rem;
}

.card-selection :deep(.card-display) {
  width: 100%;
}

.card-selection:focus-visible {
  outline: 2px solid var(--color-vermilion);
  outline-offset: 0.25rem;
}

.cards-collection {
  display: flex;
  align-items: start;
  gap: clamp(0.8rem, 3vw, 1.75rem);
}

@media (min-width: 64rem) {
  .card-selection__hint {
    display: none;
  }
}

@media (min-width: 38rem) {
  .cards-combo__steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
