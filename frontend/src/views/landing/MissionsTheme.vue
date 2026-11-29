<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import { themeCopy } from '../../content/themeCopy.js';
import bossImage from '../../assets/illustrations/bg-boss.webp';
import LandingView from '../LandingView.vue';
import './themeLanding.css';

defineOptions({ name: 'MissionsTheme' });

const { locale } = useI18n();
const copy = computed(() => themeCopy.roguelite[locale.value]);
const mapIcons = ['pvp', 'store', 'target', 'missions', 'missions', 'pvp'];
</script>

<template>
  <LandingView :theme="copy">
    <template #showcase>
      <figure class="mission-map">
        <ol class="mission-map__route" role="list">
          <li v-for="(label, index) in copy.nodes" :key="index">
            <span class="mission-map__node">
              <AppIcon :name="mapIcons[index]" size="1.25rem" />
              {{ label }}
            </span>
          </li>
        </ol>
        <figcaption>{{ copy.example }}</figcaption>
      </figure>
    </template>

    <section class="theme-section" data-theme-section>
      <h2>{{ copy.provisions }}</h2>
      <ol class="supply-ledger">
        <li v-for="[icon, title, body] in copy.supplies" :key="icon">
          <span class="supply-ledger__mark"><AppIcon :name="icon" size="1.5rem" /></span>
          <div>
            <h3>{{ title }}</h3>
            <p>{{ body }}</p>
          </div>
        </li>
      </ol>
    </section>

    <section class="theme-section" data-theme-section>
      <div class="boss-brief">
        <img :src="bossImage" alt="" loading="lazy" decoding="async" />
        <div class="boss-brief__copy">
          <AppIcon name="target" size="1.75rem" />
          <h2>{{ copy.boss }}</h2>
          <p>{{ copy.bossLead }}</p>
        </div>
      </div>
    </section>
  </LandingView>
</template>

<style scoped>
.mission-map {
  --trail: #d1a871;
  position: relative;
  margin: 0;
  padding: clamp(0.7rem, 3vw, 1.65rem);
  border: 1px solid #968062;
  border-radius: var(--radius-lg);
  background:
    repeating-radial-gradient(ellipse at 8% 8%, transparent 0 15px, #dfc59024 16px, transparent 18px 24px),
    repeating-radial-gradient(ellipse at 90% 60%, transparent 0 17px, #93a57636 18px, transparent 20px 30px),
    linear-gradient(140deg, #25352a, #343326 50%, #25251c);
  color: #fff4d7;
}

.mission-map__route {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.15rem 0.65rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mission-map__route li {
  position: relative;
  display: grid;
  justify-items: center;
  min-width: 0;
}

.mission-map__route li:nth-child(-n+3),
.mission-map__route li:last-child {
  grid-column: 1 / -1;
}

.mission-map__route li:not(:last-child)::after {
  position: absolute;
  inset: 100% auto auto 50%;
  width: 0;
  height: 1.15rem;
  border-left: 2px dotted var(--trail);
  content: '';
}

.mission-map__route li:nth-child(3)::after {
  inset-inline: 25% 25%;
  width: auto;
  height: 1.15rem;
  border: 2px dotted var(--trail);
  border-top: 0;
  border-bottom: 0;
}

.mission-map__route li:nth-child(3)::before,
.mission-map__route li:nth-child(4)::before,
.mission-map__route li:nth-child(5)::before {
  position: absolute;
  top: calc(100% + 0.55rem);
  inset-inline: 25%;
  border-top: 2px dotted var(--trail);
  content: '';
}

.mission-map__route li:nth-child(4)::before {
  inset-inline: 50% -0.35rem;
}

.mission-map__route li:nth-child(5)::before {
  inset-inline: -0.35rem 50%;
}

.mission-map__node {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 0;
  max-width: 100%;
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--trail);
  border-radius: 0.3rem;
  background: #24281e;
  color: inherit;
  text-align: center;
  font: 750 clamp(0.75rem, 2.1vw, 0.96rem)/1.2 var(--font-display);
}

.mission-map__node svg {
  flex: none;
  color: var(--trail);
}

.mission-map__route li:last-child .mission-map__node {
  background: #653a2d;
}

.mission-map figcaption {
  margin-top: 0.85rem;
  color: #efdfc3;
  font-size: 0.76rem;
  text-align: center;
}

.supply-ledger {
  display: grid;
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}

.supply-ledger li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: clamp(0.8rem, 3vw, 1.75rem);
  padding-block: 1rem;
  border-bottom: 1px solid var(--color-line);
}

.supply-ledger li:first-child {
  border-top: 1px solid var(--color-line);
}

.supply-ledger__mark {
  display: grid;
  width: 2.65rem;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  color: var(--color-vermilion);
}

.supply-ledger h3 {
  margin: 0;
  font: 800 1.25rem/1.2 var(--font-display);
}

.supply-ledger p {
  margin-top: 0.35rem;
}

.boss-brief {
  position: relative;
  isolation: isolate;
  display: grid;
  min-height: 19rem;
  align-items: end;
  padding: clamp(1rem, 4vw, 2.75rem);
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: #181117;
  color: #fff5e4;
}

.boss-brief img,
.boss-brief::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.boss-brief img {
  z-index: -2;
  object-fit: cover;
}

.boss-brief::before {
  z-index: -1;
  background: linear-gradient(18deg, #181117 18%, #181117e8 44%, #18111720 90%);
  content: '';
}

.boss-brief__copy {
  max-width: 34rem;
}

.boss-brief__copy svg {
  margin-bottom: 0.5rem;
  color: #efbd78;
}

.boss-brief h2,
.boss-brief p {
  color: inherit;
}

@media (min-width: 48rem) {
  .mission-map__route {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(2.4rem, auto));
    align-items: stretch;
    gap: 0.65rem;
  }

  .mission-map__route li {
    grid-row: 1 / 3;
    place-items: center;
  }

  .mission-map__route li:nth-child(1) { grid-column: 1; }
  .mission-map__route li:nth-child(2) { grid-column: 2; }
  .mission-map__route li:nth-child(3) { grid-column: 3; }
  .mission-map__route li:nth-child(4) { grid-column: 4; grid-row: 1; }
  .mission-map__route li:nth-child(5) { grid-column: 4; grid-row: 2; }
  .mission-map__route li:nth-child(6) { grid-column: 5; }

  .mission-map__route li:nth-child(n)::after,
  .mission-map__route li:nth-child(n)::before {
    display: none;
  }

  .mission-map__route li:nth-child(-n+2)::after,
  .mission-map__route li:nth-child(3)::before,
  .mission-map__route li:nth-child(4)::after,
  .mission-map__route li:nth-child(5)::after,
  .mission-map__route li:nth-child(4)::before,
  .mission-map__route li:nth-child(5)::before {
    display: block;
    inset: 50% auto auto 50%;
    width: calc(100% + 0.65rem);
    height: 0;
    border: 0;
    border-top: 2px dotted var(--trail);
    content: '';
  }

  .mission-map__route li:nth-child(4)::after,
  .mission-map__route li:nth-child(5)::after {
    width: calc(50% + 0.65rem);
  }

  .mission-map__route li:nth-child(4)::before,
  .mission-map__route li:nth-child(5)::before {
    inset-inline-start: -0.65rem;
    width: calc(50% + 0.65rem);
  }

  .mission-map__route li:nth-child(3)::before {
    width: calc(50% + 0.65rem);
  }

  .mission-map__route li:nth-child(6)::after {
    position: absolute;
    display: block;
    inset: 50% 50% auto 0;
    width: auto;
    height: 0;
    border: 0;
    border-top: 2px dotted var(--trail);
    content: '';
  }

  .mission-map__route li:nth-child(3)::after,
  .mission-map__route li:nth-child(6)::before {
    position: absolute;
    display: block;
    inset: 25% -0.65rem 25% 50%;
    width: auto;
    height: auto;
    border: 0;
    border-inline-end: 2px dotted var(--trail);
    content: '';
  }

  .mission-map__route li:nth-child(6)::before {
    inset-inline: 0 50%;
    border-inline-end: 0;
    border-inline-start: 2px dotted var(--trail);
  }

  .mission-map__node {
    z-index: 1;
  }
}

@media (min-width: 48rem) {
  .supply-ledger {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.25rem;
  }

  .supply-ledger li {
    grid-template-columns: 1fr;
    border-top: 1px solid var(--color-line);
  }
}
</style>
