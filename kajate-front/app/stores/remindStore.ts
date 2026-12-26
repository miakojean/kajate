import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export type ReminderStatus = 'SCHEDULED' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'CANCELLED';
export type ReminderChannel = 'WHATSAPP' | 'SMS' | 'EMAIL';

export interface ReminderStep {
    id: string;
    step_order: number;
    name: string;
    days_offset: number;
    tone: 'PREVENTIVE' | 'FRIENDLY' | 'FIRM' | 'FORMAL_NOTICE';
    tone_display: string;
    primary_channel: ReminderChannel;
    channel_display: string;
    allow_sms_fallback: boolean;
    whatsapp_template_name: string;
    message_template: string;
    is_active: boolean;
    updated_at: string;
}

export interface ReminderScenario {
    id: string;
    name: string;
    description: string;
    is_default: boolean;
    is_active: boolean;
    steps: ReminderStep[];
    updated_at: string;
}

export interface ScheduledReminder {
    id: string;
    receivable: string;
    receivable_reference: string;
    receivable_due_date: string;
    receivable_remaining_amount: string;
    debtor: string;
    debtor_name: string;
    debtor_whatsapp: string;
    debtor_phone: string;
    step: string | null;
    step_name: string;
    step_order: number;
    tone: string;
    scheduled_for: string;
    channel: ReminderChannel;
    channel_display: string;
    rendered_message: string;
    whatsapp_url: string | null;
    status: ReminderStatus;
    status_display: string;
    failure_reason: string;
    is_manual: boolean;
    fallback_triggered: boolean;
    is_blocked: boolean;
    sent_at: string | null;
    delivered_at: string | null;
    read_at: string | null;
}

export interface ConversationMessage {
    id: string;
    debtor: string;
    receivable: string | null;
    receivable_reference: string | null;
    direction: 'INBOUND' | 'OUTBOUND';
    direction_display: string;
    channel: 'WHATSAPP' | 'SMS';
    channel_display: string;
    body: string;
    is_read_by_customer: boolean;
    created_at: string;
}

export interface InboxThread {
    debtor_id: string;
    debtor_name: string;
    debtor_whatsapp: string;
    last_message: ConversationMessage;
    unread_count: number;
    can_reply_freeform: boolean;
    reply_window_expires_at: string | null;
}

export interface DailyDigest {
    date: string;
    paid: { count: number; total_amount: number; items: any[] };
    promised: { count: number; items: any[] };
    unresponsive: { count: number; items: any[] };
    decisions: {
        unread_replies_count: number;
        failed_reminders_count: number;
        critical_overdue_count: number;
        actions: string[];
    };
}

function extractApiError(err: any, fallback: string): string {
    const data = err?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (data.error) return data.error;

    const firstField = Object.keys(data)[0];
    if (firstField && Array.isArray(data[firstField]) && data[firstField].length > 0) {
        return data[firstField][0];
    }
    return fallback;
}

export const useReminderStore = defineStore('reminder', () => {
    const { $api } = useNuxtApp();

    // State
    const todayReminders = ref<ScheduledReminder[]>([]);
    const historyReminders = ref<ScheduledReminder[]>([]);
    const scenario = ref<ReminderScenario | null>(null);
    const inboxThreads = ref<InboxThread[]>([]);
    const activeMessages = ref<ConversationMessage[]>([]);
    const canReplyActiveThread = ref<boolean>(false);
    const dailyDigest = ref<DailyDigest | null>(null);

    const isLoading = ref<boolean>(false);
    const isSubmitting = ref<boolean>(false);
    const error = ref<string | null>(null);

    // Getters
    const todayCount = computed(() => todayReminders.value.length);
    const scheduledCount = computed(
        () => historyReminders.value.filter((r) => r.status === 'SCHEDULED').length
    );
    const sentCount = computed(
        () =>
            historyReminders.value.filter((r) =>
                ['SENT', 'DELIVERED', 'READ'].includes(r.status)
            ).length
    );
    const failedCount = computed(
        () => historyReminders.value.filter((r) => r.status === 'FAILED').length
    );
    const unreadInboxCount = computed(() =>
        inboxThreads.value.reduce((acc, t) => acc + t.unread_count, 0)
    );

    // Actions
    async function fetchTodayReminders() {
        isLoading.value = true;
        error.value = null;
        try {
            const res = await $api<ScheduledReminder[]>('reminder/today/', {
                method: 'GET',
                credentials: 'include',
            });
            todayReminders.value = Array.isArray(res) ? res : [];
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger les relances du jour.');
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchHistory(filters?: { receivable?: string; debtor?: string; status?: string }) {
        isLoading.value = true;
        error.value = null;
        try {
            const params = new URLSearchParams();
            if (filters?.receivable) params.append('receivable', filters.receivable);
            if (filters?.debtor) params.append('debtor', filters.debtor);
            if (filters?.status) params.append('status', filters.status);

            const query = params.toString() ? `?${params.toString()}` : '';
            const res = await $api<ScheduledReminder[]>(`reminder/history/${query}`, {
                method: 'GET',
                credentials: 'include',
            });
            historyReminders.value = Array.isArray(res) ? res : [];
        } catch (err: any) {
            error.value = extractApiError(err, "Impossible de charger l'historique des relances.");
        } finally {
            isLoading.value = false;
        }
    }

    async function markAsManualSent(reminderId: string) {
        isSubmitting.value = true;
        error.value = null;
        try {
            const updated = await $api<ScheduledReminder>(
                `reminder/${reminderId}/mark-manual-sent/`,
                {
                    method: 'POST',
                    credentials: 'include',
                }
            );
            todayReminders.value = todayReminders.value.filter((r) => r.id !== reminderId);
            const idx = historyReminders.value.findIndex((r) => r.id === reminderId);
            if (idx !== -1) historyReminders.value[idx] = updated;
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, "Erreur lors de la validation de l'envoi.");
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function fetchScenario() {
        isLoading.value = true;
        error.value = null;
        try {
            scenario.value = await $api<ReminderScenario>('reminder/scenario/', {
                method: 'GET',
                credentials: 'include',
            });
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger le scénario de relance.');
        } finally {
            isLoading.value = false;
        }
    }

    async function updateStep(
        stepId: string,
        payload: Partial<Pick<ReminderStep, 'days_offset' | 'message_template' | 'is_active' | 'allow_sms_fallback'>>
    ) {
        isSubmitting.value = true;
        error.value = null;
        try {
            const updated = await $api<ReminderStep>(`reminder/steps/${stepId}/`, {
                method: 'PATCH',
                body: payload,
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });
            if (scenario.value) {
                const idx = scenario.value.steps.findIndex((s) => s.id === stepId);
                if (idx !== -1) scenario.value.steps[idx] = updated;
            }
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, "Erreur lors de la mise à jour de l'étape.");
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function toggleReceivablePause(receivableId: string, paused: boolean, reason = '') {
        isSubmitting.value = true;
        error.value = null;
        try {
            await $api(`debt/receivables/${receivableId}/toggle-reminders/`, {
                method: 'POST',
                body: { paused, reason },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });
            await Promise.all([fetchTodayReminders(), fetchHistory()]);
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de modifier la suspension de la créance.');
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function toggleDebtorPause(debtorId: string, paused: boolean, reason = '') {
        isSubmitting.value = true;
        error.value = null;
        try {
            await $api(`debt/debtors/${debtorId}/toggle-reminders/`, {
                method: 'POST',
                body: { paused, reason },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });
            await Promise.all([fetchTodayReminders(), fetchHistory()]);
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de modifier la suspension du débiteur.');
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function fetchInbox() {
        isLoading.value = true;
        error.value = null;
        try {
            const res = await $api<InboxThread[]>('reminder/inbox/', {
                method: 'GET',
                credentials: 'include',
            });
            inboxThreads.value = Array.isArray(res) ? res : [];
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la boîte de réception.');
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchDebtorConversation(debtorId: string, receivableId?: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const query = receivableId ? `?receivable=${receivableId}` : '';
            const res = await $api<{
                messages: ConversationMessage[];
                can_reply_freeform: boolean;
            }>(`reminder/inbox/${debtorId}/${query}`, {
                method: 'GET',
                credentials: 'include',
            });
            activeMessages.value = res?.messages || [];
            canReplyActiveThread.value = Boolean(res?.can_reply_freeform);
            const thread = inboxThreads.value.find((t) => t.debtor_id === debtorId);
            if (thread) thread.unread_count = 0;
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger la conversation.');
        } finally {
            isLoading.value = false;
        }
    }

    async function sendDebtorReply(
        debtorId: string,
        body: string,
        options?: { receivable_id?: string | null; promised_payment_date?: string | null }
    ) {
        isSubmitting.value = true;
        error.value = null;
        try {
            const sent = await $api<ConversationMessage>(`reminder/inbox/${debtorId}/reply/`, {
                method: 'POST',
                body: {
                    body,
                    receivable_id: options?.receivable_id || null,
                    promised_payment_date: options?.promised_payment_date || null,
                },
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
            });
            activeMessages.value.push(sent);
            return true;
        } catch (err: any) {
            error.value = extractApiError(err, "Impossible d'envoyer la réponse.");
            return false;
        } finally {
            isSubmitting.value = false;
        }
    }

    async function fetchDailyDigest(dateStr?: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const query = dateStr ? `?date=${dateStr}` : '';
            dailyDigest.value = await $api<DailyDigest>(`reminder/daily-digest/${query}`, {
                method: 'GET',
                credentials: 'include',
            });
        } catch (err: any) {
            error.value = extractApiError(err, 'Impossible de charger le résumé quotidien.');
        } finally {
            isLoading.value = false;
        }
    }

    return {
        todayReminders,
        historyReminders,
        scenario,
        inboxThreads,
        activeMessages,
        canReplyActiveThread,
        dailyDigest,
        isLoading,
        isSubmitting,
        error,
        todayCount,
        scheduledCount,
        sentCount,
        failedCount,
        unreadInboxCount,
        fetchTodayReminders,
        fetchHistory,
        markAsManualSent,
        fetchScenario,
        updateStep,
        toggleReceivablePause,
        toggleDebtorPause,
        fetchInbox,
        fetchDebtorConversation,
        sendDebtorReply,
        fetchDailyDigest,
    };
});

export const reminderStore = useReminderStore;