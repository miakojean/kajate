import { defineStore } from "pinia";
import { ref } from "vue";
import type { User } from "~/components/services/models";

export interface Customer {
    id?: string;
    first_name?: string;
    last_name?: string;
    email: string;
    username: string;
    password?: string;
    phone_number?: string;
    legal_status?: string;
    company_address?: string;
    rccm?: string;
    ohada_registration?: string;
    taxpayer_account?: string;
}

export const authStore = defineStore('auth', () => {
    const { $api } = useNuxtApp();
    const isLoading = ref<boolean>(false);
    const isResending = ref<boolean>(false);
    const error = ref<string | null>(null);
    const successMessage = ref<string | null>(null);

    // State
    const user = ref<Customer | null>(null);
    const pendingEmail = ref<string>(
        import.meta.client ? sessionStorage.getItem('pending_otp_email') || '' : ''
    );

    function setPendingEmail(email: string) {
        pendingEmail.value = email;
        if (import.meta.client) {
            if (email) {
                sessionStorage.setItem('pending_otp_email', email);
            } else {
                sessionStorage.removeItem('pending_otp_email');
            }
        }
    }

    // Actions
    async function Registration(payload: User) {
        isLoading.value = true;
        error.value = "";

        try {
            const response = await $api<Customer>('account/registration/', {
                method: 'POST',
                body: { ...payload },
                headers: { "Content-Type": "application/json" }
            });

            if (response) {
                user.value = response;
            }
            // Sauvegarde l'e-mail pour le renvoi d'OTP
            setPendingEmail(String(response?.email || payload.email));

            return true;
        } catch (err: any) {
            error.value =
                err?.data?.email?.[0] ||
                err?.data?.username?.[0] ||
                "Un problème est survenu lors de la création de compte.";
            return false;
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
                headers: { "Content-Type": "application/json" },
            });

            if (response?.user) {
                user.value = {
                    ...(user.value || {}),
                    ...response.user,
                    id: response.user.id || response.user.user || user.value?.id,
                };
            }

            // Nettoyage une fois le compte activé
            setPendingEmail('');
            return response;
        } catch (err: any) {
            error.value =
                err?.data?.error ||
                err?.data?.detail ||
                "Code invalide ou expiré.";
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
            error.value = "Adresse e-mail introuvable. Veuillez recommencer l'inscription.";
            isResending.value = false;
            return false;
        }

        try {
            const response = await $api<{ message?: string }>("account/resend-otp/", {
                method: "POST",
                body: { email: targetEmail },
                headers: { "Content-Type": "application/json" },
            });

            successMessage.value =
                response?.message || "Un nouveau code a été envoyé à votre adresse e-mail.";
            return true;
        } catch (err: any) {
            error.value =
                err?.data?.error ||
                err?.data?.detail ||
                "Impossible de renvoyer le code pour le moment.";
            return false;
        } finally {
            isResending.value = false;
        }
    }

    const login = async (credentials: Pick<User, 'email' | 'username' | 'password'>) => {
        isLoading.value = true;
        error.value = null;

        try {
            const response = await $api('/account/login/', {
                method: 'POST',
                body: credentials,
            });

            if (response) {
                user.value = (response as any).user || (response as any).data?.user || {};
                console.log(user.value)
                return true;
            } else {
                error.value = "Identifiants incorrects";
                return false;
            }
        } catch (err: any) {
            error.value = err?.data?.error || err.message;
            return false;
        } finally {
            isLoading.value = false;
        }
    };

    async function getProfile(){
        isLoading.value = true;
        error.value = "";

        try{
            const response = await $api<Customer>('/account/me/', {method:'GET'})

            if (response){
                user.value = response;
                console.log('Utilisateur récupéré', user.value)
                return true;
            }
            else{
                return false;
            }
        } catch(err:any){
            console.error("Erreur lors de la récupération du compte", err)
            return false;
        } finally {
            isLoading.value =false;
        }
    }

    async function Logout(){
        isLoading.value = true;
        error.value = "";

        try{
            const response = await $api('/account/logout/', {method:'POST'})

            if (response){
                console.log('Utilisateur récupéré', user.value)
                return true;
            }
            else{
                return false;
            }
        } catch(err:any){
            console.error("Erreur lors de la récupération du compte", err)
            return false;
        } finally {
            isLoading.value =false;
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
        Logout
    };
});