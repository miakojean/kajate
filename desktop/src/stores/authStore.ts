import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { load, type Store } from "@tauri-apps/plugin-store";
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

// Instance partagée chargée une seule fois
let tauriStoreInstance: Store | null = null;

async function getStore(): Promise<Store> {
  if (!tauriStoreInstance) {
    tauriStoreInstance = await load("store.json", { autoSave: false });
  }
  return tauriStoreInstance;
}

export const authStore = defineStore("auth", () => {
  // State
  const user = ref<Customer | null>(null);
  const accessToken = ref<string | null>(null);
  const refreshToken = ref<string | null>(null);
  const isLoading = ref<boolean>(false);
  const isResending = ref<boolean>(false);
  const isInitialized = ref<boolean>(false);
  const error = ref<string | null>(null);
  const successMessage = ref<string | null>(null);


  // Getters
  const isAuthenticated = computed(() => Boolean(accessToken.value));
  const needsOnboarding = computed(
    () => Boolean(user.value && user.value.has_completed_onboarding === false)
  );

  // Helpers
  async function initAuth(): Promise<void> {
    if (isInitialized.value) return;

    const store = await getStore();
    accessToken.value = (await store.get<string>("access_token")) ?? null;
    refreshToken.value = (await store.get<string>("refresh_token")) ?? null;
    user.value = (await store.get<Customer>("user")) ?? null;

    // Garde localStorage synchro si ton intercepteur Axios le lit encore
    if (accessToken.value) {
      localStorage.setItem("access_token", accessToken.value);
    }

    isInitialized.value = true;
  }

  async function setSession(data: AuthTokensResponse): Promise<void> {
    accessToken.value = data.access;
    refreshToken.value = data.refresh;
    user.value = data.user;

    const store = await getStore();
    await store.set("access_token", data.access);
    await store.set("refresh_token", data.refresh);
    await store.set("user", data.user);
    await store.save(); // Indispensable avec autoSave: false

    localStorage.setItem("access_token", data.access);
  }

  async function clearSession(): Promise<void> {
    accessToken.value = null;
    refreshToken.value = null;
    user.value = null;

    const store = await getStore();
    await store.delete("access_token");
    await store.delete("refresh_token");
    await store.delete("user");
    await store.save();

    localStorage.removeItem("access_token");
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
      await setSession(data);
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

      const store = await getStore();
      await store.set("user", data);
      await store.save();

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
      await clearSession();
      isLoading.value = false;
    }
  }

  async function completeOnboarding(): Promise<void> {
    if (user.value) {
      user.value.has_completed_onboarding = true;

      const store = await getStore();
      await store.set("user", user.value);
      await store.save();
    }
    // Optionnel : appelle aussi ton endpoint backend (ex. PATCH /account/profile/)
    await api.patch("/account/profile/", { has_completed_onboarding: true });
  }

  return {
    // State
    user,
    accessToken,
    refreshToken,
    isLoading,
    isResending,
    isInitialized,
    error,
    successMessage,

    // Getters
    isAuthenticated,
    needsOnboarding,

    // Actions
    initAuth,
    register,
    login,
    getProfile,
    logout,
    completeOnboarding
  };
});