<template>
    <div class="entity-checkbox-group">
        <span v-if="label" class="group-label">{{ label }}</span>

        <div class="checkbox-grid" role="group" :aria-label="label || 'Type de débiteur'">
            <!-- Option 1 : Particulier (false) -->
            <label
                class="checkbox-card"
                :class="{
                    'is-checked': modelValue === false,
                    'is-disabled': disabled,
                    'has-error': Boolean(errorMessage),
                }"
            >
                <input
                    type="checkbox"
                    class="sr-only"
                    :checked="modelValue === false"
                    :disabled="disabled"
                    @change="selectValue(false)"
                />

                <div class="option-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                    </svg>
                </div>

                <div class="option-content">
                    <span class="option-title">Particulier</span>
                    <span class="option-desc">Personne physique</span>
                </div>

                <span class="checkbox-box" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clip-rule="evenodd" />
                    </svg>
                </span>
            </label>

            <!-- Option 2 : Entreprise (true) -->
            <label
                class="checkbox-card"
                :class="{
                    'is-checked': modelValue === true,
                    'is-disabled': disabled,
                    'has-error': Boolean(errorMessage),
                }"
            >
                <input
                    type="checkbox"
                    class="sr-only"
                    :checked="modelValue === true"
                    :disabled="disabled"
                    @change="selectValue(true)"
                />

                <div class="option-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                    </svg>
                </div>

                <div class="option-content">
                    <span class="option-title">Entreprise</span>
                    <span class="option-desc">Société &amp; NCC</span>
                </div>

                <span class="checkbox-box" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clip-rule="evenodd" />
                    </svg>
                </span>
            </label>
        </div>

        <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>
    </div>
</template>

<script lang="ts">
export default {
    name: 'BaseCheckboxe',
    props: {
        modelValue: {
            type: Boolean,
            default: false,
        },
        label: {
            type: String,
            default: 'Type de débiteur',
        },
        errorMessage: {
            type: String,
            default: '',
        },
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: ['update:modelValue', 'change'],
    setup(props, { emit }) {
        function selectValue(value: boolean) {
            if (props.disabled) return;
            emit('update:modelValue', value);
            emit('change', value);
        }

        return {
            selectValue,
        };
    },
};
</script>

<style scoped>
.entity-checkbox-group {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
}

.group-label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #334155;
}

.checkbox-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.65rem;
}

.checkbox-card {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.7rem 0.8rem;
    border: 1.5px solid #e2e8f0;
    border-radius: 0.65rem;
    background: #ffffff;
    cursor: pointer;
    user-select: none;
    transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}

.checkbox-card:hover:not(.is-disabled) {
    border-color: color-mix(in srgb, var(--primary-color) 50%, #e2e8f0);
    background: #f8fafc;
}

.checkbox-card:focus-within {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 18%, transparent);
}

.checkbox-card.is-checked {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 6%, #ffffff);
}

.checkbox-card.has-error {
    border-color: #ef4444;
}

.checkbox-card.is-disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

/* Cache l'input natif tout en gardant l'accessibilité clavier */
.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

.option-icon {
    width: 34px;
    height: 34px;
    border-radius: 0.5rem;
    background: #f1f5f9;
    color: #64748b;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: background-color 0.2s ease, color 0.2s ease;
}

.option-icon svg {
    width: 18px;
    height: 18px;
}

.checkbox-card.is-checked .option-icon {
    background: color-mix(in srgb, var(--primary-color) 15%, #ffffff);
    color: var(--primary-color);
}

.option-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.option-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: #0f172a;
}

.option-desc {
    font-size: 0.72rem;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Case à cocher visuelle */
.checkbox-box {
    width: 20px;
    height: 20px;
    border-radius: 0.38rem;
    border: 1.8px solid #cbd5e1;
    background: #ffffff;
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: all 0.18s ease;
}

.checkbox-box svg {
    width: 13px;
    height: 13px;
    opacity: 0;
    transform: scale(0.6);
    transition: opacity 0.15s ease, transform 0.18s ease;
}

.checkbox-card.is-checked .checkbox-box {
    background: var(--primary-color);
}

.checkbox-card.is-checked .checkbox-box svg {
    opacity: 1;
    transform: scale(1);
}

.error-text {
    font-size: 0.8rem;
    color: #ef4444;
    margin: 0;
}

@media (max-width: 440px) {
    .checkbox-grid {
        grid-template-columns: 1fr;
    }
}
</style>