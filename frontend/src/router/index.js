import { createRouter, createWebHistory } from 'vue-router';
import { publicPath, themeKinds } from '../publicPages.js';
import { publicRoutes } from './publicRoutes.js';
import { readStoredLocale } from '../utils/localeStorage.js';
import { useAuthStore } from '../stores/auth';

const AppLayout = () => import('../layouts/AppLayout.vue');
const LoginView = () => import('../views/LoginView.vue');
const LegalView = () => import('../views/LegalView.vue');
const HubView = () => import('../views/HubView.vue');
const Profile = () => import('../views/Profile.vue');
const CharacterCreation = () => import('../views/CharacterCreation.vue');
const CollectionView = () => import('../views/CollectionView.vue');
const DeckBuilderView = () => import('../views/DeckBuilderView.vue');
const TalentTreeView = () => import('../views/TalentTreeView.vue');
const MissionsCombatView = () => import('../views/MissionsCombatView.vue');
const MissionRunView = () => import('../views/MissionRunView.vue');
const CombatView = () => import('../views/CombatView.vue');
const CoopView = () => import('../views/CoopView.vue');
const CoopMissionRunView = () => import('../views/CoopMissionRunView.vue');
const ShopView = () => import('../views/ShopView.vue');
const InventoryView = () => import('../views/InventoryView.vue');
const BattlePassView = () => import('../views/BattlePassView.vue');
const JournalView = () => import('../views/JournalView.vue');
const LeaderboardView = () => import('../views/LeaderboardView.vue');
const AdminView = () => import('../views/AdminView.vue');
const BugReportView = () => import('../views/BugReportView.vue');

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (
      themeKinds.includes(to.meta.publicPage?.kind) ||
      (to.meta.publicPage?.kind === 'home' && themeKinds.includes(from.meta.publicPage?.kind))
    ) {
      return { top: 0 };
    }
    if (to.meta.combatLayout) return { top: 0 };
    return false;
  },
  routes: [
    ...publicRoutes,
    { path: '/', name: 'home', redirect: '/fr/' },
    {
      path: '/rules',
      name: 'rules',
      redirect: () => publicPath('rules', readStoredLocale()),
    },
    { path: '/legal', name: 'legal', component: LegalView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: LoginView },
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: 'home',
          name: 'hub',
          component: HubView,
        },

        {
          path: 'character-creation',
          name: 'character-creation',
          component: CharacterCreation,
        },
        {
          path: 'profil',
          name: 'profile',
          component: Profile,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'collection',
          name: 'collection',
          component: CollectionView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'decks',
          name: 'decks',
          component: DeckBuilderView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'talents',
          name: 'talents',
          component: TalentTreeView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'missions',
          name: 'missions',
          component: MissionsCombatView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'missions/run/:id',
          name: 'mission-run',
          component: MissionRunView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'combat/:id',
          name: 'combat',
          component: CombatView,
          meta: {
            requiresCharacter: true,
            combatLayout: true,
          },
        },
        {
          path: 'coop',
          name: 'coop',
          component: CoopView,
          meta: { requiresCharacter: true },
        },
        {
          path: 'coop/run/:id',
          name: 'coop-run',
          component: CoopMissionRunView,
          meta: { requiresCharacter: true },
        },
        {
          path: 'deck-duels',
          name: 'deck-duels',
          component: () => import('../views/DeckDuelsView.vue'),
          meta: { requiresCharacter: true },
        },
        // Ancienne arène temps réel → duels de decks (PvP async, deck figé côté serveur).
        { path: 'pvp', redirect: { name: 'deck-duels' } },
        { path: 'pvp/duel/:id', redirect: { name: 'deck-duels' } },
        {
          path: 'village',
          name: 'village',
          component: () => import('../views/CommunityView.vue'),
          meta: { requiresCharacter: true },
        },
        { path: 'community', redirect: { name: 'village' } },
        {
          path: 'shop',
          name: 'shop',
          component: ShopView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'inventaire',
          name: 'inventory',
          component: InventoryView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'battle-pass',
          name: 'battle-pass',
          component: BattlePassView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'journal',
          name: 'journal',
          component: JournalView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'classement',
          name: 'leaderboard',
          component: LeaderboardView,
          meta: {
            requiresCharacter: true,
          },
        },
        {
          path: 'admin',
          name: 'admin',
          component: AdminView,
          meta: { requiresAdmin: true },
        },
        {
          path: 'bug-report',
          name: 'bug-report',
          component: BugReportView,
        },
      ],
    },
  ],
});

const ACCOUNT_PATHS = new Set(['/login', '/register', '/legal']);
let sessionRequest;
export function checkSession(auth) {
  if (auth.checked) return Promise.resolve();
  if (!sessionRequest) sessionRequest = auth.fetchMe().finally(() => { sessionRequest = null; });
  return sessionRequest;
}

router.beforeEach(async to => {
  const auth = useAuthStore();

  if (to.meta.publicPage) return true;

  if (ACCOUNT_PATHS.has(to.path)) {
    await checkSession(auth);
    if (auth.user && (to.path === '/login' || to.path === '/register')) {
      return { path: '/home' };
    }
    return true;
  }

  await checkSession(auth);
  if (!auth.user) return { path: publicPath('home', readStoredLocale()) };
  if (to.meta.requiresAdmin && !auth.user.isAdmin) return { path: '/home' };

  // Sans personnage : uniquement le wizard de création (et l'admin).
  const allowWithoutCharacter = new Set(['character-creation', 'admin', 'bug-report']);
  if (!allowWithoutCharacter.has(to.name)) {
    const { usePlayerStore } = await import('../stores/player');
    const player = usePlayerStore();
    // Revalider si pas encore chargé, ou si l'absence est mémorisée (perso créé dans un
    // autre onglet / après un wizard) — sinon le garde bloque à tort la nav SPA.
    if (!player.checked || player.hasConfirmedCharacterAbsence) {
      await player.fetchPlayer();
    }
    if (player.hasConfirmedCharacterAbsence) {
      return { name: 'character-creation', replace: true };
    }
  }

  return true;
});

export default router;
