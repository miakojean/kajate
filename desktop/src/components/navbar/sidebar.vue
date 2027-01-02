<template>
  <aside
    class="sidebar"
    :class="{ collapsed: isCollapsed, 'enable-transition': isHydrated }"
  >
    <!-- LOGO + BOUTON RÉDUIRE -->
    <div class="logo hidden-mobile">
      <div
        v-show="!isCollapsed"
        class="logo-brand"
        @click="router.push('/dashboard')"
        title="Kajate"
      >
        <span class="logo-text">Kajate</span>
      </div>

      <button
        type="button"
        class="collapse-btn"
        :title="isCollapsed ? 'Agrandir le menu' : 'Réduire le menu'"
        :aria-label="isCollapsed ? 'Agrandir le menu' : 'Réduire le menu'"
        :aria-expanded="!isCollapsed"
        @click="toggleSidebar"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6" v-if="!isCollapsed">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
        </svg>

        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6" v-else>
          <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 16.875h3.375m0 0h3.375m-3.375 0V13.5m0 3.375v3.375M6 10.5h2.25a2.25 2.25 0 0 0 2.25-2.25V6a2.25 2.25 0 0 0-2.25-2.25H6A2.25 2.25 0 0 0 3.75 6v2.25A2.25 2.25 0 0 0 6 10.5Zm0 9.75h2.25A2.25 2.25 0 0 0 10.5 18v-2.25a2.25 2.25 0 0 0-2.25-2.25H6a2.25 2.25 0 0 0-2.25 2.25V18A2.25 2.25 0 0 0 6 20.25Zm9.75-9.75H18a2.25 2.25 0 0 0 2.25-2.25V6A2.25 2.25 0 0 0 18 3.75h-2.25A2.25 2.25 0 0 0 13.5 6v2.25a2.25 2.25 0 0 0 2.25 2.25Z" />
        </svg>

      </button>
    </div>

    <!-- NAVIGATION -->
    <nav class="nav-menu">
      <button
        class="nav-item"
        data-tour="nav-dashboard"
        title="Dashboard"
        :class="{ active: route.path === '/dashboard' || route.path === '/dashboard/' }"
        @click="router.push('/dashboard')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
        <span class="nav-label">Dashboard</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-scan"
        title="Pièces & Scan"
        :class="{ active: route.path.includes('/dashboard/scan') }"
        @click="router.push('/dashboard/scan')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
        </svg>
        <span class="nav-label">Pièces & Scan</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-journals"
        title="Journaux"
        :class="{ active: route.path.includes('/dashboard/journals') }"
        @click="router.push('/dashboard/journals')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
        </svg>
        <span class="nav-label">Journaux</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-treasury"
        title="Trésorerie"
        :class="{ active: route.path.includes('/dashboard/treasury') }"
        @click="router.push('/dashboard/treasury')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
        <span class="nav-label">Trésorerie</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-partners"
        title="Tiers"
        :class="{ active: route.path.includes('/dashboard/partners') }"
        @click="router.push('/dashboard/partners')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
        </svg>
        <span class="nav-label">Tiers</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-accounts"
        title="Plan comptable"
        :class="{ active: route.path.includes('/dashboard/accounts') }"
        @click="router.push('/dashboard/accounts')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
        </svg>
        <span class="nav-label">Plan comptable</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-reports"
        title="États & Rapports"
        :class="{ active: route.path.includes('/dashboard/reports') }"
        @click="router.push('/dashboard/reports')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
        </svg>
        <span class="nav-label">États & Rapports</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-tax"
        title="Fiscalité (TVA)"
        :class="{ active: route.path.includes('/dashboard/tax') }"
        @click="router.push('/dashboard/tax')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
        <span class="nav-label">Fiscalité (TVA)</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-archives"
        title="Archives"
        :class="{ active: route.path.toLowerCase().includes('/dashboard/archives') }"
        @click="router.push('/dashboard/archives')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 3.75H6.912a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H15M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859M12 3v8.25m0 0-3-3m3 3 3-3" />
        </svg>
        <span class="nav-label">Archives</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-support"
        title="Support client"
        :class="{ active: route.path.includes('/dashboard/support') }"
        @click="router.push('/dashboard/support')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z" />
        </svg>
        <span class="nav-label">Support</span>
      </button>

      <button
        class="nav-item"
        data-tour="nav-settings"
        title="Paramètres"
        :class="{ active: route.path.includes('/dashboard/settings') }"
        @click="router.push('/dashboard/settings')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894Z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
        <span class="nav-label">Paramètres</span>
      </button>
    </nav>

    <div class="logout">
      <button class="nav-item" title="Déconnexion" @click="goToAuth">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
        </svg>
        <span class="nav-label">Déconnexion</span>
      </button>
    </div>
  </aside>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { load, type Store } from '@tauri-apps/plugin-store';
import { authStore } from '../../stores/authStore';

const SIDEBAR_COLLAPSED_KEY = 'sidebar_collapsed';

let tauriStoreInstance: Store | null = null;

async function getStore(): Promise<Store> {
  if (!tauriStoreInstance) {
    tauriStoreInstance = await load('store.json', { autoSave: false });
  }
  return tauriStoreInstance;
}

export default {
  name: 'Sidebar',
  setup() {
    const router = useRouter();
    const route = useRoute();
    const auth = authStore();

    const isCollapsed = ref(false);
    const isHydrated = ref(false);

    async function loadSidebarState() {
      try {
        const store = await getStore();
        const saved = await store.get<boolean>(SIDEBAR_COLLAPSED_KEY);
        if (typeof saved === 'boolean') {
          isCollapsed.value = saved;
        }
      } catch (err) {
        console.warn('Impossible de lire sidebar_collapsed depuis store.json :', err);
      } finally {
        requestAnimationFrame(() => {
          isHydrated.value = true;
        });
      }
    }

    async function toggleSidebar() {
      isCollapsed.value = !isCollapsed.value;

      try {
        const store = await getStore();
        await store.set(SIDEBAR_COLLAPSED_KEY, isCollapsed.value);
        await store.save();
      } catch (err) {
        console.warn('Impossible de sauvegarder sidebar_collapsed dans store.json :', err);
      }
    }

    async function goToAuth() {
      await auth.logout();
      router.push('/auth/login');
    }

    onMounted(() => {
      void loadSidebarState();
    });

    return {
      router,
      route,
      isCollapsed,
      isHydrated,
      toggleSidebar,
      goToAuth,
    };
  },
};
</script>

<style scoped>
.sidebar {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  height: calc(65px + env(safe-area-inset-bottom));
  background-color: var(--modal-background-second-color);
  color: var(--font-color-primary);
  border-top: 1px solid var(--sb-border);
  display: flex;
  justify-content: space-around;
  align-items: center;
  z-index: 100;
  box-shadow: 0 -4px 20px rgba(15, 23, 42, 0.1);
}

.nav-menu {
  display: flex;
  width: 100%;
  justify-content: flex-start;
  align-items: center;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  gap: 0.2rem;
  scrollbar-width: none;
}
.nav-menu::-webkit-scrollbar {
  display: none;
}

.nav-item {
  background: none;
  border: none;
  color: var(--primary-color--font-color-primary);
  cursor: pointer;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  width: 100px;
  min-height: 50px;
  font-size: 0.5rem;
  font-weight: 500;
  transition: all 0.2s ease;
  text-decoration: none;
}
.icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  margin-bottom: 0.2rem;
  transition: transform 0.2s ease;
  color: var(--primary-color--font-color-primary);
}
.nav-item.active {
  color: var(--sb-accent);
}
.nav-item.active .icon {
  transform: translateY(-2px);
}
.nav-item:hover:not(.active) {
  color: var(--sb-text-active);
}

.hidden-mobile {
  display: none;
}
.logout span,
.logout .nav-item {
  color: #ef4444;
}

/* --- DESKTOP --- */
@media (min-width: 1024px) {
  .hidden-mobile {
    display: flex;
  }

  .sidebar {
    position: relative;
    bottom: auto;
    left: auto;
    width: 240px;
    flex-shrink: 0;
    height: 100%;
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch;
    padding: 1rem;
    border-top: none;
    border-right: 1px solid var(--sb-border);
    box-shadow: none;
    gap: 0.5rem;
  }

  .sidebar.enable-transition {
    transition: width 0.22s ease, padding 0.22s ease;
  }

  .logo {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.5rem;
    min-height: 36px;
    gap: 0.5rem;
  }

  .logo-brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
    min-width: 0;
  }

  .logo-text {
    font-weight: 700;
    font-size: 1.25rem;
    color: var(--primary-color--font-color-primary);
    letter-spacing: -0.02em;
    margin: 0;
    white-space: nowrap;
  }

  .collapse-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--primary-color--font-color-primary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }

  .collapse-btn:hover {
    background-color: var(--active-color);
    border-color: rgba(255, 255, 255, 0.08);
    color: #ffffff;
  }

  .collapse-icon {
    width: 17px;
    height: 17px;
    transition: transform 0.22s ease;
  }

  .collapse-icon.rotated {
    transform: rotate(180deg);
  }

  .nav-menu {
    flex-direction: column;
    width: 100%;
    gap: 0.5rem;
    color: var(--primary-color--font-color-primary);
    overflow-y: auto;
    overflow-x: hidden;
  }

  .nav-item {
    width: 100%;
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    gap: 1rem;
    padding: 0.5rem;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--primary-color--font-color-primary);
  }
  .icon {
    margin-bottom: 0;
  }
  .nav-item:hover {
    background-color: var(--baltic-blue);
    color: #ffffff;
  }
  .nav-item.active {
    background-color: var(--baltic-blue);
    color: #ffffff;
  }
  .nav-item.active .icon {
    transform: none;
  }
  .nav-label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .logout {
    margin-top: auto;
    width: 100%;
    border-top: 1px solid var(--sb-border);
    padding-top: 1rem;
  }
  .logout .nav-item:hover {
    background-color: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }

  /* --- ÉTAT RÉDUIT --- */
  .sidebar.collapsed {
    width: 72px;
    padding: 1rem 0.65rem;
  }

  .sidebar.collapsed .logo {
    justify-content: center;
    padding: 0;
  }

  .sidebar.collapsed .nav-item {
    justify-content: center;
    gap: 0;
    padding: 0.55rem 0;
  }

  .sidebar.collapsed .nav-label {
    display: none;
  }
}
</style>