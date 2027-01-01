import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import { load, type Store } from "@tauri-apps/plugin-store";

const BASE_URL = "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Instance partagée pour lire/écrire store.json
let storeInstance: Store | null = null;
async function getStore(): Promise<Store> {
  if (!storeInstance) {
    storeInstance = await load("store.json", { autoSave: false });
  }
  return storeInstance;
}

// Intercepteur de requête : ajoute le Bearer access_token
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Gestion de la file d'attente pendant un refresh en cours
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// Routes publiques sur lesquelles on ne doit PAS tenter de refresh
const AUTH_ROUTES = [
  "/account/login/",
  "/account/register/",
  "/account/logout/",
  "/api/token/",
  "/api/token/refresh",
];

// Intercepteur de réponse : gère le 401 et rafraîchit le token
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";
    const isAuthRoute = AUTH_ROUTES.some((route) => requestUrl.includes(route));

    // Si ce n'est pas une 401, déjà retentée, ou sur une route d'auth -> on rejette
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthRoute
    ) {
      return Promise.reject(error);
    }

    // Si un refresh est déjà en cours, on met la requête en file d'attente
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const store = await getStore();
      const refreshToken = await store.get<string>("refresh_token");

      if (!refreshToken) {
        throw new Error("Aucun refresh token disponible.");
      }

      // Appel avec axios brut (pas `api`) pour éviter toute boucle d'interception
      const { data } = await axios.post<{ access: string; refresh?: string }>(
        `${BASE_URL}/api/token/refresh/`,
        { refresh: refreshToken },
        { headers: { "Content-Type": "application/json" } }
      );

      const newAccess = data.access;

      // Sauvegarde le nouveau token dans Tauri Store + localStorage
      await store.set("access_token", newAccess);
      if (data.refresh) {
        // Utile si ROTATE_REFRESH_TOKENS = True côté Django
        await store.set("refresh_token", data.refresh);
      }
      await store.save();

      localStorage.setItem("access_token", newAccess);

      // Met à jour le store Pinia s'il est déjà utilisé (import dynamique pour éviter la dépendance circulaire)
      const { authStore } = await import("../stores/authStore");
      const auth = authStore();
      auth.accessToken = newAccess;
      if (data.refresh) {
        auth.refreshToken = data.refresh;
      }

      // Débloque toutes les requêtes en attente et rejoue la requête d'origine
      processQueue(null, newAccess);
      originalRequest.headers.Authorization = `Bearer ${newAccess}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // Le refresh token est expiré ou invalide : on déconnecte proprement
      const store = await getStore();
      await store.delete("access_token");
      await store.delete("refresh_token");
      await store.delete("user");
      await store.save();
      localStorage.removeItem("access_token");

      const { authStore } = await import("../stores/authStore");
      const auth = authStore();
      auth.accessToken = null;
      auth.refreshToken = null;
      auth.user = null;

      const { router } = await import("../router");
      if (router.currentRoute.value.name !== "login") {
        await router.push({ name: "login" });
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;