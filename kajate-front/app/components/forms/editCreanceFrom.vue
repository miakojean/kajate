<template>
    <form @submit.prevent="handleSubmit" class="receivable-form" novalidate>
        <div class="input-wrapper">
            <!-- Sélection du débiteur -->
            <div class="field-group full-span">
                <label class="field-label" for="edit-debtor-select">Débiteur *</label>
                <select
                    id="edit-debtor-select"
                    v-model="payload.debtor"
                    class="base-select"
                    :class="{ 'has-error': Boolean(errorMessage.debtor) }"
                >
                    <option value="" disabled>
                        {{ debtStore.isLoading ? 'Chargement des débiteurs...' : 'Sélectionner un débiteur' }}
                    </option>
                    <option
                        v-for="d in debtStore.debtors"
                        :key="d.id"
                        :value="d.id"
                    >
                        {{ d.company_name }} ({{ d.email }})
                    </option>
                </select>
                <span v-if="errorMessage.debtor" class="field-error" role="alert">
                    {{ errorMessage.debtor }}
                </span>
            </div>

            <BaseInput
                v-model="payload.internal_reference"
                label="Référence interne *"
                placeholder="Ex: FAC-2026-001"
                type="text"
                :errorMessage="errorMessage.internal_reference"
            />

            <BaseInput
                v-model="payload.electronic_invoice_number"
                label="N° Facture normalisée (FNE) *"
                placeholder="Ex: FNE-CI-9845120"
                type="text"
                :errorMessage="errorMessage.electronic_invoice_number"
            />

            <BaseInput
                v-model="payload.invoice_date"
                label="Date de facture *"
                type="date"
                :errorMessage="errorMessage.invoice_date"
            />

            <BaseInput
                v-model="payload.due_date"
                label="Date d'échéance *"
                type="date"
                :errorMessage="errorMessage.due_date"
            />

            <BaseInput
                v-model="payload.amount_ttc"
                class="full-span"
                label="Montant TTC (FCFA) *"
                placeholder="Ex: 1500000"
                type="number"
                :errorMessage="errorMessage.amount_ttc"
            />

            <BaseInput
                v-model="payload.description"
                class="full-span"
                label="Description *"
                placeholder="Description de ce qui a été vendu"
                type="text"
                :errorMessage="errorMessage.description"
            />
        </div>

        <p v-if="receivable.error" class="server-error" role="alert">
            {{ receivable.error }}
        </p>

        <div class="w-full flex justify-end gap-4 mt-4">
            <button type="button" class="cancel-one" @click="handleCancel">
                Annuler
            </button>
            <mainButton
                :isLoading="receivable.isSubmitting || receivable.isLoading"
                :label="isEditMode ? 'Enregistrer les modifications' : 'Nouvelle créance'"
            />
        </div>
    </form>
</template>

<script lang="ts">
import { ref, computed, watch, onMounted, type PropType } from 'vue';
import BaseInput from '../inputs/BaseInput.vue';
import mainButton from '../buttons/mainButton.vue';
import { debtorStore, receivableStore } from '#imports';
import type { Receivable } from '#imports';

interface ReceivableFormState {
    debtor: string;
    internal_reference: string;
    electronic_invoice_number: string;
    invoice_date: string;
    due_date: string;
    amount_ttc: string;
    description: string;
}

interface ReceivableErrorMessage {
    debtor: string;
    internal_reference: string;
    electronic_invoice_number: string;
    invoice_date: string;
    due_date: string;
    amount_ttc: string;
    description: string;
}

const getTodayDate = (): string => new Date().toISOString().split('T')[0];

const initialPayload = (): ReceivableFormState => ({
    debtor: '',
    internal_reference: '',
    electronic_invoice_number: '',
    invoice_date: getTodayDate(),
    due_date: '',
    amount_ttc: '',
    description: '',
});

const initialErrors = (): ReceivableErrorMessage => ({
    debtor: '',
    internal_reference: '',
    electronic_invoice_number: '',
    invoice_date: '',
    due_date: '',
    amount_ttc: '',
    description: '',
});

export default {
    name: 'EditCreanceForm',
    components: {
        BaseInput,
        mainButton,
    },
    props: {
        editReceivable: {
            type: Object as PropType<Receivable | null>,
            default: null,
        },
    },
    emits: ['succes', 'cancel'],
    setup(props, { emit }) {
        const receivable = receivableStore();
        const debtStore = debtorStore();

        const payload = ref<ReceivableFormState>(initialPayload());
        const errorMessage = ref<ReceivableErrorMessage>(initialErrors());

        // Utilise la prop editReceivable en priorité, sinon bascule sur currentReceivable du store
        const activeReceivable = computed<Receivable | null>(() => {
            if (props.editReceivable && props.editReceivable.id) {
                return props.editReceivable;
            }
            const storeCurrent = (receivable as any).currentReceivable;
            if (storeCurrent && storeCurrent.id) {
                return storeCurrent;
            }
            return null;
        });

        const isEditMode = computed(() => Boolean(activeReceivable.value?.id));

        const extractDebtorId = (debtorField: any): string => {
            if (!debtorField) return '';
            if (typeof debtorField === 'object' && debtorField.id) {
                return String(debtorField.id);
            }
            return String(debtorField);
        };

        const formatDateForInput = (dateValue?: string | null): string => {
            if (!dateValue) return '';
            return String(dateValue).split('T')[0];
        };

        const populateForm = (receivableData: Receivable | null) => {
            errorMessage.value = initialErrors();
            receivable.error = null;

            if (receivableData && receivableData.id) {
                payload.value = {
                    debtor: extractDebtorId(receivableData.debtor),
                    internal_reference: receivableData.internal_reference ?? '',
                    electronic_invoice_number: receivableData.electronic_invoice_number ?? '',
                    invoice_date: formatDateForInput(receivableData.invoice_date) || getTodayDate(),
                    due_date: formatDateForInput(receivableData.due_date),
                    amount_ttc:
                        receivableData.amount_ttc !== undefined && receivableData.amount_ttc !== null
                            ? String(receivableData.amount_ttc)
                            : '',
                    description: receivableData.description ?? '',
                };
            } else {
                payload.value = initialPayload();
            }
        };

        watch(
            activeReceivable,
            (newReceivable) => {
                populateForm(newReceivable);
            },
            { immediate: true, deep: true }
        );

        const validateForm = (): boolean => {
            errorMessage.value = initialErrors();
            let isValid = true;

            if (!payload.value.debtor) {
                errorMessage.value.debtor = 'Veuillez sélectionner un débiteur.';
                isValid = false;
            }

            if (!payload.value.internal_reference.trim()) {
                errorMessage.value.internal_reference = 'Veuillez renseigner la référence interne.';
                isValid = false;
            }

            if (!payload.value.electronic_invoice_number.trim()) {
                errorMessage.value.electronic_invoice_number =
                    'Veuillez renseigner le numéro de facture normalisée.';
                isValid = false;
            }

            if (!payload.value.invoice_date) {
                errorMessage.value.invoice_date = 'Veuillez entrer la date de la facture.';
                isValid = false;
            }

            if (!payload.value.due_date) {
                errorMessage.value.due_date = "Veuillez entrer la date d'échéance.";
                isValid = false;
            } else if (
                payload.value.invoice_date &&
                payload.value.due_date < payload.value.invoice_date
            ) {
                errorMessage.value.due_date =
                    "La date d'échéance ne peut pas être antérieure à la date de facture.";
                isValid = false;
            }

            const amount = Number(payload.value.amount_ttc);
            if (!payload.value.amount_ttc || Number.isNaN(amount) || amount <= 0) {
                errorMessage.value.amount_ttc = 'Veuillez entrer un montant TTC supérieur à 0.';
                isValid = false;
            }

            if (!payload.value.description.trim()) {
                errorMessage.value.description = 'Veuillez décrire ce qui a été vendu.';
                isValid = false;
            }

            return isValid;
        };

        async function handleSubmit() {
            if (!validateForm()) return;

            const cleanData = {
                debtor: payload.value.debtor,
                internal_reference: payload.value.internal_reference.trim(),
                electronic_invoice_number: payload.value.electronic_invoice_number.trim(),
                invoice_date: payload.value.invoice_date,
                due_date: payload.value.due_date,
                amount_ttc: Number(payload.value.amount_ttc),
                description: payload.value.description.trim(),
            };

            const targetId = activeReceivable.value?.id;
            const response =
                isEditMode.value && targetId
                    ? await receivable.updateReceivable(targetId, cleanData)
                    : await receivable.addReceivable(cleanData);

            if (response) {
                if (!isEditMode.value) {
                    payload.value = initialPayload();
                } else if ('currentReceivable' in receivable) {
                    (receivable as any).currentReceivable = null;
                }
                errorMessage.value = initialErrors();
                emit('succes', response);
            }
        }

        function handleCancel() {
            errorMessage.value = initialErrors();
            receivable.error = null;
            if ('currentReceivable' in receivable) {
                (receivable as any).currentReceivable = null;
            }
            emit('cancel');
        }

        onMounted(async () => {
            if (debtStore.debtors.length === 0) {
                await debtStore.fetchDebtors();
            }
            populateForm(activeReceivable.value);
        });

        return {
            receivable,
            debtStore,
            payload,
            errorMessage,
            isEditMode,
            handleSubmit,
            handleCancel,
        };
    },
};
</script>

<style scoped>
.receivable-form {
    width: 100%;
    padding: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.input-wrapper {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.field-group {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.field-label {
    font-size: 0.85rem;
    font-weight: 500;
    color: #334155;
}

.base-select {
    width: 100%;
    padding: 0.6rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.45rem;
    background-color: #ffffff;
    font-size: 0.9rem;
    color: #0f172a;
    outline: none;
    transition: border-color 0.15s ease;
}

.base-select:focus {
    border-color: var(--primary-color);
}

.base-select.has-error {
    border-color: #ef4444;
}

.field-error {
    color: #ef4444;
    font-size: 0.8rem;
}

.server-error {
    color: #ef4444;
    font-size: 0.85rem;
    margin: 0;
}

.cancel-one {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 50%;
    background: var(--second-white);
    color: var(--primary-color);
    padding: 0.5rem;
    font-size: 0.9rem;
    font-weight: 600;
    border: none;
    border-radius: 0.4rem;
    cursor: pointer;
}

@media (min-width: 1024px) {
    .input-wrapper {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.75rem;
    }

    .full-span {
        grid-column: 1 / -1;
    }
}
</style>