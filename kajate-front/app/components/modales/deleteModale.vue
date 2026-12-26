<template>
    <teleport to="body">
        <transition name="modal-fade">
            <div
                v-if="isOpen"
                class="delete-modal-overlay"
                role="dialog"
                aria-modal="true"
                :aria-labelledby="titleId"
                @click.self="handleClose"
            >
                <div class="delete-modal-card">
                    <!-- Icône d'avertissement triangulaire -->
                    <div class="warning-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                        </svg>
                    </div>

                    <!-- Titre -->
                    <h3 :id="titleId" class="modal-title">
                        {{ title }}
                    </h3>

                    <!-- Message de confirmation -->
                    <p class="modal-description">
                        {{ description }}
                        <span v-if="itemName" class="item-highlight">« {{ itemName }} »</span>
                    </p>

                    <!-- Boutons d'action (Carte de gauche) -->
                    <div class="modal-actions">
                        <button
                            type="button"
                            class="btn-keep"
                            :disabled="isLoading"
                            @click="handleClose"
                        >
                            {{ cancelLabel }}
                        </button>

                        <button
                            type="button"
                            class="btn-delete"
                            :disabled="isLoading"
                            @click="$emit('confirm')"
                        >
                            <span v-if="isLoading" class="btn-spinner" aria-hidden="true"></span>
                            <span>{{ isLoading ? 'Suppression...' : confirmLabel }}</span>
                        </button>
                    </div>
                </div>
            </div>
        </transition>
    </teleport>
</template>

<script lang="ts">
import { onMounted, onUnmounted } from 'vue';

export default {
    name: 'DeleteConfirmModal',
    props: {
        isOpen: {
            type: Boolean,
            default: false,
        },
        title: {
            type: String,
            default: 'Supprimer le débiteur',
        },
        description: {
            type: String,
            default: 'Vous êtes sur le point de supprimer',
        },
        itemName: {
            type: String,
            default: '',
        },
        cancelLabel: {
            type: String,
            default: 'Non, conserver',
        },
        confirmLabel: {
            type: String,
            default: 'Oui, supprimer !',
        },
        isLoading: {
            type: Boolean,
            default: false,
        },
    },
    emits: ['close', 'confirm'],
    setup(props, { emit }) {
        const titleId = `delete-modal-title-${Math.random().toString(36).slice(2, 8)}`;

        function handleClose() {
            if (props.isLoading) return;
            emit('close');
        }

        function handleKeydown(event: KeyboardEvent) {
            if (event.key === 'Escape' && props.isOpen) {
                handleClose();
            }
        }

        onMounted(() => {
            document.addEventListener('keydown', handleKeydown);
        });

        onUnmounted(() => {
            document.removeEventListener('keydown', handleKeydown);
        });

        return {
            titleId,
            handleClose,
        };
    },
};
</script>

<style scoped>
/* ==================== OVERLAY FLOU OPTIMISÉ ==================== */
.delete-modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background-color: rgba(15, 23, 42, 0.42);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
    cursor: pointer;
    will-change: opacity;
}

/* ==================== CARTE MODALE ==================== */
.delete-modal-card {
    width: 100%;
    max-width: 390px;
    background: #ffffff;
    border-radius: 18px;
    padding: 1.75rem 1.5rem 1.5rem;
    box-shadow: 0 18px 30px -10px rgba(15, 23, 42, 0.16);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    cursor: default;
    will-change: transform, opacity;
    transform: translateZ(0);
}

/* Icône d'alerte */
.warning-icon {
    width: 44px;
    height: 44px;
    color: #ef4444;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.65rem;
}

.warning-icon svg {
    width: 38px;
    height: 38px;
}

/* Textes */
.modal-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.3;
}

.modal-description {
    margin: 0.55rem 0 1.5rem;
    font-size: 0.9rem;
    color: #475569;
    line-height: 1.45;
}

.item-highlight {
    font-weight: 600;
    color: #0f172a;
}

/* ==================== BOUTONS ==================== */
.modal-actions {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
}

.btn-keep,
.btn-delete {
    height: 42px;
    padding: 0 1rem;
    border: none;
    border-radius: 8px;
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    transition: background-color 0.15s ease, opacity 0.15s ease;
}

.btn-keep {
    font-weight: 400;
    background-color: #f1f5f9;
    color: #1e293b;
}

.btn-keep:hover:not(:disabled) {
    background-color: #e2e8f0;
}

.btn-delete {
    background-color: #ef4444;
    color: #ffffff;
}

.btn-delete:hover:not(:disabled) {
    background-color: #dc2626;
}

.btn-keep:disabled,
.btn-delete:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}

/* Spinner de chargement */
.btn-spinner {
    width: 15px;
    height: 15px;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #ffffff;
    border-radius: 50%;
    animation: spin 0.65s linear infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

/* ==================== TRANSITIONS FLUIDES (60 FPS) ==================== */
.modal-fade-enter-active {
    transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-fade-leave-active {
    transition: opacity 0.14s ease-in;
}

.modal-fade-enter-active .delete-modal-card {
    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease-out;
}

.modal-fade-leave-active .delete-modal-card {
    transition: transform 0.14s ease-in, opacity 0.14s ease-in;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
    opacity: 0;
}

.modal-fade-enter-from .delete-modal-card {
    opacity: 0;
    transform: scale3d(0.96, 0.96, 1) translate3d(0, 8px, 0);
}

.modal-fade-leave-to .delete-modal-card {
    opacity: 0;
    transform: scale3d(0.97, 0.97, 1);
}
</style>