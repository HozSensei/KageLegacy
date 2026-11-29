<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import { themeCopy } from '../../content/themeCopy.js';
import bossImage from '../../assets/landing/mission-finale.webp';
import guardArt from '../../assets/cards/garde-croisee.webp';
import fistArt from '../../assets/cards/poing-rapide.webp';
import LandingView from '../LandingView.vue';
import BattlePreview from './BattlePreview.vue';
import { battlePreviews } from './battlePreviews.js';
import './themeLanding.css';

defineOptions({ name: 'MissionsTheme' });

const { locale } = useI18n();
const copy = computed(() => themeCopy.roguelite[locale.value]);
const itemIcons = ['inventory', 'target', 'journal'];
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <BattlePreview
        class="mission-opening"
        :image="battlePreviews.solo[locale]"
        :caption="copy.battleCaption"
        eager
      />
    </template>

    <section class="mission-route theme-section" data-theme-section aria-labelledby="mission-route-title">
      <header class="mission-route__intro">
        <h2 id="mission-route-title">{{ copy.route }}</h2>
        <p>{{ copy.routeLead }}</p>
      </header>

      <ol class="mission-route__steps" role="list">
        <li class="route-stage">
          <span class="route-stage__pin"><AppIcon name="pvp" /></span>
          <div class="route-stage__body">
            <div class="route-stage__art" aria-hidden="true">
              <img :src="guardArt" width="180" height="110" alt="" loading="lazy" />
              <img :src="fistArt" width="180" height="110" alt="" loading="lazy" />
            </div>
            <div class="route-stage__copy">
              <h3>{{ copy.opening[0] }}</h3>
              <p>{{ copy.opening[1] }}</p>
            </div>
          </div>
        </li>

        <li class="route-stage route-stage--right">
          <span class="route-stage__pin"><AppIcon name="store" /></span>
          <div class="route-stage__body">
            <div class="route-stage__copy">
              <h3>{{ copy.merchant[0] }}</h3>
              <p>{{ copy.merchant[1] }}</p>
              <ul class="route-items" role="list">
                <li v-for="(item, index) in copy.items" :key="item">
                  <AppIcon :name="itemIcons[index]" size="1.1rem" />
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>
          </div>
        </li>

        <li class="route-stage route-stage--fork">
          <span class="route-stage__pin"><AppIcon name="target" /></span>
          <div class="route-stage__body">
            <div class="route-stage__copy">
              <h3>{{ copy.crossroads[0] }}</h3>
              <p>{{ copy.crossroads[1] }}</p>
              <ul class="route-fork" role="list">
                <li v-for="[name, details] in copy.paths" :key="name">
                  <AppIcon name="missions" size="1.15rem" />
                  <h4>{{ name }}</h4>
                  <p>{{ details }}</p>
                </li>
              </ul>
            </div>
          </div>
        </li>

        <li class="route-stage route-stage--right">
          <span class="route-stage__pin"><AppIcon name="ryos" /></span>
          <div class="route-stage__body">
            <div class="route-stage__copy">
              <h3>{{ copy.encounters[0] }}</h3>
              <p>{{ copy.encounters[1] }}</p>
            </div>
          </div>
        </li>

        <li class="route-stage route-stage--boss">
          <span class="route-stage__pin"><AppIcon name="pvp" /></span>
          <div class="route-stage__body">
            <img :src="bossImage" alt="" width="704" height="274" loading="lazy" decoding="async" />
            <div class="route-stage__copy">
              <h3>{{ copy.boss[0] }}</h3>
              <p>{{ copy.boss[1] }}</p>
            </div>
          </div>
        </li>
      </ol>
    </section>
  </LandingView>
</template>

<style scoped>
.mission-opening {
  align-self: center;
}

.mission-route {
  --trail: var(--color-gold);
  --trail-rest: color-mix(in srgb, var(--trail) 38%, var(--color-line));
  --rail-x: 1rem;
  --stage-gap: clamp(1.35rem, 4vw, 3.25rem);
  background:
    repeating-radial-gradient(ellipse at 0% 15%, transparent 0 32px, color-mix(in srgb, var(--trail) 8%, transparent) 33px, transparent 35px 45px),
    repeating-radial-gradient(ellipse at 100% 73%, transparent 0 45px, color-mix(in srgb, var(--color-leaf) 9%, transparent) 46px, transparent 49px 61px);
}

.mission-route__intro {
  margin-bottom: clamp(1.75rem, 5vw, 3.25rem);
}

.mission-route__steps {
  position: relative;
  display: grid;
  gap: var(--stage-gap);
  margin: 0;
  padding: 0;
  list-style: none;
  isolation: isolate;
}

.mission-route__steps::before,
.mission-route__steps::after {
  position: absolute;
  z-index: -1;
  inset: 1rem auto 1rem var(--rail-x);
  width: 2px;
  background: var(--trail-rest);
  content: '';
}

.mission-route__steps::after {
  background: var(--trail);
  transform-origin: top;
}

.route-stage {
  position: relative;
  min-width: 0;
  padding-inline-start: 2.65rem;
}

.route-stage__pin {
  position: absolute;
  top: 0.55rem;
  left: var(--rail-x);
  display: grid;
  width: 2rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid var(--trail);
  border-radius: 50%;
  background: var(--color-bg-soft);
  color: var(--trail);
  transform: translateX(-50%);
}

.route-stage__body {
  overflow: hidden;
  min-width: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-bg-soft);
}

.route-stage__copy {
  padding: clamp(0.85rem, 2.3vw, 1.55rem);
}

.route-stage h3 {
  margin: 0;
  color: var(--color-ink);
  font: 800 clamp(1.2rem, 2.4vw, 1.95rem)/1.15 var(--font-display);
}

.route-stage p {
  margin-top: 0.5rem;
}

.route-stage__art {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px;
  background: var(--color-line);
}

.route-stage__art img {
  width: 100%;
  height: clamp(4.2rem, 10vw, 7rem);
  object-fit: cover;
  object-position: center 38%;
}

.route-items {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem 0.7rem;
  margin: 0.9rem 0 0;
  padding: 0;
  list-style: none;
}

.route-items li {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.45rem;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
}

.route-items svg,
.route-fork svg {
  flex: none;
  color: var(--trail);
}

.route-fork {
  --fork-gap: clamp(0.35rem, 1.5vw, 1.15rem);
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--fork-gap);
  margin: 0.8rem 0 0;
  padding: 1.3rem 0;
  list-style: none;
}

.route-fork::before,
.route-fork::after {
  position: absolute;
  left: 50%;
  height: 0.65rem;
  border-inline-start: 1px solid var(--trail);
  content: '';
}

.route-fork::before { top: 0; }
.route-fork::after { bottom: 0; }

.route-fork li {
  position: relative;
  min-width: 0;
  padding: clamp(0.45rem, 1.6vw, 1rem);
  border: 1px solid var(--trail-rest);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
}

.route-fork li::before,
.route-fork li::after {
  position: absolute;
  width: calc(50% + var(--fork-gap) / 2);
  height: 0.65rem;
  border-inline-start: 1px solid var(--trail);
  content: '';
}

.route-fork li::before {
  top: -0.65rem;
  border-block-start: 1px solid var(--trail);
}

.route-fork li::after {
  bottom: -0.65rem;
  border-block-end: 1px solid var(--trail);
}

.route-fork li:first-child::before,
.route-fork li:first-child::after {
  left: 50%;
}

.route-fork li:last-child::before,
.route-fork li:last-child::after {
  right: 50%;
  border-inline-start: 0;
  border-inline-end: 1px solid var(--trail);
}

.route-fork h4 {
  margin: 0.3rem 0 0;
  font-family: var(--font-display);
  font-size: clamp(0.875rem, 1.8vw, 1.2rem);
  overflow-wrap: break-word;
}

.route-fork p {
  font-size: 0.85rem;
}

.route-stage--boss img {
  display: block;
  width: 100%;
  height: clamp(6rem, 13vw, 10rem);
  object-fit: cover;
  object-position: center 43%;
}

@media (min-width: 48rem) {
  .mission-route {
    --rail-x: 50%;
  }

  .mission-route__intro {
    text-align: center;
  }

  .mission-route__intro h2,
  .mission-route__intro p {
    margin-inline: auto;
  }

  .route-stage {
    width: 100%;
    padding-inline: 0 calc(50% + 2rem);
  }

  .route-stage--right {
    padding-inline: calc(50% + 2rem) 0;
  }

  .route-stage--fork {
    padding-inline: 12%;
  }

  .route-stage--fork .route-stage__body {
    margin-top: 3rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .mission-route__steps {
      view-timeline-name: --mission-route;
    }

    .mission-route__steps::after {
      animation: reveal-route linear both;
      animation-timeline: --mission-route;
      animation-range: entry 10% exit 90%;
    }

    .route-stage__body {
      animation: reveal-stage linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 40%;
    }
  }
}

@keyframes reveal-route {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}

@keyframes reveal-stage {
  from { opacity: 0.8; transform: translateY(0.55rem); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
