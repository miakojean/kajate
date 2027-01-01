<template>
  <nav ref="navRef" class="menubar" aria-label="Menu de l'application">
    <div
      v-for="menu in store.menus"
      :key="menu.id"
      class="menubar__group"
    >
      <button
        type="button"
        class="menubar__trigger"
        :class="{ 'menubar__trigger--active': store.activeMenuId === menu.id }"
        :aria-expanded="store.activeMenuId === menu.id"
        aria-haspopup="menu"
        @click.stop="store.toggleMenu(menu.id)"
        @mouseenter="store.hoverMenu(menu.id)"
      >
        {{ menu.label }}
      </button>

      <div
        v-if="store.activeMenuId === menu.id"
        class="menubar__dropdown"
        role="menu"
      >
        <template v-for="item in visibleItems(menu.items)" :key="item.id">
          <div v-if="item.dividerBefore" class="menubar__divider" role="separator"></div>
          <button
            type="button"
            class="menubar__item"
            :class="{
              'menubar__item--danger': item.danger,
              'menubar__item--disabled': item.disabled,
            }"
            role="menuitem"
            :disabled="item.disabled"
            @click="runItem(item)"
          >
            <span class="menubar__item-label">{{ item.label }}</span>
            <span v-if="item.shortcut" class="menubar__shortcut">
              {{ formatShortcut(item.shortcut) }}
            </span>
          </button>
        </template>
      </div>
    </div>
  </nav>
</template>

<script lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { menuBarStore, type MenuActionItem } from "../../stores/menuBarStore";
import { windowStore } from "../../stores/windowStore";
import { authStore } from "../../stores/authStore";

export default {
  name: "TitlebarMenuBar",
  setup() {
    const store = menuBarStore();
    const win = windowStore();
    const auth = authStore();
    const route = useRoute();
    const router = useRouter();
    const navRef = ref<HTMLElement | null>(null);

    function visibleItems(items: MenuActionItem[]): MenuActionItem[] {
      return items.filter((item) => !item.authOnly || auth.isAuthenticated);
    }

    function formatShortcut(key: string): string {
      return win.isMac ? `⌘${key}` : `Ctrl+${key}`;
    }

    async function runItem(item: MenuActionItem): Promise<void> {
      if (item.disabled) return;
      store.closeMenus();

      if (item.route) {
        if (route.path !== item.route) {
          await router.push(item.route);
        }
        return;
      }

      switch (item.action) {
        case "window:minimize":
          await win.minimize();
          break;
        case "window:toggle-maximize":
          await win.toggleMaximize();
          break;
        case "window:close":
          await win.close();
          break;
        case "auth:refresh-profile":
          await auth.getProfile();
          break;
      }
    }

    function handleDocumentClick(event: MouseEvent): void {
      if (!store.isAnyMenuOpen) return;
      if (navRef.value && !navRef.value.contains(event.target as Node)) {
        store.closeMenus();
      }
    }

    function handleKeydown(event: KeyboardEvent): void {
      if (event.key === "Escape" && store.isAnyMenuOpen) {
        store.closeMenus();
      }
    }

    onMounted(() => {
      document.addEventListener("click", handleDocumentClick);
      document.addEventListener("keydown", handleKeydown);
    });

    onUnmounted(() => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleKeydown);
    });

    return {
      store,
      navRef,
      visibleItems,
      formatShortcut,
      runItem,
    };
  },
};
</script>

<style scoped>
.menubar {
  display: flex;
  align-items: center;
  height: 100%;
  gap: 2px;
  flex-shrink: 0;
}

.menubar__group {
  position: relative;
  display: flex;
  align-items: center;
  height: 100%;
}

.menubar__trigger {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--font-color-primary);
  font-size: 0.78rem;
  font-weight: 500;
  height: 26px;
  padding: 0 9px;
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 120ms ease,
    color 120ms ease;
}

.menubar__trigger:hover,
.menubar__trigger--active {
  background: var(--button-hover-color);
  color: var(--font-color-tertiary);
}

.menubar__trigger:focus-visible {
  outline: 2px solid var(--steel-blue);
  outline-offset: -2px;
}

.menubar__dropdown {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  min-width: 220px;
  padding: 5px;
  border-radius: 8px;
  background: var(--modal-background-color);
  border: 1px solid var(--active-color);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 1100;
}

.menubar__divider {
  height: 1px;
  margin: 4px 6px;
  background: rgba(255, 255, 255, 0.08);
}

.menubar__item {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--font-color-primary);
  font-size: 0.8rem;
  text-align: left;
  width: 100%;
  padding: 6px 10px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease;
}

.menubar__item:hover:not(:disabled) {
  background: var(--baltic-blue);
  color: var(--font-color-tertiary);
}

.menubar__item--danger:hover:not(:disabled) {
  background: #c42b1c;
  color: var(--font-color-tertiary);
}

.menubar__item--disabled {
  color: var(--gray-color);
  cursor: default;
  opacity: 0.65;
}

.menubar__shortcut {
  font-size: 0.7rem;
  color: var(--gray-color);
  flex-shrink: 0;
}

.menubar__item:hover:not(:disabled) .menubar__shortcut {
  color: var(--font-color-secondary);
}
</style>
