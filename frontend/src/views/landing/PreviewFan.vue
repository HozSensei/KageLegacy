<script setup>
import CardDisplay from '../../components/cards/CardDisplay.vue';

defineProps({
  cards: { type: Array, required: true },
});
</script>

<template>
  <div class="preview-fan">
    <CardDisplay
      v-for="(card, index) in cards"
      :key="card.slug"
      :card="card"
      :interactive="false"
      :style="{ '--offset': index - (cards.length - 1) / 2, '--distance': Math.abs(index - (cards.length - 1) / 2) }"
    />
  </div>
</template>

<style scoped>
.preview-fan {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem 0.75rem;
  isolation: isolate;
}

.preview-fan > * {
  flex: 0 1 var(--fan-card-width, 11rem);
  width: var(--fan-card-width, 11rem);
  min-width: 0;
  transform: translateY(calc(var(--distance) * 0.5rem)) rotate(calc(var(--offset) * 5deg));
}
.preview-fan > * + * { margin-inline-start: var(--fan-overlap, -6%); }

@media (max-width: 36rem) {
  .preview-fan--hand {
    flex-wrap: wrap;
    row-gap: 0.75rem;
    --fan-card-width: 35%;
    --fan-overlap: -6%;
  }

  .preview-fan--hand > :nth-child(4) {
    margin-inline-start: 0;
  }
}

@container (max-width: 8rem) {
  .preview-fan :deep(.card-display__footer) { padding-inline: 0.3rem; gap: 0.15rem; }
  .preview-fan :deep(.card-display__rarity) { gap: 0.15rem; }
  .preview-fan :deep(.card-display__rarity-name) {
    margin-inline-end: 0;
    font-size: 0.45rem;
    letter-spacing: 0.04em;
  }
  .preview-fan :deep(.card-display__rarity-pips) { gap: 0.15rem; }
  .preview-fan :deep(.card-display__diamond) { width: 0.4rem; height: 0.4rem; }
}

@media (prefers-reduced-motion: no-preference) {
  .preview-fan > * { transition: transform 180ms ease; }
  .preview-fan > *:hover { z-index: 2; transform: translateY(-0.7rem); }
}
</style>
