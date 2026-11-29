<script setup>
import { provide, shallowRef } from 'vue';
import { privacyPreferences } from './utils/privacyPreferences.js';
import AcquisitionConsent from './components/AcquisitionConsent.vue';
const privacyRequest = shallowRef(null);
provide(privacyPreferences, trigger => { privacyRequest.value = { trigger }; });
</script>

<template>
  <router-view />
  <AcquisitionConsent :open-request="privacyRequest" />
</template>
