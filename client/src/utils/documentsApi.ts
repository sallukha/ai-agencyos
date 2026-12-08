import { apiFetchRaw, apiRequest } from './api';
import { getActiveAgency } from './clientsApi';
import type { DocumentStatus, DocumentType, KnowledgeDocument } from '../types';

type ApiDocument = {
  id: string; clientId: string; fileName: string; mimeType: string; fileSizeBytes: number;
  category: string | null; status: string; createdAt: string;
  errorMessage: string | null; chunkCount: number;
};

const STATUS: Record<string, DocumentStatus> = {
  UPLOADED: 'uploaded',
  QUEUED: 'processing',
  PROCESSING: 'processing',
  READY: 'indexed',
  FAILED: 'failed',
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toDocument(d: ApiDocument): KnowledgeDocument {
  const ext = d.fileName.split('.').pop()?.toUpperCase();
  const date = new Date(d.createdAt).toLocaleDateString();
  return {
    id: d.id,
    name: d.fileName,
    clientId: d.clientId,
    type: (ext === 'PDF' || ext === 'DOCX' || ext === 'TXT' || ext === 'CSV' ? ext : 'PDF') as DocumentType,
    size: formatSize(d.fileSizeBytes),
    uploadDate: date,
    status: STATUS[d.status] ?? 'failed',
    chunks: d.chunkCount ?? 0,
    lastUpdated: date,
    extractedPreview: '',
    category: d.category ?? 'Uncategorized',
    errorMessage: d.errorMessage ?? undefined,
  };
}

async function base() {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Create an agency first.');
  return `/agencies/${agency.id}/documents`;
}

export async function fetchDocuments(): Promise<KnowledgeDocument[]> {
  const data = await apiRequest<{ documents: ApiDocument[] }>(await base());
  return data.documents.map(toDocument);
}

export async function uploadDocumentApi(file: File, clientId: string, category?: string): Promise<KnowledgeDocument> {
  const form = new FormData();
  form.append('clientId', clientId);
  if (category) form.append('category', category);
  form.append('file', file);
  const response = await apiFetchRaw(await base(), { method: 'POST', body: form });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message ?? (response.status === 413 ? 'File is too large.' : 'Upload failed. Please try again.'));
  }
  return toDocument(payload.data.document);
}

export async function deleteDocumentApi(documentId: string): Promise<void> {
  await apiRequest(`${await base()}/${documentId}`, 'DELETE');
}

export async function downloadDocumentApi(documentId: string, fileName: string): Promise<void> {
  const response = await apiFetchRaw(`${await base()}/${documentId}/download`);
  if (!response.ok) throw new Error('Could not download the file.');
  const url = URL.createObjectURL(await response.blob());
  const link = window.document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function reindexDocumentApi(documentId: string): Promise<void> {
  await apiRequest(`${await base()}/${documentId}/reindex`, 'POST');
}
