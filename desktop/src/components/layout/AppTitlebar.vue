<template>
  <header
    class="titlebar"
    :class="{
      'titlebar--mac': store.isMac,
      'titlebar--mac-padded': store.needsMacTrafficLightPadding,
      'titlebar--unfocused': !store.isFocused,
    }"
  >
    <!-- 1. Marque (zone draggable, padding réservé aux boutons natifs sur macOS) -->
    <div class="titlebar__brand-zone" data-tauri-drag-region>
      <div class="titlebar__brand">
        <span class="titlebar__dot" aria-hidden="true"></span>
        <span class="titlebar__title">{{ store.title }}</span>
      </div>
    </div>

    <!-- 2. Items de menu façon IDE (en dehors de la zone de drag pour rester cliquables) -->
    <TitlebarMenuBar />

    <!-- 3. Espace libre toujours draggable pour déplacer/maximiser la fenêtre -->
    <div class="titlebar__drag" data-tauri-drag-region></div>

    <!-- 4. Boutons Windows/Linux (masqués sur macOS) -->
    <div v-if="store.showCustomControls" class="titlebar__controls">
      <button
        type="button"
        class="titlebar__btn"
        aria-label="Réduire la fenêtre"
        title="Réduire"
        @click="store.minimize"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M5 12h14v1.5H5z" />
        </svg>
      </button>

      <button
        type="button"
        class="titlebar__btn"
        :aria-label="store.isMaximized ? 'Restaurer la fenêtre' : 'Agrandir la fenêtre'"
        :title="store.isMaximized ? 'Restaurer' : 'Agrandir'"
        @click="store.toggleMaximize"
      >
        <svg
          v-if="!store.isMaximized"
          xmlns="http://www.w3.org/2000/svg"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path fill="currentColor" d="M4 4h16v16H4zm1.8 1.8v12.4h12.4V5.8z" />
        </svg>
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M7 4h13v13h-2V6H7zm-3 4h12v12H4zm1.8 1.8v8.4h8.4V9.8z"
          />
        </svg>
      </button>

      <button
        type="button"
        class="titlebar__btn titlebar__btn--close"
        aria-label="Fermer la fenêtre"
        title="Fermer"
        @click="store.close"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M13.41 12l5.3-5.29a1 1 0 1 0-1.42-1.42L12 10.59l-5.29-5.3a1 1 0 0 0-1.42 1.42L10.59 12l-5.3 5.29a1 1 0 1 0 1.42 1.42L12 13.41l5.29 5.3a1 1 0 0 0 1.42-1.42z"
          />
        </svg>
      </button>
    </div>
  </header>
</template>

<script lang="ts">
import { onMounted, onUnmounted } from "vue";
import { windowStore } from "../../stores/windowStore";
import TitlebarMenuBar from "./TitlebarMenuBar.vue";

export default {
  name: "AppTitlebar",
  components: {
    TitlebarMenuBar,
  },
  setup() {
    const store = windowStore();

    onMounted(() => {
      void store.initWindow();
    });

    onUnmounted(() => {
      store.disposeWindow();
    });

    return { store };
  },
};
</script>

<style scoped>
.titlebar {
  position: relative;
  height: var(--titlebar-height);
  flex-shrink: 0;
  width: 100%;
  background: var(--primary-color);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  overflow: visible;
  user-select: none;
  -webkit-user-select: none;
  z-index: 1000;
}

.titlebar__brand-zone {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding-left: 14px;
  padding-right: 12px;
  transition: padding-left 150ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Espace réservé aux boutons natifs (traffic lights) sur macOS hors plein écran */
.titlebar--mac-padded .titlebar__brand-zone {
  padding-left: 78px;
}

.titlebar__drag {
  flex: 1;
  min-width: 28px;
  height: 100%;
}

.titlebar__brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.titlebar__dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--fresh-sky), var(--baltic-blue));
  flex-shrink: 0;
}

.titlebar__title {
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--font-color-primary);
  white-space: nowrap;
  transition: color 150ms cubic-bezier(0.4, 0, 0.2, 1);
}

.titlebar--unfocused .titlebar__title,
.titlebar--unfocused .titlebar__btn {
  color: var(--gray-color);
}

.titlebar--unfocused .titlebar__dot {
  opacity: 0.45;
}

.titlebar__controls {
  display: flex;
  align-items: stretch;
  flex-shrink: 0;
}

.titlebar__btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--font-color-primary);
  width: 46px;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 150ms cubic-bezier(0.4, 0, 0.2, 1),
    color 150ms cubic-bezier(0.4, 0, 0.2, 1);
}

.titlebar__btn:hover {
  background: var(--button-hover-color);
  color: var(--font-color-tertiary);
}

.titlebar__btn:active {
  background: var(--active-color);
}

.titlebar__btn:focus-visible {
  outline: 2px solid var(--steel-blue);
  outline-offset: -2px;
}

.titlebar__btn--close:hover {
  background: #c42b1c;
  color: var(--font-color-tertiary);
}

.titlebar__btn--close:active {
  background: #a52418;
}
</style>
