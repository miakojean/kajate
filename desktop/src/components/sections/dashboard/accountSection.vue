<template>
  <div class="w-full h-full flex flex-col">
    <header class="w-full">
      <BaseSelect @got-year="onYearSelected" />
    </header>

    <div class="w-full flex-1 flex flex-col items-center justify-center p-6">
      <!-- État vide : aucune année fiscale -->
      <EmptyStateUI
        v-if="!fiscalYearStore.hasFiscalYears"
        icon="calendar"
        title="Commençons votre compta"
        description="Créez votre premier exercice fiscal pour importer vos pièces et tenir vos journaux."
        buttonLabel="Ajouter une année"
        @action="isModalOpen = true"
      />

      <!-- État actif : 3 cartes d'action pour l'exercice sélectionné -->
      <div v-else class="actions-container">
        <div class="actions-header">
          <h2>
            {{ fiscalYearStore.currentYear?.name || 'Exercice en cours' }}
          </h2>
          <p>Choisissez une action pour démarrer votre comptabilité.</p>
        </div>

        <!-- Raccourci d'initialisation si le plan comptable est vide -->
        <div v-if="!accountStore.hasAccounts" class="seed-banner">
          <span>Votre plan comptable SYSCOHADA n'est pas encore initialisé.</span>
          <button
            type="button"
            class="seed-btn"
            :disabled="accountStore.isSeeding"
            @click="handleSeedAccounts"
          >
            {{ accountStore.isSeeding ? 'Initialisation...' : 'Initialiser les comptes' }}
          </button>
        </div>

        
      </div>

      <ThinProgressBar
        :visible="true"
        :indeterminate="true"
        label="Initialisation des comptes SYSCOHADA..."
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
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EmptyStateUI from '../../ui/emptyStateUI.vue';
import AddFiscalYearModal from '../../modales/addObject.vue';
import BaseSelect from '../../inputs/BaseSelect.vue';
import ThinProgressBar from '../../ui/ThinProgressBar.vue';
import {
  useFiscalYearStore,
  type FiscalYearPayload,
} from '../../../stores/fiscalStore';
import { useAccountStore } from '../../../stores/accountStore';

export default {
  name: 'DashboardIndex',
  components: {
    EmptyStateUI,
    AddFiscalYearModal,
    BaseSelect,
    ThinProgressBar
  },
  setup() {
    const router = useRouter();
    const fiscalYearStore = useFiscalYearStore();
    const accountStore = useAccountStore();
    const isModalOpen = ref(false);

    onMounted(async () => {
      await Promise.all([
        fiscalYearStore.fetchFiscalYears(),
        accountStore.fetchAccounts(),
      ]);
    });

    async function handleCreateYear(payload: FiscalYearPayload) {
      const created = await fiscalYearStore.createFiscalYear(payload);
      if (created) {
        isModalOpen.value = false;
      }
    }

    async function handleSeedAccounts() {
      await accountStore.seedDefaultAccounts();
    }

    function onYearSelected(yearId: string) {
      const selected = fiscalYearStore.fiscalYears.find((y) => y.id === yearId);
      if (selected) {
        fiscalYearStore.setCurrentYear(selected);
      }
    }

    return {
      router,
      fiscalYearStore,
      accountStore,
      isModalOpen,
      handleCreateYear,
      handleSeedAccounts,
      onYearSelected,
    };
  },
};
</script>

<style scoped>
header {
  width: 100%;
  background-color: var(--background-color);
  padding: 0.4rem;
}

.actions-container {
  width: 100%;
  max-width: 860px;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.actions-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.actions-header h2 {
  font-size: var(--font-size-h3, 1.4rem);
  font-weight: 600;
  color: var(--font-color-secondary, #f6f6f6);
}

.actions-header p {
  font-size: var(--font-size-p, 0.9rem);
  color: var(--gray-color, #7a7979);
}

.seed-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 1.1rem;
  border-radius: 10px;
  background: var(--modal-background-second-color);
  color: var(--font-color-primary, #c7c7c7);
  font-size: 0.85rem;
}

.seed-btn {
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  background: var(--baltic-blue);
  color: var(--font-color-tertiary, #ffffff);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.seed-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.action-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 0.75rem;
  padding: 1.4rem 1.25rem;
  border-radius: 14px;
  background: var(--modal-background-second-color);
  cursor: pointer;
  transition: ease-in 0.1s;
}

.action-card:hover {
  background: var(--active-color);
  transition: ease-in 0.3s;
}

.card-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--baltic-blue);
  color: var(--font-color-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon {
  width: 22px;
  height: 22px;
}

.action-card h3 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--font-color-secondary, #f6f6f6);
}

.action-card p {
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--font-color-primary, #c7c7c7);
}

@media (max-width: 768px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }

  .seed-banner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>