<template>
  <div class="year-select-wrapper" ref="dropdownRef">
    <!-- Bouton sélecteur -->
    <button
      type="button"
      class="year-select-trigger"
      :class="{ open: isOpen }"
      @click="isOpen = !isOpen"
    >

      <span class="selected-label">{{ selectedYearLabel }}</span>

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
        <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    </button>

    <!-- Boîte déroulante stylisée -->
    <Transition name="dropdown">
      <ul v-if="isOpen" class="options-box" role="listbox">
        <li
          v-for="year in yearStore.fiscalYears"
          :key="year.id"
          role="option"
          :aria-selected="year.id === selectedYear"
          class="option-item"
          :class="{ active: year.id === selectedYear }"
          @click="selectYear(year?.id)"
        >
          <span>{{ year.name }}</span>

          <!-- Coche sur l'exercice sélectionné -->
          <svg
            v-if="year.id === selectedYear"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="2.4"
            stroke="currentColor"
            class="check-icon"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useFiscalYearStore } from '../../stores/fiscalStore';

export default {
  
  name: 'FiscalYearSelect',

  props:{

  },

  emits:['got-year', 'empty-state'],

  setup(_, {emit}) {

    const yearStore = useFiscalYearStore();

    const years = ref([
      { id: '2026', name: 'Exercice 2026' },
      { id: '2025', name: 'Exercice 2025' },
      { id: '2024', name: 'Exercice 2024' },
    ]);

    const selectedYear = ref('2026');
    const isOpen = ref(false);
    const dropdownRef = ref<HTMLElement | null>(null);

    const selectedYearLabel = computed(() => {
      const found = yearStore.fiscalYears.find((y) => y.id === selectedYear.value);
      return found ? found.name : 'Exercice';
    });

    function selectYear(id: string) {
      selectedYear.value = id;
      isOpen.value = false;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.value &&
        !dropdownRef.value.contains(event.target as Node)
      ) {
        isOpen.value = false;
      }
    }

    onMounted(async() => {
      document.addEventListener('click', handleClickOutside);
      try{
        await yearStore.fetchFiscalYears();

        emit('got-year');
      } catch(err:any){
        emit('empty-state');
      }
    });

    onBeforeUnmount(() => {
      document.removeEventListener('click', handleClickOutside);
    });

    return {
      yearStore,
      years,
      selectedYear,
      selectedYearLabel,
      isOpen,
      dropdownRef,
      selectYear,
    };
  },
};
</script>

<style scoped>
.year-select-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: fit-content;
}

/* Bouton déclencheur (pilule) */
.year-select-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 28px;
  padding: 1rem;
  border-radius: 999px;
  background: linear-gradient(180deg, #2d2d30 0%, #232326 100%);
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: var(--fresh-sky, #00a6fb);
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.year-select-trigger:hover,
.year-select-trigger.open {
  border-color: rgba(0, 166, 251, 0.45);
  background: linear-gradient(180deg, #343438 0%, #27272b 100%);
  box-shadow:
    0 0 0 2px rgba(0, 166, 251, 0.12),
    0 4px 12px rgba(0, 0, 0, 0.35);
}

.calendar-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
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