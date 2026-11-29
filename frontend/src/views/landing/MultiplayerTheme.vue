<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import BrandMark from '../../components/ui/BrandMark.vue';
import { FACTION_IDS, factionAccentColor } from '../../constants/factions.js';
import { themeCopy } from '../../content/themeCopy.js';
import LandingView from '../LandingView.vue';
import { themePortraits } from './themePortraits.js';
import './themeLanding.css';

defineOptions({ name: 'MultiplayerTheme' });

const { locale, t } = useI18n();
const copy = computed(() => themeCopy.multiplayer[locale.value]);
const duelists = [
  { name: 'Ren', village: 'midorihara', portrait: themePortraits.jonin, role: 'challenger' },
  { name: 'Sora', village: 'oborohama', portrait: themePortraits.anbu, role: 'defender' },
];
const squad = [
  { name: 'Ren', portrait: themePortraits.jonin },
  { name: 'Aoi', portrait: themePortraits.genin },
];
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <figure class="duel-figure">
        <div class="duel-stage">
          <div
            v-for="duelist in duelists"
            :key="duelist.name"
            class="duel-stage__side"
            :style="{ '--village': factionAccentColor(duelist.village) }"
          >
            <div class="duel-stage__deck" aria-hidden="true"><BrandMark size="1.75rem" /></div>
            <img :src="duelist.portrait" alt="" width="224" height="224" />
            <p class="duel-stage__identity">
              <strong>{{ duelist.name }}</strong>
              <span>{{ t(`factions.names.${duelist.village}`) }}</span>
            </p>
            <p class="duel-stage__role">{{ copy[duelist.role] }}</p>
          </div>
          <span class="duel-stage__versus" aria-hidden="true">VS</span>
        </div>
        <figcaption class="theme-caption">{{ copy.example }}</figcaption>
      </figure>
    </template>

    <section class="theme-section duel-explanation" data-theme-section>
      <AppIcon name="pvp" class="theme-icon" size="2.4rem" />
      <div>
        <h2>{{ copy.duel }}</h2>
        <p>{{ copy.duelLead }}</p>
      </div>
    </section>

    <section class="theme-section theme-split" data-theme-section>
      <div>
        <h2>{{ copy.coop }}</h2>
        <p>{{ copy.coopLead }}</p>
      </div>
      <figure class="coop-room theme-panel">
        <figcaption>{{ copy.room }}</figcaption>
        <ul>
          <li v-for="(ninja, index) in squad" :key="ninja.name">
            <img :src="ninja.portrait" alt="" width="224" height="224" loading="lazy" />
            <div><strong>{{ ninja.name }}</strong><span>{{ copy.roles[index] }}</span></div>
            <template v-if="index === 1">
              <AppIcon name="check" class="theme-icon" />
              <span class="sr-only">{{ t('coop.guestIsReady') }}</span>
            </template>
          </li>
        </ul>
      </figure>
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
.duel-figure {
  margin: 0;
}

.duel-stage {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(0.75rem, 3vw, 1.5rem);
  padding: 1.25rem clamp(0.45rem, 2vw, 1.4rem);
  overflow: hidden;
  border: 1px solid #705868;
  border-radius: var(--radius-lg);
  background: linear-gradient(118deg, #15362a 0 49.6%, #c89174 49.7% 50.1%, #192941 50.2% 100%);
  color: #fff4e9;
}

.duel-stage__side {
  display: grid;
  align-content: start;
  justify-items: center;
  min-width: 0;
  padding-block: 0.7rem;
  text-align: center;
}

.duel-stage__side img {
  z-index: 1;
  width: min(79%, 8rem);
  height: auto;
  aspect-ratio: 1;
  border: 0.2rem solid color-mix(in srgb, var(--village) 67%, #ecdcb2);
  border-radius: 50%;
}

.duel-stage__deck {
  position: absolute;
  z-index: -1;
  top: 11%;
  left: 10%;
  display: grid;
  width: min(20%, 7rem);
  aspect-ratio: 2 / 3;
  place-items: center;
  border: 1px solid #bd9a6a;
  border-radius: 0.35rem;
  background: var(--village);
  color: #ffdf9c;
  box-shadow: 0.25rem 0.25rem #211a24, 0.5rem 0.5rem #bd9a6a;
  transform: rotate(-18deg);
}

.duel-stage__side:nth-child(2) .duel-stage__deck {
  right: 10%;
  left: auto;
  transform: rotate(18deg);
}

.duel-stage__identity {
  display: grid;
  margin: 0.65rem 0 0;
  line-height: 1.25;
}

.duel-stage__identity strong {
  font: 800 clamp(1.2rem, 4vw, 2.2rem)/1.05 var(--font-display);
}

.duel-stage__identity span,
.duel-stage__role {
  color: #f1dcc9;
  font-size: clamp(0.7rem, 1.5vw, 0.85rem);
}

.duel-stage__role {
  margin: 0.5rem 0 0;
  padding: 0.25rem 0.45rem;
  border: 1px solid #e5c4a44d;
  border-radius: 0.2rem;
  background: #161c24;
}

.duel-stage__versus {
  position: absolute;
  z-index: 2;
  top: 42%;
  left: 50%;
  padding: 0.1rem 0.35rem;
  color: #ffe0a0;
  background: #241820;
  font: italic 900 clamp(0.95rem, 4vw, 2rem)/1 var(--font-display);
  transform: translate(-50%, -50%) rotate(-10deg);
}

.duel-explanation {
  display: flex;
  align-items: start;
  gap: clamp(0.75rem, 3vw, 1.5rem);
}

.coop-room {
  margin: 0;
  padding: clamp(0.85rem, 2vw, 1.4rem);
}

.coop-room figcaption {
  margin-bottom: 0.7rem;
  font-size: 0.8rem;
  color: var(--color-ink-muted);
}

.coop-room ul {
  display: grid;
  gap: 0.65rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.coop-room li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.8rem;
  padding: 0.55rem;
  border-top: 1px solid var(--color-line);
}

.coop-room li div {
  display: grid;
}

.coop-room li span {
  color: var(--color-ink-muted);
  font-size: 0.8rem;
}

.coop-room img {
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
}

.prestige {
  display: grid;
  justify-items: center;
  text-align: center;
}

.prestige__villages {
  display: flex;
  gap: 0.65rem;
  margin-bottom: 1.4rem;
}

.prestige__villages span {
  display: grid;
  width: 3.1rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid #e0be9b;
  border-radius: 0.3rem;
  background: var(--village);
  color: #fff4e2;
}
</style>
