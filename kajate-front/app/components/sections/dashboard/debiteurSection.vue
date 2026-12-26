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
                        <span>Nouveau débiteur</span>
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
            <div v-if="debtor.error" class="error-banner">
                <span>{{ debtor.error }}</span>
                <button type="button" class="retry-btn" @click="debtor.fetchDebtors()">
                    Réessayer
                </button>
            </div>
        </div>

        <!-- Liste des débiteurs -->
        <DebtorList
            :debtors="debtor.debtors"
            :isLoading="debtor.isLoading"
            @create="openCreateModal"
            @view="handleViewDebtor"
            @edit="handleEditDebtor"
            @delete="handleDeleteDebtor"
        />

        <!-- Modale d'ajout (manuel + import Excel) -->
        <AddObjectModale
            :is-open="isDebtModaleOpen"
            @close="isDebtModaleOpen = false"
            @succes="isDebtModaleOpen = false"
        />

        <!-- Modale de suppression -->
        <DeleteModale
            :isOpen="isDeleteModaleOpen"
            title="Supprimer le débiteur"
            description="Vous êtes sur le point de supprimer le débiteur"
            :item-name="debtorToDelete?.company_name || ''"
            :is-loading="debtor.isSubmitting"
            @confirm="confirmDeleteDebtor"
            @close="closeDeleteModal"
        />

        <!-- Modale de modification -->
        <EditObjectModale
            :is-open="isEditModaleOpen"
            :debtor="selectedDebtor"
            @close="closeEditModal"
            @succes="closeEditModal"
        />
    </section>
</template>

<script lang="ts">
import { ref, computed, onMounted } from 'vue';
import { authStore, debtorStore } from '#imports';
import type { Debtor } from '../../../stores/debterStore';
import DebtorList from '~/components/lists/debtorList.vue';
import AddObjectModale from '~/components/modales/AddObjectModale.vue';
import DeleteModale from '~/components/modales/deleteModale.vue';
import EditObjectModale from '~/components/modales/editObjectModale.vue';

export default {
    name: 'DebiteurSection',
    props: {
        title: {
            type: String,
            required: false,
            default: 'Mes débiteurs',
        },
    },
    components: {
        DebtorList,
        AddObjectModale,
        DeleteModale,
        EditObjectModale,
    },
    setup() {
        const auth = authStore();
        const debtor = debtorStore();

        const selectedDebtor = ref<Debtor | null>(null);
        const debtorToDelete = ref<Debtor | null>(null);

        // États des modales
        const isDebtModaleOpen = ref<boolean>(false);
        const isDeleteModaleOpen = ref<boolean>(false);
        const isEditModaleOpen = ref<boolean>(false);

        const cardsData = computed(() => [
            { title: 'Total débiteurs', amount: debtor.totalDebtors },
            { title: 'Entreprises', amount: debtor.companiesCount },
            { title: 'Particuliers', amount: debtor.individualsCount },
        ]);

        // Création
        function openCreateModal() {
            selectedDebtor.value = null;
            isDebtModaleOpen.value = true;
        }

        // Consultation (à relier à votre modale de détail si créée)
        function handleViewDebtor(item: Debtor) {
            selectedDebtor.value = item;
        }

        // Édition
        function handleEditDebtor(item: Debtor) {
            selectedDebtor.value = { ...item };
            debtor.currentDebtor = { ...item };
            isEditModaleOpen.value = true;
        }

        function closeEditModal() {
            isEditModaleOpen.value = false;
            selectedDebtor.value = null;
        }

        // Suppression
        function handleDeleteDebtor(item: Debtor) {
            debtorToDelete.value = item;
            isDeleteModaleOpen.value = true;
        }

        function closeDeleteModal() {
            if (debtor.isSubmitting) return;
            isDeleteModaleOpen.value = false;
            debtorToDelete.value = null;
        }

        async function confirmDeleteDebtor() {
            if (!debtorToDelete.value?.id) return;
            const deleted = await debtor.deleteDebtor(debtorToDelete.value.id);
            if (deleted) {
                isDeleteModaleOpen.value = false;
                debtorToDelete.value = null;
            }
        }

        onMounted(async () => {
            await debtor.fetchDebtors();
        });

        return {
            auth,
            debtor,
            cardsData,
            isDebtModaleOpen,
            isDeleteModaleOpen,
            isEditModaleOpen,
            debtorToDelete,
            selectedDebtor,
            openCreateModal,
            handleViewDebtor,
            handleEditDebtor,
            closeEditModal,
            handleDeleteDebtor,
            closeDeleteModal,
            confirmDeleteDebtor,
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