import { defineStore } from "pinia";
import { ref, computed } from "vue";

export interface MenuActionItem {
  id: string;
  label: string;
  shortcut?: string;
  action?: string;
  route?: string;
  authOnly?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
  danger?: boolean;
}

export interface MenuBarGroup {
  id: string;
  label: string;
  items: MenuActionItem[];
}

export const STATIC_MENU_GROUPS: MenuBarGroup[] = [
  {
    id: "file",
    label: "Fichier",
    items: [
      { id: "go-dashboard", label: "Dashboard", route: "/dashboard", authOnly: true },
      { id: "go-accounts", label: "Plan comptable", route: "/dashboard/accounts", authOnly: true },
      {
        id: "quit",
        label: "Quitter Kajate",
        shortcut: "Q",
        action: "window:close",
        dividerBefore: true,
        danger: true,
      },
    ],
  },
  {
    id: "tools",
    label: "Outils",
    items: [
      {
        id: "refresh-profile",
        label: "Actualiser le profil",
        action: "auth:refresh-profile",
        authOnly: true,
      },
      {
        id: "open-accounts-tool",
        label: "Plan comptable",
        route: "/dashboard/accounts",
        authOnly: true,
      },
      {
        id: "scan-ocr",
        label: "Scanner une pièce (bientôt)",
        disabled: true,
        dividerBefore: true,
      },
    ],
  },
  {
    id: "view",
    label: "Affichage",
    items: [
      {
        id: "toggle-maximize",
        label: "Agrandir / Restaurer",
        action: "window:toggle-maximize",
      },
      {
        id: "minimize",
        label: "Réduire",
        action: "window:minimize",
      },
    ],
  },
  {
    id: "help",
    label: "Aide",
    items: [
      {
        id: "version",
        label: "Kajate v0.1.0",
        disabled: true,
      },
    ],
  },
];

export const menuBarStore = defineStore("menuBar", () => {
  // Ux-ui
  const activeMenuId = ref<string | null>(null);

  // States
  const menus = ref<MenuBarGroup[]>(STATIC_MENU_GROUPS);

  // Getters
  const isAnyMenuOpen = computed(() => activeMenuId.value !== null);
  const activeMenu = computed<MenuBarGroup | null>(
    () => menus.value.find((menu) => menu.id === activeMenuId.value) ?? null
  );

  // Actions
  function toggleMenu(id: string): void {
    activeMenuId.value = activeMenuId.value === id ? null : id;
  }

  function hoverMenu(id: string): void {
    // Comme dans un IDE : le survol ne change de menu que si un menu est déjà ouvert
    if (activeMenuId.value !== null && activeMenuId.value !== id) {
      activeMenuId.value = id;
    }
  }

  function closeMenus(): void {
    activeMenuId.value = null;
  }

  return {
    // Ux-ui
    activeMenuId,

    // States
    menus,

    // Getters
    isAnyMenuOpen,
    activeMenu,

    // Actions
    toggleMenu,
    hoverMenu,
    closeMenus,
  };
});
