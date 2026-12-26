<template>
    <form @submit.prevent="submitExcelImport" class="receivable-import-form">
        <!-- En-tête + Téléchargement du gabarit -->
        <div class="import-header">
            <div class="header-text">
                <h4 class="import-title">Importer des débiteurs (.xlsx, .csv)</h4>
                <p class="import-subtitle">
                    Chargez votre fichier de factures en lot pour enregistrer vos créances et lancer les relances.
                </p>
            </div>

            <button
                type="button"
                class="template-btn"
                @click="downloadReceivableTemplate"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                <span>Télécharger le modèle</span>
            </button>
        </div>

        <!-- Zone Drag & Drop -->
        <div
            v-if="!selectedFile"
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
            <span class="dropzone-hint">Formats acceptés : .xlsx, .xls, .csv (Max. 5 Mo)</span>
        </div>

        <!-- Carte récapitulative du fichier sélectionné -->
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
                title="Retirer le fichier"
                :disabled="isImporting"
                @click="removeFile"
            >
                &times;
            </button>
        </div>

        <!-- Guide des colonnes attendues [EF-11] -->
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
        <div class="w-full flex justify-end gap-4 mt-4">
            <button
                type="button"
                class="cancel-one"
                :disabled="isImporting"
                @click="handleCancel"
            >
                Annuler
            </button>
            <mainButton
                :isLoading="isImporting"
                :disabled="!selectedFile || isImporting"
                label="Importer les créances"
            />
        </div>
    </form>
</template>

<script lang="ts">
import { ref, computed } from 'vue';
import mainButton from '../buttons/mainButton.vue';
import { useDebtorStore } from '../../stores/debterStore';

interface ImportRowError {
    line: number | string;
    error: string;
}

export default {
    name: 'ReceivableExcelImport',
    components: {
        mainButton,
    },
    emits: ['succes', 'cancel'],
    setup(_, { emit }) {
        
        const debtStore = useDebtorStore();

        const fileInputRef = ref<HTMLInputElement | null>(null);
        const selectedFile = ref<File | null>(null);
        const isDragging = ref(false);
        const isImporting = ref(false);
        const detectedRowsCount = ref<number | null>(null);
        const errorMessage = ref<string | null>(null);
        const rowErrors = ref<ImportRowError[]>([]);
        const successMessage = ref<string | null>(null);

        const ALLOWED_EXTENSIONS = ['xlsx', 'xls', 'csv'];
        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 Mo

        const fileExtension = computed(() => {
            if (!selectedFile.value) return '';
            return selectedFile.value.name.split('.').pop()?.toUpperCase() || 'XLSX';
        });

        function triggerFilePicker() {
            fileInputRef.value?.click();
        }

        function processFile(file: File | undefined) {
            if (!file) return;
            errorMessage.value = null;
            rowErrors.value = [];
            successMessage.value = null;
            detectedRowsCount.value = null;

            const ext = file.name.split('.').pop()?.toLowerCase() || '';
            if (!ALLOWED_EXTENSIONS.includes(ext)) {
                errorMessage.value = 'Format non valide. Veuillez sélectionner un fichier .xlsx, .xls ou .csv.';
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
            selectedFile.value = null;
            detectedRowsCount.value = null;
            errorMessage.value = null;
            rowErrors.value = [];
            successMessage.value = null;
            if (fileInputRef.value) {
                fileInputRef.value.value = '';
            }
        }

        function handleCancel() {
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
            if (!selectedFile.value || isImporting.value) return;

            errorMessage.value = null;
            rowErrors.value = [];
            successMessage.value = null;
            isImporting.value = true;

            try {
                await debtStore.importDebtorsExcel(selectedFile.value)
            } catch (err: any) {
                const data = err?.data;
                if (Array.isArray(data?.errors)) {
                    rowErrors.value = data.errors;
                }
                errorMessage.value =
                    data?.error ||
                    data?.detail ||
                    "Échec de l'importation. Vérifiez le format des colonnes et l'existence des débiteurs.";
            } finally {
                isImporting.value = false;
            }
        }

        return {
            debtStore,
            fileInputRef,
            selectedFile,
            isDragging,
            isImporting,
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
}

.template-btn:hover {
    background: var(--primary-color);
    color: #ffffff;
    border-color: var(--primary-color);
}

/* Dropzone */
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

/* Fichier sélectionné */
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

.remove-file-btn:hover:not(:disabled) {
    background: #fef2f2;
    color: #dc2626;
    border-color: #fecaca;
}

/* Guide des colonnes */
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

/* Feedbacks */
.feedback-box {
    padding: 0.7rem 0.85rem;
    border-radius: 0.5rem;
    font-size: 0.82rem;
}

.feedback-box--error {
    width: 100%;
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

/* Actions */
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
</style>