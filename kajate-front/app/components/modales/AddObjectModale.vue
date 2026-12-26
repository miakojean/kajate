<template>
    <transition name="fade">
        <div class="cart-modale-overlay" v-if="isOpen" @click.self="handleClose">
            <div class="modale-content">
                <!-- Header dynamique -->
                <div class="header-modale">
                    <div class="infos">
                        <slot name="header">
                            <h4>{{ modaleTitle }}</h4>
                            <p>{{ description }}</p>
                        </slot>
                    </div>
                    <button type="button" @click="handleClose" class="close-btn">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                            <path stroke-linecap="round" stroke-linejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                    </button>
                </div>

                <!-- Onglets Saisie manuelle / Import Excel -->
                <StateTab v-if="showTabs && !isSucces" @filter-change="handleState" />

                <!-- Corps avec injection par slots -->
                <div class="body-modale">
                    <!-- Slot 1 : Saisie manuelle -->
                    <template v-if="!isSucces && !isExcelFile">
                        <slot :on-succes="handleSucces" :on-cancel="handleClose">
                            <debtorForm
                                @succes="handleSucces"
                                @cancel="handleClose"
                            />
                        </slot>
                    </template>

                    <!-- Slot 2 : Import Excel -->
                    <template v-else-if="isExcelFile && !isSucces">
                        <slot name="excel" :on-succes="handleSucces" :on-cancel="handleClose">
                            <UploadForm
                                @succes="handleSucces"
                                @cancel="handleClose"
                            />
                        </slot>
                    </template>

                    <!-- Écran de succès commun -->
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
import { ref, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import mainButton from '../buttons/mainButton.vue';
import debtorForm from '../forms/debtorForm.vue';
import succesForm from '../forms/succesForm.vue';
import UploadForm from '../forms/uploadForm.vue';
import StateTab from '../navigation/stateTab.vue';

export default {
    name: 'AddObjectModale',
    components: {
        mainButton,
        debtorForm,
        succesForm,
        UploadForm,
        StateTab,
    },
    props: {
        isOpen: {
            type: Boolean,
            default: false,
        },
        modaleTitle: {
            type: String,
            default: 'Ajouter un débiteur',
        },
        description: {
            type: String,
            default: 'Renseignez les détails de votre débiteur',
        },
        showTabs: {
            type: Boolean,
            default: true,
        },
    },
    emits: ['close', 'succes'],
    setup(props, { emit }) {
        const router = useRouter();

        // State
        const isSucces = ref<boolean>(false);
        const isExcelFile = ref<boolean>(false);

        // Bascule Saisie manuelle <-> Import Excel via StateTab
        const handleState = () => {
            isExcelFile.value = !isExcelFile.value;
        };

        function handleSucces() {
            isSucces.value = true;
        }

        function handleSuccessClose() {
            isSucces.value = false;
            isExcelFile.value = false;
            emit('succes');
            emit('close');
        }

        function handleClose() {
            isSucces.value = false;
            isExcelFile.value = false;
            emit('close');
        }

        // Remet l'état à zéro à chaque ouverture
        watch(
            () => props.isOpen,
            (open) => {
                if (open) {
                    isSucces.value = false;
                    isExcelFile.value = false;
                }
            }
        );

        onMounted(() => {
            isExcelFile.value = false;
        });

        return {
            router,
            isSucces,
            isExcelFile,
            handleState,
            handleSucces,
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
    cursor: pointer;
}

/* ======= BODY ======= */
.body-modale {
    flex: 1;
    overflow-y: auto;
    padding: 0.5rem 0.75rem;
}

/* ANIMATION BASIQUE D'OUVERTURE */
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>