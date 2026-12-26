<template>
    <article class="bento-card chart-card">
        <header class="chart-header">
            <div class="chart-title-wrap">
                <span class="chart-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                    </svg>
                </span>
                <div>
                    <h3 class="card-title">Activité des relances</h3>
                    <p class="card-subtitle">Volume programmé, envoyé et lu</p>
                </div>
            </div>

            <div class="chart-controls">
                <div class="toggle-group" role="tablist" aria-label="Période du graphique">
                    <button
                        type="button"
                        role="tab"
                        :aria-selected="mode === '6m'"
                        :class="['toggle-pill', { active: mode === '6m' }]"
                        @click="mode = '6m'"
                    >
                        6 mois
                    </button>
                    <button
                        type="button"
                        role="tab"
                        :aria-selected="mode === '12m'"
                        :class="['toggle-pill', { active: mode === '12m' }]"
                        @click="mode = '12m'"
                    >
                        Annuel
                    </button>
                </div>

                <NuxtLink to="/dashboard/relances" class="icon-circle-link" aria-label="Voir les relances">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
                    </svg>
                </NuxtLink>
            </div>
        </header>

        <div class="chart-body">
            <!-- Axe Y -->
            <div class="y-axis">
                <span v-for="tick in yTicks" :key="tick">{{ tick }}</span>
            </div>

            <!-- Barres + Grille -->
            <div class="bars-area">
                <div class="grid-lines">
                    <span v-for="i in 4" :key="i"></span>
                </div>

                <div class="bars-row">
                    <div
                        v-for="bar in bars"
                        :key="bar.key"
                        class="bar-col"
                        :title="`${bar.fullLabel} : ${bar.count} relance(s) (${bar.sent} envoyée(s))`"
                    >
                        <div class="bar-track">
                            <span v-if="bar.isPeak && bar.count > 0" class="peak-badge">
                                {{ bar.count }}
                            </span>
                            <div
                                class="bar-fill"
                                :class="{
                                    'bar-fill--peak': bar.isPeak && bar.count > 0,
                                    'bar-fill--empty': bar.count === 0,
                                }"
                                :style="{ height: `${bar.heightPct}%` }"
                            ></div>
                        </div>
                        <span class="bar-label" :class="{ 'bar-label--current': bar.isCurrent }">
                            {{ bar.label }}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </article>
</template>

<script lang="ts">
import { ref, computed, type PropType } from 'vue';
import type { ScheduledReminder } from '~/stores/reminderStore';

export default {
    name: 'DashboardActivityChart',
    props: {
        reminders: {
            type: Array as PropType<ScheduledReminder[]>,
            default: () => [],
        },
    },
    setup(props) {
        const mode = ref<'6m' | '12m'>('6m');

        const shortMonthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
        const longMonthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

        const rawSeries = computed(() => {
            const now = new Date();
            const countMonths = mode.value === '6m' ? 6 : 12;
            const buckets: {
                key: string;
                label: string;
                fullLabel: string;
                count: number;
                sent: number;
                isCurrent: boolean;
            }[] = [];

            const map = new Map<string, { count: number; sent: number }>();

            for (const r of props.reminders) {
                if (r.status === 'CANCELLED') continue;
                const d = new Date(r.sent_at || r.scheduled_for);
                if (Number.isNaN(d.getTime())) continue;
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                const entry = map.get(k) || { count: 0, sent: 0 };
                entry.count += 1;
                if (['SENT', 'DELIVERED', 'READ'].includes(r.status)) {
                    entry.sent += 1;
                }
                map.set(k, entry);
            }

            for (let i = countMonths - 1; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                const rawLabel = shortMonthFormatter.format(date).replace('.', '').toUpperCase();
                const stats = map.get(key) || { count: 0, sent: 0 };

                buckets.push({
                    key,
                    label: mode.value === '12m' ? rawLabel.slice(0, 3) : rawLabel,
                    fullLabel: longMonthFormatter.format(date),
                    count: stats.count,
                    sent: stats.sent,
                    isCurrent: i === 0,
                });
            }

            return buckets;
        });

        const maxCount = computed(() => {
            const peak = Math.max(...rawSeries.value.map((b) => b.count), 0);
            if (peak === 0) return 4;
            return Math.ceil(peak / 4) * 4;
        });

        const yTicks = computed(() => {
            const step = maxCount.value / 4;
            return [maxCount.value, step * 3, step * 2, step, 0].map((v) => Math.round(v));
        });

        const bars = computed(() => {
            const peak = Math.max(...rawSeries.value.map((b) => b.count), 0);
            return rawSeries.value.map((b) => ({
                ...b,
                isPeak: peak > 0 && b.count === peak,
                heightPct: b.count === 0 ? 12 : Math.max(16, Math.round((b.count / maxCount.value) * 100)),
            }));
        });

        return { mode, yTicks, bars };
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

.chart-card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    min-height: 290px;
}

.chart-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
}

.chart-title-wrap {
    display: flex;
    align-items: center;
    gap: 0.65rem;
}

.chart-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: #f1f5f3;
    color: var(--primary-color, #0c6b45);
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.chart-icon svg {
    width: 18px;
    height: 18px;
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

.chart-controls {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.toggle-group {
    display: inline-flex;
    background: #f3f6f4;
    border-radius: 999px;
    padding: 0.2rem;
}

.toggle-pill {
    border: none;
    background: transparent;
    color: #64748b;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 0.35rem 0.8rem;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.2s ease;
}

.toggle-pill.active {
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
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
}

.icon-circle-link svg {
    width: 16px;
    height: 16px;
}

.chart-body {
    flex: 1;
    display: grid;
    grid-template-columns: 32px 1fr;
    gap: 0.5rem;
    align-items: stretch;
    min-height: 205px;
}

.y-axis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-bottom: 1.55rem;
    font-size: 0.7rem;
    font-weight: 500;
    color: #94a3b8;
    text-align: right;
}

.bars-area {
    position: relative;
    display: flex;
    flex-direction: column;
}

.grid-lines {
    position: absolute;
    inset: 0 0 1.55rem 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: none;
}

.grid-lines span {
    border-top: 1px dashed #e5ece8;
    width: 100%;
}

.bars-row {
    position: relative;
    z-index: 1;
    flex: 1;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 0.55rem;
}

.bar-col {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
}

.bar-track {
    flex: 1;
    width: 100%;
    max-width: 44px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    position: relative;
}

.peak-badge {
    margin-bottom: 0.3rem;
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
    font-size: 0.65rem;
    font-weight: 700;
    padding: 0.12rem 0.42rem;
    border-radius: 999px;
    white-space: nowrap;
}

.bar-fill {
    width: 100%;
    border-radius: 999px;
    background: repeating-linear-gradient(
        -45deg,
        color-mix(in srgb, var(--primary-color, #0c6b45) 42%, #ffffff),
        color-mix(in srgb, var(--primary-color, #0c6b45) 42%, #ffffff) 4px,
        color-mix(in srgb, var(--primary-color, #0c6b45) 26%, #ffffff) 4px,
        color-mix(in srgb, var(--primary-color, #0c6b45) 26%, #ffffff) 8px
    );
    transition: height 0.35s ease, transform 0.2s ease;
}

.bar-col:hover .bar-fill {
    transform: scaleY(1.03);
    transform-origin: bottom;
}

.bar-fill--peak {
    background: repeating-linear-gradient(
        -45deg,
        var(--primary-color, #0c6b45),
        var(--primary-color, #0c6b45) 4px,
        #0b7b4e 4px,
        #0b7b4e 8px
    );
}

.bar-fill--empty {
    background: #eef2f0;
}

.bar-label {
    font-size: 0.68rem;
    font-weight: 600;
    color: #94a3b8;
    height: 1rem;
    line-height: 1rem;
}

.bar-label--current {
    color: #0f172a;
    font-weight: 700;
}
</style>