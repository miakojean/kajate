<template>
    <article class="bento-card calendar-card">
        <header class="calendar-head">
            <div>
                <h3 class="card-title">Calendrier des relances</h3>
                <p class="card-subtitle">Échéances et envois planifiés</p>
            </div>
            <button type="button" class="today-pill" @click="goToday">
                Aujourd'hui
            </button>
        </header>

        <!-- Navigation mensuelle -->
        <div class="month-nav">
            <button type="button" class="nav-btn" aria-label="Mois précédent" @click="changeMonth(-1)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                </svg>
            </button>
            <strong class="month-label">{{ monthLabel }}</strong>
            <button type="button" class="nav-btn" aria-label="Mois suivant" @click="changeMonth(1)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
            </button>
        </div>

        <!-- En-têtes des jours -->
        <div class="weekdays-grid">
            <span v-for="day in weekdays" :key="day">{{ day }}</span>
        </div>

        <!-- Grille mensuelle -->
        <div class="days-grid">
            <button
                v-for="cell in calendarCells"
                :key="cell.dateKey"
                type="button"
                class="day-cell"
                :class="{
                    'is-other-month': !cell.isCurrentMonth,
                    'is-today': cell.isToday,
                    'is-selected': cell.dateKey === selectedDateKey,
                    'is-sunday': cell.isSunday,
                }"
                :title="cell.tooltip"
                @click="selectDay(cell)"
            >
                <span class="day-number">{{ cell.dayNumber }}</span>
                <span v-if="cell.dots.length > 0" class="dots-row">
                    <span
                        v-for="(dot, idx) in cell.dots"
                        :key="idx"
                        class="event-dot"
                        :class="`event-dot--${dot}`"
                    ></span>
                </span>
            </button>
        </div>

        <!-- Légende compacte -->
        <div class="legend-row">
            <span><i class="event-dot event-dot--scheduled"></i> Prévue</span>
            <span><i class="event-dot event-dot--sent"></i> Envoyée</span>
            <span><i class="event-dot event-dot--failed"></i> Échec</span>
            <span><i class="event-dot event-dot--due"></i> Échéance</span>
        </div>

        <!-- Panneau des événements du jour sélectionné -->
        <div class="selected-day-panel">
            <div class="panel-header">
                <strong>{{ selectedDateLabel }}</strong>
                <span class="panel-count">
                    {{ selectedDayEvents.length }} élément(s)
                </span>
            </div>

            <p v-if="selectedDayEvents.length === 0" class="panel-empty">
                Aucune relance ni échéance à cette date.
            </p>

            <ul v-else class="events-list">
                <li
                    v-for="ev in selectedDayEvents"
                    :key="ev.key"
                    class="event-item"
                    @click="$emit('open-reminder', ev.reminder)"
                >
                    <span class="event-bar" :class="`event-bar--${ev.kind}`"></span>
                    <div class="event-content">
                        <div class="event-top">
                            <span class="event-debtor">{{ ev.title }}</span>
                            <span class="event-meta">{{ ev.tag }}</span>
                        </div>
                        <span class="event-sub">{{ ev.subtitle }}</span>
                    </div>
                </li>
            </ul>
        </div>

        <!-- Double action pilule inspirée de la maquette -->
        <div class="calendar-actions">
            <NuxtLink to="/dashboard/relances" class="pill-btn pill-btn--primary">
                <span>Relances</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 19.5 19.5 4.5m0 0H8.25m11.25 0v11.25" />
                </svg>
            </NuxtLink>
            <NuxtLink to="/dashboard/creances" class="pill-btn pill-btn--secondary">
                <span>Créances</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 12h-15m0 0 6.75 6.75M4.5 12l6.75-6.75" />
                </svg>
            </NuxtLink>
        </div>
    </article>
</template>

<script lang="ts">
import { ref, computed, type PropType } from 'vue';
import type { ScheduledReminder } from '~/stores/reminderStore';

type DotKind = 'scheduled' | 'sent' | 'failed' | 'due';

interface DayEvent {
    key: string;
    kind: DotKind;
    title: string;
    subtitle: string;
    tag: string;
    reminder: ScheduledReminder;
}

function toDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export default {
    name: 'DashboardCalendar',
    props: {
        reminders: {
            type: Array as PropType<ScheduledReminder[]>,
            default: () => [],
        },
    },
    emits: ['select-date', 'open-reminder'],
    setup(props, { emit }) {
        const now = new Date();
        const todayKey = toDateKey(now);

        const viewYear = ref(now.getFullYear());
        const viewMonth = ref(now.getMonth());
        const selectedDateKey = ref(todayKey);

        const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

        const monthLabel = computed(() => {
            const label = new Intl.DateTimeFormat('fr-FR', {
                month: 'long',
                year: 'numeric',
            }).format(new Date(viewYear.value, viewMonth.value, 1));
            return label.charAt(0).toUpperCase() + label.slice(1);
        });

        const eventsByDate = computed(() => {
            const map = new Map<string, DayEvent[]>();
            const seenDueKeys = new Set<string>();

            const push = (dateKey: string, ev: DayEvent) => {
                const list = map.get(dateKey) || [];
                list.push(ev);
                map.set(dateKey, list);
            };

            for (const r of props.reminders) {
                if (r.status === 'CANCELLED') continue;

                // 1. Date de la relance (envoyée ou programmée)
                const rawDt = r.sent_at || r.scheduled_for;
                const d = new Date(rawDt);
                if (!Number.isNaN(d.getTime())) {
                    const key = toDateKey(d);
                    let kind: DotKind = 'scheduled';
                    if (r.status === 'FAILED') kind = 'failed';
                    else if (['SENT', 'DELIVERED', 'READ'].includes(r.status)) kind = 'sent';

                    const hourStr = new Intl.DateTimeFormat('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                    }).format(d);

                    push(key, {
                        key: `rem-${r.id}`,
                        kind,
                        title: r.debtor_name,
                        subtitle: `${r.step_name} • ${r.receivable_reference}`,
                        tag: `${hourStr} · ${r.status_display}`,
                        reminder: r,
                    });
                }

                // 2. Date d'échéance de la créance associée (dédoublonnée)
                if (r.receivable_due_date) {
                    const dueKey = r.receivable_due_date.slice(0, 10);
                    const uniqueDue = `${dueKey}-${r.receivable}`;
                    if (!seenDueKeys.has(uniqueDue)) {
                        seenDueKeys.add(uniqueDue);
                        const amount = new Intl.NumberFormat('fr-FR').format(
                            Number(r.receivable_remaining_amount || 0)
                        );
                        push(dueKey, {
                            key: `due-${r.receivable}`,
                            kind: 'due',
                            title: `Échéance · ${r.debtor_name}`,
                            subtitle: `Facture ${r.receivable_reference}`,
                            tag: `${amount} FCFA`,
                            reminder: r,
                        });
                    }
                }
            }

            return map;
        });

        const calendarCells = computed(() => {
            const firstOfMonth = new Date(viewYear.value, viewMonth.value, 1);
            const daysInMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate();
            const startOffset = (firstOfMonth.getDay() + 6) % 7; // Lundi = 0
            const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

            const cells = [];
            for (let i = 0; i < totalCells; i++) {
                const cellDate = new Date(viewYear.value, viewMonth.value, 1 - startOffset + i);
                const dateKey = toDateKey(cellDate);
                const events = eventsByDate.value.get(dateKey) || [];

                const uniqueKinds: DotKind[] = [];
                for (const ev of events) {
                    if (!uniqueKinds.includes(ev.kind)) uniqueKinds.push(ev.kind);
                    if (uniqueKinds.length === 3) break;
                }

                cells.push({
                    date: cellDate,
                    dateKey,
                    dayNumber: cellDate.getDate(),
                    isCurrentMonth: cellDate.getMonth() === viewMonth.value,
                    isToday: dateKey === todayKey,
                    isSunday: cellDate.getDay() === 0,
                    dots: uniqueKinds,
                    tooltip:
                        events.length > 0
                            ? `${events.length} événement(s)`
                            : cellDate.getDay() === 0
                              ? 'Dimanche (pas d’envoi auto)'
                              : '',
                });
            }

            return cells;
        });

        const selectedDayEvents = computed(() => eventsByDate.value.get(selectedDateKey.value) || []);

        const selectedDateLabel = computed(() => {
            if (selectedDateKey.value === todayKey) return "Aujourd'hui";
            const [y, m, d] = selectedDateKey.value.split('-').map(Number);
            const date = new Date(y, (m || 1) - 1, d || 1);
            const label = new Intl.DateTimeFormat('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'long',
            }).format(date);
            return label.charAt(0).toUpperCase() + label.slice(1);
        });

        function changeMonth(delta: number) {
            const next = new Date(viewYear.value, viewMonth.value + delta, 1);
            viewYear.value = next.getFullYear();
            viewMonth.value = next.getMonth();
        }

        function goToday() {
            const d = new Date();
            viewYear.value = d.getFullYear();
            viewMonth.value = d.getMonth();
            selectedDateKey.value = todayKey;
            emit('select-date', todayKey);
        }

        function selectDay(cell: { date: Date; dateKey: string; isCurrentMonth: boolean }) {
            selectedDateKey.value = cell.dateKey;
            if (!cell.isCurrentMonth) {
                viewYear.value = cell.date.getFullYear();
                viewMonth.value = cell.date.getMonth();
            }
            emit('select-date', cell.dateKey);
        }

        return {
            weekdays,
            monthLabel,
            calendarCells,
            selectedDateKey,
            selectedDayEvents,
            selectedDateLabel,
            changeMonth,
            goToday,
            selectDay,
        };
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

.calendar-card {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.calendar-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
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

.today-pill {
    border: 1px solid #dce5e0;
    background: #f5f8f6;
    color: var(--primary-color, #0c6b45);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.3rem 0.65rem;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
}

.today-pill:hover {
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
    border-color: var(--primary-color, #0c6b45);
}

.month-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.35rem 0.25rem;
}

.month-label {
    font-size: 0.9rem;
    font-weight: 700;
    color: #0f172a;
}

.nav-btn {
    width: 30px;
    height: 30px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #334155;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.nav-btn:hover {
    border-color: var(--primary-color, #0c6b45);
    color: var(--primary-color, #0c6b45);
}

.nav-btn svg {
    width: 15px;
    height: 15px;
}

.weekdays-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-size: 0.68rem;
    font-weight: 700;
    color: #94a3b8;
    text-transform: uppercase;
}

.days-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.2rem;
}

.day-cell {
    position: relative;
    height: 38px;
    border: 1px solid transparent;
    border-radius: 11px;
    background: transparent;
    color: #1e293b;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    cursor: pointer;
    transition: all 0.15s ease;
}

.day-cell:hover {
    background: #f1f5f3;
}

.day-cell.is-other-month {
    opacity: 0.35;
}

.day-cell.is-sunday:not(.is-selected) .day-number {
    color: #94a3b8;
}

.day-cell.is-today:not(.is-selected) {
    border-color: var(--primary-color, #0c6b45);
    font-weight: 800;
    color: var(--primary-color, #0c6b45);
}

.day-cell.is-selected {
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
    font-weight: 700;
}

.day-number {
    font-size: 0.78rem;
    line-height: 1;
}

.dots-row {
    display: inline-flex;
    align-items: center;
    gap: 2px;
}

.event-dot {
    display: inline-block;
    width: 5px;
    height: 5px;
    border-radius: 999px;
}

.event-dot--scheduled {
    background: #0284c7;
}

.event-dot--sent {
    background: #10b981;
}

.event-dot--failed {
    background: #ef4444;
}

.event-dot--due {
    background: #f59e0b;
}

.day-cell.is-selected .event-dot {
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.75);
}

.legend-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.35rem;
    font-size: 0.68rem;
    color: #64748b;
    padding: 0.35rem 0;
    border-top: 1px solid #eef2f0;
    border-bottom: 1px solid #eef2f0;
}

.legend-row span {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
}

.selected-day-panel {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.8rem;
    color: #0f172a;
}

.panel-count {
    font-size: 0.7rem;
    font-weight: 600;
    color: #64748b;
    background: #f1f5f9;
    padding: 0.12rem 0.5rem;
    border-radius: 999px;
}

.panel-empty {
    margin: 0;
    padding: 0.75rem;
    text-align: center;
    font-size: 0.76rem;
    color: #94a3b8;
    background: #f8faf9;
    border-radius: 12px;
}

.events-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    max-height: 155px;
    overflow-y: auto;
}

.event-item {
    display: flex;
    align-items: stretch;
    gap: 0.55rem;
    padding: 0.5rem 0.6rem;
    border-radius: 11px;
    background: #f8faf9;
    border: 1px solid #edf2ef;
    cursor: pointer;
    transition: border-color 0.15s ease;
}

.event-item:hover {
    border-color: color-mix(in srgb, var(--primary-color, #0c6b45) 45%, #e2e8f0);
}

.event-bar {
    width: 3px;
    border-radius: 999px;
    flex-shrink: 0;
}

.event-bar--scheduled { background: #0284c7; }
.event-bar--sent { background: #10b981; }
.event-bar--failed { background: #ef4444; }
.event-bar--due { background: #f59e0b; }

.event-content {
    flex: 1;
    min-width: 0;
}

.event-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.4rem;
}

.event-debtor {
    font-size: 0.76rem;
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.event-meta {
    font-size: 0.66rem;
    font-weight: 600;
    color: #64748b;
    white-space: nowrap;
}

.event-sub {
    display: block;
    font-size: 0.69rem;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.calendar-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
    margin-top: 0.2rem;
}

.pill-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    padding: 0.62rem 0.9rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 700;
    text-decoration: none;
    transition: opacity 0.15s ease, background-color 0.15s ease;
}

.pill-btn svg {
    width: 14px;
    height: 14px;
}

.pill-btn--primary {
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
}

.pill-btn--primary:hover {
    opacity: 0.92;
}

.pill-btn--secondary {
    background: #f3f6f4;
    color: #1e293b;
}

.pill-btn--secondary:hover {
    background: #e7ede9;
}
</style>