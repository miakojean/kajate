<template>
  <div class="select-wrapper" ref="dropdownRef">
    <!-- Bouton déclencheur (pilule) -->
    <button
      type="button"
      class="select-trigger"
      :class="{ open: isOpen }"
      :disabled="selectOptions.length === 0"
      @click="isOpen = !isOpen"
    >
      <span class="selected-label">{{ selectedLabel }}</span>

      <!-- Chevron qui pivote -->
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="2"
        stroke="currentColor"
        class="chevron-icon"
        :class="{ rotated: isOpen }"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="m19.5 8.25-7.5 7.5-7.5-7.5"
        />
      </svg>
    </button>

    <!-- Boîte déroulante stylisée -->
    <Transition name="dropdown">
      <ul
        v-if="isOpen && selectOptions.length > 0"
        class="options-box"
        role="listbox"
      >
        <li
          v-for="(option, index) in selectOptions"
          :key="option.id ?? `${option.name}-${index}`"
          role="option"
          :aria-selected="isSelected(option)"
          class="option-item"
          :class="{ active: isSelected(option) }"
          @click="selectOption(option)"
        >
          <span>{{ option.name }}</span>

          <!-- Coche sur l'option sélectionnée -->
          <svg
            v-if="isSelected(option)"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="2.4"
            stroke="currentColor"
            class="check-icon"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, type PropType } from 'vue';

export interface SelectOption {
  id?: string | number;
  name: string;
}

export default {
  name: 'BaseSelect',

  props: {
    selectOptions: {
      type: Array as PropType<SelectOption[]>,
      default: () => [],
    },
    modelValue: {
      type: [String, Number] as PropType<string | number | undefined>,
      default: undefined,
    },
    placeholder: {
      type: String,
      default: 'Sélectionner...',
    },
    emptyLabel: {
      type: String,
      default: 'Aucune option',
    },
  },

  emits: ['update:modelValue', 'change'],

  setup(props, { emit }) {
    const isOpen = ref(false);
    const dropdownRef = ref<HTMLElement | null>(null);
    const internalValue = ref<string | number | undefined>(undefined);

    const currentValue = computed(() => {
      if (props.modelValue !== undefined) return props.modelValue;
      if (internalValue.value !== undefined) return internalValue.value;
      return props.selectOptions[0]?.id;
    });

    const selectedOption = computed(() =>
      props.selectOptions.find(
        (opt) => opt.id !== undefined && opt.id === currentValue.value
      )
    );

    const selectedLabel = computed(() => {
      if (!props.selectOptions.length) return props.emptyLabel;
      return selectedOption.value?.name || props.placeholder;
    });

    function isSelected(option: SelectOption): boolean {
      return option.id !== undefined && option.id === currentValue.value;
    }

    function selectOption(option: SelectOption) {
      if (option.id === undefined) return;
      internalValue.value = option.id;
      isOpen.value = false;
      emit('update:modelValue', option.id);
      emit('change', option.id);
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.value &&
        !dropdownRef.value.contains(event.target as Node)
      ) {
        isOpen.value = false;
      }
    }

    onMounted(() => {
      document.addEventListener('click', handleClickOutside);
    });

    onBeforeUnmount(() => {
      document.removeEventListener('click', handleClickOutside);
    });

    return {
      isOpen,
      dropdownRef,
      selectedLabel,
      isSelected,
      selectOption,
    };
  },
};
</script>

<style scoped>
.select-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: fit-content;
}

/* Bouton déclencheur (pilule) */
.select-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  height: 30px;
  padding: 0 0.85rem;
  border-radius: 999px;
  background: linear-gradient(180deg, #2d2d30 0%, #232326 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: var(--fresh-sky, #00a6fb);
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.select-trigger:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.select-trigger:hover:not(:disabled),
.select-trigger.open {
  border-color: rgba(0, 166, 251, 0.45);
  background: linear-gradient(180deg, #343438 0%, #27272b 100%);
  box-shadow:
    0 0 0 2px rgba(0, 166, 251, 0.12),
    0 4px 12px rgba(0, 0, 0, 0.35);
}

.selected-label {
  color: var(--font-color-secondary, #f6f6f6);
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
}

.chevron-icon {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
  opacity: 0.85;
  transition: transform 0.2s ease;
}

.chevron-icon.rotated {
  transform: rotate(180deg);
}

/* Boîte des options (même design sombre + border-radius) */
.options-box {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  min-width: 160px;
  padding: 0.35rem;
  margin: 0;
  list-style: none;
  border-radius: 12px;
  background: linear-gradient(180deg, #2d2d30 0%, #232326 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 12px 28px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  z-index: 999;
}

.option-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.48rem 0.65rem;
  border-radius: 8px;
  color: var(--font-color-primary, #c7c7c7);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.option-item:hover {
  background-color: rgba(255, 255, 255, 0.07);
  color: var(--font-color-tertiary, #ffffff);
}

.option-item.active {
  background-color: rgba(0, 166, 251, 0.14);
  color: var(--fresh-sky, #00a6fb);
}

.check-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
  color: var(--fresh-sky, #00a6fb);
}

/* Animation fluide d'ouverture / fermeture */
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