<script setup>
defineOptions({ name: 'BattlePreview' });

defineProps({
  image: { type: Object, required: true },
  caption: { type: String, required: true },
  eager: { type: Boolean, default: false },
});
</script>

<template>
  <figure class="battle-preview">
    <img v-bind="image" alt="" :loading="eager ? 'eager' : 'lazy'" :fetchpriority="eager ? 'high' : 'low'" decoding="async" />
    <figcaption class="theme-caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.battle-preview {
  min-width: 0;
  margin: 0;
}

.battle-preview img {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-lg);
  background: var(--color-bg-soft);
}
</style>
