<template>
    <article class="bento-card hero-wrapper">
        <header class="card-head">
            <div>
                <h3 class="card-title">{{ title }}</h3>
                <p class="card-subtitle">{{ subtitle }}</p>
            </div>
            <NuxtLink v-if="to" :to="to" class="icon-circle-link" :aria-label="`Voir ${title}`">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8" />
                </svg>
            </NuxtLink>
        </header>

        <div class="hero-surface">
            <div class="hero-surface-top">
                <span class="hero-badge">{{ badgeLabel }}</span>
                <svg class="hero-wave-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8.5 16.5a5 5 0 0 1 0-9m3.5 11a8 8 0 0 1 0-13m3.5 15a11 11 0 0 1 0-17" />
                </svg>
            </div>

            <div class="hero-amount-block">
                <span class="hero-amount-label">{{ amountLabel }}</span>
                <p class="hero-amount">
                    {{ formattedAmount }} <span class="hero-currency">{{ currency }}</span>
                </p>
            </div>

            <div class="hero-surface-footer">
                <div class="hero-meta">
                    <span class="hero-meta-label">{{ bottomLeftLabel }}</span>
                    <strong>{{ bottomLeftValue }}</strong>
                </div>
                <div class="hero-meta hero-meta--right">
                    <span class="hero-meta-label">{{ bottomRightLabel }}</span>
                    <strong>{{ bottomRightValue }}</strong>
                </div>
            </div>
        </div>
    </article>
</template>

<script lang="ts">
import { computed } from 'vue';

export default {
    name: 'DashboardHeroCard',
    props: {
        title: { type: String, default: 'Portefeuille à recouvrer' },
        subtitle: { type: String, default: 'Total des montants en suivi' },
        badgeLabel: { type: String, default: 'TOCTOC' },
        amountLabel: { type: String, default: 'Reste dû suivi' },
        amount: { type: Number, default: 0 },
        currency: { type: String, default: 'FCFA' },
        bottomLeftLabel: { type: String, default: 'Créances actives' },
        bottomLeftValue: { type: [String, Number], default: '0' },
        bottomRightLabel: { type: String, default: 'Programmées' },
        bottomRightValue: { type: [String, Number], default: '0' },
        to: { type: String, default: '/dashboard/creances' },
    },
    setup(props) {
        const formattedAmount = computed(() =>
            new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(props.amount || 0)
        );
        return { formattedAmount };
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
    align-items: flex-start;
    justify-content: space-between;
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
    margin: 0.15rem 0 0;
    font-size: 0.78rem;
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
    transition: all 0.2s ease;
}

.icon-circle-link:hover {
    border-color: var(--primary-color, #0c6b45);
    color: var(--primary-color, #0c6b45);
    background: #f0f9f4;
}

.icon-circle-link svg {
    width: 16px;
    height: 16px;
}

.hero-surface {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    padding: 1.2rem;
    color: #ffffff;
    background:
        radial-gradient(circle at 88% 18%, rgba(255, 255, 255, 0.2) 0%, transparent 45%),
        linear-gradient(135deg, var(--primary-color, #0c6b45) 0%, #095235 100%);
    display: flex;
    flex-direction: column;
    gap: 1.35rem;
}

.hero-surface-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.hero-badge {
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
}

.hero-wave-icon {
    width: 22px;
    height: 22px;
    opacity: 0.85;
}

.hero-amount-label {
    display: block;
    font-size: 0.75rem;
    opacity: 0.82;
    margin-bottom: 0.2rem;
}

.hero-amount {
    margin: 0;
    font-size: 1.65rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
}

.hero-currency {
    font-size: 0.85rem;
    font-weight: 600;
    opacity: 0.85;
}

.hero-surface-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 0.75rem;
}

.hero-meta {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
}

.hero-meta--right {
    text-align: right;
}

.hero-meta-label {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    opacity: 0.75;
}

.hero-meta strong {
    font-size: 0.9rem;
    font-weight: 700;
}
</style>