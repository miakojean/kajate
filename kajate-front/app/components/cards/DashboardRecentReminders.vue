<template>
    <article class="bento-card table-card">
        <header class="card-head">
            <div>
                <h3 class="card-title">Historique des relances</h3>
                <p class="card-subtitle">Derniers envois et relances à venir</p>
            </div>
            <NuxtLink to="/dashboard/relances" class="icon-circle-link" aria-label="Voir tout l'historique">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
                </svg>
            </NuxtLink>
        </header>

        <div v-if="isLoading && rows.length === 0" class="table-state">
            Chargement des relances...
        </div>

        <div v-else-if="rows.length === 0" class="table-state">
            Aucune relance enregistrée pour le moment.
        </div>

        <div v-else class="table-scroll">
            <table class="history-table">
                <thead>
                    <tr>
                        <th>Débiteur</th>
                        <th>Date</th>
                        <th>Heure</th>
                        <th>Statut</th>
                        <th class="text-right">Montant dû</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="item in rows" :key="item.id" @click="$emit('select', item)">
                        <td>
                            <div class="debtor-cell">
                                <span class="row-avatar">{{ initials(item.debtor_name) }}</span>
                                <div>
                                    <strong>{{ item.debtor_name }}</strong>
                                    <span class="ref-sub">{{ item.receivable_reference }}</span>
                                </div>
                            </div>
                        </td>
                        <td class="muted-cell">{{ formatDate(item.sent_at || item.scheduled_for) }}</td>
                        <td class="muted-cell">{{ formatTime(item.sent_at || item.scheduled_for) }}</td>
                        <td>
                            <span class="status-inline">
                                <i class="status-dot" :class="dotClass(item.status)"></i>
                                {{ item.status_display }}
                            </span>
                        </td>
                        <td class="amount-cell text-right">
                            {{ formatAmount(item.receivable_remaining_amount) }} FCFA
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </article>
</template>

<script lang="ts">
import { computed, type PropType } from 'vue';
import type { ScheduledReminder, ReminderStatus } from '~/stores/reminderStore';

export default {
    name: 'DashboardRecentReminders',
    props: {
        reminders: {
            type: Array as PropType<ScheduledReminder[]>,
            default: () => [],
        },
        isLoading: { type: Boolean, default: false },
        maxItems: { type: Number, default: 5 },
    },
    emits: ['select'],
    setup(props) {
        const rows = computed(() => props.reminders.slice(0, props.maxItems));

        function initials(name: string): string {
            return (name || '?')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join('');
        }

        function formatDate(iso: string): string {
            const d = new Date(iso);
            if (Number.isNaN(d.getTime())) return '—';
            return new Intl.DateTimeFormat('fr-FR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }).format(d);
        }

        function formatTime(iso: string): string {
            const d = new Date(iso);
            if (Number.isNaN(d.getTime())) return '—';
            return new Intl.DateTimeFormat('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
            }).format(d);
        }

        function formatAmount(val: string | number): string {
            return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(val || 0));
        }

        function dotClass(status: ReminderStatus): string {
            if (['SENT', 'DELIVERED', 'READ'].includes(status)) return 'dot-success';
            if (status === 'FAILED') return 'dot-danger';
            if (status === 'CANCELLED') return 'dot-muted';
            return 'dot-info';
        }

        return { rows, initials, formatDate, formatTime, formatAmount, dotClass };
    },
};
</script>

<style scoped>
.bento-card {
    background: #ffffff;
    border: 1px solid #e6ece9;
    border-radius: 22px;
    padding: 1.25rem;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.025);
}

.card-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem;
    margin-bottom: 1rem;
}

.card-title {
    margin: 0;
    font-size: 0.98rem;
    font-weight: 700;
    color: #0f172a;
}

.card-subtitle {
    margin: 0.1rem 0 0;
    font-size: 0.76rem;
    color: #64748b;
}

.icon-circle-link {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
    color: #334155;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.icon-circle-link:hover {
    border-color: var(--primary-color, #0c6b45);
    color: var(--primary-color, #0c6b45);
}

.icon-circle-link svg {
    width: 16px;
    height: 16px;
}

.table-state {
    padding: 2rem 1rem;
    text-align: center;
    font-size: 0.84rem;
    color: #94a3b8;
}

.table-scroll {
    overflow-x: auto;
}

.history-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 540px;
}

.history-table th {
    text-align: left;
    font-size: 0.72rem;
    font-weight: 600;
    color: #94a3b8;
    padding: 0.55rem 0.65rem;
    border-bottom: 1px solid #f1f5f9;
}

.history-table td {
    padding: 0.75rem 0.65rem;
    font-size: 0.8rem;
    border-bottom: 1px solid #f5f7f6;
    vertical-align: middle;
}

.history-table tbody tr {
    cursor: pointer;
    transition: background-color 0.15s ease;
}

.history-table tbody tr:hover {
    background: #f8faf9;
}

.history-table tbody tr:last-child td {
    border-bottom: none;
}

.debtor-cell {
    display: flex;
    align-items: center;
    gap: 0.65rem;
}

.row-avatar {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-color, #0c6b45) 12%, #f8fafc);
    color: var(--primary-color, #0c6b45);
    font-size: 0.7rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.debtor-cell strong {
    display: block;
    color: #0f172a;
    font-size: 0.8rem;
}

.ref-sub {
    display: block;
    font-size: 0.68rem;
    color: #64748b;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.muted-cell {
    color: #475569;
    white-space: nowrap;
}

.status-inline {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-weight: 600;
    color: #334155;
    white-space: nowrap;
}

.status-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    display: inline-block;
}

.dot-success { background: #10b981; }
.dot-danger { background: #ef4444; }
.dot-info { background: #0284c7; }
.dot-muted { background: #94a3b8; }

.amount-cell {
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
}

.text-right {
    text-align: right;
}
</style>