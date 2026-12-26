<template>
    <section class="main__section">
        <div class="first__content flex flex-col gap-6">
            <!-- En-tête -->
            <div class="title__section">
                <div>
                    <h4>{{ title }}</h4>
                    <p class="welcome-text">Bienvenue {{ auth.user?.username }}</p>
                </div>

                <div>
                    <button type="button" class="btn-add" @click="openCreateModal">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span>Nouvelle créance</span>
                    </button>
                </div>
            </div>

            <!-- Cartes récapitulatives -->
            <div class="cards__section">
                <div v-for="card in cardsData" :key="card.title" class="stat-card">
                    <span class="stat-title">{{ card.title }}</span>
                    <strong class="stat-value">{{ card.amount }}</strong>
                </div>
            </div>

            <!-- Message d'erreur global du store -->
            <div v-if="receivable.error" class="error-banner">
                <span>{{ receivable.error }}</span>
                <button type="button" class="retry-btn" @click="receivable.fetchReceivables()">
                    Réessayer
                </button>
            </div>
        </div>

        <!-- Liste des créances -->
        <CreanceList
            :receivables="receivable.receivables"
            :isLoading="receivable.isLoading"
            @create="openCreateModal"
            @view="handleViewReceivable"
            @edit="handleEditReceivable"
            @delete="handleDeleteReceivable"
        />

        <!-- Modale d'ajout (manuel + import Excel) -->
        <AddObjectModale
            :is-open="isReceivableModaleOpen"
            modale-title="Ajouter une créance"
            description="Renseignez les détails de la créance ou importez un fichier Excel"
            @close="isReceivableModaleOpen = false"
            @succes="isReceivableModaleOpen = false"
        >
            <!-- Onglet 1 : Saisie manuelle -->
            <template #default="{ onSucces, onCancel }">
                <CreancesForms
                    @succes="onSucces"
                    @cancel="onCancel"
                />
            </template>

            <!-- Onglet 2 : Import Excel -->
            <template #excel="{ onSucces, onCancel }">
                <ReceivalUploadFile
                    @succes="onSucces"
                    @cancel="onCancel"
                />
            </template>
        </AddObjectModale>

        <!-- Modale de suppression -->
        <DeleteModale
            :isOpen="isDeleteModaleOpen"
            title="Supprimer la créance"
            description="Vous êtes sur le point de supprimer la créance"
            :item-name="receivableToDelete?.internal_reference || ''"
            :is-loading="receivable.isSubmitting"
            @confirm="confirmDeleteReceivable"
            @close="closeDeleteModal"
        />

        <!-- Modale de modification -->
        <EditObjectModale
            :is-open="isEditModaleOpen"
            modale-title="Modifier la créance"
            description="Mettez à jour les informations de la facture"
            @close="closeEditModal"
            @succes="closeEditModal"
        >
            <template #default="{ onSucces, onCancel }">
                <EditCreanceForm
                    :edit-receivable="selectedReceivable"
                    @succes="onSucces"
                    @cancel="onCancel"
                />
            </template>
        </EditObjectModale>
    </section>
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import { authStore, receivableStore } from '#imports';
import type { Receivable } from '~/stores/receivableStore';
import CreanceList from '~/components/lists/creanceList.vue';
import AddObjectModale from '~/components/modales/AddObjectModale.vue';
import DeleteModale from '~/components/modales/deleteModale.vue';
import EditObjectModale from '~/components/modales/editObjectModale.vue';
import CreancesForms from '~/components/forms/creancesForms.vue';
import ReceivalUploadFile from '~/components/forms/receivalUploadFile.vue';
import EditCreanceForm from '~/components/forms/editCreanceFrom.vue';

export default {
    name: 'CreanceSection',
    props: {
        title: {
            type: String,
            required: false,
            default: 'Mes créances',
        },
    },
    components: {
        CreanceList,
        AddObjectModale,
        DeleteModale,
        EditObjectModale,
        CreancesForms,
        ReceivalUploadFile,
        EditCreanceForm,
    },
    setup() {
        const auth = authStore();
        const receivable = receivableStore();

        const selectedReceivable = ref<Receivable | null>(null);
        const receivableToDelete = ref<Receivable | null>(null);

        // États des modales
        const isReceivableModaleOpen = ref<boolean>(false);
        const isDeleteModaleOpen = ref<boolean>(false);
        const isEditModaleOpen = ref<boolean>(false);

        const cardsData = computed(() => [
            { title: 'Total créances', amount: receivable.totalReceivables },
            {
                title: 'Montant total',
                amount: `${new Intl.NumberFormat('fr-FR').format(receivable.totalAmount)} FCFA`,
            },
            { title: 'En retard', amount: receivable.overdueCount },
            { title: 'Payées', amount: receivable.paidCount },
        ]);

        // Création
        function openCreateModal() {
            selectedReceivable.value = null;
            isReceivableModaleOpen.value = true;
        }

        // Consultation (à relier à votre modale de détail si créée)
        function handleViewReceivable(item: Receivable) {
            selectedReceivable.value = item;
        }

        // Édition
        function handleEditReceivable(item: Receivable) {
            selectedReceivable.value = { ...item };
            receivable.currentReceivable = { ...item };
            isEditModaleOpen.value = true;
        }

        function closeEditModal() {
            isEditModaleOpen.value = false;
            selectedReceivable.value = null;
            receivable.currentReceivable = null;
        }

        // Suppression
        function handleDeleteReceivable(item: Receivable) {
            receivableToDelete.value = item;
            isDeleteModaleOpen.value = true;
        }

        function closeDeleteModal() {
            if (receivable.isSubmitting) return;
            isDeleteModaleOpen.value = false;
            receivableToDelete.value = null;
        }

        async function confirmDeleteReceivable() {
            if (!receivableToDelete.value?.id) return;
            const deleted = await receivable.deleteReceivable(receivableToDelete.value.id);
            if (deleted) {
                isDeleteModaleOpen.value = false;
                receivableToDelete.value = null;
            }
        }

        onMounted(async () => {
            await receivable.fetchReceivables();
        });

        return {
            auth,
            receivable,
            cardsData,
            isReceivableModaleOpen,
            isDeleteModaleOpen,
            isEditModaleOpen,
            receivableToDelete,
            selectedReceivable,
            openCreateModal,
            handleViewReceivable,
            handleEditReceivable,
            closeEditModal,
            handleDeleteReceivable,
            closeDeleteModal,
            confirmDeleteReceivable,
        };
    },
};
</script>

<style scoped>
.main__section {
    width: 100%;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.first__content h4 {
    font-size: 1.35rem;
    font-weight: 600;
    color: var(--primary-color);
}

.welcome-text {
    font-size: 0.875rem;
    color: #64748b;
    margin-top: 0.15rem;
}

.title__section {
    width: 100%;
    padding: 0.25rem 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
}

.btn-add {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 1.1rem;
    background: var(--primary-color);
    color: #ffffff;
    border: none;
    border-radius: 0.6rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 0.2s ease, transform 0.1s ease;
}

.btn-add svg {
    width: 18px;
    height: 18px;
}

.btn-add:hover {
    opacity: 0.92;
}

.cards__section {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
}

.stat-card {
    background: var(--card-background, #f8fafc);
    border: 1px solid #e2e8f0;
    padding: 1rem 1.25rem;
    border-radius: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.stat-title {
    font-size: 0.85rem;
    color: #64748b;
    font-weight: 500;
}

.stat-value {
    font-size: 1.5rem;
    font-weight: 700;
    color: #0f172a;
}

.error-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem 1rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
    border-radius: 0.6rem;
    font-size: 0.875rem;
}

.retry-btn {
    padding: 0.35rem 0.75rem;
    background: #ffffff;
    border: 1px solid #fca5a5;
    color: #b91c1c;
    border-radius: 0.4rem;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
}
</style>