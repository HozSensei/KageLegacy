<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import { FACTION_IDS, factionAccentColor } from '../../constants/factions.js';
import { themeCopy } from '../../content/themeCopy.js';
import LandingView from '../LandingView.vue';
import BattlePreview from './BattlePreview.vue';
import { battlePreviews } from './battlePreviews.js';
import './themeLanding.css';

defineOptions({ name: 'MultiplayerTheme' });

const { locale } = useI18n();
const copy = computed(() => themeCopy.multiplayer[locale.value]);
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <BattlePreview :image="battlePreviews.coop[locale]" :caption="copy.battle" eager />
    </template>

    <section class="theme-section theme-split coop-feature" data-theme-section>
      <div>
        <h2>{{ copy.coop }}</h2>
        <p>{{ copy.coopLead }}</p>
      </div>
      <BattlePreview :image="battlePreviews.room[locale]" :caption="copy.room" />
    </section>

    <section class="theme-section theme-split coop-feature coop-feature--hand" data-theme-section>
      <div>
        <h2>{{ copy.decks }}</h2>
        <p>{{ copy.decksLead }}</p>
      </div>
      <BattlePreview :image="battlePreviews.hand[locale]" :caption="copy.hand" />
    </section>

    <section class="theme-section" data-theme-section>
      <div class="coop-route theme-panel">
        <AppIcon name="missions" class="theme-icon" size="2.2rem" />
        <div>
          <h2>{{ copy.route }}</h2>
          <p>{{ copy.routeLead }}</p>
        </div>
      </div>
    </section>

    <section class="theme-section theme-split duel-feature" data-theme-section>
      <div>
        <h2>{{ copy.duel }}</h2>
        <p>{{ copy.duelLead }}</p>
      </div>
      <BattlePreview :image="battlePreviews.duel[locale]" :caption="copy.duelCaption" />
    </section>

    <section class="theme-section prestige" data-theme-section>
      <div class="prestige__villages" aria-hidden="true">
        <span v-for="id in FACTION_IDS" :key="id" :style="{ '--village': factionAccentColor(id) }">
          <AppIcon name="hub" size="2.1rem" />
        </span>
      </div>
      <h2>{{ copy.prestige }}</h2>
      <p>{{ copy.prestigeLead }}</p>
    </section>
  </LandingView>
</template>

<style scoped>
.coop-feature,
.duel-feature {
  align-items: center;
}

.coop-route {
  display: flex;
  align-items: start;
  gap: clamp(0.65rem, 4vw, 2rem);
  padding: clamp(0.85rem, 3.2vw, 2.25rem);
  border-inline-start: 3px solid var(--color-leaf);
}

.duel-feature h2,
.prestige h2 {
  font-size: clamp(1.5rem, 2.8vw, 2.4rem);
}

.duel-feature :deep(.battle-preview) {
  max-width: 28rem;
}

.prestige {
  display: grid;
  justify-items: center;
  padding-block: clamp(1.4rem, 4vw, 3rem);
  text-align: center;
}

.prestige__villages {
  display: flex;
  gap: 0.65rem;
  margin-bottom: 1rem;
}

.prestige__villages span {
  display: grid;
  width: 2.75rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  background: var(--village);
  color: var(--color-on-fill);
}

@media (min-width: 48rem) {
  .coop-feature--hand {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  }

  .coop-feature--hand :deep(.battle-preview) {
    grid-area: 1 / 1;
  }
}
</style>
