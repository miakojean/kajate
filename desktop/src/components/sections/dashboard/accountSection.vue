<template>
  <div class="w-full h-full flex flex-col">
    <header class="w-full flex justify-between">
      <BaseSelect @got-year="onYearSelected" />
      <DropDownButton @got-year="onYearSelected" />
    </header>

    <div class="w-full flex-1 flex flex-col items-center justify-center p-6">
      <!-- Message d'erreur éventuel -->
      <div
        v-if="accountStore.error && !showSeedProgress"
        class="error-banner"
        role="alert"
      >
        {{ accountStore.error }}
      </div>

      <!-- État 1 : Génération du plan comptable en cours (barre progressive) -->
      <div v-if="showSeedProgress" class="progress-card">
        <ThinProgressBar
          :visible="true"
          :indeterminate="false"
          :label="seedLabel"
          :progress="seedProgress"
          :showPercentage="true"
        />
      </div>

      <!-- État 2 : Chargement initial (évite un flash de l'état vide) -->
      <div
        v-else-if="accountStore.isLoading && !accountStore.hasAccounts"
        class="progress-card"
      >
        <ThinProgressBar
          :visible="true"
          :indeterminate="true"
          label="Vérification du plan comptable..."
        />
      </div>

      <!-- État 3 : Aucun compte enregistré -->
      <EmptyStateUI
        v-else-if="!accountStore.hasAccounts"
        icon="document"
        title="Générons votre plan comptable"
        description="Initialisez votre plan comptable SYSCOHADA de base pour commencer vos écritures."
        buttonLabel="Initialiser les comptes"
        @action="handleSeedAccounts"
      />

      <!-- État 4 : Plan comptable généré -->
      <div v-else class="actions-container">
        <div class="actions-header">
          <h2>
            {{ fiscalYearStore.currentYear?.name || 'Exercice en cours' }}
          </h2>
          <p>
            Plan comptable prêt — {{ accountStore.accounts.length }} comptes enregistrés.
          </p>
        </div>

        <div class="accounts-panel">
          <div class="accounts-table-wrapper">
            <table class="accounts-table">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Intitulé</th>
                  <th>Classe</th>
                  <th>Auxiliaire</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="acc in accountStore.accounts" :key="acc.id">
                  <td class="code-cell">{{ acc.code }}</td>
                  <td>{{ acc.label }}</td>
                  <td class="muted-cell">Classe {{ acc.account_class }}</td>
                  <td>
                    <span v-if="acc.requires_partner" class="partner-badge">
                      Tiers requis
                    </span>
                    <span v-else class="muted-cell">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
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
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import EmptyStateUI from '../../ui/emptyStateUI.vue';
import AddFiscalYearModal from '../../modales/addObject.vue';
import BaseSelect from '../../inputs/BaseSelect.vue';
import DropDownButton from '../../buttons/dropDownButton.vue';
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
    ThinProgressBar,
    DropDownButton
  },
  setup() {
    const router = useRouter();
    const fiscalYearStore = useFiscalYearStore();
    const accountStore = useAccountStore();

    const isModalOpen = ref(false);
    const showSeedProgress = ref(false);
    const seedProgress = ref(0);
    const seedLabel = ref('Initialisation des comptes SYSCOHADA...');

    let progressTimer: ReturnType<typeof setInterval> | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    function clearTimers() {
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    }

    onMounted(async () => {
      await Promise.all([
        fiscalYearStore.fetchFiscalYears(),
        accountStore.fetchAccounts(),
      ]);
    });

    onBeforeUnmount(() => {
      clearTimers();
    });

    async function handleCreateYear(payload: FiscalYearPayload) {
      const created = await fiscalYearStore.createFiscalYear(payload);
      if (created) {
        isModalOpen.value = false;
      }
    }

    async function handleSeedAccounts() {
      if (accountStore.isSeeding || showSeedProgress.value) return;

      clearTimers();
      showSeedProgress.value = true;
      seedProgress.value = 10;
      seedLabel.value = 'Initialisation des comptes SYSCOHADA...';

      // Progression visuelle fluide pendant l'appel POST /accounting/accounts/seed/
      progressTimer = setInterval(() => {
        if (seedProgress.value < 90) {
          seedProgress.value = Math.min(90, seedProgress.value + 15);
        }
      }, 150);

      const success = await accountStore.seedDefaultAccounts();

      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }

      if (success) {
        seedProgress.value = 100;
        seedLabel.value = `${accountStore.accounts.length} comptes initialisés avec succès`;

        hideTimer = setTimeout(() => {
          showSeedProgress.value = false;
          seedProgress.value = 0;
        }, 550);
      } else {
        showSeedProgress.value = false;
        seedProgress.value = 0;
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
      accountStore,
      isModalOpen,
      showSeedProgress,
      seedProgress,
      seedLabel,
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

.progress-card {
  width: 100%;
  max-width: 460px;
  padding: 1.5rem;
  border-radius: 12px;
  background: var(--modal-background-second-color);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.error-banner {
  width: 100%;
  max-width: 460px;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.85rem;
  text-align: center;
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

.accounts-panel {
  width: 100%;
  border-radius: 14px;
  background: var(--modal-background-second-color);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
}

.accounts-table-wrapper {
  max-height: 420px;
  overflow-y: auto;
}

.accounts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
  color: var(--font-color-primary, #c7c7c7);
}

.accounts-table thead {
  position: sticky;
  top: 0;
  background: var(--modal-background-color, #212121);
  z-index: 1;
}

.accounts-table th {
  text-align: left;
  padding: 0.75rem 1rem;
  font-weight: 600;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-color, #7a7979);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.accounts-table td {
  padding: 0.7rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.accounts-table tbody tr:hover {
  background: var(--active-color);
}

.code-cell {
  font-weight: 600;
  color: var(--fresh-sky, #00a6fb);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.muted-cell {
  color: var(--gray-color, #7a7979);
  white-space: nowrap;
}

.partner-badge {
  display: inline-block;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 500;
  background: rgba(0, 166, 251, 0.14);
  color: var(--fresh-sky, #00a6fb);
  white-space: nowrap;
}
</style>