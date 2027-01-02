import { createMemoryHistory, createRouter } from 'vue-router';
import { authStore } from '../stores/authStore';

const routes = [
  { path: '/', component: () => import('../pages/index.vue'), name: 'index' },

  // Auth
  { path: '/auth/login', component: () => import('../pages/auth/login.vue'), name: 'login' },
  { path: '/auth/register', component: () => import('../pages/auth/registration.vue'), name: 'registration' },

  // Onboarding
  { path: '/onboarding', component: () => import('../pages/index.vue'), name: 'onboarding' },

  // Dashboard (layout persistant : la sidebar reste montée entre les onglets)
  {
    path: '/dashboard',
    component: () => import('../pages/dashboard/DashboardLayout.vue'),
    children: [
      { path: '', component: () => import('../pages/dashboard/index.vue'), name: 'dashboard' },
      { path: 'accounts', component: () => import('../pages/dashboard/AccountanPlan.vue'), name: 'account' },

      // Ajoute tes prochains onglets ici (sans "/" au début du path) :
      // { path: 'scan', component: () => import('../pages/dashboard/scan.vue'), name: 'scan' },
      // { path: 'journals', component: () => import('../pages/dashboard/journals.vue'), name: 'journals' },
      // { path: 'treasury', component: () => import('../pages/dashboard/treasury.vue'), name: 'treasury' },
      // { path: 'partners', component: () => import('../pages/dashboard/partners.vue'), name: 'partners' },
      // { path: 'reports', component: () => import('../pages/dashboard/reports.vue'), name: 'reports' },
      // { path: 'tax', component: () => import('../pages/dashboard/tax.vue'), name: 'tax' },
      // { path: 'archives', component: () => import('../pages/dashboard/archives.vue'), name: 'archives' },
      // { path: 'support', component: () => import('../pages/dashboard/support.vue'), name: 'support' },
      // { path: 'settings', component: () => import('../pages/dashboard/settings.vue'), name: 'settings' },
    ],
  },
];

export const router = createRouter({
  history: createMemoryHistory(),
  routes,
});

const publicRoutes = ['login', 'registration'];

router.beforeEach(async (to) => {
  const auth = authStore();

  if (!auth.isInitialized) {
    await auth.initAuth();
  }

  const isPublic = publicRoutes.includes(String(to.name));

  // 1. Non connecté -> login (en laissant passer login et register)
  if (!auth.isAuthenticated && !isPublic) {
    return { name: 'login' };
  }

  // 2. Connecté mais tout nouveau (onboarding non fait) -> direction /onboarding
  if (auth.isAuthenticated && auth.needsOnboarding && to.name !== 'onboarding') {
    return { name: 'onboarding' };
  }

  // 3. Connecté et onboarding déjà fait -> direction /dashboard
  if (
    auth.isAuthenticated &&
    !auth.needsOnboarding &&
    (to.name === 'index' || to.name === 'onboarding' || isPublic)
  ) {
    return { name: 'dashboard' };
  }
});