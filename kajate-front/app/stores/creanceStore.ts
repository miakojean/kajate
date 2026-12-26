import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export type ReceivableStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export interface ReceivableDebtorSummary {
    id: string;
    company_name: string;
    email?: string;
    phone_number?: string;
}

export interface Receivable {
    id?: string;
    debtor: string | ReceivableDebtorSummary;
    debtor_name?: string;
    debtor_email?: string;
    internal_reference: string;
    electronic_invoice_number?: string | null;
    normalized_invoice_number?: string | null;
    invoice_date: string;
    due_date: string;
    amount_ttc: number | string;
    amount_paid?: number | string;
    remaining_amount?: number | string;
    status?: ReceivableStatus;
    description?: string;
    created_at?: string;
    updated_at?: string;
}

export type ReceivablePayload = {
    debtor: string;
    internal_reference: string;
    electronic_invoice_number?: string | null;
    invoice_date: string;
    due_date: string;
    amount_ttc: number | string;
    status?: ReceivableStatus;
    description?: string;
};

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

export interface ReceivableImportResponse {
    created_count: number;
    updated_count: number;
    errors: ImportRowError[];
    message?: string;
}

function extractApiError(err: any, fallback: string): string {
    const data = err?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (data.error) return data.error;

    // Récupère la première erreur de validation DRF (ex: internal_reference, due_date, amount_ttc)
    const firstField = Object.keys(data)[0];
    if (firstField && Array.isArray(data[firstField]) && data[firstField].length > 0) {
        return data[firstField][0];
    }
    return fallback;
}

export const useReceivableStore = defineStore('receivable', () => {
    const { $api } = useNuxtApp();

    // State
    const receivables = ref<Receivable[]>([]);
    const currentReceivable = ref<Receivable | null>(null);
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
    const totalReceivables = computed(() => totalCount.value || receivables.value.length);

    const totalAmount = computed(() =>
        receivables.value.reduce((sum, item) => sum + Number(item.amount_ttc || 0), 0)
    );

    const overdueCount = computed(() => {
        const today = new Date().toISOString().split('T')[0];
        return receivables.value.filter(
            (r) =>
                r.status === 'OVERDUE' ||
                (r.status !== 'PAID' && r.status !== 'CANCELLED' && r.due_date < today)
        ).length;
    });

    const paidCount = computed(() =>
        receivables.value.filter((r) => r.status === 'PAID').length
    );

    // Actions CRUD
    async function fetchReceivables(page = 1) {
        isLoading.value = true;
        error.value = null;
        currentPage.value = page;

        try {
            const response = await $api<PaginatedResponse<Receivable>>('debt/receivables/', {
                method: 'GET',
                credentials: 'include',
                query: { page },
            });

            receivables.value = Array.isArray(response?.results) ? response.results : [];
            totalCount.value = response?.count ?? receivables.value.length;
            hasMore.value = Boolean(response?.next);
            return receivables.value;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la liste des créances.');
            return [];
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchNextReceivables() {
        if (!hasMore.value || isLoadingMore.value || isLoading.value) return [];

        isLoadingMore.value = true;
        error.value = null;

        try {
            const nextPage = currentPage.value + 1;
            const response = await $api<PaginatedResponse<Receivable>>('debt/receivables/', {
                method: 'GET',
                credentials: 'include',
                query: { page: nextPage },
            });

            const nextItems = Array.isArray(response?.results) ? response.results : [];
            receivables.value.push(...nextItems);
            currentPage.value = nextPage;
            totalCount.value = response?.count ?? receivables.value.length;
            hasMore.value = Boolean(response?.next);
            return nextItems;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la suite des créances.');
            return [];
        } finally {
            isLoadingMore.value = false;
        }
    }

    async function fetchReceivableById(id: string) {
        isLoading.value = true;
        error.value = null;

        try {
            const response = await $api<Receivable>(`debt/receivables/${id}/`, {
                method: 'GET',
                credentials: 'include',
            });
            currentReceivable.value = response;
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de récupérer les détails de la créance.');
            return null;
        } finally {
            isLoading.value = false;
        }
    }

    async function addReceivable(payload: ReceivablePayload) {
        isSubmitting.value = true;
        error.value = null;

        try {
            const response = await $api<Receivable>('debt/receivables/', {
                method: 'POST',
                body: { ...payload },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response) {
                receivables.value.unshift(response);
                totalCount.value += 1;
                currentReceivable.value = response;
            }
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, "Erreur lors de l'ajout de la créance.");
            return null;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function importReceivablesExcel(file: File): Promise<ReceivableImportResponse> {
        isSubmitting.value = true;
        error.value = null;
        importErrors.value = [];

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await $api<ReceivableImportResponse>('debt/receivables/import/', {
                method: 'POST',
                body: formData,
                credentials: 'include',
            });

            if (Array.isArray(response?.errors)) {
                importErrors.value = response.errors;
            }

            if ((response?.created_count || 0) > 0 || (response?.updated_count || 0) > 0) {
                await fetchReceivables(1);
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

    async function updateReceivable(id: string, payload: Partial<ReceivablePayload>) {
        isSubmitting.value = true;
        error.value = null;

        try {
            const response = await $api<Receivable>(`debt/receivables/${id}/`, {
                method: 'PATCH',
                body: { ...payload },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response) {
                const index = receivables.value.findIndex((r) => r.id === id);
                if (index !== -1) {
                    receivables.value[index] = response;
                }
                if (currentReceivable.value?.id === id) {
                    currentReceivable.value = response;
                }
            }
            return response;
        } catch (err: any) {
            error.value = extractApiError(err, 'Erreur lors de la mise à jour de la créance.');
            return null;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function deleteReceivable(id: string) {
        isSubmitting.value = true;
        error.value = null;

        try {
            await $api(`debt/receivables/${id}/`, {
                method: 'DELETE',
                credentials: 'include',
            });

            receivables.value = receivables.value.filter((r) => r.id !== id);
            totalCount.value = Math.max(0, totalCount.value - 1);
            if (currentReceivable.value?.id === id) {
                currentReceivable.value = null;
            }
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de supprimer cette créance.');
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    return {
        receivables,
        currentReceivable,
        isLoading,
        isLoadingMore,
        isSubmitting,
        error,
        importErrors,
        currentPage,
        totalCount,
        hasMore,
        totalReceivables,
        totalAmount,
        overdueCount,
        paidCount,
        fetchReceivables,
        fetchNextReceivables,
        fetchReceivableById,
        addReceivable,
        importReceivablesExcel,
        updateReceivable,
        deleteReceivable,
    };
});

// Alias pour garder la même convention d'import que authStore et debtorStore
export const receivableStore = useReceivableStore;