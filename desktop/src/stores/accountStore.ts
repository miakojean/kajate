import { defineStore } from "pinia";
import { ref, computed } from "vue";
import api from "../api/api";

export interface Account {
  id: string;
  code: string;
  label: string;
  account_class: number;
  account_class_display: string;
  requires_partner: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccountPayload {
  code: string;
  label: string;
  requires_partner?: boolean;
  is_active?: boolean;
}

export interface AccountFilters {
  account_class?: number | string;
  is_active?: boolean;
  search?: string;
}

export type AccountPresetType = "general" | "supplier" | "client";

export type AccountStatusFilter = "all" | "active" | "inactive";

export const ACCOUNT_CLASS_LABELS: Record<number, string> = {
  1: "Classe 1 - Ressources durables",
  2: "Classe 2 - Actif immobilisé",
  3: "Classe 3 - Stocks",
  4: "Classe 4 - Tiers",
  5: "Classe 5 - Trésorerie",
  6: "Classe 6 - Charges",
  7: "Classe 7 - Produits",
  8: "Classe 8 - Autres charges et produits",
  9: "Classe 9 - Engagements hors bilan et analytique",
};

function extractApiError(err: any, fallback: string): string {
  const data = err?.response?.data;
  return (
    data?.code?.[0] ||
    data?.label?.[0] ||
    data?.account_class?.[0] ||
    data?.non_field_errors?.[0] ||
    data?.error ||
    data?.detail ||
    err?.message ||
    fallback
  );
}

export const useAccountStore = defineStore("account", () => {
  // Ux-ui
  const searchQuery = ref<string>("");
  const selectedClass = ref<string>("");
  const statusFilter = ref<AccountStatusFilter>("all");

  // State
  const accounts = ref<Account[]>([]);
  const selectedAccount = ref<Account | null>(null);
  const isLoading = ref<boolean>(false);
  const isSaving = ref<boolean>(false);
  const isDeleting = ref<boolean>(false);
  const isSeeding = ref<boolean>(false);
  const isSuggesting = ref<boolean>(false);
  const error = ref<string | null>(null);

  // Getters
  const hasAccounts = computed(() => accounts.value.length > 0);
  const activeAccounts = computed(() =>
    accounts.value.filter((acc) => acc.is_active)
  );
  const filteredAccounts = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    return accounts.value.filter((acc) => {
      if (selectedClass.value !== "" && String(acc.account_class) !== selectedClass.value) {
        return false;
      }
      if (statusFilter.value === "active" && !acc.is_active) {
        return false;
      }
      if (statusFilter.value === "inactive" && acc.is_active) {
        return false;
      }
      if (
        query &&
        !acc.code.toLowerCase().includes(query) &&
        !acc.label.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  });
  const accountsByClass = computed(() => {
    const grouped: Record<number, Account[]> = {};
    for (const acc of accounts.value) {
      if (!grouped[acc.account_class]) {
        grouped[acc.account_class] = [];
      }
      grouped[acc.account_class].push(acc);
    }
    return grouped;
  });

  // Actions
  function clearError(): void {
    error.value = null;
  }

  function resetFilters(): void {
    searchQuery.value = "";
    selectedClass.value = "";
    statusFilter.value = "all";
  }

  async function fetchAccounts(filters: AccountFilters = {}): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const params: Record<string, string> = {};

      if (
        filters.account_class !== undefined &&
        filters.account_class !== ""
      ) {
        params.account_class = String(filters.account_class);
      }
      if (filters.is_active !== undefined) {
        params.is_active = String(filters.is_active);
      }
      if (filters.search && filters.search.trim() !== "") {
        params.search = filters.search.trim();
      }

      const { data } = await api.get<Account[]>("/accounting/accounts/", {
        params,
      });
      accounts.value = data;
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de récupérer le plan comptable."
      );
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchAccountDetail(id: string): Promise<Account | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const { data } = await api.get<Account>(`/accounting/accounts/${id}/`);
      selectedAccount.value = data;
      return data;
    } catch (err: any) {
      error.value = extractApiError(err, "Compte introuvable.");
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function createAccount(payload: AccountPayload): Promise<Account | null> {
    isSaving.value = true;
    error.value = null;

    try {
      const { data } = await api.post<Account>("/accounting/accounts/", payload);
      accounts.value.push(data);
      accounts.value.sort((a, b) => a.code.localeCompare(b.code));
      return data;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de créer ce compte comptable."
      );
      return null;
    } finally {
      isSaving.value = false;
    }
  }

  async function updateAccount(
    id: string,
    payload: Partial<AccountPayload>
  ): Promise<Account | null> {
    isSaving.value = true;
    error.value = null;

    try {
      const { data } = await api.patch<Account>(
        `/accounting/accounts/${id}/`,
        payload
      );
      const index = accounts.value.findIndex((acc) => acc.id === id);
      if (index !== -1) {
        accounts.value[index] = data;
        accounts.value.sort((a, b) => a.code.localeCompare(b.code));
      }
      if (selectedAccount.value?.id === id) {
        selectedAccount.value = data;
      }
      return data;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de mettre à jour ce compte."
      );
      return null;
    } finally {
      isSaving.value = false;
    }
  }

  async function toggleAccountActive(account: Account): Promise<Account | null> {
    return updateAccount(account.id, { is_active: !account.is_active });
  }

  async function deleteAccount(id: string): Promise<boolean> {
    isDeleting.value = true;
    error.value = null;

    try {
      await api.delete(`/accounting/accounts/${id}/`);
      accounts.value = accounts.value.filter((acc) => acc.id !== id);
      if (selectedAccount.value?.id === id) {
        selectedAccount.value = null;
      }
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de supprimer ce compte."
      );
      return false;
    } finally {
      isDeleting.value = false;
    }
  }

  async function seedDefaultAccounts(): Promise<boolean> {
    isSeeding.value = true;
    error.value = null;

    try {
      const { data } = await api.post<Account[]>("/accounting/accounts/seed/");
      accounts.value = data;
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible d'initialiser le plan comptable SYSCOHADA."
      );
      return false;
    } finally {
      isSeeding.value = false;
    }
  }

  async function suggestSubAccountCode(
    parentCode: string
  ): Promise<string | null> {
    isSuggesting.value = true;
    error.value = null;

    try {
      const { data } = await api.get<{ parent: string; suggested_code: string }>(
        "/accounting/accounts/suggest-code/",
        { params: { parent: parentCode.trim() } }
      );
      return data.suggested_code;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de suggérer un numéro de sous-compte."
      );
      return null;
    } finally {
      isSuggesting.value = false;
    }
  }

  return {
    // Ux-ui
    searchQuery,
    selectedClass,
    statusFilter,

    // State
    accounts,
    selectedAccount,
    isLoading,
    isSaving,
    isDeleting,
    isSeeding,
    isSuggesting,
    error,

    // Getters
    hasAccounts,
    activeAccounts,
    filteredAccounts,
    accountsByClass,

    // Actions
    clearError,
    resetFilters,
    fetchAccounts,
    fetchAccountDetail,
    createAccount,
    updateAccount,
    toggleAccountActive,
    deleteAccount,
    seedDefaultAccounts,
    suggestSubAccountCode,
  };
});
