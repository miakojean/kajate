<template>
    <form @submit.prevent="register">

        <div class="form-title">
            <h3>Juste un clic</h3>
            <p v-if="targetEmail" class="subtitle">
                Un code à 6 chiffres a été envoyé à <strong>{{ targetEmail }}</strong>
            </p>
        </div>

        <div class="otp-wrapper">
            <div class="otp-header">
                <label class="otp-label">Code de vérification</label>
                <span class="expiry-timer" :class="{ 'expiry-timer--expired': expirySeconds === 0 }">
                    {{ expirySeconds > 0 ? `Expire dans ${formattedExpiry}` : 'Code expiré' }}
                </span>
            </div>
            
            <div class="otp-inputs" @paste.prevent="handlePaste">
                <input
                    v-for="(_, index) in 6"
                    :key="index"
                    :ref="(el) => setInputRef(el as HTMLInputElement, index)"
                    v-model="digits[index]"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="1"
                    class="otp-box"
                    :class="{ 'otp-box--error': errorMessage || auth.error }"
                    @input="handleInput($event, index)"
                    @keydown="handleKeydown($event, index)"
                    @focus="($event.target as HTMLInputElement).select()"
                />
            </div>

            <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>
        </div>

        <mainButton :isLoading="auth.isLoading" label="Confirmer email" />

        <p v-if="auth.error" class="error-text">{{ auth.error }}</p>
        <p v-if="auth.successMessage" class="success-text">{{ auth.successMessage }}</p>

        <button
            type="button"
            class="resend w-full flex items-center justify-center gap-2"
            :disabled="cooldown > 0 || auth.isResending"
            @click="handleResend"
        >
            <span>
                {{
                    auth.isResending
                        ? 'Envoi en cours...'
                        : cooldown > 0
                            ? `Renvoyer le code (${cooldown}s)`
                            : 'Renvoyer le code'
                }}
            </span>
            <svg
                v-if="cooldown === 0 && !auth.isResending"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                class="size-5"
            >
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
        </button>

        <div class="divider"></div>

        <p class="info">J'ai déjà un compte ?</p>
        
        <secondButton type="button" label="Se connecter" @click="router.push('/auth/login')" />

    </form>
</template>

<script lang="ts">
import mainButton from '../buttons/mainButton.vue';
import secondButton from '../buttons/secondButton.vue';
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from 'vue-router';
import { authStore } from '~/stores/authStore';

export default {
    components: {
        mainButton,
        secondButton
    },

    setup() {
        const router = useRouter();
        const auth = authStore();

        // State
        const digits = ref<string[]>(['', '', '', '', '', '']);
        const inputRefs = ref<(HTMLInputElement | null)[]>([]);
        const errorMessage = ref('');
        
        // Comptes à rebours (60s pour le renvoi, 180s = 3 min pour l'expiration de l'OTP)
        const cooldown = ref<number>(60);
        const expirySeconds = ref<number>(180);
        let resendTimer: ReturnType<typeof setInterval> | null = null;
        let expiryTimer: ReturnType<typeof setInterval> | null = null;

        const payload = computed(() => digits.value.join(''));
        const targetEmail = computed(() => auth.user?.email || auth.pendingEmail || '');

        const formattedExpiry = computed(() => {
            const mins = Math.floor(expirySeconds.value / 60).toString().padStart(2, '0');
            const secs = (expirySeconds.value % 60).toString().padStart(2, '0');
            return `${mins}:${secs}`;
        });

        function setInputRef(el: HTMLInputElement | null, index: number) {
            if (el) inputRefs.value[index] = el;
        }

        function handleInput(event: Event, index: number) {
            const target = event.target as HTMLInputElement;
            const val = target.value.replace(/\D/g, '');
            digits.value[index] = val.slice(-1);

            if (digits.value[index] && index < 5) {
                inputRefs.value[index + 1]?.focus();
            }

            if (payload.value.length === 6) {
                register();
            }
        }

        function handleKeydown(event: KeyboardEvent, index: number) {
            if (event.key === 'Backspace') {
                if (!digits.value[index] && index > 0) {
                    digits.value[index - 1] = '';
                    inputRefs.value[index - 1]?.focus();
                } else {
                    digits.value[index] = '';
                }
            } else if (event.key === 'ArrowLeft' && index > 0) {
                inputRefs.value[index - 1]?.focus();
            } else if (event.key === 'ArrowRight' && index < 5) {
                inputRefs.value[index + 1]?.focus();
            }
        }

        function handlePaste(event: ClipboardEvent) {
            const pasted = event.clipboardData?.getData('text') || '';
            const cleanDigits = pasted.replace(/\D/g, '').slice(0, 6).split('');

            if (cleanDigits.length === 0) return;

            cleanDigits.forEach((char, idx) => {
                digits.value[idx] = char;
            });

            const nextFocusIndex = Math.min(cleanDigits.length, 5);
            inputRefs.value[nextFocusIndex]?.focus();

            if (cleanDigits.length === 6) {
                register();
            }
        }

        function isFormValid() {
            errorMessage.value = "";
            if (payload.value.length < 6) {
                errorMessage.value = "Veuillez entrer les 6 chiffres du code.";
                return false;
            }
            return true;
        }

        async function register() {
            if (!isFormValid() || auth.isLoading) return;
            try {
                await auth.OtpVerification(payload.value);
                router.push('/dashboard');
            } catch {
                digits.value = ['', '', '', '', '', ''];
                inputRefs.value[0]?.focus();
            }
        }

        function startCooldown(seconds = 60) {
            cooldown.value = seconds;
            if (resendTimer) clearInterval(resendTimer);
            resendTimer = setInterval(() => {
                if (cooldown.value > 0) {
                    cooldown.value--;
                } else if (resendTimer) {
                    clearInterval(resendTimer);
                }
            }, 1000);
        }

        function startExpiryTimer(seconds = 180) {
            expirySeconds.value = seconds;
            if (expiryTimer) clearInterval(expiryTimer);
            expiryTimer = setInterval(() => {
                if (expirySeconds.value > 0) {
                    expirySeconds.value--;
                } else if (expiryTimer) {
                    clearInterval(expiryTimer);
                }
            }, 1000);
        }

        async function handleResend() {
            if (cooldown.value > 0 || auth.isResending) return;

            errorMessage.value = "";
            const sent = await auth.resendOtp();

            if (sent) {
                digits.value = ['', '', '', '', '', ''];
                inputRefs.value[0]?.focus();
                startCooldown(60);
                startExpiryTimer(180);
            }
        }

        onMounted(() => {
            auth.error = null;
            auth.successMessage = null;
            inputRefs.value[0]?.focus();
            
            // Démarrage automatique des deux comptes à rebours à l'arrivée sur la page
            startCooldown(60);
            startExpiryTimer(180);
        });

        onUnmounted(() => {
            if (resendTimer) clearInterval(resendTimer);
            if (expiryTimer) clearInterval(expiryTimer);
        });

        return {
            router,
            auth,
            targetEmail,
            digits,
            payload,
            errorMessage,
            cooldown,
            expirySeconds,
            formattedExpiry,
            setInputRef,
            handleInput,
            handleKeydown,
            handlePaste,
            register,
            handleResend
        };
    }
}
</script>

<style scoped>
.form-title {
    padding: 1rem;
    width: 100%;
    max-width: 500px;
    color: var(--primary-color);
    font-size: 1.6rem;
}

.subtitle {
    font-size: 0.9rem;
    color: #4b5563;
    margin-top: 0.35rem;
}

.otp-wrapper {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 1.25rem;
}

.otp-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.otp-label {
    font-size: 0.9rem;
    font-weight: 500;
    color: #374151;
}

.expiry-timer {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--primary-color);
    font-variant-numeric: tabular-nums;
}

.expiry-timer--expired {
    color: #ef4444;
}

.otp-inputs {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
}

.otp-box {
    width: 3rem;
    height: 3.5rem;
    text-align: center;
    font-size: 1.5rem;
    font-weight: 700;
    border: 1.5px solid #d1d5db;
    border-radius: 0.65rem;
    background-color: #ffffff;
    color: #111827;
    transition: border-color 0.2s, box-shadow 0.2s, transform 0.1s;
}

.otp-box:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.08);
    transform: translateY(-1px);
}

.otp-box--error {
    border-color: #ef4444;
}

.error-text {
    color: #ef4444;
    font-size: 0.85rem;
    margin-top: 0.25rem;
}

.success-text {
    color: #16a34a;
    font-size: 0.85rem;
    margin-top: 0.25rem;
    text-align: center;
}

.resend {
    margin-top: 1rem;
    background: transparent;
    border: none;
    color: #151414;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 0.2s;
}

.resend:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.info {
    color: var(--secondary-color);
}
</style>