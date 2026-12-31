import { createMemoryHistory, createRouter } from 'vue-router';
import { authStore } from '../stores/authStore';

const routes = [
  { path: '/', component: () => import('../pages/index.vue'), name: 'index' },

  // Auth
  { path: '/auth/login', component: () => import('../pages/auth/login.vue'), name: 'login' },
  { path: '/auth/register', component: () => import('../pages/auth/registration.vue'), name: 'registration' },

  // Onboarding
  { path: '/onboarding', component: () => import('../pages/index.vue'), name: 'onboarding' },

  // Dashboard
  { path: '/dashboard', component: () => import('../pages/dashboard/index.vue'), name: 'dashboard' },
  { path: '/dashboard/accounts', component:() => import('../pages/dashboard/AccountanPlan.vue'), name: 'account' }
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