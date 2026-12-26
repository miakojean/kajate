<template>
    <article class="bento-card debtors-strip-card">
        <header class="card-head">
            <div>
                <h4 class="card-title">Débiteurs actifs</h4>
                <p class="card-subtitle">{{ total }} enregistré(s)</p>
            </div>
            <NuxtLink :to="to" class="icon-circle-link" aria-label="Voir les débiteurs">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
                </svg>
            </NuxtLink>
        </header>

        <div class="avatar-row">
            <span v-if="visibleDebtors.length === 0" class="empty-hint">
                Aucun débiteur enregistré.
            </span>

            <template v-else>
                <span
                    v-for="(d, idx) in visibleDebtors"
                    :key="d.id || idx"
                    class="avatar-bubble"
                    :style="{ backgroundColor: avatarColor(idx) }"
                    :title="d.company_name"
                >
                    {{ initials(d.company_name) }}
                </span>

                <span v-if="remainingCount > 0" class="avatar-bubble avatar-bubble--more">
                    +{{ remainingCount }}
                </span>
            </template>
        </div>
    </article>
</template>

<script lang="ts">
import { computed, type PropType } from 'vue';
import type { Debtor } from '~/stores/debterStore';

const PALETTE = ['#d1fae5', '#e0f2fe', '#fef3c7', '#ede9fe', '#fee2e2'];

export default {
    name: 'DashboardDebtorsStrip',
    props: {
        debtors: {
            type: Array as PropType<Debtor[]>,
            default: () => [],
        },
        maxVisible: { type: Number, default: 4 },
        to: { type: String, default: '/dashboard/debiteurs' },
    },
    setup(props) {
        const total = computed(() => props.debtors.length);
        const visibleDebtors = computed(() => props.debtors.slice(0, props.maxVisible));
        const remainingCount = computed(() => Math.max(0, total.value - props.maxVisible));

        function initials(name?: string): string {
            return (name || '?')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join('');
        }

        function avatarColor(idx: number): string {
            return PALETTE[idx % PALETTE.length];
        }

        return { total, visibleDebtors, remainingCount, initials, avatarColor };
    },
};
</script>

<style scoped>
.bento-card {
    background: #ffffff;
    border: 1px solid #e6ece9;
    border-radius: 22px;
    padding: 1.15rem 1.25rem;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.025);
}

.card-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.5rem;
    margin-bottom: 0.85rem;
}

.card-title {
    margin: 0;
    font-size: 0.92rem;
    font-weight: 700;
    color: #0f172a;
}

.card-subtitle {
    margin: 0.1rem 0 0;
    font-size: 0.74rem;
    color: #64748b;
}

.icon-circle-link {
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
    color: #334155;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.icon-circle-link svg {
    width: 15px;
    height: 15px;
}

.avatar-row {
    display: flex;
    align-items: center;
    padding-left: 0.15rem;
}

.avatar-bubble {
    width: 40px;
    height: 40px;
    border-radius: 999px;
    border: 2.5px solid #ffffff;
    margin-left: -10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.72rem;
    font-weight: 800;
    color: #0f172a;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
}

.avatar-bubble:first-child {
    margin-left: 0;
}

.avatar-bubble--more {
    background: var(--primary-color, #0c6b45);
    color: #ffffff;
}

.empty-hint {
    font-size: 0.78rem;
    color: #94a3b8;
}
</style>