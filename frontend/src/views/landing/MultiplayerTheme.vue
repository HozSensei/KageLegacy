<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import CombatFighter from '../../components/combat/CombatFighter.vue';
import IntentDisplay from '../../components/combat/IntentDisplay.vue';
import ItemBlock from '../../components/inventory/ItemBlock.vue';
import MissionSelectionCard from '../../components/missions/MissionSelectionCard.vue';
import { FACTION_IDS, factionAccentColor } from '../../constants/factions.js';
import { themeCopy } from '../../content/themeCopy.js';
import { themeCards } from '../../content/themeCards.js';
import duo from '../../assets/landing/coop-duo.webp';
import enemyArt from '../../assets/landing/bg-ennemi-preview.webp';
import LandingView from '../LandingView.vue';
import PreviewFan from './PreviewFan.vue';
import { akiha, ren, sora, ronin } from './previewFixtures.js';
import './prototypeLanding.css';

const { locale, t } = useI18n();
const copy = computed(() => themeCopy.multiplayer[locale.value]);
const fr = computed(() => locale.value === 'fr');
const mission = { rank: 'D', slug: 'mission-rank-d', encounterCount: 4 };
const hand = [themeCards[3], themeCards[2], themeCards[0], themeCards[1], themeCards[4]];
const deckFan = [themeCards[2], themeCards[0], themeCards[1]];
</script>

<template>
  <LandingView :theme="copy">
    <template #hero-art>
      <div class="prototype-hero-art coop-hero-art"><img :src="duo" width="1536" height="1024" alt="" fetchpriority="high" /></div>
    </template>
    <template #heading>
      {{ fr ? 'Deux ninjas.' : 'Two ninja.' }} <em>{{ fr ? 'Une mission.' : 'One mission.' }}</em>
    </template>
    <template #showcase>
      <figure class="prototype-battle coop-battle">
        <figcaption>{{ copy.battle }}</figcaption>
        <div class="coop-battle__fighters">
          <CombatFighter :fighter="akiha" :portrait-src="akiha.portrait" :role-label="fr ? 'Hôte' : 'Host'" />
          <CombatFighter :fighter="ren" :portrait-src="ren.portrait" :role-label="fr ? 'Partenaire' : 'Partner'" />
          <CombatFighter :fighter="ronin" :background-src="enemyArt" :role-label="fr ? 'Adversaire' : 'Enemy'" variant="enemy">
            <template #aside><IntentDisplay :intent="{ type: 'attack', damage: 26 }" target-label="Akiha" /></template>
          </CombatFighter>
        </div>
        <PreviewFan :cards="hand" class="preview-fan--hand" />
      </figure>
    </template>

    <section data-theme-section class="prototype-wrap prototype-section coop-prep">
      <header class="prototype-split">
        <h2>{{ copy.coop }}</h2>
        <p>{{ copy.coopLead }}</p>
      </header>
      <ol class="coop-steps">
        <li>
          <h3><span class="coop-step-number" aria-hidden="true">01</span>{{ fr ? 'Créez votre salon' : 'Open a room' }}</h3>
          <MissionSelectionCard :mission="mission" :title="fr ? 'Mission — rang D' : 'Mission — rank D'" :path-summary="t('combat.branchedPathMeta', { short: 3, long: 4 })" />
        </li>
        <li>
          <h3><span class="coop-step-number" aria-hidden="true">02</span>{{ fr ? 'Préparez vos ressources' : 'Pack your supplies' }}</h3>
          <p>{{ t('combat.pouchPanelSummary', { ryos: 100, items: 2 }) }}</p>
          <div class="preview-items">
            <ItemBlock item="heal_bandage" name="Bandage" compact />
            <ItemBlock item="heal_tonic" :name="fr ? 'Tonique' : 'Tonic'" compact />
          </div>
        </li>
        <li>
          <h3><span class="coop-step-number" aria-hidden="true">03</span>{{ fr ? 'Partez ensemble' : 'Set out together' }}</h3>
          <p>{{ fr ? 'Quand le partenaire est prêt, l’hôte lance le parcours.' : 'When the partner is ready, the host starts the run.' }}</p>
          <ol class="coop-route-preview">
            <li>{{ fr ? 'Combat d’ouverture' : 'Opening fight' }}</li>
            <li>{{ fr ? 'Colporteur' : 'Merchant' }}</li>
            <li>
              {{ fr ? 'Carrefour' : 'Crossroads' }}
              <ul class="coop-route-preview__branches">
                <li>{{ fr ? 'Route courte' : 'Short route' }}</li>
                <li>{{ fr ? 'Route longue' : 'Long route' }}</li>
              </ul>
            </li>
          </ol>
        </li>
      </ol>
    </section>

    <section class="prototype-section coop-decks">
      <div class="prototype-wrap prototype-split">
        <div class="coop-decks__art">
          <div class="prototype-pair">
            <CombatFighter :fighter="akiha" :portrait-src="akiha.portrait" role-label="Akiha" />
            <CombatFighter :fighter="ren" :portrait-src="ren.portrait" role-label="Ren" />
          </div>
          <PreviewFan :cards="deckFan" />
        </div>
        <div>
          <h2>{{ copy.decks }}</h2>
          <p>{{ copy.decksLead }}</p>
          <p>{{ copy.routeLead }}</p>
        </div>
      </div>
    </section>

    <section class="prototype-wrap prototype-section prototype-split coop-duel">
      <div>
        <h2>{{ copy.duel }}</h2>
        <p>{{ copy.duelLead }}</p>
      </div>
      <div class="prototype-pair coop-duel__profiles">
        <CombatFighter :fighter="{ ...akiha, hp: akiha.maxHp }" :portrait-src="akiha.portrait" :role-label="fr ? 'Ton ninja' : 'Your ninja'" />
        <span class="arena__vs" aria-hidden="true"><span>{{ t('common.vs') }}</span></span>
        <CombatFighter :fighter="sora" :portrait-src="sora.portrait" role-label="Rival" />
      </div>
    </section>

    <section class="prototype-wrap prestige">
      <ul class="prestige__villages">
        <li v-for="id in FACTION_IDS" :key="id" :style="{ '--village': factionAccentColor(id) }">
          <AppIcon name="hub" />
          <span>{{ t('factions.names.' + id) }}</span>
        </li>
      </ul>
      <div><h2>{{ copy.prestige }}</h2><p>{{ copy.prestigeLead }}</p></div>
    </section>

    <template #closing>
      <h2>{{ fr ? 'Entre dans le village.' : 'Enter the village.' }}</h2>
      <p>{{ fr ? 'Choisis ton village et pars en mission avec un allié.' : 'Choose your village and set out with an ally.' }}</p>
    </template>
  </LandingView>
</template>
