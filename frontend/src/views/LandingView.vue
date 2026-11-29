<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { publicPath, themeKinds, themeLabels } from '../publicPages.js';
import { useAuthStore } from '../stores/auth';
import BrandMark from '../components/ui/BrandMark.vue';
import AppIcon from '../components/ui/AppIcon.vue';
import ThemeToggle from '../components/ui/ThemeToggle.vue';
import LocaleSwitcher from '../components/layout/LocaleSwitcher.vue';
import SiteFooter from '../components/layout/SiteFooter.vue';
import SlidePanel from '../components/layout/SlidePanel.vue';
import LandingCardCarousel from '../components/landing/LandingCardCarousel.vue';
import gateImage from '../assets/illustrations/village-gate.webp';
import forestImage from '../assets/illustrations/forest-path.webp';

defineOptions({ name: 'LandingView' });
defineProps({ theme: { type: Object, default: null } });

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const menuOpen = ref(false);
const themeKind = computed(() => route.meta.publicPage?.kind);
const relatedKinds = computed(() => themeKinds.filter(kind => kind !== themeKind.value));

const features = [
  { key: 'talents', tone: 'leaf' },
  { key: 'missions', tone: 'gold' },
  { key: 'season', tone: 'wood' },
];

const timeline = [
  'landing.timeline.create',
  'landing.timeline.build',
  'landing.timeline.grow',
  'landing.timeline.fight',
];

watch(
  () => route.path,
  () => {
    menuOpen.value = false;
  }
);

function closeMenu() {
  menuOpen.value = false;
}

async function playAsGuest() {
  const ok = await auth.loginAsGuest({
    language: locale.value === 'en' ? 'en' : 'fr',
  });
  if (ok) router.push('/home');
}
</script>

<template>
  <div class="landing" :data-theme-kind="theme ? themeKind : undefined" data-testid="landing-page">
    <main>
      <!-- Hero : atmosphère + marque + CTA ; cartes qui débordent sur la section suivante -->
      <section class="landing__hero" data-testid="landing-hero">
        <div v-if="!theme" class="landing__hero-backdrop" aria-hidden="true">
          <div class="landing__hero-media">
            <img class="landing__hero-image" :src="gateImage" alt="" decoding="async" fetchpriority="high" />
          </div>
          <div class="landing__hero-veil" />
        </div>

        <header class="landing__bar">
          <p class="landing__brand">
            <BrandMark size="1.625rem" />
            <span>{{ t('app.name') }}</span>
          </p>
          <nav class="landing__nav landing__nav--desktop" :aria-label="t('nav.menu')">
            <LocaleSwitcher data-testid="landing-locale-switcher" />
            <router-link :to="publicPath('rules', locale)" class="landing__nav-link" data-testid="landing-rules-link">
              {{ t('rules.link') }}
            </router-link>
            <router-link v-if="auth.user" to="/home" class="btn-secondary btn-sm">
              {{ t('landing.resume') }}
            </router-link>
            <template v-else-if="auth.checked">
              <router-link to="/login" class="landing__nav-link">{{ t('auth.login') }}</router-link>
              <router-link to="/register" class="btn-secondary btn-sm landing__nav-register">
                {{ t('auth.register') }}
              </router-link>
            </template>
            <ThemeToggle />
          </nav>
          <div class="landing__nav-mobile">
            <router-link v-if="auth.user" to="/home" class="landing__nav-link">
              {{ t('landing.resume') }}
            </router-link>
            <router-link v-else-if="auth.checked" to="/login" class="landing__nav-link" data-testid="landing-login-mobile">
              {{ t('auth.login') }}
            </router-link>
            <button
              type="button"
              class="landing__menu-btn"
              :aria-label="t('nav.menu')"
              :aria-expanded="menuOpen"
              data-testid="landing-menu-button"
              @click="menuOpen = !menuOpen"
            >
              <AppIcon name="menu" size="1.375rem" :stroke-width="2" />
            </button>
          </div>
        </header>

        <SlidePanel
          v-model="menuOpen"
          side="right"
          tone="ink"
          :aria-label="t('nav.menu')"
          panel-test-id="landing-menu-panel"
        >
          <div class="landing-menu">
            <div class="landing-menu__head">
              <BrandMark size="1.75rem" class="landing-menu__mark" />
              <p class="landing-menu__title">{{ t('nav.menu') }}</p>
              <button
                type="button"
                class="landing-menu__close"
                :aria-label="t('common.dismiss')"
                data-testid="landing-menu-close"
                @click="closeMenu"
              >
                <AppIcon name="close" size="1.25rem" :stroke-width="2" />
              </button>
            </div>
            <nav class="landing-menu__nav" :aria-label="t('nav.menu')">
              <div class="landing-menu__group">
                <p class="landing-menu__label">{{ t('locale.label') }}</p>
                <LocaleSwitcher data-testid="landing-locale-switcher-mobile" />
              </div>
              <div class="landing-menu__group">
                <router-link
                  :to="publicPath('rules', locale)"
                  class="landing-menu__link"
                  data-testid="landing-rules-link-mobile"
                  @click="closeMenu"
                >
                  {{ t('rules.link') }}
                </router-link>
                <router-link v-if="auth.user" to="/home" class="landing-menu__link" @click="closeMenu">
                  {{ t('landing.resume') }}
                </router-link>
                <router-link v-else-if="auth.checked" to="/register" class="landing-menu__link" @click="closeMenu">
                  {{ t('auth.register') }}
                </router-link>
              </div>
              <div class="landing-menu__group landing-menu__theme">
                <p class="landing-menu__label">{{ t('theme.choose') }}</p>
                <ThemeToggle variant="onFill" />
              </div>
            </nav>
          </div>
        </SlidePanel>

        <div class="landing__hero-body">
          <div class="landing__hero-copy">
            <h1 class="t-display landing__title" :class="{ 'anim-rise': !theme }">
              {{ theme?.heading ?? t('landing.title') }}
            </h1>
            <p class="landing__lead" :class="{ 'anim-rise': !theme }" style="--delay: 80ms">{{ theme?.intro ?? t('landing.lead') }}</p>
            <div class="landing__actions" :class="{ 'anim-rise': !theme }" style="--delay: 160ms">
              <router-link v-if="auth.user" to="/home" class="btn-primary btn-lg">
                {{ t('landing.resume') }}
              </router-link>
              <template v-else-if="auth.checked">
                <button
                  type="button"
                  class="btn-primary btn-lg"
                  data-testid="landing-guest"
                  :disabled="auth.loading"
                  @click="playAsGuest"
                >
                  {{ auth.loading ? t('auth.loading') : t('landing.playGuest') }}
                </button>
                <router-link to="/register" class="btn-ghost btn-lg landing__cta-ghost">
                  {{ t('landing.createAccount') }}
                </router-link>
              </template>
              <p v-else class="landing__session-status" role="status" data-testid="landing-session-status">
                {{ t('landing.checkingSession') }}
              </p>
            </div>
            <p v-if="auth.checked && !auth.user" class="landing__hint" :class="{ 'anim-rise': !theme }" style="--delay: 220ms">{{ t('landing.guestHint') }}</p>
            <p v-if="auth.error" class="alert alert--error mt-4">{{ auth.error }}</p>
          </div>

          <div v-if="!theme" class="landing__hero-cards anim-rise" style="--delay: 200ms">
            <LandingCardCarousel :pool-size="9" :autoplay-ms="0" />
          </div>
          <div v-else class="landing__showcase">
            <slot name="showcase" />
          </div>
        </div>
      </section>

      <slot v-if="theme" />
      <template v-else>
        <!-- Collection : image ~40 % à gauche (déborde sur les atouts) + texte plus bas à droite -->
        <section class="landing__bridge">
          <div class="landing__bridge-inner">
            <figure class="landing__bridge-media" aria-hidden="true">
              <img :src="forestImage" alt="" loading="lazy" decoding="async" />
            </figure>
            <header class="landing__bridge-copy">
              <p class="landing__kicker">{{ t('landing.pillars.deck.kicker') }}</p>
              <h2 class="page-title">{{ t('landing.pillars.deck.title') }}</h2>
              <p class="landing__section-lead">{{ t('landing.pillars.deck.lead') }}</p>
            </header>
          </div>
        </section>

        <!-- Atouts : grille sans images plein écran -->
        <section class="landing__features">
          <div class="landing__features-inner">
            <article
              v-for="feature in features"
              :key="feature.key"
              class="landing__feature"
              :data-tone="feature.tone"
            >
              <p class="landing__kicker">{{ t(`landing.pillars.${feature.key}.kicker`) }}</p>
              <h2 class="t-heading">{{ t(`landing.pillars.${feature.key}.title`) }}</h2>
              <p>{{ t(`landing.pillars.${feature.key}.lead`) }}</p>
            </article>
          </div>
        </section>

        <!-- Première session -->
        <section class="landing__session">
          <div class="landing__pitch">
            <p class="landing__pitch-kicker">{{ t('landing.asideTitle') }}</p>
            <p class="landing__pitch-body">{{ t('landing.asideBody') }}</p>
          </div>

          <div class="landing__timeline">
            <div class="section-head">
              <span class="section-head__index">01</span>
              <h2 class="section-head__title">{{ t('landing.timelineTitle') }}</h2>
              <span class="section-head__rule" />
            </div>
            <p class="mt-3 text-ink-muted">{{ t('landing.timelineRealtime') }}</p>
            <ol class="landing__steps">
              <li v-for="(key, index) in timeline" :key="key" class="landing__step">
                <span class="landing__step-index" aria-hidden="true">{{ index + 1 }}</span>
                <p>{{ t(key) }}</p>
              </li>
            </ol>
          </div>
        </section>

      </template>

      <nav class="landing__topics" :aria-label="t('footer.discover')">
        <router-link v-if="theme" :to="publicPath('home', locale)">{{ t('nav.home') }}</router-link>
        <router-link v-for="kind in relatedKinds" :key="kind" :to="publicPath(kind, locale)">
          {{ themeLabels[kind][locale] }}
        </router-link>
        <LocaleSwitcher v-if="theme" class="landing__topic-language" />
      </nav>

      <!-- CTA final -->
      <section class="landing__close">
        <div class="landing__close-inner">
          <h2 class="t-display landing__close-title">{{ t('landing.closeTitle') }}</h2>
          <p class="landing__close-lead">{{ t(auth.checked && !auth.user ? 'landing.closeLead' : 'landing.resumeLead') }}</p>
          <div class="landing__actions">
            <router-link v-if="auth.user" to="/home" class="btn-primary btn-lg">
              {{ t('landing.resume') }}
            </router-link>
            <template v-else-if="auth.checked">
              <button
                type="button"
                class="btn-primary btn-lg"
                :disabled="auth.loading"
                @click="playAsGuest"
              >
                {{ auth.loading ? t('auth.loading') : t('landing.playGuest') }}
              </button>
              <router-link to="/register" class="btn-ghost btn-lg landing__cta-ghost">
                {{ t('landing.createAccount') }}
              </router-link>
            </template>
            <p v-else class="landing__session-status" aria-hidden="true">
              {{ t('landing.checkingSession') }}
            </p>
          </div>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.landing {
  /* Cartes hero → empiètent fort sur Collection ; image Collection → déborde sur Atouts */
  --landing-card-overhang: clamp(5rem, 9vw, 7rem);
  --landing-media-overhang: clamp(4.5rem, 8vw, 6.5rem);
  --landing-slider-w: 45vw;
  min-height: 100vh;
  min-height: 100dvh;
  overflow: visible;
  background: var(--color-bg);
  color: var(--color-ink);
}

.landing__bar {
  position: relative;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding: 1rem var(--space-gutter);
}

.landing__brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 800;
  font-stretch: 80%;
  letter-spacing: -0.01em;
  color: var(--color-gold-fill);
}

.landing__nav {
  display: flex;
  align-items: center;
  gap: 0.35rem 1.1rem;
}

.landing__nav-mobile {
  display: none;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.landing__menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--color-on-fill) 35%, transparent);
  background: color-mix(in srgb, var(--color-on-fill) 10%, transparent);
  color: var(--color-on-fill);
  cursor: pointer;
}

.landing__menu-btn:hover {
  background: color-mix(in srgb, var(--color-on-fill) 16%, transparent);
}

.landing__menu-btn:focus-visible {
  outline: 2px solid var(--color-gold-fill);
  outline-offset: 2px;
}

.landing__nav-link {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-on-fill);
  text-decoration: none;
  transition: color var(--dur-fast) ease;
}

.landing__nav-link:hover {
  color: var(--color-gold-fill);
}

.landing__nav-register {
  border-color: color-mix(in srgb, var(--color-on-fill) 40%, transparent);
  color: var(--color-on-fill);
  background: color-mix(in srgb, var(--color-on-fill) 10%, transparent);
}

.landing-menu {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.landing-menu__head {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 1.35rem 1.25rem 1.2rem;
  border-bottom: 1px solid color-mix(in srgb, var(--color-on-fill) 16%, transparent);
}

.landing-menu__mark {
  flex: none;
  color: var(--color-gold-fill);
}

.landing-menu__title {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 800;
  font-stretch: 80%;
  line-height: 1.1;
  color: var(--color-on-fill);
}

.landing-menu__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  flex: none;
  margin-left: auto;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--color-on-fill) 28%, transparent);
  background: transparent;
  color: var(--color-on-fill);
  cursor: pointer;
  transition: background-color var(--dur-fast) ease;
}

.landing-menu__close:hover {
  background: color-mix(in srgb, var(--color-on-fill) 12%, transparent);
}

.landing-menu__close:focus-visible,
.landing-menu__link:focus-visible {
  outline: 2px solid var(--color-gold-fill);
  outline-offset: 2px;
}

.landing-menu__nav {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  flex: 1 1 auto;
  padding: 1.65rem 1.25rem 2rem;
}

.landing-menu__group {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.landing-menu__link {
  display: block;
  padding: 1.05rem 0.85rem;
  border-radius: var(--radius-sm);
  color: var(--color-on-fill);
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.25;
  text-decoration: none;
  transition:
    background-color var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.landing-menu__link:hover {
  background: color-mix(in srgb, var(--color-on-fill) 10%, transparent);
  color: var(--color-gold-fill);
}

.landing-menu__theme {
  gap: 0.75rem;
  padding-top: 0.35rem;
  border-top: 1px solid color-mix(in srgb, var(--color-on-fill) 16%, transparent);
  margin-top: 0.15rem;
}

.landing-menu__label {
  margin: 0;
  padding: 0 0.15rem;
  font-size: var(--type-kicker, 0.75rem);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--color-on-fill) 62%, transparent);
}

/* ——— Hero ——— */

.landing__hero {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: min(72dvh, 40rem);
  margin-bottom: calc(var(--landing-card-overhang) * -1);
  overflow: visible;
  color: var(--color-on-fill);
  /* Fond déjà teinté section 2 pour que le dégradé atterrisse sans coupure */
  background: var(--color-bg-soft);
}

.landing__hero-backdrop {
  position: absolute;
  inset: 0;
  bottom: calc(var(--landing-card-overhang) * -0.35);
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.landing__hero-media {
  position: absolute;
  inset: 0;
}

.landing__hero-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 38% 42%;
  opacity: 0.5;
  filter: var(--image-filter) saturate(0.92);
  transform: scale(1.03);
  animation: landing-ken 18s var(--ease-out-quint) both;
  /* L’illustration s’efface progressivement vers la section 2 */
  -webkit-mask-image: linear-gradient(
    180deg,
    #000 0%,
    #000 36%,
    rgba(0, 0, 0, 0.65) 58%,
    rgba(0, 0, 0, 0.2) 78%,
    transparent 100%
  );
  mask-image: linear-gradient(
    180deg,
    #000 0%,
    #000 36%,
    rgba(0, 0, 0, 0.65) 58%,
    rgba(0, 0, 0, 0.2) 78%,
    transparent 100%
  );
}

.landing__hero-veil {
  position: absolute;
  inset: 0;
  background:
    /* Lisibilité à gauche (s’atténue aussi vers le bas) */
    linear-gradient(
      180deg,
      transparent 0%,
      transparent 55%,
      var(--color-bg-soft) 100%
    ),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--color-indigo-deep) 78%, transparent) 0%,
      color-mix(in srgb, var(--color-indigo-deep) 28%, transparent) 48%,
      transparent 78%
    ),
    /* Haut indigo → bas = couleur section 2 */
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-indigo-deep) 72%, transparent) 0%,
      color-mix(in srgb, var(--color-indigo-deep) 28%, transparent) 32%,
      color-mix(in srgb, var(--color-bg-soft) 35%, transparent) 55%,
      color-mix(in srgb, var(--color-bg-soft) 82%, transparent) 78%,
      var(--color-bg-soft) 100%
    );
}

.landing__hero-body {
  position: relative;
  z-index: 2;
  display: grid;
  gap: 1.75rem;
  align-items: end;
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding: clamp(1.5rem, 4vw, 2.75rem) var(--space-gutter) 0;
}

.landing__hero-copy {
  align-self: center;
  width: min(36rem, 100%);
  padding-bottom: clamp(2rem, 5vw, 3.5rem);
}

.landing__title {
  margin: 0;
  max-width: 14ch;
  font-size: clamp(2rem, 1.35rem + 2.4vw, 3.15rem);
  color: var(--color-on-fill);
  text-wrap: balance;
}

.landing__lead {
  max-width: 34rem;
  margin-top: 0.9rem;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: color-mix(in srgb, var(--color-on-fill) 82%, transparent);
}

.landing__actions {
  display: flex;
  flex-flow: row wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 1.5rem;
}

.landing__session-status {
  display: grid;
  min-height: 3rem;
  align-items: center;
}

.landing__cta-ghost {
  color: var(--color-on-fill);
  border-color: color-mix(in srgb, var(--color-on-fill) 35%, transparent);
}

.landing__cta-ghost:hover {
  background: color-mix(in srgb, var(--color-on-fill) 12%, transparent);
}

.landing__hint {
  max-width: 32rem;
  margin-top: 1rem;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: color-mix(in srgb, var(--color-on-fill) 68%, transparent);
}

.landing__hero-cards {
  position: relative;
  z-index: 4;
  width: 100%;
  padding-bottom: 0;
}

/* ——— Bridge collection (image ↔ hero) ——— */

.landing__kicker {
  margin: 0;
  font-size: var(--type-kicker);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-ink-faint);
}

.landing__section-lead {
  max-width: 36rem;
  margin-top: 0.85rem;
  font-size: 1.05rem;
  line-height: 1.55;
  color: var(--color-ink-muted);
}

.landing__bridge {
  position: relative;
  z-index: 1;
  /* Même fond que la fin du dégradé hero — enchaînement continu */
  background: var(--color-bg-soft);
  /* Place pour les cartes qui descendent + image qui descend vers Atouts */
  padding-top: calc(var(--landing-card-overhang) + 1.25rem);
  padding-bottom: calc(clamp(2rem, 5vw, 3.25rem) + var(--landing-media-overhang));
  margin-bottom: calc(var(--landing-media-overhang) * -1);
}

.landing__bridge-inner {
  display: grid;
  gap: 1.75rem;
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding-inline: var(--space-gutter);
  align-items: start;
}

.landing__bridge-media {
  position: relative;
  z-index: 3;
  width: min(100%, 22rem);
  /* Sous les cartes, puis déborde vers le bas sur Atouts — pas vers le hero */
  margin: clamp(1rem, 3vw, 2rem) 0 calc(var(--landing-media-overhang) * -1);
  overflow: hidden;
  border: 1px solid var(--color-line);
  background: var(--color-bg-card);
  box-shadow: 0 18px 40px color-mix(in srgb, var(--color-ink) 14%, transparent);
  justify-self: start;
}

.landing__bridge-media img {
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  object-position: 50% 40%;
  filter: var(--image-filter);
}

.landing__bridge-copy {
  /* Bien sous les cartes hero — évite de coller aux CardDisplay */
  padding-top: clamp(4.5rem, 9vw, 7.5rem);
  padding-bottom: 0.5rem;
}

.landing__bridge-copy .page-title {
  font-size: clamp(2.15rem, 1.45rem + 2.6vw, 3.35rem);
  line-height: 1.08;
  letter-spacing: -0.02em;
}

.landing__bridge-copy .landing__section-lead {
  max-width: 34rem;
  margin-top: 1rem;
  font-size: clamp(1.08rem, 1rem + 0.35vw, 1.22rem);
  line-height: 1.55;
}

/* ——— Features / session / close ——— */

.landing__features {
  position: relative;
  z-index: 0;
  background: var(--color-bg);
  border-block: 1px solid var(--color-line);
}

.landing__features-inner {
  display: grid;
  gap: 1.25rem;
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding: calc(clamp(2.25rem, 5vw, 3.75rem) + var(--landing-media-overhang)) var(--space-gutter)
    clamp(2.25rem, 5vw, 3.75rem);
}

.landing__feature {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 1.35rem 1.25rem 1.45rem;
  border-top: 4px solid var(--tone-fill);
  background: var(--color-bg-soft);
}

.landing__feature p:last-child {
  margin: 0;
  max-width: 34rem;
  line-height: 1.55;
  color: var(--color-ink-muted);
}

.landing__session {
  display: grid;
  gap: 2.5rem;
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding: clamp(2.5rem, 6vw, 4.5rem) var(--space-gutter);
}

.landing__pitch {
  position: relative;
  padding: clamp(1.5rem, 5vw, 2.75rem);
  background: var(--color-indigo-deep);
  color: var(--color-on-fill);
}

.landing__pitch-kicker {
  font-size: var(--type-kicker);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-gold-fill);
}

.landing__pitch-body {
  margin-top: 1rem;
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 1.05rem + 1.4vw, 2rem);
  font-weight: 700;
  font-stretch: 88%;
  line-height: 1.15;
  letter-spacing: -0.015em;
  text-wrap: balance;
}

.landing__steps {
  margin-top: 1.5rem;
  list-style: none;
  padding: 0;
}

.landing__step {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr);
  gap: 1rem;
  align-items: baseline;
  padding-block: 0.9rem;
  border-top: 1px solid var(--color-line);
  line-height: 1.55;
}

.landing__step-index {
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 800;
  font-stretch: 76%;
  line-height: 0.9;
  color: var(--color-vermilion);
}

.landing__close {
  background: var(--color-indigo-deep);
  color: var(--color-on-fill);
}

.landing__close-inner {
  width: 100%;
  max-width: 46rem;
  margin-inline: auto;
  padding: clamp(2.75rem, 7vw, 4.5rem) var(--space-gutter);
  text-align: center;
}

.landing__close-title {
  max-width: 14ch;
  margin-inline: auto;
  font-size: clamp(1.85rem, 1.25rem + 2vw, 2.75rem);
  color: var(--color-on-fill);
  text-wrap: balance;
}

.landing__close-lead {
  max-width: 34rem;
  margin: 1rem auto 0;
  line-height: 1.55;
  color: color-mix(in srgb, var(--color-on-fill) 78%, transparent);
}

.landing__close .landing__actions {
  justify-content: center;
}

@keyframes landing-ken {
  from {
    transform: scale(1.06);
  }
  to {
    transform: scale(1.02);
  }
}

@media (max-width: 767px) {
  .landing {
    --landing-card-overhang: clamp(3.5rem, 14vw, 5rem);
    --landing-media-overhang: clamp(2rem, 9vw, 3rem);
    overflow-x: clip;
  }

  .landing__bar {
    flex-wrap: nowrap;
    min-width: 0;
    max-width: 100%;
  }

  .landing__nav--desktop {
    display: none;
  }

  .landing__nav-mobile {
    display: flex;
  }

  .landing__actions {
    flex-direction: column;
    align-items: stretch;
  }

  .landing__actions .btn-lg,
  .landing__actions .landing__cta-ghost {
    width: 100%;
    max-width: 100%;
    justify-content: center;
    text-align: center;
    white-space: normal;
  }

  .landing__hero {
    overflow-x: clip;
  }

  .landing__hero-body {
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    justify-self: stretch;
    grid-template-columns: minmax(0, 1fr);
    /* Slider collé au bord droit ; copy garde une gouttière via son padding */
    padding-inline: var(--space-gutter) 0;
    overflow-x: clip;
  }

  .landing__hero-copy {
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    padding-inline-end: var(--space-gutter);
  }

  .landing__hero-cards {
    /* Écran − gouttière gauche déjà posée sur le body ; le carousel
       réserve ensuite la place des contrôles. */
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .landing__bridge-inner {
    padding-inline: 0;
    gap: 1.5rem;
  }

  .landing__bridge-media {
    width: 100%;
    max-width: none;
    margin-inline: 0;
    border-inline: 0;
    border-radius: 0;
    justify-self: stretch;
  }

  .landing__bridge-media img {
    aspect-ratio: 16 / 10;
  }

  .landing__bridge-copy {
    width: 90%;
    margin-inline: auto;
    padding-top: clamp(2.75rem, 8vw, 4rem);
  }
}

@media (min-width: 768px) {
  .landing__hero-body {
    /* Slider = 45vw collé au bord droit du viewport */
    max-width: none;
    width: 100%;
    padding-inline: 0;
    grid-template-columns: minmax(0, 1fr) var(--landing-slider-w);
    gap: 1.25rem;
    align-items: end;
  }

  .landing__hero-copy {
    align-self: center;
    justify-self: end;
    width: min(36rem, 100%);
    padding-inline-start: var(--space-gutter);
    padding-bottom: clamp(2.5rem, 6vw, 4rem);
  }

  .landing__hero-cards {
    width: var(--landing-slider-w);
    max-width: none;
    justify-self: stretch;
    margin: 0;
  }

  .landing__bridge-inner {
    /* ~40 % image / ~60 % texte */
    grid-template-columns: minmax(0, 0.4fr) minmax(0, 0.6fr);
    gap: 2.75rem;
    align-items: start;
  }

  .landing__bridge-media {
    width: 100%;
  }

  .landing__bridge-copy {
    padding-top: clamp(5.5rem, 10vw, 8.5rem);
  }

  .landing__features-inner {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.5rem;
  }

  .landing__session {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
    gap: 4rem;
    align-items: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing__hero-image {
    animation: none !important;
    transform: none !important;
  }
}

.landing[data-theme-kind] {
  --landing-card-overhang: 0rem;
  --theme-accent: #efbf71;
  --theme-surface: #241f1d;
}

.landing[data-theme-kind='rpg'] {
  --theme-accent: #abd0a3;
  --theme-surface: #1d2826;
}

.landing[data-theme-kind='roguelite'] {
  --theme-accent: #f0cd8d;
  --theme-surface: #29251c;
}

.landing[data-theme-kind='multiplayer'] {
  --theme-accent: #edab9b;
  --theme-surface: #2a2027;
}

.landing[data-theme-kind] .landing__hero {
  min-height: 0;
  margin-bottom: 0;
  background:
    radial-gradient(ellipse at 82% 25%, color-mix(in srgb, var(--theme-accent) 13%, transparent), transparent 60%),
    linear-gradient(180deg, color-mix(in srgb, var(--theme-surface) 22%, var(--color-bg)), var(--color-bg));
  color: var(--color-ink);
}

.landing[data-theme-kind] .landing__bar {
  --color-on-fill: var(--color-ink);
  padding-bottom: 0.75rem;
}

.landing[data-theme-kind] .landing__brand {
  color: var(--color-gold);
}

.landing__topic-language {
  display: none;
}

@media (max-width: 767px) {
  .landing__topic-language {
    display: inline-flex;
  }
}

.landing[data-theme-kind] .landing__hero-body {
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.5rem, 5vw, 4.5rem);
  max-width: 76rem;
  padding: clamp(1.5rem, 4.5vw, 4rem) var(--space-gutter) clamp(1.2rem, 3vw, 2.75rem);
  overflow: visible;
}

.landing[data-theme-kind] .landing__hero-copy {
  width: 100%;
  padding: 0;
  min-width: 0;
}

.landing[data-theme-kind] .landing__title {
  max-width: 15ch;
  font-size: clamp(2.45rem, 5vw, 4.55rem);
  color: inherit;
  overflow-wrap: break-word;
}

.landing[data-theme-kind] .landing__lead,
.landing[data-theme-kind] .landing__hint {
  color: var(--color-ink-muted);
}

.landing[data-theme-kind] .landing__cta-ghost {
  color: var(--color-ink);
  border-color: var(--color-line);
}

.landing[data-theme-kind] .landing__cta-ghost:hover {
  border-color: currentColor;
  background: var(--color-bg-soft);
}

.landing__showcase {
  min-width: 0;
}

@media (min-width: 48rem) {
  .landing[data-theme-kind] .landing__hero-body {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  }

  .landing[data-theme-kind='rpg'] .landing__hero-body {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr);
  }

  .landing[data-theme-kind='roguelite'] .landing__hero-body {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.65rem;
  }

  .landing[data-theme-kind='roguelite'] .landing__hero-copy {
    justify-self: center;
    max-width: 48rem;
    text-align: center;
  }

  .landing[data-theme-kind='roguelite'] .landing__title,
  .landing[data-theme-kind='roguelite'] .landing__lead {
    max-width: none;
  }

  .landing[data-theme-kind='roguelite'] .landing__actions {
    justify-content: center;
  }

  .landing[data-theme-kind='multiplayer'] .landing__hero-body {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  }

  .landing[data-theme-kind='multiplayer'] .landing__showcase {
    grid-area: 1 / 1;
  }
}

.landing__topics {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem 1.5rem;
  padding: 1.5rem var(--space-gutter);
}

.landing__topics a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
</style>
