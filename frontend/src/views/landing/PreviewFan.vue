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
  flex: 0 1 8.5rem;
  width: 8.5rem;
  min-width: 0;
  transform: translateY(calc(var(--distance) * 0.5rem)) rotate(calc(var(--offset) * 8deg));
}
.preview-fan > * + * { margin-inline-start: -10%; }

@media (prefers-reduced-motion: no-preference) {
  .preview-fan > * { transition: transform 180ms ease; }
  .preview-fan > *:hover { z-index: 2; transform: translateY(-0.7rem); }
}
</style>
