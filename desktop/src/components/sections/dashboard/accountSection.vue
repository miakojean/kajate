<template>
  <div class="accounts-page">
    <header class="page-header">
      <BaseSelect @got-year="onYearSelected" />
      <DropDownButton @create-account="openCreateModal" />
    </header>

    <div class="page-body" :class="{ 'page-body--centered': isCenteredState }">
      <!-- Notification de succès -->
      <Transition name="fade">
        <div v-if="feedbackMessage" class="success-banner" role="status">
          {{ feedbackMessage }}
        </div>
      </Transition>

      <!-- Message d'erreur global (hors modales) -->
      <div
        v-if="accountStore.error && !showSeedProgress && !isAccountModalOpen && !isDeleteModalOpen"
        class="error-banner"
        role="alert"
      >
        {{ accountStore.error }}
      </div>

      <!-- État 1 : Génération du plan comptable en cours -->
      <div v-if="showSeedProgress" class="progress-card">
        <ThinProgressBar
          :visible="true"
          :indeterminate="false"
          :label="seedLabel"
          :progress="seedProgress"
          :showPercentage="true"
        />
      </div>

      <!-- État 2 : Chargement initial -->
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

      <!-- État 4 : CRUD complet du plan comptable -->
      <div v-else class="actions-container">
        <div class="actions-header">
          <div>
            <h2>Plan comptable</h2>
            <p>
              {{ fiscalYearStore.currentYear?.name || "Exercice en cours" }} —
              {{ accountStore.filteredAccounts.length }} / {{ accountStore.accounts.length }} comptes affichés
            </p>
          </div>
          <button
            type="button"
            class="btn-inline-add"
            @click="openCreateModal('general')"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>Ajouter un compte</span>
          </button>
        </div>

        <AccountToolbar />

        <div class="accounts-panel">
          <div
            v-if="accountStore.filteredAccounts.length === 0"
            class="empty-filter-state"
          >
            <p>Aucun compte ne correspond à votre recherche ou vos filtres.</p>
            <button
              type="button"
              class="btn-reset-inline"
              @click="accountStore.resetFilters()"
            >
              Réinitialiser les filtres
            </button>
          </div>

          <div v-else class="accounts-table-wrapper">
            <table class="accounts-table">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Intitulé</th>
                  <th>Classe</th>
                  <th>Auxiliaire</th>
                  <th>Statut</th>
                  <th class="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="acc in accountStore.filteredAccounts"
                  :key="acc.id"
                  :class="{ 'row-inactive': !acc.is_active }"
                >
                  <td class="code-cell">{{ acc.code }}</td>
                  <td class="label-cell">{{ acc.label }}</td>
                  <td class="muted-cell">Classe {{ acc.account_class }}</td>
                  <td>
                    <span v-if="acc.requires_partner" class="partner-badge">
                      Tiers requis
                    </span>
                    <span v-else class="muted-cell">—</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      class="status-pill"
                      :class="acc.is_active ? 'status-pill--active' : 'status-pill--inactive'"
                      :title="acc.is_active ? 'Cliquer pour désactiver' : 'Cliquer pour réactiver'"
                      :disabled="accountStore.isSaving"
                      @click="handleToggleActive(acc)"
                    >
                      {{ acc.is_active ? "Actif" : "Inactif" }}
                    </button>
                  </td>
                  <td class="actions-col">
                    <div class="row-actions">
                      <button
                        type="button"
                        class="icon-action-btn"
                        :aria-label="`Modifier le compte ${acc.code}`"
                        title="Modifier"
                        @click="openEditModal(acc)"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="w-4 h-4" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        class="icon-action-btn icon-action-btn--danger"
                        :aria-label="`Supprimer le compte ${acc.code}`"
                        title="Supprimer"
                        @click="openDeleteModal(acc)"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="w-4 h-4" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Modale exercice fiscal -->
      <AddFiscalYearModal
        :isOpen="isModalOpen"
        :isLoading="fiscalYearStore.isSaving"
        @close="isModalOpen = false"
        @submit="handleCreateYear"
      />

      <!-- Modale création / modification de compte -->
      <AccountFormModal
        :isOpen="isAccountModalOpen"
        :account="editingAccount"
        :preset="createPreset"
        @close="closeAccountModal"
        @saved="handleAccountSaved"
      />

      <!-- Modale confirmation suppression / désactivation -->
      <AccountDeleteModal
        :isOpen="isDeleteModalOpen"
        :account="accountToDelete"
        @close="closeDeleteModal"
        @deleted="handleAccountDeleted"
        @deactivated="handleAccountDeactivated"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import EmptyStateUI from "../../ui/emptyStateUI.vue";
import AddFiscalYearModal from "../../modales/addObject.vue";
import BaseSelect from "../../inputs/BaseSelect.vue";
import DropDownButton from "../../buttons/dropDownButton.vue";
import ThinProgressBar from "../../ui/ThinProgressBar.vue";
import AccountToolbar from "../../modules/accounts/AccountToolbar.vue";
import AccountFormModal from "../../modules/accounts/AccountFormModal.vue";
import AccountDeleteModal from "../../modules/accounts/AccountDeleteModal.vue";
import {
  useFiscalYearStore,
  type FiscalYearPayload,
} from "../../../stores/fiscalStore";
import {
  useAccountStore,
  type Account,
  type AccountPresetType,
} from "../../../stores/accountStore";

export default {
  name: "AccountSection",
  components: {
    EmptyStateUI,
    AddFiscalYearModal,
    BaseSelect,
    ThinProgressBar,
    DropDownButton,
    AccountToolbar,
    AccountFormModal,
    AccountDeleteModal,
  },
  setup() {
    const fiscalYearStore = useFiscalYearStore();
    const accountStore = useAccountStore();

    // Modales
    const isModalOpen = ref(false);
    const isAccountModalOpen = ref(false);
    const editingAccount = ref<Account | null>(null);
    const createPreset = ref<AccountPresetType>("general");
    const isDeleteModalOpen = ref(false);
    const accountToDelete = ref<Account | null>(null);

    // Progression seed & feedback
    const showSeedProgress = ref(false);
    const seedProgress = ref(0);
    const seedLabel = ref("Initialisation des comptes SYSCOHADA...");
    const feedbackMessage = ref("");

    let progressTimer: ReturnType<typeof setInterval> | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let feedbackTimer: ReturnType<typeof setTimeout> | null = null;

    const isCenteredState = computed(
      () =>
        showSeedProgress.value ||
        (accountStore.isLoading && !accountStore.hasAccounts) ||
        !accountStore.hasAccounts
    );

    function clearTimers() {
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (feedbackTimer) {
        clearTimeout(feedbackTimer);
        feedbackTimer = null;
      }
    }

    function showFeedback(message: string) {
      feedbackMessage.value = message;
      if (feedbackTimer) clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => {
        feedbackMessage.value = "";
      }, 3200);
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

    // Actions modales comptes
    function openCreateModal(preset: AccountPresetType = "general") {
      editingAccount.value = null;
      createPreset.value = preset;
      isAccountModalOpen.value = true;
    }

    function openEditModal(account: Account) {
      editingAccount.value = account;
      isAccountModalOpen.value = true;
    }

    function closeAccountModal() {
      isAccountModalOpen.value = false;
      editingAccount.value = null;
    }

    function handleAccountSaved({
      account,
      isEdit,
    }: {
      account: Account;
      isEdit: boolean;
    }) {
      closeAccountModal();
      showFeedback(
        isEdit
          ? `Compte ${account.code} mis à jour.`
          : `Compte ${account.code} créé avec succès.`
      );
    }

    function openDeleteModal(account: Account) {
      accountToDelete.value = account;
      isDeleteModalOpen.value = true;
    }

    function closeDeleteModal() {
      isDeleteModalOpen.value = false;
      accountToDelete.value = null;
    }

    function handleAccountDeleted(account: Account) {
      closeDeleteModal();
      showFeedback(`Compte ${account.code} supprimé.`);
    }

    function handleAccountDeactivated(account: Account) {
      closeDeleteModal();
      showFeedback(`Compte ${account.code} désactivé.`);
    }

    async function handleToggleActive(account: Account) {
      const updated = await accountStore.toggleAccountActive(account);
      if (updated) {
        showFeedback(
          updated.is_active
            ? `Compte ${updated.code} réactivé.`
            : `Compte ${updated.code} désactivé.`
        );
      }
    }

    // Exercice fiscal & seed
    async function handleCreateYear(payload: FiscalYearPayload) {
      const created = await fiscalYearStore.createFiscalYear(payload);
      if (created) {
        isModalOpen.value = false;
      }
    }

    async function handleSeedAccounts() {
      if (accountStore.isSeeding || showSeedProgress.value) return;

      if (progressTimer) clearInterval(progressTimer);
      if (hideTimer) clearTimeout(hideTimer);

      showSeedProgress.value = true;
      seedProgress.value = 10;
      seedLabel.value = "Initialisation des comptes SYSCOHADA...";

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
      fiscalYearStore,
      accountStore,
      isModalOpen,
      isAccountModalOpen,
      editingAccount,
      createPreset,
      isDeleteModalOpen,
      accountToDelete,
      showSeedProgress,
      seedProgress,
      seedLabel,
      feedbackMessage,
      isCenteredState,
      openCreateModal,
      openEditModal,
      closeAccountModal,
      handleAccountSaved,
      openDeleteModal,
      closeDeleteModal,
      handleAccountDeleted,
      handleAccountDeactivated,
      handleToggleActive,
      handleCreateYear,
      handleSeedAccounts,
      onYearSelected,
    };
  },
};
</script>

<style scoped>
.accounts-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.page-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-shrink: 0;
  background-color: var(--background-color);
  padding: 0.65rem 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.page-body {
  width: 100%;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem;
  overflow-y: auto;
  gap: 1rem;
}

.page-body--centered {
  justify-content: center;
}

.progress-card {
  width: 100%;
  max-width: 460px;
  padding: 1.5rem;
  border-radius: 12px;
  background: var(--modal-background-second-color);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.success-banner {
  width: 100%;
  max-width: 1040px;
  padding: 0.65rem 1rem;
  border-radius: 9px;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #6ee7b7;
  font-size: 0.82rem;
}

.error-banner {
  width: 100%;
  max-width: 1040px;
  padding: 0.75rem 1rem;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.85rem;
}

.actions-container {
  width: 100%;
  max-width: 1040px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.actions-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.actions-header h2 {
  font-size: var(--font-size-h3, 1.4rem);
  font-weight: 600;
  color: var(--font-color-secondary, #f6f6f6);
}

.actions-header p {
  font-size: var(--font-size-p, 0.9rem);
  color: var(--gray-color, #7a7979);
  margin-top: 0.15rem;
}

.btn-inline-add {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 34px;
  padding: 0 0.85rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: var(--modal-background-second-color);
  color: var(--font-color-secondary);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.btn-inline-add:hover {
  background: var(--button-hover-color);
  border-color: var(--steel-blue);
  color: var(--font-color-tertiary);
}

.accounts-panel {
  width: 100%;
  border-radius: 14px;
  background: var(--modal-background-second-color);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
}

.empty-filter-state {
  padding: 2.5rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  color: var(--gray-color);
  font-size: 0.86rem;
}

.btn-reset-inline {
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  border: 1px solid rgba(0, 166, 251, 0.35);
  background: rgba(0, 166, 251, 0.12);
  color: var(--fresh-sky);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
}

.btn-reset-inline:hover {
  background: rgba(0, 166, 251, 0.22);
}

.accounts-table-wrapper {
  max-height: calc(100vh - 280px);
  overflow-y: auto;
}

.accounts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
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
  font-size: 0.73rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-color, #7a7979);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.accounts-table td {
  padding: 0.7rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  vertical-align: middle;
}

.accounts-table tbody tr:hover {
  background: var(--active-color);
}

.row-inactive td {
  opacity: 0.6;
}

.code-cell {
  font-weight: 600;
  color: var(--fresh-sky, #00a6fb);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.label-cell {
  color: var(--font-color-secondary);
}

.muted-cell {
  color: var(--gray-color, #7a7979);
  white-space: nowrap;
}

.partner-badge {
  display: inline-block;
  padding: 0.16rem 0.55rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 500;
  background: rgba(0, 166, 251, 0.14);
  color: var(--fresh-sky, #00a6fb);
  white-space: nowrap;
}

.status-pill {
  border: none;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 0.15s ease, transform 0.1s ease;
}

.status-pill:hover:not(:disabled) {
  opacity: 0.85;
}

.status-pill:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.status-pill--active {
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
}

.status-pill--inactive {
  background: rgba(122, 121, 121, 0.2);
  color: var(--gray-color);
}

.actions-col {
  text-align: right;
  width: 96px;
}

.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
}

.icon-action-btn {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--gray-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.icon-action-btn:hover {
  background: var(--modal-background-color);
  border-color: rgba(255, 255, 255, 0.1);
  color: var(--font-color-tertiary);
}

.icon-action-btn--danger:hover {
  background: rgba(239, 68, 68, 0.15);
  border-color: rgba(239, 68, 68, 0.35);
  color: #fca5a5;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
