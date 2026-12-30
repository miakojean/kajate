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

        <div class="cards-grid">
          <!-- Carte 1 : Scanner une facture -->
          <button
            type="button"
            class="action-card"
            @click="router.push('/dashboard/scan')"
          >
            <div class="card-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="icon"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z"
                />
              </svg>
            </div>
            <h3>Pièces & Scan</h3>
            <p>Importez ou scannez vos factures pour extraire automatiquement les montants HT, TVA et TTC.</p>
          </button>

          <!-- Carte 2 : Journaux & Écritures -->
          <button
            type="button"
            class="action-card"
            @click="router.push('/dashboard/journals')"
          >
            <div class="card-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="icon"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
                />
              </svg>
            </div>
            <h3>Journaux & Écritures</h3>
            <p>Consultez vos journaux, vérifiez vos brouillons et validez vos écritures équilibrées.</p>
          </button>

          <!-- Carte 3 : Tiers & Règles -->
          <button
            type="button"
            class="action-card"
            @click="router.push('/dashboard/partners')"
          >
            <div class="card-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="icon"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
                />
              </svg>
            </div>
            <h3>Tiers</h3>
            <p>Gérez vos clients et fournisseurs ainsi que les comptes rattachés (411 / 4011).</p>
          </button>
        </div>
      </div>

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
import {
  useFiscalYearStore,
  type FiscalYearPayload,
} from '../../../stores/fiscalStore';

export default {
  name: 'DashboardIndex',
  components: {
    EmptyStateUI,
    AddFiscalYearModal,
    BaseSelect,
  },
  setup() {
    const router = useRouter();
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

    function onYearSelected(yearId: string) {
      const selected = fiscalYearStore.fiscalYears.find((y) => y.id === yearId);
      if (selected) {
        fiscalYearStore.setCurrentYear(selected);
      }
    }

    return {
      router,
      fiscalYearStore,
      isModalOpen,
      handleCreateYear,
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
  background: linear-gradient(180deg, #2d2d30 0%, #232326 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow:
    0 10px 24px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.action-card:hover {
  transform: translateY(-2px);
  border-color: rgba(0, 166, 251, 0.45);
  box-shadow:
    0 14px 30px rgba(0, 0, 0, 0.38),
    0 0 0 1px rgba(0, 166, 251, 0.15);
}

.card-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: rgba(0, 166, 251, 0.12);
  border: 1px solid rgba(0, 166, 251, 0.28);
  color: var(--fresh-sky, #00a6fb);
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
}
</style>