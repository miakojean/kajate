<template>
  <Teleport to="body">
    <div v-if="isOpen" class="modal-backdrop" @click.self="close">
      <div
        class="account-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
      >
        <div class="modal-header">
          <div>
            <h3 id="account-modal-title">{{ modalTitle }}</h3>
            <p class="modal-subtitle">{{ modalSubtitle }}</p>
          </div>
          <button
            type="button"
            class="close-btn"
            aria-label="Fermer"
            @click="close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form class="modal-form" @submit.prevent="handleSubmit">
          <!-- Assistant de suggestion de sous-compte (en création) -->
          <div v-if="!isEditMode" class="suggest-row">
            <div class="suggest-input-wrap">
              <label for="parent-code-input" class="field-label">
                Générer depuis un compte parent (optionnel)
              </label>
              <div class="suggest-controls">
                <input
                  id="parent-code-input"
                  v-model="parentCode"
                  type="text"
                  inputmode="numeric"
                  placeholder="ex. 4011, 411, 6052"
                  class="compact-input"
                />
                <button
                  type="button"
                  class="btn-suggest"
                  :disabled="!parentCode.trim() || !/^\d+$/.test(parentCode.trim()) || accountStore.isSuggesting"
                  @click="suggestCode"
                >
                  {{ accountStore.isSuggesting ? '...' : 'Suggérer' }}
                </button>
              </div>
            </div>
          </div>

          <BaseInput
            label="Numéro de compte"
            placeholder="ex. 401101"
            v-model="form.code"
            :errorMessage="fieldErrors.code"
          />

          <div v-if="detectedClassLabel" class="class-preview">
            <span class="class-dot" aria-hidden="true"></span>
            <span>{{ detectedClassLabel }}</span>
          </div>

          <BaseInput
            label="Intitulé"
            placeholder="ex. Fournisseur Electricité"
            v-model="form.label"
            :errorMessage="fieldErrors.label"
          />

          <div class="toggles-group">
            <label class="toggle-row">
              <div>
                <span class="toggle-title">Compte auxiliaire (tiers requis)</span>
                <span class="toggle-desc">Associer un client, fournisseur ou salarié à chaque écriture.</span>
              </div>
              <input
                v-model="form.requires_partner"
                type="checkbox"
                class="toggle-checkbox"
              />
            </label>

            <label class="toggle-row">
              <div>
                <span class="toggle-title">Compte actif</span>
                <span class="toggle-desc">Disponible lors de la saisie des écritures comptables.</span>
              </div>
              <input
                v-model="form.is_active"
                type="checkbox"
                class="toggle-checkbox"
              />
            </label>
          </div>

          <p v-if="serverError" class="error-banner" role="alert">
            {{ serverError }}
          </p>

          <div class="modal-actions">
            <button
              type="button"
              class="btn-secondary"
              :disabled="accountStore.isSaving"
              @click="close"
            >
              Annuler
            </button>
            <button
              type="submit"
              class="btn-primary"
              :disabled="accountStore.isSaving"
            >
              <span v-if="accountStore.isSaving" class="spinner" aria-hidden="true"></span>
              <span>{{ submitLabel }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import BaseInput from "../../inputs/BaseInput.vue";
import {
  useAccountStore,
  ACCOUNT_CLASS_LABELS,
  type Account,
  type AccountPresetType,
} from "../../../stores/accountStore";

export default {
  name: "AccountFormModal",
  components: {
    BaseInput,
  },
  props: {
    isOpen: {
      type: Boolean,
      default: false,
    },
    account: {
      type: Object as () => Account | null,
      default: null,
    },
    preset: {
      type: String as () => AccountPresetType,
      default: "general",
    },
  },
  emits: ["close", "saved"],
  setup(props, { emit }) {
    const accountStore = useAccountStore();

    const parentCode = ref("");
    const serverError = ref("");
    const fieldErrors = ref({
      code: "",
      label: "",
    });
    const form = ref({
      code: "",
      label: "",
      requires_partner: false,
      is_active: true,
    });

    const isEditMode = computed(() => Boolean(props.account));

    const modalTitle = computed(() => {
      if (isEditMode.value) return "Modifier le compte";
      if (props.preset === "supplier") return "Nouveau compte fournisseur";
      if (props.preset === "client") return "Nouveau compte client";
      return "Nouveau compte comptable";
    });

    const modalSubtitle = computed(() => {
      if (isEditMode.value && props.account) {
        return `Mise à jour du compte ${props.account.code} — ${props.account.label}`;
      }
      if (props.preset === "supplier") {
        return "Création d'un sous-compte auxiliaire rattaché à 4011.";
      }
      if (props.preset === "client") {
        return "Création d'un sous-compte auxiliaire rattaché à 411.";
      }
      return "Ajoutez un numéro de compte conforme au plan SYSCOHADA.";
    });

    const submitLabel = computed(() => {
      if (accountStore.isSaving) {
        return isEditMode.value ? "Enregistrement..." : "Création...";
      }
      return isEditMode.value ? "Enregistrer" : "Créer le compte";
    });

    const detectedClassLabel = computed(() => {
      const trimmed = form.value.code.trim();
      if (!trimmed || !/^[1-9]/.test(trimmed)) return "";
      const cls = Number(trimmed[0]);
      return ACCOUNT_CLASS_LABELS[cls] || "";
    });

    function resetErrors() {
      fieldErrors.value = { code: "", label: "" };
      serverError.value = "";
      accountStore.clearError();
    }

    async function suggestCode() {
      const cleanParent = parentCode.value.trim();
      if (!cleanParent || !/^\d+$/.test(cleanParent)) return;
      serverError.value = "";
      const suggested = await accountStore.suggestSubAccountCode(cleanParent);
      if (suggested) {
        form.value.code = suggested;
        fieldErrors.value.code = "";
      } else if (accountStore.error) {
        serverError.value = accountStore.error;
      }
    }

    async function hydrateForm() {
      resetErrors();

      if (props.account) {
        parentCode.value = "";
        form.value = {
          code: props.account.code,
          label: props.account.label,
          requires_partner: props.account.requires_partner,
          is_active: props.account.is_active,
        };
        return;
      }

      if (props.preset === "supplier") {
        parentCode.value = "4011";
        form.value = {
          code: "",
          label: "",
          requires_partner: true,
          is_active: true,
        };
        await suggestCode();
        return;
      }

      if (props.preset === "client") {
        parentCode.value = "411";
        form.value = {
          code: "",
          label: "",
          requires_partner: true,
          is_active: true,
        };
        await suggestCode();
        return;
      }

      parentCode.value = "";
      form.value = {
        code: "",
        label: "",
        requires_partner: false,
        is_active: true,
      };
    }

    watch(
      () => props.isOpen,
      (open) => {
        if (open) {
          void hydrateForm();
        }
      }
    );

    function validate(): boolean {
      fieldErrors.value = { code: "", label: "" };
      let isValid = true;

      const cleanCode = form.value.code.trim();
      const cleanLabel = form.value.label.trim();

      if (!cleanCode) {
        fieldErrors.value.code = "Veuillez saisir un numéro de compte.";
        isValid = false;
      } else if (!/^\d+$/.test(cleanCode)) {
        fieldErrors.value.code = "Le numéro doit contenir uniquement des chiffres.";
        isValid = false;
      } else if (cleanCode[0] === "0") {
        fieldErrors.value.code = "Le numéro doit commencer par un chiffre entre 1 et 9.";
        isValid = false;
      } else if (cleanCode.length > 20) {
        fieldErrors.value.code = "Maximum 20 chiffres.";
        isValid = false;
      }

      if (!cleanLabel) {
        fieldErrors.value.label = "Veuillez saisir un intitulé.";
        isValid = false;
      }

      return isValid;
    }

    async function handleSubmit() {
      if (accountStore.isSaving) return;
      serverError.value = "";
      if (!validate()) return;

      const payload = {
        code: form.value.code.trim(),
        label: form.value.label.trim(),
        requires_partner: form.value.requires_partner,
        is_active: form.value.is_active,
      };

      const saved = isEditMode.value && props.account
        ? await accountStore.updateAccount(props.account.id, payload)
        : await accountStore.createAccount(payload);

      if (saved) {
        emit("saved", { account: saved, isEdit: isEditMode.value });
      } else if (accountStore.error) {
        serverError.value = accountStore.error;
      }
    }

    function close() {
      if (accountStore.isSaving) return;
      resetErrors();
      emit("close");
    }

    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "Escape" && props.isOpen) {
        close();
      }
    }

    onMounted(() => {
      document.addEventListener("keydown", handleKeydown);
    });

    onBeforeUnmount(() => {
      document.removeEventListener("keydown", handleKeydown);
    });

    return {
      accountStore,
      parentCode,
      form,
      fieldErrors,
      serverError,
      isEditMode,
      modalTitle,
      modalSubtitle,
      submitLabel,
      detectedClassLabel,
      suggestCode,
      handleSubmit,
      close,
    };
  },
};
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 250;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(4px);
}

.account-modal-card {
  width: 100%;
  max-width: 470px;
  padding: 1.4rem;
  border-radius: 14px;
  background: var(--modal-background-color);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.modal-header h3 {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--font-color-secondary);
}

.modal-subtitle {
  margin-top: 0.2rem;
  font-size: 0.8rem;
  color: var(--gray-color);
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--gray-color);
  cursor: pointer;
  padding: 0.3rem;
  border-radius: 6px;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.close-btn:hover {
  color: var(--font-color-secondary);
  background: var(--button-hover-color);
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.suggest-row {
  padding: 0.75rem;
  border-radius: 10px;
  background: var(--frame-box-active);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.suggest-input-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field-label {
  font-size: 0.75rem;
  color: var(--gray-color);
}

.suggest-controls {
  display: flex;
  gap: 0.5rem;
}

.compact-input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--modal-background-second-color);
  color: var(--font-color-secondary);
  font-size: 0.82rem;
  outline: none;
}

.compact-input:focus {
  border-color: var(--steel-blue);
}

.btn-suggest {
  height: 34px;
  padding: 0 0.85rem;
  border-radius: 7px;
  border: 1px solid rgba(0, 166, 251, 0.35);
  background: rgba(0, 166, 251, 0.12);
  color: var(--fresh-sky);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}

.btn-suggest:hover:not(:disabled) {
  background: rgba(0, 166, 251, 0.22);
}

.btn-suggest:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.class-preview {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.76rem;
  color: var(--fresh-sky);
  margin-top: -0.45rem;
}

.class-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--fresh-sky);
}

.toggles-group {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.65rem 0.75rem;
  border-radius: 9px;
  background: var(--modal-background-second-color);
  cursor: pointer;
}

.toggle-title {
  display: block;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--font-color-secondary);
}

.toggle-desc {
  display: block;
  font-size: 0.72rem;
  color: var(--gray-color);
  margin-top: 0.1rem;
}

.toggle-checkbox {
  width: 17px;
  height: 17px;
  accent-color: var(--steel-blue);
  cursor: pointer;
  flex-shrink: 0;
}

.error-banner {
  padding: 0.6rem 0.8rem;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.8rem;
}

.modal-actions {
  margin-top: 0.25rem;
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
}

.btn-secondary,
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  height: 36px;
  padding: 0 1rem;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.btn-secondary {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--font-color-primary);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--button-hover-color);
  color: var(--font-color-tertiary);
}

.btn-primary {
  background: var(--baltic-blue);
  border: 1px solid rgba(0, 166, 251, 0.3);
  color: var(--font-color-tertiary);
}

.btn-primary:hover:not(:disabled) {
  background: var(--steel-blue);
}

.btn-secondary:disabled,
.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.spinner {
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  border-top-color: var(--font-color-tertiary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
