import { X, FileText, Trash2, FilePenLine, Layers, Download, RefreshCw } from 'lucide-react';
import { KnowledgeDocument } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';

interface DocumentDetailDrawerProps {
  doc: KnowledgeDocument | null;
  clientName: string;
  onClose: () => void;
  onDelete: (id: string) => void;
  onDownload: (doc: KnowledgeDocument) => void;
  onReindex: (doc: KnowledgeDocument) => void;
  onUseInStudio: () => void;
}

export function DocumentDetailDrawer({
  doc,
  clientName,
  onClose,
  onDelete,
  onDownload,
  onReindex,
  onUseInStudio,
}: DocumentDetailDrawerProps) {
  if (!doc) return null;

  return (
    <aside className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex flex-col justify-between h-fit sticky top-24">
      <div>
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#111827] break-words leading-snug">
                {doc.name}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {doc.type} · {doc.size} · {doc.category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document details"
            className="h-7 w-7 rounded-md flex items-center justify-center text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="divide-y divide-[#F1F5F9] text-xs mt-2">
          <div className="py-2.5 flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">Processing Status</dt>
            <dd>
              <StatusBadge status={doc.status} />
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">Associated Client</dt>
            <dd className="font-semibold text-[#111827]">{clientName}</dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">Indexed Chunks</dt>
            <dd className="font-mono font-semibold text-[#111827] inline-flex items-center gap-1 tabular-nums">
              <Layers className="h-3.5 w-3.5 text-[#14B8A6]" />
              {doc.chunks > 0 ? `${doc.chunks} chunks` : 'Not indexed yet'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">Last Updated</dt>
            <dd className="text-[#111827] tabular-nums">{doc.lastUpdated}</dd>
          </div>
        </dl>

        {doc.status === 'failed' && doc.errorMessage && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-100 text-xs text-[#B91C1C] leading-relaxed">
            {doc.errorMessage}
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-[#E5E7EB]">
          <h4 className="text-xs font-semibold text-[#111827] mb-2">Extracted Text Preview</h4>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#334155] leading-relaxed max-h-60 overflow-y-auto">
            {doc.extractedPreview ||
              (doc.status === 'indexed'
                ? 'This document is indexed and searchable. Text preview is coming soon.'
                : doc.status === 'failed'
                  ? 'No text could be extracted from this file.'
                  : 'Processing. The document will be searchable shortly.')}
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex items-center gap-2.5">
        <button
          type="button"
          onClick={onUseInStudio}
          className="flex-1 h-9 px-3 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <FilePenLine className="h-3.5 w-3.5" />
          <span>Use in Content Studio</span>
        </button>
        <button
          type="button"
          onClick={() => onDownload(doc)}
          aria-label="Download document"
          className="h-9 w-9 rounded-lg border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#111827] flex items-center justify-center transition-colors shrink-0"
        >
          <Download className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onReindex(doc)}
          disabled={doc.status === 'processing'}
          aria-label="Reindex document"
          title="Reindex"
          className="h-9 w-9 rounded-lg border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#111827] flex items-center justify-center transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(doc.id)}
          aria-label="Delete document"
          className="h-9 w-9 rounded-lg border border-[#E5E7EB] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] text-[#64748B] flex items-center justify-center transition-colors shrink-0"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
