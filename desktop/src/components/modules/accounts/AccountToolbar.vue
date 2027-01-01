<template>
  <div class="toolbar">
    <BaseResearch v-model="accountStore.searchQuery" />

    <div class="filters-group">
      <BaseSelect
        v-model="accountStore.selectedClass"
        :selectOptions="classOptions"
        placeholder="Toutes les classes"
        emptyLabel="Aucune classe"
        aria-label="Filtrer par classe comptable"
      />

      <BaseSelect
        v-model="accountStore.statusFilter"
        :selectOptions="statusOptions"
        placeholder="Tous les statuts"
        emptyLabel="Aucun statut"
        aria-label="Filtrer par statut"
      />

      <button
        v-if="hasActiveFilters"
        type="button"
        class="reset-btn"
        @click="accountStore.resetFilters()"
      >
        Réinitialiser
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { computed } from "vue";
import {
  useAccountStore,
  ACCOUNT_CLASS_LABELS,
} from "../../../stores/accountStore";
import BaseResearch from "../../inputs/BaseResearch.vue";
import BaseSelect, { type SelectOption } from "../../inputs/BaseSelect.vue";

export default {
  name: "AccountToolbar",
  components: {
    BaseResearch,
    BaseSelect,
  },
  setup() {
    const accountStore = useAccountStore();

    const classOptions = computed<SelectOption[]>(() => [
      { id: "", name: "Toutes les classes" },
      ...Object.entries(ACCOUNT_CLASS_LABELS).map(([key, label]) => ({
        id: String(key),
        name: String(label),
      })),
    ]);

    const statusOptions: SelectOption[] = [
      { id: "all", name: "Tous les statuts" },
      { id: "active", name: "Actifs" },
      { id: "inactive", name: "Inactifs" },
    ];

    const hasActiveFilters = computed(
      () =>
        accountStore.searchQuery.trim() !== "" ||
        accountStore.selectedClass !== "" ||
        accountStore.statusFilter !== "all"
    );

    return {
      accountStore,
      classOptions,
      statusOptions,
      hasActiveFilters,
    };
  },
};
</script>

<style scoped>
.toolbar {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.filters-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.reset-btn {
  height: 30px;
  padding: 0 0.85rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: var(--fresh-sky);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.reset-btn:hover {
  background: rgba(0, 166, 251, 0.12);
}
</style>