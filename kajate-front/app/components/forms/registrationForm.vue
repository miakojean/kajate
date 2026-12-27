<template>
  <!-- Écran affiché immédiatement après la création du compte -->
  <div v-if="desktopUrl" class="flex flex-col gap-4">
    <div class="form-title">
      <h3>Compte créé</h3>
    </div>
    <p class="info">
      Ouverture de Kajate en cours…
      <span v-if="emailVerificationSent">
        Un email de vérification a été envoyé à
        <strong>{{ confirmedEmail }}</strong>.
      </span>
    </p>
    <a :href="desktopUrl" class="open-app-link">
      Ouvrir Kajate maintenant
    </a>
  </div>

  <!-- Formulaire d'inscription -->
  <form v-else @submit.prevent="register">
    <div class="form-title">
      <h3>Inscription</h3>
    </div>

    <BaseInput v-model="payload.username" :errorMessage="errorMessage.username" />
    <BaseInput
      v-model="payload.email"
      label="email"
      placeholder="Email entreprise"
      type="email"
      :errorMessage="errorMessage.email"
    />
    <BaseInput
      v-model="payload.password"
      label="mot de passe"
      placeholder="Mot de passe"
      type="password"
      :errorMessage="errorMessage.password"
    />

    <mainButton :isLoading="auth.isLoading" />
    <p v-if="auth.error" class="error-text">{{ auth.error }}</p>

    <div class="divider"></div>
    <p class="info">J'ai déjà un compte ?</p>
    <secondButton
      type="button"
      @click="router.push({ path: '/auth/login', query: route.query })"
    />
  </form>
</template>

<script lang="ts">
import BaseInput from '../inputs/BaseInput.vue';
import mainButton from '../buttons/mainButton.vue';
import secondButton from '../buttons/secondButton.vue';
import { ref, onMounted, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authStore } from '~/stores/authStore';
import type { RegisterPayload } from '~/stores/authStore';

const asQueryString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

export default {
  components: { BaseInput, mainButton, secondButton },

  setup() {
    const router = useRouter();
    const route = useRoute();
    const auth = authStore();

    const desktopUrl = ref('');
    const confirmedEmail = ref('');
    const emailVerificationSent = ref(false);

    const payload = ref({
      username: '',
      email: '',
      password: '',
    });

    const errorMessage = ref({
      email: '',
      username: '',
      password: '',
    });

    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

    function isFormValid() {
      errorMessage.value = { email: '', username: '', password: '' };
      let isValid = true;

      if (!emailRegex.test(payload.value.email.trim())) {
        errorMessage.value.email = 'Entrez un email ou fournissez un email correct';
        isValid = false;
      }
      if (payload.value.username.trim() === '') {
        errorMessage.value.username = "Entrez un nom d'utilisateur";
        isValid = false;
      }
      if (payload.value.password.trim() === '') {
        errorMessage.value.password = 'Renseignez un mot de passe';
        isValid = false;
      }
      return isValid;
    }

    async function register() {
      if (auth.isLoading) return;
      auth.error = null;

      if (!isFormValid()) return;

      const codeChallenge = asQueryString(route.query.code_challenge);
      const state = asQueryString(route.query.state);
      const redirectUri = asQueryString(route.query.redirect_uri);
      const pkceValues = [codeChallenge, state, redirectUri];

      if (pkceValues.some(Boolean) && !pkceValues.every(Boolean)) {
        auth.error =
          "Le lien d'inscription depuis Kajate est incomplet. Relancez l'inscription depuis l'application.";
        return;
      }

      const body: RegisterPayload = {
        username: payload.value.username.trim(),
        email: payload.value.email.trim().toLowerCase(),
        password: payload.value.password,
      };

      if (codeChallenge && state && redirectUri) {
        body.code_challenge = codeChallenge;
        body.state = state;
        body.redirect_uri = redirectUri;
      }

      const response = await auth.Registration(body);
      if (!response) return;

      confirmedEmail.value = response.email || body.email;
      emailVerificationSent.value = Boolean(response.email_verification_sent);

      // Priorité au redirect_url validé et renvoyé par Django (kajate://auth/callback?code=...&state=...)
      const targetUrl = response.redirect_url || 'kajate://open';
      desktopUrl.value = targetUrl;

      await nextTick();
      window.location.href = targetUrl;
    }

    onMounted(() => {
      auth.error = null;
    });

    return {
      router,
      route,
      errorMessage,
      auth,
      payload,
      desktopUrl,
      confirmedEmail,
      emailVerificationSent,
      register,
    };
  },
};
</script>

<style scoped>
.form-title {
  padding: 1rem;
  width: 100%;
  color: var(--primary-color);
  font-size: 1.6rem;
}

.info {
  color: var(--secondary-color);
}

.error-text {
  color: #ef4444;
  font-size: 0.9rem;
}

.open-app-link {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0.75rem 1.25rem;
  border-radius: 0.5rem;
  background-color: var(--primary-color);
  color: #fff;
  text-decoration: none;
  font-weight: 500;
}
</style>