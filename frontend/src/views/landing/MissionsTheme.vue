<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AppIcon from '../../components/ui/AppIcon.vue';
import CombatFighter from '../../components/combat/CombatFighter.vue';
import IntentDisplay from '../../components/combat/IntentDisplay.vue';
import ItemBlock from '../../components/inventory/ItemBlock.vue';
import MissionSelectionCard from '../../components/missions/MissionSelectionCard.vue';
import { themeCopy } from '../../content/themeCopy.js';
import { themeCards } from '../../content/themeCards.js';
import forest from '../../assets/illustrations/forest-path.webp';
import enemyArt from '../../assets/landing/bg-ennemi-preview.webp';
import bossArt from '../../assets/landing/bg-boss-preview.webp';
import LandingView from '../LandingView.vue';
import PreviewFan from './PreviewFan.vue';
import { akiha, scout, warden } from './previewFixtures.js';
import './prototypeLanding.css';

const { locale, t } = useI18n();
const copy = computed(() => themeCopy.roguelite[locale.value]);
const fr = computed(() => locale.value === 'fr');
const hand = [themeCards[3], themeCards[2], themeCards[1], themeCards[0], themeCards[4]];
const openingCards = [themeCards[2], themeCards[1]];
const mission = { rank: 'B', slug: 'mission-rank-b', encounterCount: 5 };
const itemIds = ['heal_bandage', 'run_boost_damage', 'card_mystery_common'];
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
      <figure class="prototype-battle">
        <figcaption>{{ fr ? 'Missions à embranchements' : 'Branching missions' }}</figcaption>
        <div class="prototype-pair">
          <CombatFighter :fighter="akiha" :portrait-src="akiha.portrait" :role-label="fr ? 'Ton ninja' : 'Your ninja'" />
          <CombatFighter :fighter="scout" :background-src="enemyArt" :role-label="fr ? 'Adversaire' : 'Enemy'" variant="enemy">
            <template #aside><IntentDisplay :intent="{ type: 'attack', damage: 28 }" /></template>
          </CombatFighter>
        </div>
        <PreviewFan :cards="hand" class="preview-fan--hand" />
      </figure>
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
          <li class="route-stage">
            <span class="route-stage__pin"><AppIcon name="pvp" /></span>
            <div class="route-stage__body">
              <h3>{{ copy.opening[0] }}</h3>
              <p>{{ copy.opening[1] }}</p>
              <div class="route-opening">
                <CombatFighter :fighter="scout" :background-src="enemyArt" :role-label="fr ? 'Adversaire' : 'Enemy'" variant="enemy">
                  <template #aside><IntentDisplay :intent="{ type: 'attack', damage: 28 }" /></template>
                </CombatFighter>
                <PreviewFan :cards="openingCards" />
              </div>
            </div>
          </li>

          <li class="route-stage route-stage--right">
            <span class="route-stage__pin"><AppIcon name="store" /></span>
            <div class="route-stage__body">
              <h3>{{ copy.merchant[0] }}</h3>
              <p>{{ copy.merchant[1] }}</p>
              <div class="preview-items">
                <ItemBlock v-for="(item, i) in copy.items" :key="item" :item="itemIds[i]" :name="item" compact />
              </div>
            </div>
          </li>

          <li class="route-stage route-stage--fork">
            <span class="route-stage__pin"><AppIcon name="target" /></span>
            <div class="route-stage__body">
              <h3>{{ copy.crossroads[0] }}</h3>
              <p>{{ copy.crossroads[1] }}</p>
              <ul class="route-fork" role="list">
                <li v-for="[name, details] in copy.paths" :key="name">
                  <h4>{{ name }}</h4><p>{{ details }}</p>
                </li>
              </ul>
            </div>
          </li>

          <li class="route-stage route-stage--right route-stage--encounters">
            <span class="route-stage__pin"><AppIcon name="missions" /></span>
            <div class="route-stage__body">
              <h3>{{ copy.encounters[0] }}</h3>
              <p>{{ copy.encounters[1] }}</p>
              <MissionSelectionCard :mission="mission" :title="fr ? 'Mission — rang B' : 'Mission — rank B'" :path-summary="t('combat.branchedPathMeta', { short: 4, long: 5 })" />
            </div>
          </li>

          <li class="route-stage route-stage--boss">
            <span class="route-stage__pin"><AppIcon name="pvp" /></span>
            <div class="route-stage__body" :style="{ '--boss-art': `url(${bossArt})` }">
              <div class="route-stage__boss-copy">
                <h3>{{ copy.boss[0] }}</h3>
                <p>{{ copy.boss[1] }}</p>
              </div>
              <CombatFighter :fighter="warden" :background-src="bossArt" :role-label="fr ? 'Boss de rang B' : 'Rank B boss'" variant="enemy">
                <template #aside><IntentDisplay :intent="{ type: 'defend', block: 8 }" /></template>
              </CombatFighter>
            </div>
          </li>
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
