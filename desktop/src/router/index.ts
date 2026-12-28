import { createMemoryHistory, createRouter } from 'vue-router';
import { authStore } from '../stores/authStore';

const routes = [
  { path: '/', component: () => import('../pages/index.vue'), name: 'index' },

  // Auth
  { path: '/auth/login', component: () => import('../pages/auth/login.vue'), name: 'login' },
  { path: '/auth/register', component: () => import('../pages/auth/registration.vue'), name: 'registration' },

  // Dashboard
  { path: '/dashboard', component: () => import('../pages/dashboard/index.vue'), name: 'dashboard' },
];

export const router = createRouter({
  history: createMemoryHistory(),
  routes,
});

const publicRoutes = ['login', 'registration'];

router.beforeEach(async (to) => {
  const auth = authStore();

  // Charge access_token / refresh_token / user depuis store.json une seule fois au démarrage
  if (!auth.isInitialized) {
    await auth.initAuth();
  }

  const isPublic = publicRoutes.includes(String(to.name));

  // Non connecté -> redirection vers login (en laissant passer login & register)
  if (!auth.isAuthenticated && !isPublic) {
    return { name: 'login' };
  }

  // Déjà connecté -> si on arrive sur '/', '/auth/login' ou '/auth/register', direction le dashboard
  if (auth.isAuthenticated && (to.name === 'index' || isPublic)) {
    return { name: 'dashboard' };
  }
});