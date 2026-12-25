import { createMemoryHistory, createRouter } from 'vue-router'

const routes = [
  { path: '/', component: () => import('../pages/index.vue'), name: 'index' },

  // Auth
  
  {path:'/auth/login', component: () => import('../pages/auth/login.vue'), name:'login'}
]

export const router = createRouter({
  history: createMemoryHistory(),
  routes,
})