import { defineStore } from "pinia";
import { ref } from "vue";

export interface PKCEParams {
  code_challenge?: string;
  state?: string;
  redirect_uri?: string;
}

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

export interface RegisterPayload extends Customer, PKCEParams {}

export interface RegisterResponse extends Customer {
  redirect_url?: string | null;
  email_verification_sent?: boolean;
}

export interface LoginPayload extends PKCEParams {
  email?: string;
  username?: string;
  password: string;
}

export interface LoginResponse {
  user: Customer;
  redirect_url?: string | null;
  access?: string;
  refresh?: string;
}

function extractApiError(err: any, fallback: string): string {
  const data = err?.data;
  return (
    data?.email?.[0] ||
    data?.username?.[0] ||
    data?.password?.[0] ||
    data?.redirect_uri?.[0] ||
    data?.non_field_errors?.[0] ||
    data?.error ||
    data?.detail ||
    err?.message ||
    fallback
  );
}

export const authStore = defineStore("auth", () => {
  const { $api } = useNuxtApp();
  const isLoading = ref<boolean>(false);
  const isResending = ref<boolean>(false);
  const error = ref<string | null>(null);
  const successMessage = ref<string | null>(null);

  // State
  const user = ref<Customer | null>(null);
  const pendingEmail = ref<string>(
    import.meta.client ? sessionStorage.getItem("pending_otp_email") || "" : ""
  );

  function setPendingEmail(email: string) {
    pendingEmail.value = email;
    if (import.meta.client) {
      if (email) {
        sessionStorage.setItem("pending_otp_email", email);
      } else {
        sessionStorage.removeItem("pending_otp_email");
      }
    }
  }

  // Actions
  async function Registration(
    payload: RegisterPayload
  ): Promise<RegisterResponse | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await $api<RegisterResponse>("account/register/", {
        method: "POST",
        body: { ...payload },
      });

      user.value = response;
      setPendingEmail(String(response?.email || payload.email));
      return response;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Un problème est survenu lors de la création de compte."
      );
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function OtpVerification(code: string) {
    isLoading.value = true;
    error.value = null;
    successMessage.value = null;

    const cleanCode = code.trim();
    if (!cleanCode) {
      error.value = "Veuillez entrer votre code de vérification.";
      isLoading.value = false;
      throw new Error(error.value);
    }

    try {
      const response = await $api<{
        message?: string;
        user?: Customer & { user?: string };
      }>("account/verify-otp/", {
        method: "POST",
        body: { code: cleanCode },
      });

      if (response?.user) {
        user.value = {
          ...(user.value || {}),
          ...response.user,
          id: response.user.id || response.user.user || user.value?.id,
        };
      }

      setPendingEmail("");
      return response;
    } catch (err: any) {
      error.value = extractApiError(err, "Code invalide ou expiré.");
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function resendOtp(emailOverride?: string) {
    isResending.value = true;
    error.value = null;
    successMessage.value = null;

    const targetEmail = (
      emailOverride ||
      user.value?.email ||
      pendingEmail.value
    ).trim();

    if (!targetEmail) {
      error.value =
        "Adresse e-mail introuvable. Veuillez recommencer l'inscription.";
      isResending.value = false;
      return false;
    }

    try {
      const response = await $api<{ message?: string }>("account/resend-otp/", {
        method: "POST",
        body: { email: targetEmail },
      });

      successMessage.value =
        response?.message ||
        "Un nouveau code a été envoyé à votre adresse e-mail.";
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de renvoyer le code pour le moment."
      );
      return false;
    } finally {
      isResending.value = false;
    }
  }

  async function login(
    credentials: LoginPayload
  ): Promise<LoginResponse | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await $api<LoginResponse>("account/login/", {
        method: "POST",
        body: { ...credentials },
      });

      if (response?.user) {
        user.value = response.user;
      }
      return response;
    } catch (err: any) {
      error.value = extractApiError(err, "Identifiants incorrects.");
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function getProfile(): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await $api<Customer>("account/profile/", {
        method: "GET",
      });
      if (response) {
        user.value = response;
        return true;
      }
      return false;
    } catch (err: any) {
      console.error("Erreur lors de la récupération du compte", err);
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function Logout(refreshToken?: string): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      await $api("account/logout/", {
        method: "POST",
        body: refreshToken ? { refresh: refreshToken } : {},
      });
      user.value = null;
      setPendingEmail("");
      return true;
    } catch (err: any) {
      error.value = extractApiError(
        err,
        "Impossible de fermer la session correctement."
      );
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  return {
    isLoading,
    isResending,
    error,
    successMessage,
    user,
    pendingEmail,
    Registration,
    OtpVerification,
    resendOtp,
    login,
    getProfile,
    Logout,
  };
});