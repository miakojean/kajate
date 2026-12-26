<template>
    <div class="main-list-wrapper">
        <!-- Barre d'outils : Filtres -->
        <div class="table-toolbar">
            <div class="filter-tabs">
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'ALL' }"
                    @click="statusFilter = 'ALL'"
                >
                    Toutes ({{ receivables.length }})
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'PENDING' }"
                    @click="statusFilter = 'PENDING'"
                >
                    En cours
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'OVERDUE' }"
                    @click="statusFilter = 'OVERDUE'"
                >
                    En retard
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'PAID' }"
                    @click="statusFilter = 'PAID'"
                >
                    Payées
                </button>
            </div>
        </div>

        <!-- État de chargement -->
        <div v-if="isLoading" class="state-box">
            <div class="spinner"></div>
            <p>Chargement des créances...</p>
        </div>

        <!-- État vide -->
        <div v-else-if="filteredReceivables.length === 0" class="state-box">
            <p class="empty-title">
                {{ receivables.length === 0 ? 'Aucune créance enregistrée' : 'Aucun résultat pour ce filtre' }}
            </p>
            <p class="empty-subtitle">
                {{
                    receivables.length === 0
                        ? 'Commencez par ajouter votre première créance pour démarrer le suivi.'
                        : 'Essayez de sélectionner un autre statut de créance.'
                }}
            </p>
            <button
                v-if="receivables.length === 0"
                type="button"
                class="primary-action-btn"
                @click="$emit('create')"
            >
                + Ajouter une créance
            </button>
        </div>

        <!-- Tableau des créances à hauteur fixe avec rebond en fin de liste -->
        <div
            v-else
            ref="tableContainerRef"
            class="table-container"
            @scroll="handleScroll"
            @wheel="handleWheel"
            @touchstart.passive="handleTouchStart"
            @touchmove.passive="handleTouchMove"
        >
            <table class="receivables-table">
                <thead>
                    <tr>
                        <th>Référence</th>
                        <th>Débiteur</th>
                        <th>Montant TTC</th>
                        <th class="col-dates">Émission / Échéance</th>
                        <th class="col-status">Statut</th>
                        <th class="col-description">Description</th>
                        <th class="text-right">Options</th>
                    </tr>
                </thead>
                <tbody :class="{ 'is-bouncing': isBouncing }">
                    <tr v-for="item in filteredReceivables" :key="item.id">
                        <td>
                            <div class="receivable-identity">
                                <span class="receivable-ref" :title="item.internal_reference">
                                    {{ item.internal_reference }}
                                </span>
                                <span v-if="getInvoiceNumber(item)" class="fne-tag">
                                    FNE : {{ getInvoiceNumber(item) }}
                                </span>
                            </div>
                        </td>

                        <td>
                            <span class="debtor-label">{{ getDebtorLabel(item) }}</span>
                        </td>

                        <td>
                            <strong class="amount-value">{{ formatAmount(item.amount_ttc) }}</strong>
                        </td>

                        <td class="col-dates">
                            <div class="dates-stack">
                                <span>Émise : {{ formatDate(item.invoice_date) }}</span>
                                <span :class="{ 'due-overdue': isItemOverdue(item) }">
                                    Échéance : {{ formatDate(item.due_date) }}
                                </span>
                            </div>
                        </td>

                        <td class="col-status">
                            <span class="badge" :class="getStatusBadgeClass(item)">
                                {{ getStatusLabel(item) }}
                            </span>
                        </td>

                        <td class="col-description">
                            <span class="description-text" :title="item.description">
                                {{ item.description || '—' }}
                            </span>
                        </td>

                        <td class="text-right">
                            <!-- Actions en ligne (Desktop >= 768px) -->
                            <div class="actions-group">
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Voir les détails"
                                    @click="$emit('view', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                    </svg>
                                </button>

                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Modifier"
                                    @click="$emit('edit', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                                    </svg>
                                </button>

                                <button
                                    type="button"
                                    class="icon-btn icon-btn--danger"
                                    title="Supprimer"
                                    @click="$emit('delete', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                    </svg>
                                </button>
                            </div>

                            <!-- Menu 3 points (Mobile < 768px) -->
                            <div class="mobile-options" @click.stop>
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Options"
                                    aria-label="Options"
                                    @click="toggleMenu(item.id || '', $event)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
                                    </svg>
                                </button>

                                <div
                                    v-if="openMenuId === item.id"
                                    class="options-dropdown"
                                    :style="dropdownStyle"
                                >
                                    <button type="button" class="dropdown-item" @click="selectAction('view', item)">
                                        Voir les détails
                                    </button>
                                    <button type="button" class="dropdown-item" @click="selectAction('edit', item)">
                                        Modifier
                                    </button>
                                    <button
                                        type="button"
                                        class="dropdown-item dropdown-item--danger"
                                        @click="selectAction('delete', item)"
                                    >
                                        Supprimer
                                    </button>
                                </div>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, type PropType, type CSSProperties } from 'vue';
import type { Receivable } from '~/stores/receivableStore';

export default {
    name: 'CreanceList',
    props: {
        receivables: {
            type: Array as PropType<Receivable[]>,
            required: true,
            default: () => [],
        },
        isLoading: {
            type: Boolean,
            default: false,
        },
    },
    emits: ['view', 'edit', 'delete', 'create'],
    setup(props, { emit }) {
        const statusFilter = ref<'ALL' | 'PENDING' | 'OVERDUE' | 'PAID'>('ALL');
        const openMenuId = ref<string | null>(null);
        const dropdownStyle = ref<CSSProperties>({});

        // Références et états pour le scroll & l'effet de rebond
        const tableContainerRef = ref<HTMLElement | null>(null);
        const isBouncing = ref(false);
        let wasAtBottom = false;
        let touchStartY = 0;
        let bounceTimeout: ReturnType<typeof setTimeout> | null = null;

        function isItemOverdue(item: Receivable): boolean {
            if (item.status === 'PAID' || item.status === 'CANCELLED') return false;
            if (item.status === 'OVERDUE') return true;
            const today = new Date().toISOString().split('T')[0];
            return Boolean(item.due_date && item.due_date < today);
        }

        const filteredReceivables = computed(() => {
            return props.receivables.filter((item) => {
                if (statusFilter.value === 'PAID') return item.status === 'PAID';
                if (statusFilter.value === 'OVERDUE') return isItemOverdue(item);
                if (statusFilter.value === 'PENDING') {
                    return item.status !== 'PAID' && item.status !== 'CANCELLED' && !isItemOverdue(item);
                }
                return true;
            });
        });

        // Remet le scroll en haut lors d'un changement de filtre
        watch(statusFilter, () => {
            closeMenu();
            wasAtBottom = false;
            if (tableContainerRef.value) {
                tableContainerRef.value.scrollTop = 0;
            }
        });

        function getDebtorLabel(item: Receivable): string {
            if (item.debtor_name) return item.debtor_name;
            if (typeof item.debtor === 'object' && item.debtor !== null) {
                return item.debtor.company_name;
            }
            return item.debtor_email || '—';
        }

        function getInvoiceNumber(item: Receivable): string | null {
            return item.electronic_invoice_number || item.normalized_invoice_number || null;
        }

        function formatAmount(value: number | string): string {
            const numeric = Number(value || 0);
            return `${new Intl.NumberFormat('fr-FR').format(numeric)} FCFA`;
        }

        function formatDate(dateStr?: string): string {
            if (!dateStr) return '—';
            const parsed = new Date(dateStr);
            if (Number.isNaN(parsed.getTime())) return dateStr;
            return parsed.toLocaleDateString('fr-FR');
        }

        function getStatusLabel(item: Receivable): string {
            if (item.status === 'PAID') return 'Payée';
            if (item.status === 'CANCELLED') return 'Annulée';
            if (isItemOverdue(item)) return 'En retard';
            if (item.status === 'PARTIAL') return 'Partielle';
            return 'En cours';
        }

        function getStatusBadgeClass(item: Receivable): string {
            if (item.status === 'PAID') return 'badge--paid';
            if (item.status === 'CANCELLED') return 'badge--neutral';
            if (isItemOverdue(item)) return 'badge--overdue';
            return 'badge--pending';
        }

        function triggerBounce() {
            if (isBouncing.value) return;
            isBouncing.value = true;
            if (bounceTimeout) clearTimeout(bounceTimeout);
            bounceTimeout = setTimeout(() => {
                isBouncing.value = false;
            }, 450);
        }

        function isAtBottom(el: HTMLElement): boolean {
            return el.scrollHeight > el.clientHeight && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
        }

        function handleScroll() {
            closeMenu();
            const el = tableContainerRef.value;
            if (!el) return;

            const atBottom = isAtBottom(el);
            if (atBottom && !wasAtBottom) {
                triggerBounce();
            }
            wasAtBottom = atBottom;
        }

        function handleWheel(event: WheelEvent) {
            const el = tableContainerRef.value;
            if (!el) return;

            if (event.deltaY > 0 && isAtBottom(el)) {
                triggerBounce();
            }
        }

        function handleTouchStart(event: TouchEvent) {
            touchStartY = event.touches[0]?.clientY ?? 0;
        }

        function handleTouchMove(event: TouchEvent) {
            const el = tableContainerRef.value;
            if (!el) return;

            const currentY = event.touches[0]?.clientY ?? 0;
            const deltaY = touchStartY - currentY;

            if (deltaY > 15 && isAtBottom(el)) {
                triggerBounce();
            }
        }

        function toggleMenu(id: string, event: MouseEvent) {
            if (!id || openMenuId.value === id) {
                openMenuId.value = null;
                return;
            }

            const btn = event.currentTarget as HTMLElement;
            const rect = btn.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;

            dropdownStyle.value =
                spaceBelow < 140
                    ? {
                          bottom: `${window.innerHeight - rect.top + 6}px`,
                          right: `${window.innerWidth - rect.right}px`,
                      }
                    : {
                          top: `${rect.bottom + 6}px`,
                          right: `${window.innerWidth - rect.right}px`,
                      };

            openMenuId.value = id;
        }

        function closeMenu() {
            openMenuId.value = null;
        }

        function selectAction(action: 'view' | 'edit' | 'delete', item: Receivable) {
            closeMenu();
            emit(action, item);
        }

        onMounted(() => {
            document.addEventListener('click', closeMenu);
        });

        onUnmounted(() => {
            document.removeEventListener('click', closeMenu);
            if (bounceTimeout) clearTimeout(bounceTimeout);
        });

        return {
            statusFilter,
            openMenuId,
            dropdownStyle,
            tableContainerRef,
            isBouncing,
            filteredReceivables,
            isItemOverdue,
            getDebtorLabel,
            getInvoiceNumber,
            formatAmount,
            formatDate,
            getStatusLabel,
            getStatusBadgeClass,
            handleScroll,
            handleWheel,
            handleTouchStart,
            handleTouchMove,
            toggleMenu,
            selectAction,
        };
    },
};
</script>

<style scoped>
.main-list-wrapper {
    width: 100%;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 0.75rem;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

/* Toolbar & Filtres */
.table-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
}

.filter-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    background: #f1f5f9;
    padding: 0.25rem;
    border-radius: 0.55rem;
}

.filter-tab {
    padding: 0.4rem 0.8rem;
    font-size: 0.82rem;
    font-weight: 500;
    color: #475569;
    background: transparent;
    border: none;
    border-radius: 0.4rem;
    cursor: pointer;
    transition: all 0.2s ease;
}

.filter-tab.active {
    background: var(--primary-color);
    color: #ffffff;
}

/* States */
.state-box {
    height: 420px;
    padding: 2rem 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.5rem;
    color: #64748b;
}

.empty-title {
    font-size: 1rem;
    font-weight: 600;
    color: #1e293b;
}

.empty-subtitle {
    font-size: 0.875rem;
    max-width: 400px;
}

.primary-action-btn {
    margin-top: 0.5rem;
    padding: 0.55rem 1rem;
    background: var(--primary-color);
    color: #ffffff;
    border: none;
    border-radius: 0.5rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
}

.spinner {
    width: 28px;
    height: 28px;
    border: 3px solid #e2e8f0;
    border-top-color: var(--primary-color);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

/* Table à hauteur fixe + Overflow */
.table-container {
    width: 100%;
    height: 420px;
    overflow-y: auto;
    overflow-x: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
    scrollbar-color: #cbd5e1 transparent;
    border: 1px solid #f1f5f9;
    border-radius: 0.5rem;
}

.table-container::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

.table-container::-webkit-scrollbar-thumb {
    background-color: #cbd5e1;
    border-radius: 999px;
}

.receivables-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 0.875rem;
}

.receivables-table thead th {
    position: sticky;
    top: 0;
    z-index: 10;
    padding: 0.75rem 0.85rem;
    background: #f8fafc;
    color: #475569;
    font-weight: 600;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    box-shadow: inset 0 -1px 0 #e2e8f0;
    white-space: nowrap;
}

.receivables-table tbody {
    will-change: transform;
}

.receivables-table tbody.is-bouncing {
    animation: end-of-list-bounce 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes end-of-list-bounce {
    0% {
        transform: translateY(0);
    }
    30% {
        transform: translateY(-12px);
    }
    60% {
        transform: translateY(5px);
    }
    82% {
        transform: translateY(-2px);
    }
    100% {
        transform: translateY(0);
    }
}

.receivables-table td {
    padding: 0.85rem;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: middle;
}

.receivables-table tbody tr:hover {
    background: color-mix(in srgb, var(--primary-color) 4%, transparent);
}

.receivable-identity {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
}

.receivable-ref {
    font-weight: 600;
    color: #0f172a;
}

.fne-tag {
    font-size: 0.75rem;
    color: #64748b;
}

.debtor-label {
    font-weight: 500;
    color: #1e293b;
}

.amount-value {
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
}

.dates-stack {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.8rem;
    white-space: nowrap;
}

.due-overdue {
    color: #dc2626;
    font-weight: 600;
}

.badge {
    display: inline-block;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
}

.badge--pending {
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    color: var(--primary-color);
}

.badge--paid {
    background: #dcfce7;
    color: #15803d;
}

.badge--overdue {
    background: #fee2e2;
    color: #dc2626;
}

.badge--neutral {
    background: #f1f5f9;
    color: #475569;
}

.description-text {
    display: inline-block;
    max-width: 180px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.text-right {
    text-align: right;
}

.actions-group {
    display: flex;
    justify-content: flex-end;
    gap: 0.35rem;
}

.icon-btn {
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #475569;
    border-radius: 0.45rem;
    cursor: pointer;
    transition: all 0.15s ease;
}

.icon-btn svg {
    width: 16px;
    height: 16px;
}

.icon-btn:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 8%, transparent);
}

.icon-btn--danger:hover {
    border-color: #ef4444;
    color: #ef4444;
    background: #fef2f2;
}

/* Menu mobile 3 points (masqué sur desktop) */
.mobile-options {
    display: none;
}

.options-dropdown {
    position: fixed;
    min-width: 155px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 0.55rem;
    box-shadow: 0 10px 20px rgba(15, 23, 42, 0.14);
    padding: 0.3rem;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    z-index: 950;
}

.dropdown-item {
    width: 100%;
    padding: 0.5rem 0.7rem;
    text-align: left;
    font-size: 0.83rem;
    font-weight: 500;
    color: #334155;
    background: transparent;
    border: none;
    border-radius: 0.4rem;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
}

.dropdown-item:hover {
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    color: var(--primary-color);
}

.dropdown-item--danger {
    color: #dc2626;
}

.dropdown-item--danger:hover {
    background: #fef2f2;
    color: #dc2626;
}

/* ==================== RESPONSIVE PROGRESSIF ==================== */
@media (max-width: 1120px) {
    .col-description {
        display: none;
    }
}

@media (max-width: 960px) {
    .col-dates {
        display: none;
    }
}

@media (max-width: 767px) {
    .col-status {
        display: none;
    }

    .table-container,
    .state-box {
        height: 360px;
    }

    .receivables-table th,
    .receivables-table td {
        padding: 0.7rem 0.5rem;
    }

    .receivable-ref {
        display: inline-block;
        max-width: 125px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .actions-group {
        display: none;
    }

    .mobile-options {
        display: inline-flex;
        justify-content: flex-end;
    }
}
</style>