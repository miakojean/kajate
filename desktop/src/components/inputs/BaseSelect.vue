<template>
  <div class="year-select-wrapper">
    <!-- Petite icône calendrier pour mettre en valeur l'exercice -->
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke-width="1.8"
      stroke="currentColor"
      class="calendar-icon"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
      />
    </svg>

    <select
      :id="id"
      class="year-select"
      :value="modelValue"
      @change="onChange"
    >
      <option
        v-for="year in options"
        :key="year.id"
        :value="year.id"
      >
        {{ year.name }}
      </option>
    </select>

    <!-- Chevron discret -->
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke-width="2"
      stroke="currentColor"
      class="chevron-icon"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  </div>
</template>

<script setup lang="ts">
export interface YearOption {
  id: string;
  name: string;
}

defineProps<{
  id?: string;
  modelValue: string;
  options: YearOption[];
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

function onChange(event: Event) {
  const target = event.target as HTMLSelectElement;
  emit('update:modelValue', target.value);
}
</script>

<style scoped>
.year-select-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: fit-content;
  max-width: 145px;
  height: 24px;
  padding: 0 0.5rem;
  border-radius: 999px;
  background-color: rgba(0, 166, 251, 0.12);
  border: 1px solid rgba(0, 166, 251, 0.3);
  color: var(--fresh-sky, #00a6fb);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.year-select-wrapper:hover {
  background-color: rgba(0, 166, 251, 0.2);
  border-color: rgba(0, 166, 251, 0.5);
}

.calendar-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  margin-right: 0.35rem;
  pointer-events: none;
}

.year-select {
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  border: none;
  outline: none;
  color: var(--font-color-secondary, #f6f6f6);
  font-size: 0.72rem;
  font-weight: 600;
  padding-right: 1.1rem;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Couleur des options dans la liste déroulante (fond sombre) */
.year-select option {
  background-color: var(--modal-background-color, #212121);
  color: var(--font-color-primary, #c7c7c7);
}

.chevron-icon {
  position: absolute;
  right: 0.45rem;
  width: 10px;
  height: 10px;
  pointer-events: none;
  opacity: 0.85;
}
</style>