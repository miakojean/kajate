<template>
    <section class="main__section">
        <div class="first__content flex flex-col gap-6">
            <!-- En-tête -->
            <div class="title__section">
                <div>
                    <h4>{{ title }}</h4>
                    <p class="welcome-text">Bienvenue {{ auth.user?.username }}</p>
                </div>

                <div class="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        class="btn-secondary"
                        @click="openInboxModal"
                    >
                        <span>Messagerie & Bilan</span>
                        <span v-if="reminder.unreadInboxCount > 0" class="unread-pill">
                            {{ reminder.unreadInboxCount }}
                        </span>
                    </button>

                    <button
                        type="button"
                        class="btn-add"
                        @click="openScenarioModal"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
                        </svg>
                        <span>Configurer le scénario</span>
                    </button>
                </div>
            </div>

            <!-- Cartes récapitulatives -->
            <div class="cards__section">
                <div v-for="card in cardsData" :key="card.title" class="stat-card">
                    <span class="stat-title">{{ card.title }}</span>
                    <strong class="stat-value">{{ card.amount }}</strong>
                </div>
            </div>

            <!-- Message d'erreur global du store -->
            <div v-if="reminder.error" class="error-banner">
                <span>{{ reminder.error }}</span>
                <button type="button" class="retry-btn" @click="refreshAll">
                    Réessayer
                </button>
            </div>
        </div>

        <!-- Liste des relances -->
        <RelanceList
            :today-reminders="reminder.todayReminders"
            :reminders="reminder.historyReminders"
            :is-loading="reminder.isLoading"
            :is-submitting="reminder.isSubmitting"
            @view="handleViewReminder"
            @mark-sent="handleMarkSent"
            @toggle-pause="handleTogglePause"
            @configure="openScenarioModal"
        />

        <!-- MODALE 1 : DÉTAIL DE LA RELANCE & CONVERSATION 24H [EF-26] -->
        <div
            v-if="isDetailModaleOpen && selectedReminder"
            class="modal-overlay"
            @click.self="closeDetailModal"
        >
            <div class="modal-card">
                <div class="modal-header">
                    <div>
                        <h5 class="modal-title">
                            {{ selectedReminder.receivable_reference }} — {{ selectedReminder.debtor_name }}
                        </h5>
                        <p class="modal-subtitle">
                            {{ selectedReminder.step_name }} &bull; {{ selectedReminder.channel_display }}
                        </p>
                    </div>
                    <button type="button" class="close-btn" @click="closeDetailModal">&times;</button>
                </div>

                <div class="modal-body">
                    <div class="message-preview-box">
                        <span class="preview-label">Contenu du message généré :</span>
                        <p class="preview-text">{{ selectedReminder.rendered_message }}</p>
                        <p v-if="selectedReminder.failure_reason" class="failure-note">
                            Motif d'échec : {{ selectedReminder.failure_reason }}
                        </p>
                    </div>

                    <!-- Fil d'échange avec le débiteur -->
                    <div class="thread-section">
                        <span class="preview-label">Historique des échanges WhatsApp / SMS</span>
                        <div class="thread-messages">
                            <p v-if="reminder.activeMessages.length === 0" class="text-xs text-slate-400">
                                Aucun message échangé avec ce débiteur.
                            </p>
                            <div
                                v-for="msg in reminder.activeMessages"
                                :key="msg.id"
                                :class="['bubble', msg.direction === 'OUTBOUND' ? 'bubble--out' : 'bubble--in']"
                            >
                                <p>{{ msg.body }}</p>
                                <span>{{ new Date(msg.created_at).toLocaleString('fr-FR') }}</span>
                            </div>
                        </div>

                        <div v-if="reminder.canReplyActiveThread" class="reply-row">
                            <input
                                v-model="replyBody"
                                type="text"
                                placeholder="Répondre directement sur WhatsApp (fenêtre 24h ouverte)..."
                                class="reply-input"
                                @keyup.enter="submitReply(selectedReminder.debtor)"
                            />
                            <button
                                type="button"
                                class="btn-add"
                                :disabled="reminder.isSubmitting || !replyBody.trim()"
                                @click="submitReply(selectedReminder.debtor)"
                            >
                                Envoyer
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODALE 2 : CONFIGURATION DU SCÉNARIO [EF-21] -->
        <div
            v-if="isScenarioModaleOpen && reminder.scenario"
            class="modal-overlay"
            @click.self="isScenarioModaleOpen = false"
        >
            <div class="modal-card modal-card--wide">
                <div class="modal-header">
                    <div>
                        <h5 class="modal-title">Scénario de relance</h5>
                        <p class="modal-subtitle">
                            Personnalisez les délais (J- / J+) et les modèles de messages de chaque étape
                        </p>
                    </div>
                    <button type="button" class="close-btn" @click="isScenarioModaleOpen = false">&times;</button>
                </div>

                <div class="modal-body">
                    <div class="variables-hint">
                        Variables :
                        <code>&#123;&#123; debtor_name &#125;&#125;</code>,
                        <code>&#123;&#123; internal_reference &#125;&#125;</code>,
                        <code>&#123;&#123; electronic_invoice_number &#125;&#125;</code>,
                        <code>&#123;&#123; remaining_amount &#125;&#125;</code>,
                        <code>&#123;&#123; due_date &#125;&#125;</code>,
                        <code>&#123;&#123; customer_name &#125;&#125;</code>
                    </div>

                    <div
                        v-for="step in reminder.scenario.steps"
                        :key="step.id"
                        class="step-card"
                    >
                        <div class="step-card-top">
                            <div>
                                <span class="step-badge">Étape {{ step.step_order }} &bull; {{ step.tone_display }}</span>
                                <h6>{{ step.name }}</h6>
                            </div>
                            <div class="flex items-center gap-3 text-xs">
                                <label class="flex items-center gap-1.5 font-medium">
                                    Décalage (j) :
                                    <input
                                        v-model.number="stepEdits[step.id].days_offset"
                                        type="number"
                                        class="offset-input"
                                    />
                                </label>
                                <label class="flex items-center gap-1.5 font-medium">
                                    <input v-model="stepEdits[step.id].is_active" type="checkbox" />
                                    Active
                                </label>
                            </div>
                        </div>

                        <textarea
                            v-model="stepEdits[step.id].message_template"
                            rows="2"
                            class="step-textarea"
                        ></textarea>

                        <div class="flex justify-end">
                            <button
                                type="button"
                                class="btn-add"
                                :disabled="reminder.isSubmitting"
                                @click="saveStep(step.id)"
                            >
                                {{ savedStepId === step.id ? 'Enregistré !' : 'Enregistrer' }}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODALE 3 : MESSAGERIE & BILAN QUOTIDIEN [EF-28] -->
        <div
            v-if="isInboxModaleOpen"
            class="modal-overlay"
            @click.self="isInboxModaleOpen = false"
        >
            <div class="modal-card modal-card--wide">
                <div class="modal-header">
                    <div>
                        <h5 class="modal-title">Messagerie débiteurs & Résumé quotidien</h5>
                        <p class="modal-subtitle">Réponses entrantes et synthèse du recouvrement</p>
                    </div>
                    <button type="button" class="close-btn" @click="isInboxModaleOpen = false">&times;</button>
                </div>

                <div class="modal-body">
                    <div v-if="reminder.dailyDigest" class="digest-grid">
                        <div class="stat-card">
                            <span class="stat-title">Encaissé aujourd’hui</span>
                            <strong class="stat-value text-emerald-700">
                                {{ new Intl.NumberFormat('fr-FR').format(reminder.dailyDigest.paid.total_amount) }} FCFA
                            </strong>
                        </div>
                        <div class="stat-card">
                            <span class="stat-title">Promesses de paiement</span>
                            <strong class="stat-value">{{ reminder.dailyDigest.promised.count }}</strong>
                        </div>
                        <div class="stat-card">
                            <span class="stat-title">Sans réponse (+7j)</span>
                            <strong class="stat-value text-amber-700">
                                {{ reminder.dailyDigest.unresponsive.count }}
                            </strong>
                        </div>
                    </div>

                    <div v-if="reminder.inboxThreads.length === 0" class="text-center text-sm text-slate-500 py-4">
                        Aucune conversation débiteur pour le moment.
                    </div>

                    <div v-else class="flex flex-col gap-2">
                        <div
                            v-for="thread in reminder.inboxThreads"
                            :key="thread.debtor_id"
                            class="thread-row"
                        >
                            <div>
                                <strong class="text-sm text-slate-900">{{ thread.debtor_name }}</strong>
                                <p class="text-xs text-slate-500">{{ thread.last_message.body }}</p>
                            </div>
                            <span v-if="thread.unread_count > 0" class="unread-pill">
                                {{ thread.unread_count }} non lu(s)
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { authStore, reminderStore } from '#imports';
import type { ScheduledReminder } from '~/stores/reminderStore';
import RelanceList from '~/components/lists/relanceList.vue';

export default {
    name: 'RelanceSection',
    props: {
        title: {
            type: String,
            required: false,
            default: 'Mes relances',
        },
    },
    components: {
        RelanceList,
    },
    setup() {
        const auth = authStore();
        const reminder = reminderStore();

        const selectedReminder = ref<ScheduledReminder | null>(null);
        const isDetailModaleOpen = ref<boolean>(false);
        const isScenarioModaleOpen = ref<boolean>(false);
        const isInboxModaleOpen = ref<boolean>(false);

        const savedStepId = ref<string | null>(null);
        const replyBody = ref<string>('');
        const stepEdits = reactive<
            Record<string, { days_offset: number; message_template: string; is_active: boolean }>
        >({});

        const cardsData = computed(() => [
            { title: 'À traiter aujourd’hui', amount: reminder.todayCount },
            { title: 'Programmées', amount: reminder.scheduledCount },
            { title: 'Envoyées / Lues', amount: reminder.sentCount },
            { title: 'En échec', amount: reminder.failedCount },
        ]);

        function syncStepEdits() {
            if (!reminder.scenario) return;
            for (const step of reminder.scenario.steps) {
                stepEdits[step.id] = {
                    days_offset: step.days_offset,
                    message_template: step.message_template,
                    is_active: step.is_active,
                };
            }
        }

        async function refreshAll() {
            await Promise.all([
                reminder.fetchTodayReminders(),
                reminder.fetchHistory(),
                reminder.fetchScenario(),
                reminder.fetchInbox(),
                reminder.fetchDailyDigest(),
            ]);
            syncStepEdits();
        }

        // Consultation + ouverture du fil d'échange
        async function handleViewReminder(item: ScheduledReminder) {
            selectedReminder.value = item;
            isDetailModaleOpen.value = true;
            await reminder.fetchDebtorConversation(item.debtor, item.receivable);
        }

        function closeDetailModal() {
            isDetailModaleOpen.value = false;
            selectedReminder.value = null;
            replyBody.value = '';
        }

        // Validation manuelle après envoi via wa.me
        async function handleMarkSent(item: ScheduledReminder) {
            await reminder.markAsManualSent(item.id);
        }

        // Suspension / reprise des relances sur la créance [EF-22]
        async function handleTogglePause(item: ScheduledReminder) {
            await reminder.toggleReceivablePause(
                item.receivable,
                !item.is_blocked,
                item.is_blocked ? '' : 'Suspendue depuis la liste des relances'
            );
        }

        function openScenarioModal() {
            syncStepEdits();
            isScenarioModaleOpen.value = true;
        }

        async function saveStep(stepId: string) {
            const payload = stepEdits[stepId];
            if (!payload) return;
            const ok = await reminder.updateStep(stepId, payload);
            if (ok) {
                savedStepId.value = stepId;
                await Promise.all([reminder.fetchTodayReminders(), reminder.fetchHistory()]);
                setTimeout(() => {
                    if (savedStepId.value === stepId) savedStepId.value = null;
                }, 2000);
            }
        }

        async function openInboxModal() {
            isInboxModaleOpen.value = true;
            await Promise.all([reminder.fetchInbox(), reminder.fetchDailyDigest()]);
        }

        async function submitReply(debtorId: string) {
            if (!replyBody.value.trim()) return;
            const ok = await reminder.sendDebtorReply(debtorId, replyBody.value, {
                receivable_id: selectedReminder.value?.receivable || null,
            });
            if (ok) replyBody.value = '';
        }

        onMounted(refreshAll);

        return {
            auth,
            reminder,
            cardsData,
            selectedReminder,
            isDetailModaleOpen,
            isScenarioModaleOpen,
            isInboxModaleOpen,
            savedStepId,
            replyBody,
            stepEdits,
            refreshAll,
            handleViewReminder,
            closeDetailModal,
            handleMarkSent,
            handleTogglePause,
            openScenarioModal,
            saveStep,
            openInboxModal,
            submitReply,
        };
    },
};
</script>

<style scoped>
.main__section {
    width: 100%;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.first__content h4 {
    font-size: 1.35rem;
    font-weight: 600;
    color: var(--primary-color);
}

.welcome-text {
    font-size: 0.875rem;
    color: #64748b;
    margin-top: 0.15rem;
}

.title__section {
    width: 100%;
    padding: 0.25rem 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
}

.btn-add {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 1.1rem;
    background: var(--primary-color);
    color: #ffffff;
    border: none;
    border-radius: 0.6rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 0.2s ease;
}

.btn-add svg {
    width: 18px;
    height: 18px;
}

.btn-add:hover:not(:disabled) {
    opacity: 0.92;
}

.btn-add:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.6rem 1rem;
    background: #ffffff;
    color: #1e293b;
    border: 1px solid #cbd5e1;
    border-radius: 0.6rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
}

.btn-secondary:hover {
    background: #f8fafc;
}

.unread-pill {
    background: #16a34a;
    color: #ffffff;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
}

.cards__section {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
}

.stat-card {
    background: var(--card-background, #f8fafc);
    border: 1px solid #e2e8f0;
    padding: 1rem 1.25rem;
    border-radius: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.stat-title {
    font-size: 0.85rem;
    color: #64748b;
    font-weight: 500;
}

.stat-value {
    font-size: 1.5rem;
    font-weight: 700;
    color: #0f172a;
}

.error-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem 1rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
    border-radius: 0.6rem;
    font-size: 0.875rem;
}

.retry-btn {
    padding: 0.35rem 0.75rem;
    background: #ffffff;
    border: 1px solid #fca5a5;
    color: #b91c1c;
    border-radius: 0.4rem;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
}

/* Modales cohérentes avec AddObjectModale / EditObjectModale */
.modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    z-index: 1000;
}

.modal-card {
    width: 100%;
    max-width: 620px;
    max-height: 88vh;
    background: #ffffff;
    border-radius: 0.85rem;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 20px 35px rgba(15, 23, 42, 0.2);
}

.modal-card--wide {
    max-width: 780px;
}

.modal-header {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
}

.modal-title {
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
}

.modal-subtitle {
    font-size: 0.8rem;
    color: #64748b;
    margin-top: 0.15rem;
}

.close-btn {
    border: none;
    background: transparent;
    font-size: 1.5rem;
    line-height: 1;
    color: #64748b;
    cursor: pointer;
}

.modal-body {
    padding: 1.25rem;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.message-preview-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 0.6rem;
    padding: 0.85rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.preview-label {
    font-size: 0.78rem;
    font-weight: 600;
    color: #475569;
}

.preview-text {
    font-size: 0.85rem;
    color: #0f172a;
    line-height: 1.45;
}

.failure-note {
    font-size: 0.78rem;
    color: #dc2626;
    font-weight: 500;
}

.thread-section {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.thread-messages {
    max-height: 220px;
    overflow-y: auto;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 0.6rem;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.bubble {
    max-width: 80%;
    padding: 0.55rem 0.75rem;
    border-radius: 0.6rem;
    font-size: 0.82rem;
}

.bubble span {
    display: block;
    font-size: 0.68rem;
    opacity: 0.75;
    margin-top: 0.25rem;
}

.bubble--out {
    align-self: flex-end;
    background: var(--primary-color);
    color: #ffffff;
}

.bubble--in {
    align-self: flex-start;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    color: #1e293b;
}

.reply-row {
    display: flex;
    gap: 0.5rem;
}

.reply-input {
    flex: 1;
    border: 1px solid #cbd5e1;
    border-radius: 0.5rem;
    padding: 0.55rem 0.75rem;
    font-size: 0.85rem;
}

.variables-hint {
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    color: #0369a1;
    padding: 0.65rem 0.85rem;
    border-radius: 0.5rem;
    font-size: 0.78rem;
}

.step-card {
    border: 1px solid #e2e8f0;
    border-radius: 0.65rem;
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.step-card-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
}

.step-badge {
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--primary-color);
    text-transform: uppercase;
}

.step-card-top h6 {
    font-size: 0.92rem;
    font-weight: 700;
    color: #0f172a;
}

.offset-input {
    width: 64px;
    border: 1px solid #cbd5e1;
    border-radius: 0.4rem;
    padding: 0.25rem 0.4rem;
    text-align: center;
}

.step-textarea {
    width: 100%;
    border: 1px solid #cbd5e1;
    border-radius: 0.5rem;
    padding: 0.6rem;
    font-size: 0.82rem;
}

.digest-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.75rem;
}

.thread-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.55rem;
}
</style>