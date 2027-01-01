<template>
  <div class="action-select-wrapper" ref="dropdownRef">
    <button
      type="button"
      class="action-select-trigger"
      :class="{ open: isOpen }"
      :aria-expanded="isOpen"
      aria-haspopup="menu"
      @click="isOpen = !isOpen"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="2"
        stroke="currentColor"
        class="plus-icon"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>

      <span class="selected-label">{{ label }}</span>

      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="2"
        stroke="currentColor"
        class="chevron-icon"
        :class="{ rotated: isOpen }"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    </button>

    <Transition name="dropdown">
      <ul v-if="isOpen" class="options-box" role="menu">
        <li
          v-for="option in options"
          :key="option.id"
          role="menuitem"
          class="option-item"
          @click="selectOption(option.id)"
        >
          <div class="option-content">
            <span class="option-title">{{ option.title }}</span>
            <span class="option-hint">{{ option.hint }}</span>
          </div>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<script lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import type { AccountPresetType } from "../../stores/accountStore";

interface CreateAccountOption {
  id: AccountPresetType;
  title: string;
  hint: string;
}

export default {
  name: "AccountCreateDropdown",

  props: {
    label: {
      type: String,
      default: "Nouveau compte",
    },
  },

  emits: ["create-account"],

  setup(_, { emit }) {
    const options: CreateAccountOption[] = [
      {
        id: "general",
        title: "Nouveau compte comptable",
        hint: "Numéro libre (classes 1 à 9)",
      },
      {
        id: "supplier",
        title: "Nouveau compte fournisseur",
        hint: "Sous-compte auxiliaire 4011xx",
      },
      {
        id: "client",
        title: "Nouveau compte client",
        hint: "Sous-compte auxiliaire 411xx",
      },
    ];

    const isOpen = ref(false);
    const dropdownRef = ref<HTMLElement | null>(null);

    function selectOption(type: AccountPresetType) {
      isOpen.value = false;
      emit("create-account", type);
    }

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
        isOpen.value = false;
      }
    }

    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen.value) {
        isOpen.value = false;
      }
    }

    onMounted(() => {
      document.addEventListener("click", handleClickOutside);
      document.addEventListener("keydown", handleKeydown);
    });

    onBeforeUnmount(() => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKeydown);
    });

    return {
      options,
      isOpen,
      dropdownRef,
      selectOption,
    };
  },
};
</script>

<style scoped>
.action-select-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: fit-content;
}

.action-select-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  height: 34px;
  padding: 0 0.9rem;
  border: none;
  border-radius: 999px;
  background: var(--baltic-blue);
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: var(--font-color-tertiary);
  cursor: pointer;
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
}

.action-select-trigger:hover,
.action-select-trigger.open {
  background: var(--steel-blue);
  box-shadow:
    0 0 0 2px rgba(0, 166, 251, 0.18),
    0 4px 12px rgba(0, 0, 0, 0.35);
}

.plus-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.selected-label {
  color: var(--font-color-secondary);
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
}

.chevron-icon {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
  opacity: 0.9;
  transition: transform 0.2s ease;
}

.chevron-icon.rotated {
  transform: rotate(180deg);
}

.options-box {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 245px;
  padding: 0.35rem;
  margin: 0;
  list-style: none;
  border-radius: 12px;
  background: var(--modal-background-color);
  border: 1px solid var(--active-color);
  box-shadow:
    0 12px 28px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  z-index: 999;
}

.option-item {
  padding: 0.55rem 0.7rem;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.option-item:hover {
  background-color: var(--button-hover-color);
}

.option-content {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
}

.option-title {
  color: var(--font-color-secondary);
  font-size: 0.8rem;
  font-weight: 500;
}

.option-hint {
  color: var(--gray-color);
  font-size: 0.72rem;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>
