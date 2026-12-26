<template>
    <form @submit.prevent="AddDebtor" class="debtor-form" novalidate>
        <BaseCheckboxe
            v-model="payload.is_company"
            label="Type de débiteur"
            :errorMessage="errorMessage.is_company"
            @change="handleTypeChange"
        />

        <div class="input-wrapper">
            <BaseInput
                v-model="payload.company_name"
                :label="payload.is_company ? 'Raison sociale *' : 'Nom complet *'"
                :placeholder="payload.is_company ? 'Ex: Ivoire Tech SARL' : 'Entrer le nom du débiteur'"
                :errorMessage="errorMessage.company_name"
            />

            <BaseInput
                v-if="payload.is_company"
                v-model="payload.taxpayer_account"
                label="Compte contribuable (NCC) *"
                placeholder="Ex: 2145896K"
                type="text"
                :errorMessage="errorMessage.taxpayer_account"
            />

            <BaseInput
                v-model="payload.representant_name"
                label="Personne à contacter"
                placeholder="Nom du représentant ou contact"
                type="text"
                :errorMessage="errorMessage.representant_name"
            />

            <BaseInput
                v-model="payload.email"
                label="Email *"
                placeholder="email@debiteur.com"
                type="email"
                :errorMessage="errorMessage.email"
            />

            <BaseInput
                v-model="payload.phone_number"
                label="Numéro de téléphone *"
                placeholder="+225 07 00 00 00 00"
                type="text"
                :errorMessage="errorMessage.phone_number"
            />

            <BaseInput
                v-model="payload.whatsapp_number"
                label="Numéro WhatsApp"
                placeholder="+225 07 00 00 00 00"
                type="text"
                :errorMessage="errorMessage.whatsapp_number"
            />

            <BaseInput
                v-model="payload.mailing_address"
                class="full-span"
                label="Adresse postale *"
                placeholder="Adresse géographique ou postale du débiteur"
                type="text"
                :errorMessage="errorMessage.mailing_address"
            />
        </div>

        <p v-if="debt.error" class="server-error" role="alert">
            {{ debt.error }}
        </p>

        <div class="w-full flex justify-end gap-4 mt-4">
            <button type="button" class="cancel-one" @click="$emit('cancel')">
                Annuler
            </button>
            <mainButton
                :isLoading="debt.isSubmitting || debt.isLoading"
                label="Nouveau débiteur"
            />
        </div>
    </form>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import BaseInput from '../inputs/BaseInput.vue';
import BaseCheckboxe from '../inputs/BaseCheckboxe.vue';
import mainButton from '../buttons/mainButton.vue';
import { debtorStore } from '#imports';

interface DebtorFormState {
    is_company: boolean;
    company_name: string;
    representant_name: string;
    whatsapp_number: string;
    phone_number: string;
    email: string;
    mailing_address: string;
    taxpayer_account: string;
}

interface DebtorErrorMessage {
    is_company: string;
    company_name: string;
    representant_name: string;
    whatsapp_number: string;
    phone_number: string;
    email: string;
    mailing_address: string;
    taxpayer_account: string;
}

const initialPayload = (): DebtorFormState => ({
    is_company: false,
    company_name: '',
    representant_name: '',
    whatsapp_number: '',
    phone_number: '',
    email: '',
    mailing_address: '',
    taxpayer_account: '',
});

const initialErrors = (): DebtorErrorMessage => ({
    is_company: '',
    company_name: '',
    representant_name: '',
    whatsapp_number: '',
    phone_number: '',
    email: '',
    mailing_address: '',
    taxpayer_account: '',
});

export default {
    name: 'DebtorForm',
    components: {
        BaseInput,
        BaseCheckboxe,
        mainButton,
    },
    emits: ['succes', 'cancel'],
    setup(_, { emit }) {
        const debt = debtorStore();

        const payload = ref<DebtorFormState>(initialPayload());
        const errorMessage = ref<DebtorErrorMessage>(initialErrors());

        const handleTypeChange = (isCompany: boolean) => {
            payload.value.is_company = isCompany;
            if (!isCompany) {
                payload.value.taxpayer_account = '';
                errorMessage.value.taxpayer_account = '';
            }
        };

        const validateForm = (): boolean => {
            errorMessage.value = initialErrors();
            let isValid = true;

            if (!payload.value.company_name.trim()) {
                errorMessage.value.company_name = payload.value.is_company
                    ? 'Veuillez renseigner la raison sociale.'
                    : 'Veuillez associer un nom au débiteur.';
                isValid = false;
            } else if (payload.value.company_name.trim().length < 3) {
                errorMessage.value.company_name = 'Le nom doit contenir au moins 3 caractères.';
                isValid = false;
            }

            if (payload.value.is_company && !payload.value.taxpayer_account.trim()) {
                errorMessage.value.taxpayer_account =
                    'Le numéro de compte contribuable est obligatoire pour une entreprise.';
                isValid = false;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!payload.value.email.trim()) {
                errorMessage.value.email = 'Veuillez entrer une adresse email.';
                isValid = false;
            } else if (!emailRegex.test(payload.value.email.trim())) {
                errorMessage.value.email = 'Veuillez entrer une adresse email valide.';
                isValid = false;
            }

            if (!payload.value.mailing_address.trim()) {
                errorMessage.value.mailing_address = "Veuillez entrer l'adresse de votre débiteur.";
                isValid = false;
            }

            if (!payload.value.phone_number.trim()) {
                errorMessage.value.phone_number = 'Veuillez entrer un numéro de téléphone.';
                isValid = false;
            }

            return isValid;
        };

        async function AddDebtor() {
            if (!validateForm()) return;

            const response = await debt.addDebtor({
                is_company: payload.value.is_company,
                company_name: payload.value.company_name.trim(),
                representant_name: payload.value.representant_name.trim(),
                whatsapp_number: payload.value.whatsapp_number.trim(),
                phone_number: payload.value.phone_number.trim(),
                email: payload.value.email.trim().toLowerCase(),
                mailing_address: payload.value.mailing_address.trim(),
                taxpayer_account: payload.value.is_company
                    ? payload.value.taxpayer_account.trim()
                    : null,
            });

            if (response) {
                payload.value = initialPayload();
                errorMessage.value = initialErrors();
                emit('succes', response);
            }
        }

        onMounted(() => {
            debt.error = '';
        });

        return {
            debt,
            payload,
            errorMessage,
            handleTypeChange,
            AddDebtor,
        };
    },
};
</script>

<style scoped>
.debtor-form {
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