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
                    Toutes ({{ reminders.length }})
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'TODAY' }"
                    @click="statusFilter = 'TODAY'"
                >
                    À traiter aujourd’hui ({{ todayReminders.length }})
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'SCHEDULED' }"
                    @click="statusFilter = 'SCHEDULED'"
                >
                    Programmées
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'SENT' }"
                    @click="statusFilter = 'SENT'"
                >
                    Envoyées / Lues
                </button>
                <button
                    type="button"
                    class="filter-tab"
                    :class="{ active: statusFilter === 'FAILED' }"
                    @click="statusFilter = 'FAILED'"
                >
                    En échec
                </button>
            </div>
        </div>

        <!-- État de chargement -->
        <div v-if="isLoading" class="state-box">
            <div class="spinner"></div>
            <p>Chargement des relances...</p>
        </div>

        <!-- État vide -->
        <div v-else-if="filteredReminders.length === 0" class="state-box">
            <p class="empty-title">
                {{ reminders.length === 0 ? 'Aucune relance programmée' : 'Aucun résultat pour ce filtre' }}
            </p>
            <p class="empty-subtitle">
                {{
                    reminders.length === 0
                        ? 'Les relances sont générées automatiquement dès que vous enregistrez une créance.'
                        : 'Essayez de sélectionner un autre état de relance.'
                }}
            </p>
            <button
                v-if="reminders.length === 0"
                type="button"
                class="primary-action-btn"
                @click="$emit('configure')"
            >
                Configurer le scénario
            </button>
        </div>

        <!-- Tableau des relances à hauteur fixe avec rebond en fin de liste -->
        <div
            v-else
            ref="tableContainerRef"
            class="table-container"
            @scroll="handleScroll"
            @wheel="handleWheel"
            @touchstart.passive="handleTouchStart"
            @touchmove.passive="handleTouchMove"
        >
            <table class="reminders-table">
                <thead>
                    <tr>
                        <th>Créance / Étape</th>
                        <th>Débiteur</th>
                        <th>Reste dû</th>
                        <th class="col-dates">Canal / Date</th>
                        <th class="col-status">Statut</th>
                        <th class="col-description">Aperçu du message</th>
                        <th class="text-right">Options</th>
                    </tr>
                </thead>
                <tbody :class="{ 'is-bouncing': isBouncing }">
                    <tr v-for="item in filteredReminders" :key="item.id">
                        <td>
                            <div class="reminder-identity">
                                <span class="receivable-ref" :title="item.receivable_reference">
                                    {{ item.receivable_reference }}
                                </span>
                                <span class="step-tag">
                                    {{ item.step_name }}
                                </span>
                            </div>
                        </td>

                        <td>
                            <div class="debtor-stack">
                                <span class="debtor-label">{{ item.debtor_name }}</span>
                                <span class="debtor-contact">
                                    {{ item.debtor_whatsapp || item.debtor_phone || '—' }}
                                </span>
                            </div>
                        </td>

                        <td>
                            <strong class="amount-value">
                                {{ formatAmount(item.receivable_remaining_amount) }}
                            </strong>
                        </td>

                        <td class="col-dates">
                            <div class="dates-stack">
                                <span>
                                    {{ item.channel_display }}
                                    <em v-if="item.fallback_triggered" class="fallback-tag">(SMS)</em>
                                </span>
                                <span class="date-sub">
                                    {{ item.sent_at ? 'Envoyée :' : 'Prévue :' }}
                                    {{ formatDateTime(item.sent_at || item.scheduled_for) }}
                                </span>
                            </div>
                        </td>

                        <td class="col-status">
                            <span
                                class="badge"
                                :class="getStatusBadgeClass(item)"
                                :title="item.failure_reason || item.status_display"
                            >
                                {{ item.is_blocked ? 'Suspendue' : item.status_display }}
                            </span>
                        </td>

                        <td class="col-description">
                            <span class="description-text" :title="item.rendered_message">
                                {{ item.rendered_message || '—' }}
                            </span>
                        </td>

                        <td class="text-right">
                            <!-- Actions en ligne (Desktop >= 768px) -->
                            <div class="actions-group">
                                <button
                                    type="button"
                                    class="icon-btn"
                                    title="Voir le détail et la conversation"
                                    @click="$emit('view', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                    </svg>
                                </button>

                                <a
                                    v-if="item.whatsapp_url && item.status === 'SCHEDULED'"
                                    :href="item.whatsapp_url"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="icon-btn icon-btn--whatsapp"
                                    title="Ouvrir dans WhatsApp"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                                    </svg>
                                </a>

                                <button
                                    type="button"
                                    class="icon-btn"
                                    :title="copiedId === item.id ? 'Copié !' : 'Copier le message'"
                                    @click="copyMessage(item)"
                                >
                                    <svg v-if="copiedId !== item.id" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                                    </svg>
                                    <svg v-else xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="text-emerald-600">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                    </svg>
                                </button>

                                <button
                                    v-if="item.status === 'SCHEDULED'"
                                    type="button"
                                    class="icon-btn icon-btn--success"
                                    title="Marquer comme envoyée"
                                    :disabled="isSubmitting"
                                    @click="$emit('mark-sent', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                    </svg>
                                </button>

                                <button
                                    v-if="item.status === 'SCHEDULED'"
                                    type="button"
                                    class="icon-btn icon-btn--warning"
                                    :title="item.is_blocked ? 'Reprendre les relances' : 'Suspendre les relances'"
                                    :disabled="isSubmitting"
                                    @click="$emit('toggle-pause', item)"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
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
                                    @click="toggleMenu(item.id, $event)"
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
                                        Voir détail / Répondre
                                    </button>
                                    <a
                                        v-if="item.whatsapp_url && item.status === 'SCHEDULED'"
                                        :href="item.whatsapp_url"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="dropdown-item"
                                        @click="closeMenu"
                                    >
                                        Ouvrir WhatsApp
                                    </a>
                                    <button type="button" class="dropdown-item" @click="copyMessage(item); closeMenu()">
                                        Copier le message
                                    </button>
                                    <button
                                        v-if="item.status === 'SCHEDULED'"
                                        type="button"
                                        class="dropdown-item"
                                        @click="selectAction('mark-sent', item)"
                                    >
                                        Marquer envoyée
                                    </button>
                                    <button
                                        v-if="item.status === 'SCHEDULED'"
                                        type="button"
                                        class="dropdown-item dropdown-item--danger"
                                        @click="selectAction('toggle-pause', item)"
                                    >
                                        {{ item.is_blocked ? 'Reprendre' : 'Suspendre' }}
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
import type { ScheduledReminder } from '~/stores/reminderStore';

export default {
    name: 'RelanceList',
    props: {
        todayReminders: {
            type: Array as PropType<ScheduledReminder[]>,
            required: true,
            default: () => [],
        },
        reminders: {
            type: Array as PropType<ScheduledReminder[]>,
            required: true,
            default: () => [],
        },
        isLoading: {
            type: Boolean,
            default: false,
        },
        isSubmitting: {
            type: Boolean,
            default: false,
        },
    },
    emits: ['view', 'mark-sent', 'toggle-pause', 'configure'],
    setup(props, { emit }) {
        const statusFilter = ref<'ALL' | 'TODAY' | 'SCHEDULED' | 'SENT' | 'FAILED'>('ALL');
        const openMenuId = ref<string | null>(null);
        const copiedId = ref<string | null>(null);
        const dropdownStyle = ref<CSSProperties>({});

        // Références et états pour le scroll & l'effet de rebond
        const tableContainerRef = ref<HTMLElement | null>(null);
        const isBouncing = ref(false);
        let wasAtBottom = false;
        let touchStartY = 0;
        let bounceTimeout: ReturnType<typeof setTimeout> | null = null;

        const filteredReminders = computed(() => {
            if (statusFilter.value === 'TODAY') return props.todayReminders;
            return props.reminders.filter((item) => {
                if (statusFilter.value === 'SCHEDULED') return item.status === 'SCHEDULED';
                if (statusFilter.value === 'SENT') {
                    return ['SENT', 'DELIVERED', 'READ'].includes(item.status);
                }
                if (statusFilter.value === 'FAILED') return item.status === 'FAILED';
                return true;
            });
        });

        watch(statusFilter, () => {
            closeMenu();
            wasAtBottom = false;
            if (tableContainerRef.value) {
                tableContainerRef.value.scrollTop = 0;
            }
        });

        function formatAmount(value: number | string): string {
            const numeric = Number(value || 0);
            return `${new Intl.NumberFormat('fr-FR').format(numeric)} FCFA`;
        }

        function formatDateTime(dateStr?: string | null): string {
            if (!dateStr) return '—';
            const parsed = new Date(dateStr);
            if (Number.isNaN(parsed.getTime())) return dateStr;
            return parsed.toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        }

        function getStatusBadgeClass(item: ScheduledReminder): string {
            if (item.is_blocked || item.status === 'CANCELLED') return 'badge--neutral';
            if (['SENT', 'DELIVERED', 'READ'].includes(item.status)) return 'badge--paid';
            if (item.status === 'FAILED') return 'badge--overdue';
            return 'badge--pending';
        }

        async function copyMessage(item: ScheduledReminder) {
            if (!item.rendered_message) return;
            await navigator.clipboard.writeText(item.rendered_message);
            copiedId.value = item.id;
            setTimeout(() => {
                if (copiedId.value === item.id) copiedId.value = null;
            }, 2000);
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
            if (atBottom && !wasAtBottom) triggerBounce();
            wasAtBottom = atBottom;
        }

        function handleWheel(event: WheelEvent) {
            const el = tableContainerRef.value;
            if (!el) return;
            if (event.deltaY > 0 && isAtBottom(el)) triggerBounce();
        }

        function handleTouchStart(event: TouchEvent) {
            touchStartY = event.touches[0]?.clientY ?? 0;
        }

        function handleTouchMove(event: TouchEvent) {
            const el = tableContainerRef.value;
            if (!el) return;
            const currentY = event.touches[0]?.clientY ?? 0;
            if (touchStartY - currentY > 15 && isAtBottom(el)) triggerBounce();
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
                spaceBelow < 180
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

        function selectAction(action: 'view' | 'mark-sent' | 'toggle-pause', item: ScheduledReminder) {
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
            copiedId,
            dropdownStyle,
            tableContainerRef,
            isBouncing,
            filteredReminders,
            formatAmount,
            formatDateTime,
            getStatusBadgeClass,
            copyMessage,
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
    max-width: 420px;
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

.reminders-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 0.875rem;
}

.reminders-table thead th {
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

.reminders-table tbody.is-bouncing {
    animation: end-of-list-bounce 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes end-of-list-bounce {
    0% { transform: translateY(0); }
    30% { transform: translateY(-12px); }
    60% { transform: translateY(5px); }
    82% { transform: translateY(-2px); }
    100% { transform: translateY(0); }
}

.reminders-table td {
    padding: 0.85rem;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: middle;
}

.reminders-table tbody tr:hover {
    background: color-mix(in srgb, var(--primary-color) 4%, transparent);
}

.reminder-identity,
.debtor-stack,
.dates-stack {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
}

.receivable-ref {
    font-weight: 600;
    color: #0f172a;
}

.step-tag,
.debtor-contact,
.date-sub {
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

.fallback-tag {
    font-style: normal;
    font-weight: 600;
    color: #d97706;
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
    max-width: 210px;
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

.icon-btn--whatsapp:hover,
.icon-btn--success:hover {
    border-color: #16a34a;
    color: #16a34a;
    background: #f0fdf4;
}

.icon-btn--warning:hover {
    border-color: #d97706;
    color: #d97706;
    background: #fffbeb;
}

/* Menu mobile 3 points */
.mobile-options {
    display: none;
}

.options-dropdown {
    position: fixed;
    min-width: 175px;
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
    display: block;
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
    text-decoration: none;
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

/* Responsive progressif identique à CreanceList */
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

    .reminders-table th,
    .reminders-table td {
        padding: 0.7rem 0.5rem;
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