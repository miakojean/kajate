<template>
  <!-- Écran affiché immédiatement après la création du compte -->
  <div v-if="desktopUrl" class="flex flex-col gap-4">
    <div class="form-title">
      <h3>Compte créé</h3>
    </div>
    <p class="info">
      Ouverture de Kajate en cours… Un email de vérification a été envoyé à
      <strong>{{ payload.email }}</strong>.
    </p>
    <a :href="desktopUrl" class="open-app-link">
      Ouvrir Kajate maintenant
    </a>
  </div>

  <!-- Formulaire d'inscription -->
  <form v-else action="" @submit.prevent="register">
    <div class="form-title">
      <h3>Inscription</h3>
    </div>

    <BaseInput v-model="payload.username" :errorMessage="errorMessage.username" />
    <BaseInput
      v-model="payload.email"
      label="email"
      placeholder="Email entreprise"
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
    <p>{{ auth.error }}</p>

    <div class="divider"></div>
    <p class="info">j'ai déja un compte?</p>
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
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authStore } from '~/stores/authStore.ts';
import type { Customer, RegisterPayload } from '~/stores/authStore.ts';

const asQueryString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

export default {
  components: { BaseInput, mainButton, secondButton },

  setup() {
    const router = useRouter();
    const route = useRoute();
    const auth = authStore();

    const desktopUrl = ref('');

    const payload = ref<Customer>({
      username: '',
      email: '',
      password: '',
    });

    const errorMessage = ref({
      email: '',
      username: '',
      password: '',
    });

    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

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
      if (!isFormValid()) return;

      const body: RegisterPayload = { ...payload.value };
      const codeChallenge = asQueryString(route.query.code_challenge);
      const state = asQueryString(route.query.state);
      const redirectUri = asQueryString(route.query.redirect_uri);

      if (codeChallenge && state && redirectUri) {
        body.code_challenge = codeChallenge;
        body.state = state;
        body.redirect_uri = redirectUri;
      }

      const response = await auth.Registration(body);
      if (!response) return;

      // Priorité au redirect_url validé et renvoyé par Django (kajate://auth/callback?code=...&state=...)
      const targetUrl = response.redirect_url || 'kajate://open';
      desktopUrl.value = targetUrl;
      window.location.href = targetUrl;
    }

    onMounted(() => {
      auth.error = '';
    });

    return { router, route, errorMessage, auth, payload, desktopUrl, register };
  },
};
</script>

<style scoped>
.form-title{
    padding: 1rem;
    width: 100%;
    color: var(--primary-color);
    font-size: 1.6rem;
}

.info{
    color: var(--secondary-color);
}
</style>