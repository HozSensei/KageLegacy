<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import CombatFighter from '../../components/combat/CombatFighter.vue';
import IntentDisplay from '../../components/combat/IntentDisplay.vue';
import MissionPathNode from '../../components/missions/MissionPathNode.vue';
import { themeCopy } from '../../content/themeCopy.js';
import { themeCards } from '../../content/themeCards.js';
import forest from '../../assets/illustrations/forest-path.webp';
import enemyArt from '../../assets/landing/bg-ennemi-preview.webp';
import LandingView from '../LandingView.vue';
import PreviewFan from './PreviewFan.vue';
import { akiha, scout } from './previewFixtures.js';
import { RANK_PATH_CONFIG } from '../../../../backend/src/config/missionPathConfig.js';
import { BRANCH_XP_MULT } from '../../../../backend/src/config/missionRunEconomy.js';
import './prototypeLanding.css';

const { locale, t } = useI18n();
const copy = computed(() => themeCopy.roguelite[locale.value]);
const fr = computed(() => locale.value === 'fr');
const { shortFightCount, fightCount } = RANK_PATH_CONFIG.B;
const branches = [
  { key: 'short', label: 'combat.pathShort', fights: shortFightCount, xp: BRANCH_XP_MULT.short },
  { key: 'long', label: 'combat.pathLong', fights: fightCount, xp: BRANCH_XP_MULT.long },
];
const formatXp = computed(() => new Intl.NumberFormat(locale.value));
</script>

<template>
  <LandingView :theme="copy">
    <template #hero-art>
      <div class="prototype-hero-art mission-hero-art"><img :src="forest" alt="" fetchpriority="high" /></div>
    </template>
    <template #heading>
      {{ fr ? 'Missions roguelite.' : 'Roguelite missions.' }} <em>{{ fr ? 'Trace ta route.' : 'Chart your route.' }}</em>
    </template>
    <template #showcase>
      <div class="prototype-battle">
        <div class="prototype-pair">
          <CombatFighter :fighter="akiha" :portrait-src="akiha.portrait" :role-label="fr ? 'Ton ninja' : 'Your ninja'" />
          <CombatFighter :fighter="scout" :background-src="enemyArt" :role-label="fr ? 'Adversaire' : 'Enemy'" variant="enemy">
            <template #aside><IntentDisplay :intent="{ type: 'attack', damage: 28 }" /></template>
          </CombatFighter>
        </div>
      </div>
    </template>

    <section data-theme-section class="prototype-wrap prototype-section mission-briefing">
      <h2>{{ fr ? 'Prépare la suite du parcours.' : 'Prepare for the road ahead.' }}</h2>
      <div class="mission-resources">
        <article>
          <AppIcon name="ryos" />
          <h3>{{ fr ? 'Bourse de mission' : 'Mission pouch' }}</h3>
          <p>{{ fr ? 'Garde des ryos pour acheter un soin ou un objet en chemin.' : 'Save some ryos for healing or items along the way.' }}</p>
        </article>
        <article>
          <AppIcon name="inventory" />
          <h3>{{ fr ? 'Places disponibles' : 'Inventory space' }}</h3>
          <p>{{ fr ? 'Les objets occupent des places dans la poche de mission jusqu’à leur utilisation.' : 'Items take up space in your mission inventory until used.' }}</p>
        </article>
        <article>
          <AppIcon name="target" />
          <h3>{{ fr ? 'Risques du détour' : 'Risk of a detour' }}</h3>
          <p>{{ copy.paths[1][1] }}</p>
        </article>
      </div>
    </section>

    <section class="mission-route prototype-section" aria-labelledby="mission-route-title">
      <div class="prototype-wrap">
        <header class="mission-route__intro">
          <h2 id="mission-route-title">{{ copy.route }}</h2>
          <p>{{ copy.routeLead }}</p>
        </header>

        <ol class="mission-route__steps" role="list">
          <MissionPathNode
            :node="{ id: 'opening', type: 'combat' }"
            :index-label="1"
            :title="copy.opening[0]"
            :hint="copy.opening[1]"
            status-label=""
            is-first
          />
          <MissionPathNode
            :node="{ id: 'merchant', type: 'event' }"
            :index-label="2"
            :title="copy.merchant[0]"
            :hint="copy.merchant[1]"
            status-label=""
          />
          <MissionPathNode
            :node="{ id: 'crossroads', type: 'branch' }"
            :index-label="3"
            :title="copy.crossroads[0]"
            :hint="copy.crossroads[1]"
            status-label=""
          >
            <div class="mission-fork">
              <p class="mission-fork__caption">
                {{ fr ? 'Exemple de rang B · combats sur l’ensemble du parcours' : 'Rank B example · fights across the full run' }}
              </p>
              <div class="mission-fork__junction" aria-hidden="true" />
              <ul class="mission-fork__branches" role="list">
                <li v-for="(branch, index) in branches" :key="branch.key">
                  <div class="mission-fork__choice">
                    <h4>{{ t(branch.label) }}</h4>
                    <div class="mission-fork__meta">
                      <strong>{{ t('combat.branchXpTag', { n: formatXp.format(branch.xp) }) }}</strong>
                      <span>{{ fr ? `${branch.fights} combats` : `${branch.fights} fights` }}</span>
                    </div>
                    <p>{{ copy.paths[index][1] }}</p>
                  </div>
                </li>
              </ul>
              <div class="mission-fork__junction" aria-hidden="true" />
            </div>
          </MissionPathNode>
          <MissionPathNode
            :node="{ id: 'encounters', type: 'event' }"
            :index-label="4"
            :title="copy.encounters[0]"
            :hint="copy.encounters[1]"
            status-label=""
          />
          <MissionPathNode
            :node="{ id: 'boss', type: 'combat', boss: true }"
            :index-label="5"
            :title="copy.boss[0]"
            :hint="copy.boss[1]"
            status-label=""
            is-last
          />
        </ol>
      </div>
    </section>

    <section class="prototype-wrap prototype-section prototype-split mission-collection">
      <div>
        <h2>{{ fr ? 'De la mission à ton deck.' : 'From mission to deck.' }}</h2>
        <p>{{ fr ? 'Une mission réussie rapporte de l’expérience et des ryos. Elle peut aussi te donner une carte à ajouter à ta collection.' : 'A successful mission earns experience and ryos. It can also award a card for your collection.' }}</p>
      </div>
      <PreviewFan :cards="[themeCards[3], themeCards[1], themeCards[4]]" />
    </section>

    <template #closing>
      <h2>{{ fr ? 'Entre dans le village.' : 'Enter the village.' }}</h2>
      <p>{{ fr ? 'Prépare ton deck et choisis ton premier parcours.' : 'Prepare your deck and choose your first route.' }}</p>
    </template>
  </LandingView>
</template>

<style scoped>
.mission-fork {
  --fork-line: var(--color-ink-faint);
  --fork-turn: 0.75rem;
  max-width: 36rem;
}

.mission-fork__caption {
  margin: 0 0 0.65rem;
  color: var(--color-ink-muted);
  font-size: 0.75rem;
}

.mission-fork__junction {
  position: relative;
  height: 0.9rem;
  width: 2px;
  margin-inline: auto;
  background: var(--fork-line);
}

.mission-fork__junction::before {
  position: absolute;
  left: 50%;
  width: 0.45rem;
  aspect-ratio: 1;
  transform: translateX(-50%);
  background: var(--fork-line);
  content: '';
}

.mission-fork__junction:last-child::before { bottom: 0; }

.mission-fork__branches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}

.mission-fork__branches li {
  position: relative;
  display: grid;
  align-items: start;
  min-width: 0;
  padding: calc(var(--fork-turn) + 0.6rem) clamp(0.2rem, 2vw, 1rem);
  text-align: center;
}

.mission-fork__branches li::before,
.mission-fork__branches li::after {
  position: absolute;
  inset-inline: 50% 0;
  height: var(--fork-turn);
  border-inline-start: 2px solid var(--fork-line);
  content: '';
}

.mission-fork__branches li::before {
  top: 0;
  border-block-start: 2px solid var(--fork-line);
  border-start-start-radius: 0.45rem;
}

.mission-fork__branches li::after {
  bottom: 0;
  border-block-end: 2px solid var(--fork-line);
  border-end-start-radius: 0.45rem;
}

.mission-fork__branches li:last-child::before,
.mission-fork__branches li:last-child::after {
  inset-inline: 0 50%;
  transform: scaleX(-1);
}

.mission-fork__choice h4 {
  margin: 0;
  font: 800 clamp(1rem, 2vw, 1.3rem)/1.15 var(--font-display);
}

.mission-fork__meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.15rem 0.65rem;
  margin-block: 0.35rem;
  color: var(--color-ink-muted);
  font-size: 0.78rem;
}

.mission-fork__meta strong { color: var(--color-sky); }

.mission-fork__choice p {
  max-width: 28ch;
  margin: 0 auto;
  color: var(--color-ink-muted);
  font-size: clamp(0.78rem, 1.4vw, 0.9rem);
  line-height: 1.45;
}
</style>
