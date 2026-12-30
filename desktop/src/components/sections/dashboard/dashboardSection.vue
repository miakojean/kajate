<template>
  
  <div class="w-full h-full items-center justify-center gap-2">
    
    <div class="w-full h-full flex flex-col items-center justify-center">
      
      <EmptyStateUI
        icon="calendar"
        title="Commençons votre compta"
        description="Créez votre premier exercice fiscal pour importer vos pièces et tenir vos journaux."
        buttonLabel="Ajouter une année"
        @action="isModalOpen = true"
      />

      <AddFiscalYearModal
        :isOpen="isModalOpen"
        :isLoading="fiscalYearStore.isSaving"
        @close="isModalOpen = false"
        @submit="handleCreateYear"
      />

    </div>

  </div>

</template>

<script lang="ts">
import {ref, onMounted } from 'vue';
import EmptyStateUI from '../../ui/emptyStateUI.vue';
import AddFiscalYearModal from '../../modales/addObject.vue';
import {
  useFiscalYearStore,
  type FiscalYearPayload,
} from '../../../stores/fiscalStore';

export default{
  name: 'DashboardIndex',
  components: {
    EmptyStateUI,
    AddFiscalYearModal,
  },
  setup() {
    const fiscalYearStore = useFiscalYearStore();
    const isModalOpen = ref(false);

    onMounted(async () => {
      await fiscalYearStore.fetchFiscalYears();
    });

    async function handleCreateYear(payload: FiscalYearPayload) {
      const created = await fiscalYearStore.createFiscalYear(payload);
      if (created) {
        isModalOpen.value = false;
      }
    }

    return {
      fiscalYearStore,
      isModalOpen,
      handleCreateYear,
    };
  },
};
</script>

<style scoped>
.main-wrapper h1 {
  color: var(--font-color-primary);
}
</style>