<template>
    <transition name="fade">
        <div class="cart-modale-overlay" v-if="isOpen" @click.self="handleClose">
            <div class="modale-content">
                <!-- En-tête personnalisable -->
                <div class="header-modale">
                    <div class="infos">
                        <slot name="header">
                            <h4>{{ modaleTitle }}</h4>
                            <p v-if="description">{{ description }}</p>
                        </slot>
                    </div>
                    <button type="button" @click="handleClose" class="close-btn" aria-label="Fermer">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                            <path stroke-linecap="round" stroke-linejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                    </button>
                </div>

                <!-- Corps : injection du formulaire via slot scopé -->
                <div class="body-modale">
                    <template v-if="!isSucces">
                        <slot :on-succes="handleFormSuccess" :on-cancel="handleClose">
                            <!-- Fallback par défaut pour conserver la compatibilité existante -->
                            <EditDebtForm
                                :edit-debtor="debtor"
                                @succes="handleFormSuccess"
                                @cancel="handleClose"
                            />
                        </slot>
                    </template>

                    <succesForm
                        v-else
                        @close-modale="handleSuccessClose"
                    />
                </div>

                <div class="footer-modale">
                    <slot name="footer" />
                </div>
            </div>
        </div>
    </transition>
</template>

<script lang="ts">
import { ref, watch, type PropType } from 'vue';
import type { Debtor } from '../../../stores/debterStore';
import EditDebtForm from '../forms/editDebtForm.vue';
import succesForm from '../forms/succesForm.vue';

export default {
    name: 'EditObjectModale',
    components: {
        EditDebtForm,
        succesForm,
    },
    props: {
        isOpen: {
            type: Boolean,
            default: false,
        },
        debtor: {
            type: Object as PropType<Debtor | null>,
            default: null,
        },
        modaleTitle: {
            type: String,
            default: 'Modifier infos débiteur',
        },
        description: {
            type: String,
            default: 'Renseignez les détails de votre débiteur',
        },
    },
    emits: ['close', 'succes'],
    setup(props, { emit }) {
        const isSucces = ref<boolean>(false);
        const updatedItem = ref<any>(null);

        // Réinitialise l'état de succès à chaque ouverture de la modale
        watch(
            () => props.isOpen,
            (open) => {
                if (open) {
                    isSucces.value = false;
                    updatedItem.value = null;
                }
            }
        );

        function handleFormSuccess(response?: any) {
            updatedItem.value = response ?? null;
            isSucces.value = true;
        }

        function handleSuccessClose() {
            isSucces.value = false;
            emit('succes', updatedItem.value);
            emit('close');
        }

        function handleClose() {
            isSucces.value = false;
            emit('close');
        }

        return {
            isSucces,
            handleFormSuccess,
            handleSuccessClose,
            handleClose,
        };
    },
};
</script>

<style scoped>
/* ======= OVERLAY SANS FLOU (Performant) ======= */
.cart-modale-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.65);
    z-index: 1000;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 1rem;
}

/* ======= BOÎTE MODALE (Mobile & Tablette < 1024px) ======= */
.modale-content {
    background-color: #fff;
    border-radius: 12px;
    width: 97%;
    max-width: 600px;
    height: 80vh;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    overflow: hidden;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}

/* ======= ORDINATEUR (>= 1024px) ======= */
@media (min-width: 1024px) {
    .cart-modale-overlay {
        justify-content: flex-end;
        align-items: stretch;
        padding: 0;
    }

    .modale-content {
        width: 40%;
        max-width: none;
        height: 98vh;
        max-height: 100vh;
        border-radius: 4px;
        margin: 0.4rem;
        padding: 1rem;
    }
}

/* ======= HEADER ======= */
.header-modale {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.2rem;
    border-bottom: 1px solid #eee;
}

.header-modale h4 {
    font-size: 1.2rem;
    font-weight: 500;
    color: var(--primary-color);
}

.header-modale p {
    font-size: 0.9rem;
    font-weight: 400;
    color: #505152;
}

.header-modale button {
    color: var(--primary-color);
    cursor: pointer;
    transition: ease-in 0.1s;
}

.header-modale button:hover {
    color: var(--error-color);
    transform: scale(1.05);
}

/* ======= BODY SCROLLABLE ======= */
.body-modale {
    flex: 1;
    overflow-y: auto;
    padding: 0.75rem 1rem;
}

/* ANIMATION D'OUVERTURE */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>