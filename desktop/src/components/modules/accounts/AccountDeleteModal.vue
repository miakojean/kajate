<template>
  <Teleport to="body">
    <div v-if="isOpen && account" class="modal-backdrop" @click.self="close">
      <div
        class="delete-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
      >
        <div class="modal-header">
          <h3 id="delete-account-title">Supprimer ce compte ?</h3>
          <p class="modal-subtitle">
            Le compte <strong class="code-highlight">{{ account.code }}</strong> —
            {{ account.label }} sera définitivement supprimé de votre plan comptable.
          </p>
        </div>

        <p v-if="accountStore.error" class="error-banner" role="alert">
          {{ accountStore.error }}
        </p>

        <div class="modal-actions">
          <button
            type="button"
            class="btn-secondary"
            :disabled="isBusy"
            @click="close"
          >
            Annuler
          </button>

          <button
            v-if="account.is_active"
            type="button"
            class="btn-neutral"
            :disabled="isBusy"
            @click="handleDeactivate"
          >
            Désactiver à la place
          </button>

          <button
            type="button"
            class="btn-danger"
            :disabled="isBusy"
            @click="handleDelete"
          >
            <span v-if="accountStore.isDeleting" class="spinner" aria-hidden="true"></span>
            <span>{{ accountStore.isDeleting ? 'Suppression...' : 'Supprimer' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script lang="ts">
import { computed, onMounted, onBeforeUnmount } from "vue";
import { useAccountStore, type Account } from "../../../stores/accountStore";

export default {
  name: "AccountDeleteModal",
  props: {
    isOpen: {
      type: Boolean,
      default: false,
    },
    account: {
      type: Object as () => Account | null,
      default: null,
    },
  },
  emits: ["close", "deleted", "deactivated"],
  setup(props, { emit }) {
    const accountStore = useAccountStore();

    const isBusy = computed(() => accountStore.isDeleting || accountStore.isSaving);

    function close() {
      if (isBusy.value) return;
      accountStore.clearError();
      emit("close");
    }

    async function handleDelete() {
      if (!props.account || isBusy.value) return;
      const ok = await accountStore.deleteAccount(props.account.id);
      if (ok) {
        emit("deleted", props.account);
      }
    }

    async function handleDeactivate() {
      if (!props.account || isBusy.value) return;
      const updated = await accountStore.updateAccount(props.account.id, {
        is_active: false,
      });
      if (updated) {
        emit("deactivated", updated);
      }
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
      isBusy,
      close,
      handleDelete,
      handleDeactivate,
    };
  },
};
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 260;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(4px);
}

.delete-modal-card {
  width: 100%;
  max-width: 440px;
  padding: 1.4rem;
  border-radius: 14px;
  background: var(--modal-background-color);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.modal-header h3 {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--font-color-secondary);
}

.modal-subtitle {
  margin-top: 0.45rem;
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--font-color-primary);
}

.code-highlight {
  color: var(--fresh-sky);
  font-variant-numeric: tabular-nums;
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
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.btn-secondary,
.btn-neutral,
.btn-danger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  height: 36px;
  padding: 0 0.95rem;
  border-radius: 8px;
  font-size: 0.8rem;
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

.btn-neutral {
  background: var(--modal-background-second-color);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--font-color-secondary);
}

.btn-neutral:hover:not(:disabled) {
  background: var(--active-color);
}

.btn-danger {
  background: #c42b1c;
  border: 1px solid #dc2626;
  color: var(--font-color-tertiary);
}

.btn-danger:hover:not(:disabled) {
  background: #dc2626;
}

.btn-secondary:disabled,
.btn-neutral:disabled,
.btn-danger:disabled {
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
