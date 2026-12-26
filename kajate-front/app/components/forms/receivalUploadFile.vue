<template>
    <form @submit.prevent="submitExcelImport" class="receivable-import-form">
        <!-- En-tête + Téléchargement du gabarit -->
        <div class="import-header">
            <div class="header-text">
                <h4 class="import-title">Importer des créances (.xlsx, .csv)</h4>
                <p class="import-subtitle">
                    Chargez votre fichier de factures en lot pour enregistrer vos créances et lancer les relances.
                </p>
            </div>

            <button
                type="button"
                class="template-btn"
                :disabled="isUploading"
                @click="downloadReceivableTemplate"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                <span>Télécharger le modèle</span>
            </button>
        </div>

        <!-- ==================== ÉTAT 1 : COMPOSANT DE CHARGEMENT EN BASE DE DONNÉES ==================== -->
        <div
            v-if="isUploading && selectedFile"
            class="db-loader-card"
            role="status"
            aria-live="polite"
        >
            <div class="db-loader-visual">
                <div class="spinner-ring"></div>
                <div class="db-icon-wrapper">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
                    </svg>
                </div>
            </div>

            <div class="db-loader-content">
                <span class="db-loader-badge">Téléversement en cours</span>
                <h5 class="db-loader-title">Ajout des créances dans la base de données...</h5>
                <p class="db-loader-step">{{ currentStepLabel }}</p>

                <!-- Barre de progression -->
                <div class="progress-wrapper">
                    <div class="progress-meta">
                        <span class="progress-file" :title="selectedFile.name">
                            {{ selectedFile.name }}
                            <template v-if="detectedRowsCount !== null">
                                ({{ detectedRowsCount }} ligne{{ detectedRowsCount > 1 ? 's' : '' }})
                            </template>
                        </span>
                        <span class="progress-percent">{{ uploadProgress }}%</span>
                    </div>
                    <div class="progress-track">
                        <div
                            class="progress-fill"
                            :style="{ width: `${uploadProgress}%` }"
                        ></div>
                    </div>
                </div>

                <span class="db-loader-note">
                    Veuillez patienter jusqu'à la fin de l'importation...
                </span>
            </div>
        </div>

        <!-- ==================== ÉTAT 2 : ZONE DRAG & DROP ==================== -->
        <div
            v-else-if="!selectedFile"
            class="dropzone"
            :class="{ 'is-dragging': isDragging, 'has-error': Boolean(errorMessage) }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleFileDrop"
            @click="triggerFilePicker"
        >
            <input
                ref="fileInputRef"
                type="file"
                accept=".xlsx,.xls,.csv"
                class="hidden-input"
                @change="handleFileSelect"
            />

            <div class="dropzone-icon">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
            </div>

            <p class="dropzone-text">
                Glissez votre fichier de créances ici ou <span class="browse-link">parcourir</span>
            </p>
            <span class="dropzone-hint">
                L'importation démarre automatiquement • Formats : .xlsx, .xls, .csv (Max. 5 Mo)
            </span>
        </div>

        <!-- ==================== ÉTAT 3 : FICHIER SÉLECTIONNÉ (SI ERREUR / RETRY) ==================== -->
        <div v-else class="selected-file-card">
            <div class="file-badge" :class="`file-badge--${fileExtension.toLowerCase()}`">
                {{ fileExtension }}
            </div>

            <div class="file-info">
                <span class="file-name" :title="selectedFile.name">{{ selectedFile.name }}</span>
                <span class="file-meta">
                    {{ formatFileSize(selectedFile.size) }}
                    <template v-if="detectedRowsCount !== null">
                        &bull; {{ detectedRowsCount }} créance(s) détectée(s)
                    </template>
                </span>
            </div>

            <button
                type="button"
                class="remove-file-btn"
                title="Retirer ou changer de fichier"
                @click="removeFile"
            >
                &times;
            </button>
        </div>

        <!-- Guide des colonnes attendues -->
        <details class="columns-guide">
            <summary>Voir les colonnes attendues dans le fichier</summary>
            <p class="guide-note">
                Chaque créance est rattachée automatiquement à son débiteur via son <strong>email</strong> ou son <strong>NCC</strong>.
            </p>
            <div class="columns-chips">
                <span class="chip chip--required">debtor_email *</span>
                <span class="chip chip--required">internal_reference *</span>
                <span class="chip chip--required">electronic_invoice_number *</span>
                <span class="chip chip--required">invoice_date (AAAA-MM-JJ) *</span>
                <span class="chip chip--required">amount_ttc *</span>
                <span class="chip chip--required">due_date (AAAA-MM-JJ) *</span>
                <span class="chip chip--required">description *</span>
            </div>
        </details>

        <!-- Retour d'erreurs (globale + détail ligne par ligne) -->
        <div v-if="errorMessage" class="feedback-box feedback-box--error" role="alert">
            <p class="feedback-title">{{ errorMessage }}</p>
            <ul v-if="rowErrors.length > 0" class="row-errors-list">
                <li v-for="(item, idx) in rowErrors" :key="idx">
                    <strong>Ligne {{ item.line }} :</strong> {{ item.error }}
                </li>
            </ul>
        </div>

        <!-- Retour de succès -->
        <div v-if="successMessage" class="feedback-box feedback-box--success" role="status">
            {{ successMessage }}
        </div>

        <!-- Boutons d'action -->
        <div class="w-full flex justify-end gap-4 mt-2">
            <button
                type="button"
                class="cancel-one"
                :disabled="isUploading"
                @click="handleCancel"
            >
                Annuler
            </button>
            <mainButton
                v-if="selectedFile && !isUploading"
                :isLoading="isUploading"
                label="Réessayer l'importation"
            />
        </div>
    </form>
</template>

<script lang="ts">
import { ref, computed, onUnmounted } from 'vue';
import mainButton from '../buttons/mainButton.vue';
import { receivableStore } from '#imports';
import type { ImportRowError } from '~/stores/receivableStore';

const LOADING_STEPS = [
    'Lecture et analyse du fichier...',
    'Vérification des débiteurs et des références...',
    'Enregistrement des créances dans la base de données...',
    'Finalisation de la synchronisation...',
];

export default {
    name: 'ReceivableUploadForm',
    components: {
        mainButton,
    },
    emits: ['succes', 'cancel'],
    setup(_, { emit }) {
        const receivable = receivableStore();

        const fileInputRef = ref<HTMLInputElement | null>(null);
        const selectedFile = ref<File | null>(null);
        const isDragging = ref(false);
        const isImporting = ref(false);
        const uploadProgress = ref(0);
        const currentStepIndex = ref(0);
        const detectedRowsCount = ref<number | null>(null);
        const errorMessage = ref<string | null>(null);
        const rowErrors = ref<ImportRowError[]>([]);
        const successMessage = ref<string | null>(null);

        let progressInterval: ReturnType<typeof setInterval> | null = null;
        let stepInterval: ReturnType<typeof setInterval> | null = null;

        const ALLOWED_EXTENSIONS = ['xlsx', 'xls', 'csv'];
        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 Mo

        const isUploading = computed(() => isImporting.value || receivable.isSubmitting);

        const currentStepLabel = computed(
            () => LOADING_STEPS[currentStepIndex.value] || LOADING_STEPS[0]
        );

        const fileExtension = computed(() => {
            if (!selectedFile.value) return '';
            return selectedFile.value.name.split('.').pop()?.toUpperCase() || 'XLSX';
        });

        function clearProgressTimers() {
            if (progressInterval) {
                clearInterval(progressInterval);
                progressInterval = null;
            }
            if (stepInterval) {
                clearInterval(stepInterval);
                stepInterval = null;
            }
        }

        function startProgressAnimation() {
            clearProgressTimers();
            uploadProgress.value = 12;
            currentStepIndex.value = 0;

            progressInterval = setInterval(() => {
                if (uploadProgress.value < 90) {
                    const increment = uploadProgress.value < 55 ? 8 : 3;
                    uploadProgress.value = Math.min(90, uploadProgress.value + increment);
                }
            }, 300);

            stepInterval = setInterval(() => {
                if (currentStepIndex.value < LOADING_STEPS.length - 1) {
                    currentStepIndex.value += 1;
                }
            }, 950);
        }

        function triggerFilePicker() {
            if (isUploading.value) return;
            fileInputRef.value?.click();
        }

        async function processFile(file: File | undefined) {
            if (!file || isUploading.value) return;

            errorMessage.value = null;
            rowErrors.value = [];
            receivable.importErrors = [];
            successMessage.value = null;
            detectedRowsCount.value = null;

            const ext = file.name.split('.').pop()?.toLowerCase() || '';
            if (!ALLOWED_EXTENSIONS.includes(ext)) {
                errorMessage.value =
                    'Format non valide. Veuillez sélectionner un fichier .xlsx, .xls ou .csv.';
                return;
            }

            if (file.size > MAX_FILE_SIZE) {
                errorMessage.value = 'Le fichier dépasse la taille maximale autorisée de 5 Mo.';
                return;
            }

            selectedFile.value = file;

            if (ext === 'csv') {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const content = String(e.target?.result || '');
                    const lines = content
                        .split(/\r?\n/)
                        .map((line) => line.trim())
                        .filter(Boolean);
                    detectedRowsCount.value = Math.max(0, lines.length - 1);
                };
                reader.readAsText(file);
            }

            // Déclenche immédiatement le chargement et l'envoi vers la base de données
            await submitExcelImport();
        }

        function handleFileSelect(event: Event) {
            const input = event.target as HTMLInputElement;
            processFile(input.files?.[0]);
        }

        function handleFileDrop(event: DragEvent) {
            isDragging.value = false;
            processFile(event.dataTransfer?.files?.[0]);
        }

        function removeFile() {
            if (isUploading.value) return;
            clearProgressTimers();
            selectedFile.value = null;
            detectedRowsCount.value = null;
            uploadProgress.value = 0;
            currentStepIndex.value = 0;
            errorMessage.value = null;
            rowErrors.value = [];
            receivable.importErrors = [];
            successMessage.value = null;
            if (fileInputRef.value) {
                fileInputRef.value.value = '';
            }
        }

        function handleCancel() {
            if (isUploading.value) return;
            removeFile();
            emit('cancel');
        }

        function formatFileSize(bytes: number): string {
            if (bytes < 1024) return `${bytes} o`;
            if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
            return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
        }

        function downloadReceivableTemplate() {
            const headers = [
                'debtor_email',
                'internal_reference',
                'electronic_invoice_number',
                'invoice_date',
                'amount_ttc',
                'due_date',
                'description',
            ];

            const examples = [
                [
                    'comptabilite@ivoiretech.ci',
                    'FAC-2026-001',
                    'FNE-CI-9845120',
                    '2026-11-15',
                    '1500000',
                    '2026-12-15',
                    'Fourniture et installation de matériel réseau',
                ],
                [
                    'jm.kouassi@email.ci',
                    'FAC-2026-002',
                    'FNE-CI-9845121',
                    '2026-11-20',
                    '350000',
                    '2026-12-20',
                    'Prestation de maintenance informatique mensuelle',
                ],
            ];

            const csvContent =
                '\uFEFF' +
                [headers.join(';'), ...examples.map((row) => row.join(';'))].join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'modele_creances_toctoc.csv');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }

        async function submitExcelImport() {
            if (!selectedFile.value || isUploading.value) return;

            errorMessage.value = null;
            rowErrors.value = [];
            successMessage.value = null;
            isImporting.value = true;
            startProgressAnimation();

            try {
                const res = await receivable.importReceivablesExcel(selectedFile.value);

                clearProgressTimers();
                uploadProgress.value = 100;
                currentStepIndex.value = LOADING_STEPS.length - 1;

                if (Array.isArray(res?.errors) && res.errors.length > 0) {
                    isImporting.value = false;
                    rowErrors.value = res.errors;
                    errorMessage.value = `${res.created_count || 0} créance(s) importée(s), avec des erreurs sur certaines lignes :`;
                    return;
                }

                const created = res?.created_count ?? 0;
                successMessage.value =
                    res?.message || `${created} créance(s) enregistrée(s) avec succès.`;

                setTimeout(() => {
                    isImporting.value = false;
                    removeFile();
                    emit('succes', res);
                }, 650);
            } catch (err: any) {
                clearProgressTimers();
                isImporting.value = false;
                uploadProgress.value = 0;

                const data = err?.data;
                if (Array.isArray(data?.errors)) {
                    rowErrors.value = data.errors;
                } else if (receivable.importErrors.length > 0) {
                    rowErrors.value = receivable.importErrors;
                }

                errorMessage.value =
                    receivable.error ||
                    data?.error ||
                    data?.detail ||
                    "Échec de l'importation. Vérifiez le format des colonnes et l'existence des débiteurs.";
            }
        }

        onUnmounted(() => {
            clearProgressTimers();
        });

        return {
            receivable,
            fileInputRef,
            selectedFile,
            isDragging,
            isUploading,
            uploadProgress,
            currentStepLabel,
            detectedRowsCount,
            errorMessage,
            rowErrors,
            successMessage,
            fileExtension,
            triggerFilePicker,
            handleFileSelect,
            handleFileDrop,
            removeFile,
            handleCancel,
            formatFileSize,
            downloadReceivableTemplate,
            submitExcelImport,
        };
    },
};
</script>

<style scoped>
.receivable-import-form {
    width: 100%;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 1rem;
    background: #ffffff;
    border-radius: 0.75rem;
}

.import-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
}

.import-title {
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0;
}

.import-subtitle {
    font-size: 0.82rem;
    color: #64748b;
    margin: 0.2rem 0 0 0;
}

.template-btn {
    width: 40%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    padding: 0.6rem 0.8rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--primary-color);
    background: #ffffff;
    border: 1px solid color-mix(in srgb, var(--primary-color) 35%, #cbd5e1);
    border-radius: 0.45rem;
    cursor: pointer;
    transition: all 0.15s ease;
}

.template-btn svg {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
}

.template-btn:hover:not(:disabled) {
    background: var(--primary-color);
    color: #ffffff;
    border-color: var(--primary-color);
}

.template-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

/* ==================== COMPOSANT DE CHARGEMENT EN BASE DE DONNÉES ==================== */
.db-loader-card {
    width: 100%;
    padding: 1.5rem 1.25rem;
    border: 1.5px solid color-mix(in srgb, var(--primary-color) 30%, #cbd5e1);
    border-radius: 0.75rem;
    background: linear-gradient(
        180deg,
        color-mix(in srgb, var(--primary-color) 5%, #ffffff) 0%,
        #f8fafc 100%
    );
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.9rem;
}

.db-loader-visual {
    position: relative;
    width: 58px;
    height: 58px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.spinner-ring {
    position: absolute;
    inset: 0;
    border: 3px solid color-mix(in srgb, var(--primary-color) 18%, #e2e8f0);
    border-top-color: var(--primary-color);
    border-radius: 999px;
    animation: spin-loader 0.9s linear infinite;
}

.db-icon-wrapper {
    width: 40px;
    height: 40px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-color) 12%, #ffffff);
    color: var(--primary-color);
    display: flex;
    align-items: center;
    justify-content: center;
    animation: pulse-db 1.6s ease-in-out infinite;
}

.db-icon-wrapper svg {
    width: 21px;
    height: 21px;
}

.db-loader-content {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
}

.db-loader-badge {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 0.18rem 0.55rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-color) 12%, #ffffff);
    color: var(--primary-color);
}

.db-loader-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0.15rem 0 0 0;
}

.db-loader-step {
    font-size: 0.82rem;
    font-weight: 500;
    color: var(--primary-color);
    margin: 0;
    min-height: 1.25rem;
}

.progress-wrapper {
    width: 100%;
    margin-top: 0.45rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
}

.progress-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.76rem;
    color: #475569;
}

.progress-file {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.progress-percent {
    font-weight: 700;
    color: var(--primary-color);
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
}

.progress-track {
    width: 100%;
    height: 7px;
    border-radius: 999px;
    background: #e2e8f0;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--primary-color);
    transition: width 0.3s ease;
}

.db-loader-note {
    font-size: 0.74rem;
    color: #64748b;
    margin-top: 0.25rem;
}

@keyframes spin-loader {
    to {
        transform: rotate(360deg);
    }
}

@keyframes pulse-db {
    0%,
    100% {
        transform: scale(1);
    }
    50% {
        transform: scale(0.92);
    }
}

/* ==================== DROPZONE ==================== */
.dropzone {
    width: 100%;
    padding: 1.75rem 1rem;
    border: 2px dashed #cbd5e1;
    border-radius: 0.7rem;
    background: #f8fafc;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.4rem;
    cursor: pointer;
    transition: all 0.2s ease;
}

.dropzone:hover,
.dropzone.is-dragging {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 5%, #ffffff);
}

.dropzone.has-error {
    width: 100%;
    border-color: #ef4444;
    background: #fef2f2;
}

.hidden-input {
    display: none;
}

.dropzone-icon {
    width: 42px;
    height: 42px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-color) 12%, #ffffff);
    color: var(--primary-color);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 0.2rem;
}

.dropzone-icon svg {
    width: 22px;
    height: 22px;
}

.dropzone-text {
    font-size: 0.88rem;
    font-weight: 500;
    color: #1e293b;
    margin: 0;
}

.browse-link {
    color: var(--primary-color);
    font-weight: 600;
    text-decoration: underline;
}

.dropzone-hint {
    font-size: 0.75rem;
    color: #64748b;
}

/* ==================== FICHIER SÉLECTIONNÉ ==================== */
.selected-file-card {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.8rem;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 0.6rem;
}

.file-badge {
    width: 40px;
    height: 40px;
    border-radius: 0.5rem;
    background: #dcfce7;
    color: #15803d;
    font-size: 0.72rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.file-badge--csv {
    background: #e0f2fe;
    color: #0369a1;
}

.file-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
}

.file-name {
    font-size: 0.85rem;
    font-weight: 600;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.file-meta {
    font-size: 0.75rem;
    color: #64748b;
}

.remove-file-btn {
    width: 28px;
    height: 28px;
    border-radius: 0.4rem;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #64748b;
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
}

.remove-file-btn:hover {
    background: #fef2f2;
    color: #dc2626;
    border-color: #fecaca;
}

/* ==================== GUIDE DES COLONNES ==================== */
.columns-guide {
    width: 100%;
    padding: 0.65rem 0.8rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.6rem;
    background: #f8fafc;
    font-size: 0.8rem;
    color: #475569;
}

.columns-guide summary {
    cursor: pointer;
    font-weight: 600;
    user-select: none;
}

.guide-note {
    margin: 0.5rem 0 0 0;
    font-size: 0.76rem;
    color: #64748b;
}

.columns-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: 0.55rem;
}

.chip {
    padding: 0.2rem 0.48rem;
    border-radius: 0.35rem;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.71rem;
}

.chip--required {
    border-color: color-mix(in srgb, var(--primary-color) 45%, #cbd5e1);
    color: var(--primary-color);
    font-weight: 600;
}

/* ==================== FEEDBACKS & ACTIONS ==================== */
.feedback-box {
    width: 100%;
    padding: 0.7rem 0.85rem;
    border-radius: 0.5rem;
    font-size: 0.82rem;
}

.feedback-box--error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
}

.feedback-box--success {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #15803d;
}

.feedback-title {
    margin: 0;
    font-weight: 600;
}

.row-errors-list {
    margin: 0.4rem 0 0 1.1rem;
    padding: 0;
    max-height: 130px;
    overflow-y: auto;
}

.cancel-one {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 50%;
    background: var(--second-white);
    color: var(--primary-color);
    padding: 0.5rem;
    font-size: 0.9rem;
    font-weight: 600;
    border: none;
    border-radius: 0.4rem;
    cursor: pointer;
}

.cancel-one:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

@media (max-width: 560px) {
    .import-header {
        flex-direction: column;
        align-items: flex-start;
    }

    .template-btn {
        width: 100%;
    }
}
</style>
