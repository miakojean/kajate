import { defineStore } from "pinia";
import { ref, computed } from "vue";
import api from "../api/api";

export interface Customer {
  id?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  username: string;
  password?: string;
  account_type?: string;
  email_verified?: boolean;
  has_changed_password?: boolean;
  has_completed_onboarding?: boolean;
  has_completed_advanced_onboarding?: boolean;
  has_completed_tour?: boolean;
  role?: string;
  is_firm_owner?: boolean;
  can_manage_collaborators?: boolean;
  can_edit?: boolean;
  phone_number?: string;
  legal_status?: string;
  company_address?: string;
  rccm?: string;
  ohada_registration?: string;
  taxpayer_account?: string;
}

export interface LoginPayload {
  email?: string;
  username?: string;
  password: string;
}

export interface AuthTokensResponse {
  access: string;
  refresh: string;
  user: Customer;
}

function extractApiError(err: any, fallback: string): string {
  const data = err?.response?.data;
  return (
    data?.email?.[0] ||
    data?.username?.[0] ||
    data?.password?.[0] ||
    data?.non_field_errors?.[0] ||
    data?.error ||
    data?.detail ||
    err?.message ||
    fallback
  );
}

export const authStore = defineStore("auth", () => {
  // State
  const user = ref<Customer | null>(null);
  const accessToken = ref<string | null>(localStorage.getItem("access_token"));
  const refreshToken = ref<string | null>(localStorage.getItem("refresh_token"));
  const isLoading = ref<boolean>(false);
  const isResending = ref<boolean>(false);
  const error = ref<string | null>(null);
  const successMessage = ref<string | null>(null);

  // Getters
  const isAuthenticated = computed(() => Boolean(accessToken.value));

  // Helpers
  function setSession(data: AuthTokensResponse) {
    accessToken.value = data.access;
    refreshToken.value = data.refresh;
    user.value = data.user;
    localStorage.setItem("access_token", data.access);
    localStorage.setItem("refresh_token", data.refresh);
  }

  function clearSession() {
    accessToken.value = null;
    refreshToken.value = null;
    user.value = null;
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }

  // Actions
  async function register(payload: Customer): Promise<boolean> {
    isLoading.value = true;
    error.value = null;
    successMessage.value = null;

    try {
      const { data } = await api.post<Customer>("/account/register/", payload);
      user.value = data;
      successMessage.value = "Compte créé avec succès.";
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Un problème est survenu lors de la création du compte."
      );
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function login(credentials: LoginPayload): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const { data } = await api.post<AuthTokensResponse>(
        "/account/login/",
        credentials
      );
      setSession(data);
      return true;
    } catch (err: any) {
      error.value = extractApiError(err, "Email ou mot de passe incorrect.");
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function getProfile(): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const { data } = await api.get<Customer>("/account/profile/");
      user.value = data;
      return true;
    } catch (err: any) {
      error.value = extractApiError(err, "Impossible de récupérer le profil.");
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function logout(): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      if (refreshToken.value) {
        await api.post("/account/logout/", { refresh: refreshToken.value });
      }
    } catch {
      // On nettoie la session locale même si le token est déjà expiré
    } finally {
      clearSession();
      isLoading.value = false;
    }
  }

  return {
    // State
    user,
    accessToken,
    refreshToken,
    isLoading,
    isResending,
    error,
    successMessage,

    // Getters
    isAuthenticated,

    // Actions
    register,
    login,
    getProfile,
    logout,
  };
});