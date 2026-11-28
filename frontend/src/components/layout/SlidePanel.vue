<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

defineOptions({ name: 'SlidePanel' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  side: {
    type: String,
    default: 'right',
    validator: (value) => ['left', 'right'].includes(value),
  },
  ariaLabel: { type: String, required: true },
  panelTestId: { type: String, default: null },
  wide: { type: Boolean, default: false },
  /** `paper` : panneau clair ; `ink` : aplat indigo (navigation). */
  tone: {
    type: String,
    default: 'paper',
    validator: (value) => ['paper', 'ink'].includes(value),
  },
})

const emit = defineEmits(['update:modelValue'])

const panel = ref(null)
let trigger
const focusable = () => [...(panel.value?.querySelectorAll(
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
) ?? [])].filter(element => element.getClientRects().length > 0)

watch(() => props.modelValue, async open => {
  if (open) {
    trigger = document.activeElement
    await nextTick()
    if (props.modelValue) (focusable()[0] ?? panel.value)?.focus()
  } else {
    trigger?.focus()
    trigger = null
  }
})

function close() {
  emit('update:modelValue', false)
}

function onKeydown(event) {
  if (!props.modelValue) return
  if (event.key === 'Escape') {
    close()
    return
  }
  if (event.key !== 'Tab') return

  const elements = focusable()
  const first = elements[0] ?? panel.value
  const last = elements.at(-1) ?? panel.value
  const boundary = event.shiftKey ? first : last
  if (document.activeElement === boundary || !elements.includes(document.activeElement)) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="#slide-panels">
    <Transition name="slide-backdrop">
      <div
        v-if="modelValue"
        class="slide-panel-backdrop"
        data-testid="slide-panel-backdrop"
        @click="close"
      />
    </Transition>
    <Transition :name="side === 'left' ? 'slide-from-left' : 'slide-from-right'">
      <aside
        v-if="modelValue"
        ref="panel"
        tabindex="-1"
        class="slide-panel"
        :class="[
          side === 'left' ? 'slide-panel--left' : 'slide-panel--right',
          wide ? 'slide-panel--wide' : '',
          `slide-panel--${tone}`,
          'slide-panel--open',
        ]"
        role="dialog"
        :aria-label="ariaLabel"
        :aria-modal="true"
        :data-testid="panelTestId"
      >
        <div class="slide-panel__inner">
          <slot />
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.slide-panel-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: var(--color-scrim);
}

.slide-panel {
  position: fixed;
  inset-block: 0;
  z-index: 50;
  width: 20rem;
  max-width: calc(100vw - 2.5rem);
  background: var(--color-bg-card);
  color: var(--color-ink);
}

.slide-panel--wide {
  width: 22rem;
}

.slide-panel--left {
  left: 0;
}

.slide-panel--right {
  right: 0;
}

.slide-panel--ink {
  background: var(--color-indigo-deep);
  color: var(--color-on-fill);
}

.slide-panel__inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* Le voile disparaît avant le panneau : jamais d'état « voile seul ». */
.slide-backdrop-enter-active {
  transition: opacity 220ms ease;
}

.slide-backdrop-leave-active {
  transition: opacity 110ms ease;
}

.slide-backdrop-enter-from,
.slide-backdrop-leave-to {
  opacity: 0;
}

.slide-from-left-enter-active,
.slide-from-right-enter-active {
  transition: transform 280ms var(--ease-out-quint);
}

.slide-from-left-leave-active,
.slide-from-right-leave-active {
  transition: transform 170ms ease-in;
}

.slide-from-left-enter-from,
.slide-from-left-leave-to {
  transform: translateX(-100%);
}

.slide-from-right-enter-from,
.slide-from-right-leave-to {
  transform: translateX(100%);
}
</style>
