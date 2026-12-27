<template>
  <div v-if="isWaitingBrowser || isExchanging" class="flex flex-col gap-4">
    <h4>{{ isExchanging ? 'Connexion en cours…' : 'Finalisez dans votre navigateur' }}</h4>
    <p v-if="errorMsg">{{ errorMsg }}</p>
    <FormButton
      v-if="!isExchanging"
      type="button"
      label="Annuler"
      @click="cancelWaiting"
      :isIcon="false"
    />
  </div>

  <form v-else @submit.prevent="openAuthPage('/auth/login')" class="flex flex-col gap-4">
    <h4>Se connecter</h4>
    <p v-if="errorMsg">{{ errorMsg }}</p>
    <FormButton />
    <div class="divider divider-info">Pas de compte ?</div>
    <FormButtonSdn
      type="button"
      label="Inscription"
      @click="openAuthPage('/auth/register')"
    />
  </form>
</template>

<script lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { openUrl } from '@tauri-apps/plugin-opener';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { createPkcePair, buildAuthUrl, DESKTOP_REDIRECT_URI } from '../../plugins/pkce'
import BaseInput from '../inputs/BaseInput.vue';
import FormButton from '../buttons/formButton.vue';
import FormButtonSdn from '../buttons/formButtonSdn.vue';

const AUTH_WEB_URL = 'http://localhost:3000'; // ton front Nuxt
const API_BASE_URL = 'http://127.0.0.1:8000/account'; // adapte si tu as basculé sur /api/account

function parseCallback(rawUrl: string): { code: string; state: string } | null {
  const withoutHash = rawUrl.split('#')[0];
  const qIndex = withoutHash.indexOf('?');
  const base = (qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash).replace(/\/+$/, '');

  // Ignore les ouvertures simples comme kajate://open
  if (base.toLowerCase() !== DESKTOP_REDIRECT_URI.toLowerCase()) {
    return null;
  }

  const params = new URLSearchParams(qIndex >= 0 ? withoutHash.slice(qIndex + 1) : '');
  const code = params.get('code');
  const state = params.get('state');
  if (!code || !state) return null;

  return { code, state };
}

export default {
  components: { BaseInput, FormButton, FormButtonSdn },

  setup() {
    const isWaitingBrowser = ref(false);
    const isExchanging = ref(false);
    const errorMsg = ref('');
    const pendingPkce = ref<{ codeVerifier: string; state: string } | null>(null);
    let unlistenDeepLink: UnlistenFn | null = null;

    async function openAuthPage(path: '/auth/login' | '/auth/register') {
      errorMsg.value = '';
      try {
        const pkce = await createPkcePair();
        pendingPkce.value = {
          codeVerifier: pkce.codeVerifier,
          state: pkce.state,
        };
        isWaitingBrowser.value = true;

        const url = buildAuthUrl(AUTH_WEB_URL, path, {
          codeChallenge: pkce.codeChallenge,
          state: pkce.state,
        });
        await openUrl(url);
      } catch (err: unknown) {
        console.error("Impossible d'ouvrir le navigateur :", err);
        errorMsg.value = "Impossible d'ouvrir le navigateur. Réessaie.";
        isWaitingBrowser.value = false;
        pendingPkce.value = null;
      }
    }

    async function handleDeepLink(rawUrl: string) {
      const callback = parseCallback(rawUrl);
      if (!callback || isExchanging.value) return;

      const currentPkce = pendingPkce.value;
      if (!currentPkce) {
        errorMsg.value = "Aucune session d'authentification en cours. Relance la connexion.";
        return;
      }
      if (callback.state !== currentPkce.state) {
        errorMsg.value = 'État de sécurité (state) invalide. Relance la connexion.';
        pendingPkce.value = null;
        isWaitingBrowser.value = false;
        return;
      }

      isExchanging.value = true;
      errorMsg.value = '';

      try {
        const res = await fetch(`${API_BASE_URL}/token/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: callback.code,
            code_verifier: currentPkce.codeVerifier,
            redirect_uri: DESKTOP_REDIRECT_URI,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Échec de l'échange PKCE.");
        }

        // TODO : enregistrer data.access, data.refresh (trousseau sécurisé en prod) et data.user
        // dans ton store auth desktop, puis naviguer vers le tableau de bord
        console.log('Connecté avec succès :', data.user);
      } catch (err: unknown) {
        console.error('Erreur PKCE :', err);
        errorMsg.value = err instanceof Error ? err.message : 'Échec de la connexion.';
      } finally {
        pendingPkce.value = null;
        isWaitingBrowser.value = false;
        isExchanging.value = false;
      }
    }

    function cancelWaiting() {
      pendingPkce.value = null;
      isWaitingBrowser.value = false;
      errorMsg.value = '';
    }

    onMounted(async () => {
      unlistenDeepLink = await listen<string>('deep-link-url', (event) => {
        void handleDeepLink(event.payload);
      });
    });

    onUnmounted(() => {
      if (unlistenDeepLink) {
        unlistenDeepLink();
        unlistenDeepLink = null;
      }
    });

    return {
      isWaitingBrowser,
      isExchanging,
      errorMsg,
      openAuthPage,
      cancelWaiting,
    };
  },
};
</script>

<style scoped>

h4{
  color: var(--font-color-primary);
}

form{
  width: 100%;
  max-width: 500px;

}

form h4{
  color: var(--font-color-primary);
}

.divider{
  color: aqua;
}

.divider::before,
.divider::after {
  height: 1px;
  border-radius: 9999px;
}

.divider::before {
  background: linear-gradient(to left, aqua, transparent);
}

.divider::after {
  background: linear-gradient(to right, aqua, transparent);
}
</style>
