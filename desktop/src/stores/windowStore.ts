import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow, type Window as TauriWindow } from "@tauri-apps/api/window";
import type { UnlistenFn } from "@tauri-apps/api/event";

export type OsPlatform = "windows" | "macos" | "linux" | "unknown";

function detectPlatformFallback(): OsPlatform {
  if (typeof navigator === "undefined") return "unknown";
  const ua = `${navigator.platform || ""} ${navigator.userAgent || ""}`.toLowerCase();
  if (ua.includes("mac")) return "macos";
  if (ua.includes("win")) return "windows";
  if (ua.includes("linux")) return "linux";
  return "unknown";
}

export const windowStore = defineStore("window", () => {
  // Ux-ui
  const isMaximized = ref<boolean>(false);
  const isFullscreen = ref<boolean>(false);
  const isFocused = ref<boolean>(true);
  const title = ref<string>("Kajate");

  // States
  const platform = ref<OsPlatform>(detectPlatformFallback());
  const isInitialized = ref<boolean>(false);

  let appWindow: TauriWindow | null = null;
  let unlistenResize: UnlistenFn | null = null;
  let unlistenFocus: UnlistenFn | null = null;

  // Getters
  const isMac = computed(() => platform.value === "macos");
  // Sur macOS, les boutons natifs (traffic lights) sont conservés via titleBarStyle: Overlay
  const showCustomControls = computed(() => !isMac.value);
  // Laisse la place aux boutons natifs macOS hors plein écran
  const needsMacTrafficLightPadding = computed(() => isMac.value && !isFullscreen.value);

  // Actions
  async function syncWindowState(): Promise<void> {
    if (!appWindow) return;
    try {
      const [maximized, fullscreen] = await Promise.all([
        appWindow.isMaximized(),
        appWindow.isFullscreen(),
      ]);
      isMaximized.value = maximized;
      isFullscreen.value = fullscreen;
    } catch (err) {
      console.error("[windowStore] Impossible de synchroniser l'état de la fenêtre :", err);
    }
  }

  async function initWindow(): Promise<void> {
    if (isInitialized.value) return;
    if (!isTauri()) {
      isInitialized.value = true;
      return;
    }

    try {
      const osName = await invoke<string>("get_os_platform");
      if (osName === "windows" || osName === "macos" || osName === "linux") {
        platform.value = osName;
      }
    } catch {
      platform.value = detectPlatformFallback();
    }

    appWindow = getCurrentWindow();
    await syncWindowState();

    try {
      isFocused.value = await appWindow.isFocused();
    } catch {
      isFocused.value = true;
    }

    try {
      unlistenResize = await appWindow.onResized(() => {
        void syncWindowState();
      });
    } catch (err) {
      console.error("[windowStore] Écoute onResized impossible :", err);
    }

    try {
      unlistenFocus = await appWindow.onFocusChanged(({ payload }) => {
        isFocused.value = payload;
      });
    } catch (err) {
      console.error("[windowStore] Écoute onFocusChanged impossible :", err);
    }

    isInitialized.value = true;
  }

  function disposeWindow(): void {
    if (unlistenResize) {
      unlistenResize();
      unlistenResize = null;
    }
    if (unlistenFocus) {
      unlistenFocus();
      unlistenFocus = null;
    }
    appWindow = null;
    isInitialized.value = false;
  }

  async function minimize(): Promise<void> {
    if (!appWindow) return;
    try {
      await appWindow.minimize();
    } catch (err) {
      console.error("[windowStore] minimize :", err);
    }
  }

  async function toggleMaximize(): Promise<void> {
    if (!appWindow) return;
    try {
      await appWindow.toggleMaximize();
      await syncWindowState();
    } catch (err) {
      console.error("[windowStore] toggleMaximize :", err);
    }
  }

  async function close(): Promise<void> {
    if (!appWindow) return;
    try {
      await appWindow.close();
    } catch (err) {
      console.error("[windowStore] close :", err);
    }
  }

  return {
    // Ux-ui
    isMaximized,
    isFullscreen,
    isFocused,
    title,

    // States
    platform,
    isInitialized,

    // Getters
    isMac,
    showCustomControls,
    needsMacTrafficLightPadding,

    // Actions
    initWindow,
    disposeWindow,
    syncWindowState,
    minimize,
    toggleMaximize,
    close,
  };
});
