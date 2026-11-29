<script setup>
import { useI18n } from 'vue-i18n';

defineProps({
  auth: { type: Object, required: true },
  guestTestId: { type: String, default: 'landing-guest' },
});
defineEmits(['guest']);

const { t } = useI18n();
</script>

<template>
  <router-link v-if="auth.user" to="/home" data-audience-event="resume_cta_click" class="btn-primary btn-lg">
    {{ t('landing.resume') }}
  </router-link>
  <template v-else-if="auth.checked">
    <button
      type="button"
      class="btn-primary btn-lg"
      :data-testid="guestTestId"
      :disabled="auth.loading"
      data-audience-event="guest_cta_click"
      @click="$emit('guest')"
    >
      {{ auth.loading ? t('auth.loading') : t('landing.playGuest') }}
    </button>
    <router-link to="/register" data-audience-event="register_cta_click" class="btn-ghost btn-lg landing__cta-ghost">
      {{ t('landing.createAccount') }}
    </router-link>
  </template>
  <p v-else class="landing__session-status" role="status" :data-testid="guestTestId ? 'landing-session-status' : undefined">
    {{ t('landing.checkingSession') }}
  </p>
</template>
