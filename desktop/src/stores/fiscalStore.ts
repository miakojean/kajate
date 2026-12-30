import { defineStore } from "pinia";
import { ref, computed } from "vue";
import api from "../api/api";

export interface FiscalYear {
  id?: string;
  name: string;
  start_date: string;
  end_date: string;
  status?: "OPEN" | "CLOSED";
  is_current?: boolean;
  created_at?: string;
  closed_at?: string | null;
}

export interface FiscalYearPayload {
  name: string;
  start_date: string;
  end_date: string;
}

function extractApiError(err: any, fallback: string): string {
  const data = err?.response?.data;
  return (
    data?.name?.[0] ||
    data?.start_date?.[0] ||
    data?.end_date?.[0] ||
    data?.non_field_errors?.[0] ||
    data?.error ||
    data?.detail ||
    err?.message ||
    fallback
  );
}

export const useFiscalYearStore = defineStore("fiscalYear", () => {
  // State
  const fiscalYears = ref<FiscalYear[]>([]);
  const currentYear = ref<FiscalYear | null>(null);
  const isLoading = ref<boolean>(false);
  const isSaving = ref<boolean>(false);
  const error = ref<string | null>(null);

  // Getters
  const hasFiscalYears = computed(() => fiscalYears.value.length > 0);

  // Actions
  async function fetchFiscalYears(): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const { data } = await api.get<FiscalYear[]>("/accounting/fiscal-years/");
      fiscalYears.value = data;
      currentYear.value =
        data.find((fy) => fy.is_current) || data[0] || null;
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de charger les exercices fiscaux."
      );
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function createFiscalYear(
    payload: FiscalYearPayload
  ): Promise<FiscalYear | null> {
    isSaving.value = true;
    error.value = null;

    try {
      const { data } = await api.post<FiscalYear>(
        "/accounting/fiscal-years/",
        payload
      );
      fiscalYears.value.unshift(data);
      if (data.is_current || !currentYear.value) {
        currentYear.value = data;
      }
      return data;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de créer l'année fiscale."
      );
      return null;
    } finally {
      isSaving.value = false;
    }
  }

  function setCurrentYear(year: FiscalYear) {
    currentYear.value = year;
  }

  return {
    // State
    fiscalYears,
    currentYear,
    isLoading,
    isSaving,
    error,

    // Getters
    hasFiscalYears,

    // Actions
    fetchFiscalYears,
    createFiscalYear,
    setCurrentYear,
  };
});