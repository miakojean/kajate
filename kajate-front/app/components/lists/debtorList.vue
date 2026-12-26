<template>
    <div class="main-list-wrapper">
        <!-- Barre d'outils : Filtres -->
        <div class="table-toolbar">
            <div class="filter-tabs">
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: typeFilter === 'ALL' }"
                    @click="typeFilter = 'ALL'"
                >
                    Tous ({{ debtors.length }})
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: typeFilter === 'COMPANY' }"
                    @click="typeFilter = 'COMPANY'"
                >
                    Entreprises
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: typeFilter === 'INDIVIDUAL' }"
                    @click="typeFilter = 'INDIVIDUAL'"
                >
                    Particuliers
                </button>
            </div>
        </div>

        <!-- État de chargement -->
        <div v-if="isLoading" class="state-box">
            <div class="spinner"></div>
            <p>Chargement des débiteurs...</p>
        </div>

        <!-- État vide -->
        <div v-else-if="filteredDebtors.length === 0" class="state-box">
            <p class="empty-title">
                {{ debtors.length === 0 ? 'Aucun débiteur enregistré' : 'Aucun résultat pour ce filtre' }}
            </p>
            <p class="empty-subtitle">
                {{
                    debtors.length === 0
                        ? 'Commencez par ajouter votre premier débiteur pour suivre ses créances.'
                        : 'Essayez de sélectionner un autre type de débiteur.'
                }}
            </p>
            <button
                v-if="debtors.length === 0"
                type="button"
                class="primary-action-btn"
                @click="$emit('create')"
            >
                + Ajouter un débiteur
            </button>
        </div>

        <!-- Tableau des débiteurs à hauteur fixe avec rebond en fin de liste -->
        <div
            v-else
            ref="tableContainerRef"
            class="table-container"
            @scroll="handleScroll"
            @wheel="handleWheel"
            @touchstart.passive="handleTouchStart"
            @touchmove.passive="handleTouchMove"
        >
            <table class="debtors-table">
                <thead>
                    <tr>
                        <th>Raison sociale</th>
                        <th>Type</th>
                        <th class="col-contact">Contact</th>
                        <th class="col-phone">Téléphone & WhatsApp</th>
                        <th class="col-email">Email</th>
                        <th class="col-address">Adresse</th>
                        <th class="text-right">Options</th>
                    </tr>
                </thead>
                <tbody :class="{ 'is-bouncing': isBouncing }">
                    <tr v-for="debtor in filteredDebtors" :key="debtor.id">
                        <td>
                            <div class="debtor-identity">
                                <span class="debtor-name" :title="debtor.company_name">
                                    {{ debtor.company_name }}
                                </span>
                                <span v-if="debtor.is_company && debtor.taxpayer_account" class="ncc-tag">
                                    NCC : {{ debtor.taxpayer_account }}
                                </span>
                            </div>
                        </td>

                        <td>
                            <span
                                class="badge"
                                :class="debtor.is_company ? 'badge--company' : 'badge--individual'"
                            >
                                {{ debtor.is_company ? 'Entreprise' : 'Particulier' }}
                            </span>
                        </td>

                        <td class="col-contact">
                            <span>{{ debtor.representant_name || '—' }}</span>
                        </td>

                        <td class="col-phone">
                            <div class="contact-phones">
                                <span v-if="debtor.phone_number">
                                    {{ debtor.phone_number }}
                                </span>
                                <a
                                    v-if="debtor.whatsapp_number"
                                    :href="formatWhatsAppUrl(debtor.whatsapp_number)"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="whatsapp-link"
                                    title="Contacter sur WhatsApp"
                                >
                                    WhatsApp : {{ debtor.whatsapp_number }}
                                </a>
                                <span v-if="!debtor.phone_number && !debtor.whatsapp_number" class="muted">
                                    —
                                </span>
                            </div>
                        </td>

                        <td class="col-email">
                            <a :href="`mailto:${debtor.email}`" class="email-link">
                                {{ debtor.email }}
                            </a>
                        </td>

                        <td class="col-address">
                            <span class="address-text" :title="debtor.mailing_address">
                                {{ debtor.mailing_address || '—' }}
                            </span>
                        </td>

                        <td class="text-right">
                            <!-- Actions en ligne (Desktop >= 768px) -->
                            <div class="actions-group">
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Voir les détails"
                                    @click="$emit('view', debtor)"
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
                                    @click="$emit('edit', debtor)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                                    </svg>
                                </button>

                                <button
                                    type="button"
                                    class="icon-btn icon-btn--danger"
                                    title="Supprimer"
                                    @click="$emit('delete', debtor)"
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
                                    @click="toggleMenu(debtor.id, $event)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
                                    </svg>
                                </button>

                                <div
                                    v-if="openMenuId === debtor.id"
                                    class="options-dropdown"
                                    :style="dropdownStyle"
                                >
                                    <button type="button" class="dropdown-item" @click="selectAction('view', debtor)">
                                        Voir les détails
                                    </button>
                                    <button type="button" class="dropdown-item" @click="selectAction('edit', debtor)">
                                        Modifier
                                    </button>
                                    <button
                                        type="button"
                                        class="dropdown-item dropdown-item--danger"
                                        @click="selectAction('delete', debtor)"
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
import type { Debtor } from '../../stores/debterStore';

export default {
    name: 'DebtorList',
    props: {
        debtors: {
            type: Array as PropType<Debtor[]>,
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
        const typeFilter = ref<'ALL' | 'COMPANY' | 'INDIVIDUAL'>('ALL');
        const openMenuId = ref<string | null>(null);
        const dropdownStyle = ref<CSSProperties>({});

        // Références et états pour le scroll & l'effet de rebond
        const tableContainerRef = ref<HTMLElement | null>(null);
        const isBouncing = ref(false);
        let wasAtBottom = false;
        let touchStartY = 0;
        let bounceTimeout: ReturnType<typeof setTimeout> | null = null;

        const filteredDebtors = computed(() => {
            return props.debtors.filter((debtor) => {
                if (typeFilter.value === 'COMPANY' && !debtor.is_company) return false;
                if (typeFilter.value === 'INDIVIDUAL' && debtor.is_company) return false;
                return true;
            });
        });

        // Remet le scroll en haut lors d'un changement de filtre
        watch(typeFilter, () => {
            closeMenu();
            wasAtBottom = false;
            if (tableContainerRef.value) {
                tableContainerRef.value.scrollTop = 0;
            }
        });

        function formatWhatsAppUrl(phone: string): string {
            const digits = phone.replace(/\D/g, '');
            return `https://wa.me/${digits}`;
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

            // Glissement vers le haut (demande la suite) alors qu'on est déjà tout en bas
            if (deltaY > 15 && isAtBottom(el)) {
                triggerBounce();
            }
        }

        function toggleMenu(id: string, event: MouseEvent) {
            if (openMenuId.value === id) {
                openMenuId.value = null;
                return;
            }

            const btn = event.currentTarget as HTMLElement;
            const rect = btn.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;

            // Position fixe pour éviter que le menu soit coupé par l'overflow du tableau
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

        function selectAction(action: 'view' | 'edit' | 'delete', debtor: Debtor) {
            closeMenu();
            emit(action, debtor);
        }

        onMounted(() => {
            document.addEventListener('click', closeMenu);
        });

        onUnmounted(() => {
            document.removeEventListener('click', closeMenu);
            if (bounceTimeout) clearTimeout(bounceTimeout);
        });

        return {
            typeFilter,
            openMenuId,
            dropdownStyle,
            tableContainerRef,
            isBouncing,
            filteredDebtors,
            formatWhatsAppUrl,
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

.debtors-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 0.875rem;
}

.debtors-table thead th {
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

.debtors-table tbody {
    will-change: transform;
}

.debtors-table tbody.is-bouncing {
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

.debtors-table td {
    padding: 0.85rem;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: middle;
}

.debtors-table tbody tr:hover {
    background: color-mix(in srgb, var(--primary-color) 4%, transparent);
}

.debtor-identity {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
}

.debtor-name {
    font-weight: 600;
    color: #0f172a;
}

.ncc-tag {
    font-size: 0.75rem;
    color: #64748b;
}

.badge {
    display: inline-block;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
}

.badge--company {
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    color: var(--primary-color);
}

.badge--individual {
    background: #f1f5f9;
    color: #475569;
}

.contact-phones {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.82rem;
}

.whatsapp-link {
    color: #15803d;
    text-decoration: none;
    font-weight: 500;
}

.whatsapp-link:hover {
    text-decoration: underline;
}

.email-link {
    color: var(--primary-color);
    text-decoration: none;
}

.email-link:hover {
    text-decoration: underline;
}

.address-text {
    display: inline-block;
    max-width: 180px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.muted {
    color: #94a3b8;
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
    .col-address {
        display: none;
    }
}

@media (max-width: 960px) {
    .col-email,
    .col-contact {
        display: none;
    }
}

@media (max-width: 767px) {
    .col-phone {
        display: none;
    }

    .table-container,
    .state-box {
        height: 360px;
    }

    .debtors-table th,
    .debtors-table td {
        padding: 0.7rem 0.5rem;
    }

    .debtor-name {
        display: inline-block;
        max-width: 145px;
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