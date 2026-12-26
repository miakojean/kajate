<template>
    <article class="bento-card stat-card" :class="{ 'is-clickable': Boolean(to) }" @click="go">
        <div class="stat-top">
            <div class="stat-title-group">
                <span v-if="icon" class="stat-icon">
                    <svg v-if="icon === 'bell'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
                    </svg>
                    <svg v-else-if="icon === 'alert'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                    </svg>
                    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
                    </svg>
                </span>
                <div>
                    <h4 class="stat-title">{{ title }}</h4>
                    <p v-if="subtitle" class="stat-subtitle">{{ subtitle }}</p>
                </div>
            </div>
        </div>

        <div class="stat-bottom">
            <strong class="stat-value">{{ value }}</strong>
            <span v-if="badgeText" class="stat-badge" :class="`stat-badge--${badgeVariant}`">
                {{ badgeText }}
            </span>
        </div>
    </article>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import { useRouter } from '#imports';

export default {
    name: 'DashboardStatCard',
    props: {
        title: { type: String, required: true },
        subtitle: { type: String, default: '' },
        value: { type: [String, Number], required: true },
        badgeText: { type: String, default: '' },
        badgeVariant: {
            type: String as PropType<'success' | 'warning' | 'danger' | 'neutral'>,
            default: 'success',
        },
        icon: {
            type: String as PropType<'bell' | 'alert' | 'wallet' | ''>,
            default: '',
        },
        to: { type: String, default: '' },
    },
    setup(props) {
        const router = useRouter();
        function go() {
            if (props.to) router.push(props.to);
        }
        return { go };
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

.stat-card {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    transition: border-color 0.2s ease, transform 0.2s ease;
}

.stat-card.is-clickable {
    cursor: pointer;
}

.stat-card.is-clickable:hover {
    border-color: color-mix(in srgb, var(--primary-color, #0c6b45) 40%, #e6ece9);
    transform: translateY(-1px);
}

.stat-title-group {
    display: flex;
    align-items: center;
    gap: 0.7rem;
}

.stat-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: #f1f5f3;
    color: var(--primary-color, #0c6b45);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.stat-icon svg {
    width: 18px;
    height: 18px;
}

.stat-title {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 700;
    color: #0f172a;
}

.stat-subtitle {
    margin: 0.1rem 0 0;
    font-size: 0.74rem;
    color: #64748b;
}

.stat-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
}

.stat-value {
    font-size: 1.55rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #0f172a;
}

.stat-badge {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
    white-space: nowrap;
}

.stat-badge--success {
    background: color-mix(in srgb, var(--primary-color, #0c6b45) 14%, #ffffff);
    color: var(--primary-color, #0c6b45);
}

.stat-badge--warning {
    background: #fef3c7;
    color: #b45309;
}

.stat-badge--danger {
    background: #fee2e2;
    color: #b91c1c;
}

.stat-badge--neutral {
    background: #f1f5f9;
    color: #475569;
}
</style>