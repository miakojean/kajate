import { createMemoryHistory, createRouter } from 'vue-router'

const routes = [
  { path: '/', component: () => import('../pages/index.vue'), name: 'index' },

  // Auth
  
  {path:'/auth/login', component: () => import('../pages/auth/login.vue'), name:'login'},
  {path: '/auth/register', component:()=> import('../pages/auth/registration.vue'), name:'registration'},

  // Dashboard
  {path:  '/dashboard', component:()=> import('../pages/dashboard/index.vue')}
]

export const router = createRouter({
  history: createMemoryHistory(),
  routes,
})