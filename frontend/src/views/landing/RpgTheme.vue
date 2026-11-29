<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import NinjaProfileCard from '../../components/player/NinjaProfileCard.vue';
import AppIcon from '../../components/ui/AppIcon.vue';
import BrandMark from '../../components/ui/BrandMark.vue';
import { FACTION_IDS, factionAccentColor } from '../../constants/factions.js';
import { themeCopy } from '../../content/themeCopy.js';
import profileBackground from '../../assets/landing/profile-background.webp';
import LandingView from '../LandingView.vue';
import { themePortraits } from './themePortraits.js';
import './themeLanding.css';

defineOptions({ name: 'RpgTheme' });

const { locale, t } = useI18n();
const copy = computed(() => themeCopy.rpg[locale.value]);

// Thresholds from backend/src/services/characterAppearance.js.
const ranks = [
  { key: 'aspirant', level: 1 },
  { key: 'genin', level: 5 },
  { key: 'chunin', level: 20 },
  { key: 'jonin', level: 40 },
  { key: 'anbu', level: 60 },
  { key: 'kage', level: 80 },
];

const arts = { taijutsu: 6, ninjutsu: 13, genjutsu: 4, medicine: 4 };
const profile = { avatarId: 'chunin-1-5', nicknameId: 'chunin', backgroundId: 'joueur-5' };
const stats = { hp: 112, maxHp: 112, armor: 5, chakra: 5, maxChakra: 5 };
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <figure class="rpg-profile">
        <NinjaProfileCard
          name="Akiha"
          :rank="t('player.ranks.chunin')"
          :level="24"
          :profile="profile"
          :stats="stats"
          faction-id="midorihara"
          :arts="arts"
          :background="profileBackground"
        >
          <template #portrait>
            <img class="rpg-profile__portrait" :src="themePortraits.chunin" alt="" width="224" height="224" />
          </template>
          <template #aside>
            <div class="rpg-profile__affinity">
              <span>{{ copy.affinity }}</span>
              <strong>Katon</strong>
            </div>
          </template>
        </NinjaProfileCard>
        <figcaption class="theme-caption">{{ copy.example }}</figcaption>
      </figure>
    </template>

    <section class="theme-section" data-theme-section>
      <h2>{{ copy.progression }}</h2>
      <p>{{ copy.progressionLead }}</p>
      <ol class="rank-ladder">
        <li v-for="rank in ranks" :key="rank.key" :style="{ '--rank-level': rank.level }">
          <img
            v-if="themePortraits[rank.key]"
            :src="themePortraits[rank.key]"
            alt=""
            width="224"
            height="224"
            loading="lazy"
          />
          <span v-else class="rank-ladder__mark"><BrandMark size="2.5rem" /></span>
          <strong>{{ t(`player.ranks.${rank.key}`) }}</strong>
          <span>{{ t('player.levelLabel', { level: rank.level }) }}</span>
        </li>
      </ol>
    </section>

    <section class="theme-section theme-split" data-theme-section>
      <div>
        <h2>{{ copy.talents }}</h2>
        <p>{{ copy.talentsLead }}</p>
      </div>
      <ul class="rpg-talents theme-panel" :aria-label="t('talents.title')">
        <li v-for="[art, name, description] in copy.talentExamples" :key="art">
          <span class="rpg-talents__art"><AppIcon name="talents" size="1.15rem" class="theme-icon" />{{ t(`cards.stats.${art}`) }}</span>
          <strong>{{ name }}</strong>
          <p>{{ description }}</p>
        </li>
      </ul>
    </section>

    <section class="theme-section" data-theme-section>
      <h2>{{ t('factions.pickTitle') }}</h2>
      <p>{{ copy.villageLead }}</p>
      <ul class="rpg-villages">
        <li v-for="id in FACTION_IDS" :key="id" class="theme-panel" :style="{ '--village': factionAccentColor(id) }">
          <AppIcon name="hub" size="1.4rem" />
          <div>
            <strong>{{ t(`factions.names.${id}`) }}</strong>
            <p>{{ t(`factions.tones.${id}`) }}</p>
          </div>
        </li>
      </ul>
    </section>
  </LandingView>
</template>

<style scoped>
.rpg-profile {
  position: relative;
  isolation: isolate;
  width: min(100% - 0.75rem, 33rem);
  margin: 0 0 0 auto;
  padding: 0.9rem 0 0.75rem;
}

.rpg-profile::before {
  position: absolute;
  z-index: -1;
  inset: 4% 7% 12% -2%;
  border: 1px solid color-mix(in srgb, var(--theme-accent) 55%, transparent);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--theme-accent) 10%, transparent);
  transform: rotate(-3deg);
  content: '';
}

.rpg-profile__portrait {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.rpg-profile__affinity {
  display: grid;
  gap: 0.15rem;
  font-size: 0.75rem;
}

.rpg-profile__affinity strong {
  font-size: 0.9rem;
}

.rank-ladder {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 1.6rem 0 0;
  padding: 0;
  list-style: none;
}

.rank-ladder li {
  display: grid;
  align-content: end;
  justify-items: center;
  gap: 0.3rem;
  min-width: 0;
  padding: clamp(0.7rem, 2vw, 1.1rem) 0.35rem;
  border-block-start: 2px solid var(--theme-accent);
  background: var(--color-bg-soft);
  text-align: center;
}

.rank-ladder img,
.rank-ladder__mark {
  width: min(100%, 5rem);
  height: auto;
  aspect-ratio: 1;
  padding: 0.15rem;
  border: 1px solid var(--color-line);
  border-radius: 50%;
}

.rank-ladder__mark {
  display: grid;
  place-items: center;
  color: var(--color-gold);
}

.rank-ladder li > span:last-child {
  color: var(--color-ink-muted);
  font-size: 0.8rem;
}

.rpg-talents,
.rpg-villages {
  margin: 0;
  padding: 0;
  list-style: none;
}

.rpg-talents {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  background: var(--color-line);
}

.rpg-talents li {
  display: grid;
  align-content: start;
  gap: 0.4rem;
  min-width: 0;
  padding: clamp(0.65rem, 2vw, 1.15rem);
  background: var(--color-bg-soft);
}

.rpg-talents li p {
  margin: 0;
  font-size: 0.85rem;
}

.rpg-talents__art {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--color-ink-muted);
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

.rpg-villages {
  display: grid;
  gap: 0.65rem;
  margin-top: 1.25rem;
}

.rpg-villages li {
  display: flex;
  gap: 0.65rem;
  padding: 0.85rem;
  border-inline-start: 0.2rem solid var(--village);
}

.rpg-villages li svg {
  flex: none;
}

.rpg-villages li p {
  margin-top: 0.25rem;
  font-size: 0.9rem;
}

@media (min-width: 38rem) {
  .rank-ladder,
  .rpg-villages {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 54rem) {
  .rank-ladder {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    align-items: end;
  }

  .rank-ladder li {
    padding-bottom: calc(0.85rem + var(--rank-level) * 0.075rem);
  }
}
</style>
