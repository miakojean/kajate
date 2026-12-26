import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface Debtor {
    id?: string;
    is_company: boolean;
    company_name: string;
    representant_name?: string;
    whatsapp_number?: string;
    phone_number?: string;
    email: string;
    mailing_address?: string;
    taxpayer_account?: string | null;
    created_at?: string;
    updated_at?: string;
}

export type DebtorPayload = Omit<Debtor, 'id' | 'created_at' | 'updated_at'>;

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface ImportRowError {
    line: number | string;
    error: string;
}

export interface DebtorImportResponse {
    created_count: number;
    updated_count: number;
    errors: ImportRowError[];
    message?: string;
}

export function extractApiError(err: any, fallback: string): string {
    const data = err?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (data.error) return data.error;

    // Récupère la première erreur de validation DRF (ex: taxpayer_account, email, company_name)
    const firstField = Object.keys(data)[0];
    if (firstField && Array.isArray(data[firstField]) && data[firstField].length > 0) {
        return data[firstField][0];
    }
    return fallback;
}

export const useDebtorStore = defineStore('debtor', () => {
    const { $api } = useNuxtApp();

    // State
    const debtors = ref<Debtor[]>([]);
    const currentDebtor = ref<Debtor | null>(null);
    const isLoading = ref<boolean>(false);
    const isLoadingMore = ref<boolean>(false);
    const isSubmitting = ref<boolean>(false);
    const error = ref<string | null>(null);
    const importErrors = ref<ImportRowError[]>([]);

    // State pagination
    const currentPage = ref<number>(1);
    const totalCount = ref<number>(0);
    const hasMore = ref<boolean>(false);

    // Getters
    const totalDebtors = computed(() => totalCount.value || debtors.value.length);
    const companiesCount = computed(() => debtors.value.filter(d => d.is_company).length);
    const individualsCount = computed(() => debtors.value.filter(d => !d.is_company).length);

    // Actions
    async function fetchDebtors() {
        isLoading.value = true;
        error.value = null;
        currentPage.value = 1;

        try {
            const response = await $api<PaginatedResponse<Debtor>>('debt/debtors/', {
                method: 'GET',
                credentials: 'include',
                query: { page: 1 },
            });

            debtors.value = Array.isArray(response?.results) ? response.results : [];
            totalCount.value = response?.count ?? debtors.value.length;
            hasMore.value = Boolean(response?.next);
            return debtors.value;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la liste des débiteurs.');
            return [];
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchNextDebtors() {
        if (!hasMore.value || isLoadingMore.value || isLoading.value) return [];

        isLoadingMore.value = true;
        error.value = null;

        try {
            const nextPage = currentPage.value + 1;
            const response = await $api<PaginatedResponse<Debtor>>('debt/debtors/', {
                method: 'GET',
                credentials: 'include',
                query: { page: nextPage },
            });

            const nextItems = Array.isArray(response?.results) ? response.results : [];
            debtors.value.push(...nextItems);
            currentPage.value = nextPage;
            totalCount.value = response?.count ?? debtors.value.length;
            hasMore.value = Boolean(response?.next);
            return nextItems;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la suite des débiteurs.');
            return [];
        } finally {
            isLoadingMore.value = false;
        }
    }

    async function fetchDebtorById(id: string) {
        isLoading.value = true;
        error.value = null;

        try {
            const response = await $api<Debtor>(`debt/debtors/${id}/`, {
                method: 'GET',
                credentials: 'include',
            });
            currentDebtor.value = response;
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de récupérer les détails du débiteur.');
            return null;
        } finally {
            isLoading.value = false;
        }
    }

    async function addDebtor(payload: DebtorPayload) {
        isSubmitting.value = true;
        error.value = null;

        try {
            const response = await $api<Debtor>('debt/debtors/', {
                method: 'POST',
                body: { ...payload },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response) {
                debtors.value.unshift(response);
                totalCount.value += 1;
                currentDebtor.value = response;
            }
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, "Erreur lors de l'ajout du débiteur.");
            return null;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function importDebtorsExcel(file: File): Promise<DebtorImportResponse> {
        isSubmitting.value = true;
        error.value = null;
        importErrors.value = [];

        try {
            const formData = new FormData();
            formData.append('file', file);

            // Ne pas définir manuellement 'Content-Type' pour laisser le navigateur gérer le boundary multipart
            const response = await $api<DebtorImportResponse>('debt/debtors/import/', {
                method: 'POST',
                body: formData,
                credentials: 'include',
            });

            if (Array.isArray(response?.errors)) {
                importErrors.value = response.errors;
            }

            if ((response?.created_count || 0) > 0 || (response?.updated_count || 0) > 0) {
                await fetchDebtors();
            }

            return response;
        } catch (err: any) {
            if (Array.isArray(err?.data?.errors)) {
                importErrors.value = err.data.errors;
            }
            error.value = extractApiError(
                err,
                "Échec de l'importation du fichier. Vérifiez le format des colonnes."
            );
            throw err;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function updateDebtor(id: string, payload: Partial<DebtorPayload>) {
        isSubmitting.value = true;
        error.value = null;

        try {
            const response = await $api<Debtor>(`debt/debtors/${id}/`, {
                method: 'PATCH',
                body: { ...payload },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response) {
                const index = debtors.value.findIndex(d => d.id === id);
                if (index !== -1) {
                    debtors.value[index] = response;
                }
                if (currentDebtor.value?.id === id) {
                    currentDebtor.value = response;
                }
            }
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, 'Erreur lors de la mise à jour du débiteur.');
            return null;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function deleteDebtor(id: string) {
        isSubmitting.value = true;
        error.value = null;

        try {
            await $api(`debt/debtors/${id}/`, {
                method: 'DELETE',
                credentials: 'include',
            });

            debtors.value = debtors.value.filter(d => d.id !== id);
            totalCount.value = Math.max(0, totalCount.value - 1);
            if (currentDebtor.value?.id === id) {
                currentDebtor.value = null;
            }
            return true;
        } catch (err: any) {
            error.value = extractApiError(
                err,
                'Suppression impossible (ce débiteur possède probablement des créances rattachées).'
            );
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    return {
        debtors,
        currentDebtor,
        isLoading,
        isLoadingMore,
        isSubmitting,
        error,
        importErrors,
        currentPage,
        totalCount,
        hasMore,
        totalDebtors,
        companiesCount,
        individualsCount,
        fetchDebtors,
        fetchNextDebtors,
        fetchDebtorById,
        addDebtor,
        importDebtorsExcel,
        updateDebtor,
        deleteDebtor,
    };
});

// Alias pour garder la même convention d'import que authStore
export const debtorStore = useDebtorStore;