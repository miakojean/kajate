<template>
    <Teleport to="body">
        <div v-if="isOpen" class="modal-backdrop" @click.self="close">
            <div class="fy-modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <!-- En-tête -->
            <div class="modal-header">
                <div>
                <h3 id="modal-title">Nouvelle année fiscale</h3>
                <p class="modal-subtitle">Définissez la période de votre exercice comptable.</p>
                </div>
                <button type="button" class="close-btn" aria-label="Fermer" @click="close">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="w-4 h-4">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
                </button>
            </div>

            <!-- Formulaire -->
            <form class="modal-form" @submit.prevent="submit">
                <div class="field">
                <label for="fy-name">Libellé</label>
                <input
                    id="fy-name"
                    v-model="form.name"
                    type="text"
                    placeholder="ex. Exercice 2026"
                    required
                />
                </div>

                <div class="field-row">
                <div class="field">
                    <label for="fy-start">Date de début</label>
                    <input id="fy-start" v-model="form.start_date" type="date" required />
                </div>

                <div class="field">
                    <label for="fy-end">Date de fin</label>
                    <input id="fy-end" v-model="form.end_date" type="date" required />
                </div>
                </div>

                <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>

                <!-- Actions -->
                <div class="modal-actions">
                <button type="button" class="btn-secondary" :disabled="isLoading" @click="close">
                    Annuler
                </button>
                <button type="submit" class="btn-primary" :disabled="isLoading">
                    <span v-if="isLoading" class="spinner" aria-hidden="true"></span>
                    <span>{{ isLoading ? 'Création...' : 'Ajouter' }}</span>
                </button>
                </div>
            </form>
            </div>
        </div>
    </Teleport>
</template>

<script lang="ts">
import { defineComponent, ref, watch } from 'vue';

export interface FiscalYearPayload {
  name: string;
  start_date: string;
  end_date: string;
}

export default defineComponent({
  name: 'AddFiscalYearModal',
  props: {
    isOpen: {
      type: Boolean,
      default: false,
    },
    isLoading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['close', 'submit'],
  setup(props, { emit }) {
    const currentYear = new Date().getFullYear();
    const errorMsg = ref('');

    const form = ref<FiscalYearPayload>({
      name: `Exercice ${currentYear}`,
      start_date: `${currentYear}-01-01`,
      end_date: `${currentYear}-12-31`,
    });

    watch(
      () => props.isOpen,
      (open) => {
        if (open) {
          errorMsg.value = '';
        }
      }
    );

    function close() {
      emit('close');
    }

    function submit() {
      errorMsg.value = '';

      if (!form.value.name.trim()) {
        errorMsg.value = 'Veuillez saisir un libellé.';
        return;
      }

      if (form.value.start_date >= form.value.end_date) {
        errorMsg.value = 'La date de début doit être antérieure à la date de fin.';
        return;
      }

      emit('submit', {
        name: form.value.name.trim(),
        start_date: form.value.start_date,
        end_date: form.value.end_date,
      });
    }

    return {
      form,
      errorMsg,
      close,
      submit,
    };
  },
});
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
}

.fy-modal-card {
  width: 100%;
  max-width: 400px;
  padding: 1.35rem;
  border-radius: 14px;
  background: var(--modal-background-color);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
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
  font-size: 0.82rem;
  color: var(--gray-color);
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--gray-color);
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 6px;
  transition: color 0.15s ease, background 0.15s ease;
}

.close-btn:hover {
  color: var(--font-color-secondary);
  background: rgba(255, 255, 255, 0.06);
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field label {
  font-size: 0.8rem;
  color: var(--font-color-primary);
}

.field input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--modal-background-second-color);
  color: var(--font-color-secondary);
  font-size: 0.85rem;
  outline: none;
  transition: border-color 0.2s ease;
}

.field input:focus {
  border-color: rgba(255, 255, 255, 0.25);
}

.error-text {
  font-size: 0.8rem;
  color: #ef4444;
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
  padding: 0.55rem 1rem;
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--font-color-primary);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
}

.btn-primary {
  background: linear-gradient(180deg, #2d2d30 0%, #232326 100%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: var(--font-color-secondary);
}

.btn-primary:hover:not(:disabled) {
  background: linear-gradient(180deg, #36363a 0%, #2a2a2e 100%);
  border-color: rgba(255, 255, 255, 0.25);
}

.btn-secondary:disabled,
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner {
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.2);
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