<template>
  <form
    action=""
    @submit.prevent="register"
    class="max-w-lg w-full flex flex-col gap-2 items-center justify-center"
  >
    <div class="form-title">
      <h3>Inscription</h3>
    </div>

    <BaseInput
      v-model="payload.username"
      label="Dénomination sociale / username"
      placeholder="Entrer votre nom d'utilisateur"
      :errorMessage="errorMessage.username"
    />
    <BaseInput
      v-model="payload.email"
      label="Email"
      placeholder="Email entreprise"
      type="email"
      :errorMessage="errorMessage.email"
    />
    <BaseInput
      v-model="payload.password"
      label="Mot de passe"
      placeholder="Mot de passe"
      type="password"
      :errorMessage="errorMessage.password"
    />

    <FormButton :isLoading="auth.isLoading" label="Ouvrir un compte" />

    <p v-if="auth.error" class="error-text">{{ auth.error }}</p>
    <p v-if="auth.successMessage" class="success-text">{{ auth.successMessage }}</p>

    <div class="divider">ou</div>

    <p class="info">J'ai déjà un compte ?</p>

    <FormButtonSdn
      type="button"
      @click="router.push('/auth/login')"
      label="Se connecter"
    />
  </form>
</template>

<script lang="ts">
import BaseInput from '../inputs/BaseInput.vue';
import FormButton from '../buttons/formButton.vue';
import FormButtonSdn from '../buttons/formButtonSdn.vue';
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { authStore } from '../../stores/authStore';
import type { Customer } from '../../stores/authStore';

interface ErrorMessage {
  username: string;
  email: string;
  password: string;
}

export default {
  components: {
    BaseInput,
    FormButton,
    FormButtonSdn,
  },

  setup() {
    const router = useRouter();
    const auth = authStore();

    // State
    const payload = ref<Customer>({
      username: '',
      email: '',
      password: '',
    });

    const errorMessage = ref<ErrorMessage>({
      username: '',
      email: '',
      password: '',
    });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Getters
    const validateForm = (): boolean => {
      errorMessage.value.username = '';
      errorMessage.value.email = '';
      errorMessage.value.password = '';

      let isValid = true;

      if (!payload.value.username.trim()) {
        errorMessage.value.username = "Veuillez entrer un nom d'utilisateur.";
        isValid = false;
      } else if (payload.value.username.trim().length < 3) {
        errorMessage.value.username = "L'identifiant doit contenir au moins 3 caractères.";
        isValid = false;
      }

      if (!payload.value.email.trim()) {
        errorMessage.value.email = 'Veuillez entrer une adresse email.';
        isValid = false;
      } else if (!emailRegex.test(payload.value.email.trim())) {
        errorMessage.value.email = 'Veuillez entrer un email valide.';
        isValid = false;
      }

      if (!payload.value.password) {
        errorMessage.value.password = 'Veuillez entrer un mot de passe.';
        isValid = false;
      } else if (payload.value.password.length < 8) {
        errorMessage.value.password = 'Le mot de passe doit contenir au moins 8 caractères.';
        isValid = false;
      }

      return isValid;
    };

    // Actions
    async function register() {
      if (!validateForm()) return;

      const response = await auth.register(payload.value);

      if (response) {
        // Redirige vers la connexion (ou directement '/dashboard' si tu connectes l'utilisateur dans register)
        router.push('/auth/login');
      }
    }

    onMounted(() => {
      auth.error = null;
      auth.successMessage = null;
    });

    return {
      router,
      auth,
      payload,
      errorMessage,
      register,
    };
  },
};
</script>

<style scoped>
.form-title {
  padding: 1rem;
  width: 100%;
  color: var(--font-color-primary);
  font-size: 1.2rem;
  font-weight: 600;
}

.info {
  color: var(--font-color-primary);
}

.divider{
  color: var(--font-color-primary);
}
</style>