import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileText,
  FileSpreadsheet,
  MoreHorizontal,
  Eye,
  Trash2,
  Download,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { DocumentStatus, DocumentType, KnowledgeDocument } from '../types';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Dropdown } from '../components/ui/Dropdown';
import { EmptyState } from '../components/ui/EmptyState';
import { UploadDocumentModal } from '../components/knowledge-base/UploadDocumentModal';
import { DocumentDetailDrawer } from '../components/knowledge-base/DocumentDetailDrawer';
import { downloadDocumentApi, reindexDocumentApi } from '../utils/documentsApi';

export function KnowledgeBasePage() {
  const navigate = useNavigate();
  const { documents, clients, getClientById, deleteDocument, loadDocuments } = useApp();
  const { addToast } = useToast();

  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'ALL' | DocumentType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | DocumentStatus>('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(documents[0]?.id ?? null);
  const [dragActive, setDragActive] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);

  // Refresh while documents are still waiting for indexing.
  const hasPending = documents.some((d) => d.status === 'uploaded' || d.status === 'processing');
  useEffect(() => {
    if (!hasPending) return;
    const timer = window.setInterval(() => {
      void loadDocuments().catch(() => undefined);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [hasPending, loadDocuments]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (clientFilter !== 'all' && d.clientId !== clientFilter) return false;
      if (typeFilter !== 'ALL' && d.type !== typeFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [clientFilter, documents, search, statusFilter, typeFilter]);

  const selectedDoc: KnowledgeDocument | null =
    documents.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (clients.length === 0) {
      addToast({
        title: 'Create a client first',
        description: 'A document must belong to a client workspace.',
        variant: 'error',
      });
      return;
    }
    setDroppedFile(file);
    setUploadOpen(true);
  };

  const handleDownload = (doc: KnowledgeDocument) => {
    downloadDocumentApi(doc.id, doc.name).catch((error: unknown) =>
      addToast({
        title: 'Could not download file',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'error',
      })
    );
  };

  const handleReindex = (doc: KnowledgeDocument) => {
    reindexDocumentApi(doc.id)
      .then(() => {
        addToast({
          title: 'Indexing started',
          description: `${doc.name} is being processed.`,
          variant: 'success',
        });
        return loadDocuments();
      })
      .catch((error: unknown) =>
        addToast({
          title: 'Could not start indexing',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'error',
        })
      );
  };

  const fileIcon = (type: DocumentType) => {
    if (type === 'CSV') return <FileSpreadsheet className="h-4 w-4 text-[#14B8A6]" />;
    return <FileText className="h-4 w-4 text-[#635BFF]" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Knowledge Base</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Give your AI agents the business knowledge they need.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Upload className="h-4 w-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Visual Drag-and-Drop Upload Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => setUploadOpen(true)}
        className={`rounded-xl border border-dashed p-5 flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer transition-colors ${
          dragActive
            ? 'border-[#635BFF] bg-[#635BFF]/[0.05]'
            : 'border-[#CBD5E1] bg-white hover:border-[#635BFF]/50'
        }`}
      >
        <div className="flex items-center gap-3.5 text-center sm:text-left">
          <div className="h-10 w-10 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center shrink-0">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Drag &amp; drop brand guidelines, service PDFs, or SEO briefs here
            </p>
            <p className="text-xs text-[#64748B] mt-0.5">
              PDF, DOCX, CSV, or TXT · up to 10 MB
            </p>
          </div>
        </div>
        <span className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center whitespace-nowrap shrink-0">
          Browse Files
        </span>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search documents..."
            className="w-full sm:max-w-xs"
          />

          <select
            aria-label="Filter by client"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          >
            <option value="all">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by document type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | DocumentType)}
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          >
            <option value="ALL">All Formats</option>
            <option value="PDF">PDF</option>
            <option value="DOCX">DOCX</option>
            <option value="CSV">CSV</option>
            <option value="TXT">TXT</option>
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start lg:self-auto">
          {(['all', 'uploaded', 'indexed', 'processing', 'failed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Document List + Details Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={selectedDoc ? 'xl:col-span-8' : 'xl:col-span-12'}>
          {filteredDocs.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No documents match your filters"
              description="Upload a client document or clear active filters to view indexed files."
              actionLabel="Upload Document"
              onAction={() => setUploadOpen(true)}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                      <th className="px-4 py-3">Document</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3 text-right">Size</th>
                      <th className="px-4 py-3">Uploaded</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-sm">
                    {filteredDocs.map((doc) => {
                      const isSelected = selectedDoc?.id === doc.id;
                      const client = getClientById(doc.clientId);
                      return (
                        <tr
                          key={doc.id}
                          onClick={() => setSelectedDocId(doc.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#635BFF]/[0.04]' : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                                {fileIcon(doc.type)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-[#111827] truncate max-w-[220px]">
                                  {doc.name}
                                </p>
                                <p className="text-xs text-[#64748B]">
                                  {doc.type} · {doc.chunks} chunks
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[#475569] whitespace-nowrap">
                            {client?.name ?? 'General'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                            {doc.size}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                            {doc.uploadDate}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={doc.status} />
                          </td>
                          <td
                            className="px-4 py-3.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Dropdown
                              trigger={
                                <button
                                  type="button"
                                  aria-label={`More actions for ${doc.name}`}
                                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#64748B] hover:text-[#111827] hover:bg-white"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                              }
                              options={[
                                {
                                  label: 'Inspect Details',
                                  icon: <Eye className="h-4 w-4" />,
                                  onClick: () => setSelectedDocId(doc.id),
                                },
                                {
                                  label: 'Download',
                                  icon: <Download className="h-4 w-4" />,
                                  onClick: () => handleDownload(doc),
                                },
                                {
                                  label: 'Delete Document',
                                  icon: <Trash2 className="h-4 w-4" />,
                                  danger: true,
                                  dividerBefore: true,
                                  onClick: () => {
                                    void deleteDocument(doc.id)
                                      .then(() => {
                                        if (selectedDocId === doc.id) setSelectedDocId(null);
                                        addToast({
                                          title: 'Document deleted',
                                          description: `${doc.name} removed from Knowledge Base.`,
                                          variant: 'warning',
                                        });
                                      })
                                      .catch((error: unknown) => addToast({
                                        title: 'Could not delete document',
                                        description: error instanceof Error ? error.message : 'Please try again.',
                                        variant: 'error',
                                      }));
                                  },
                                },
                              ]}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {selectedDoc && (
          <div className="xl:col-span-4">
            <DocumentDetailDrawer
              doc={selectedDoc}
              clientName={getClientById(selectedDoc.clientId)?.name ?? 'General'}
              onClose={() => setSelectedDocId(null)}
              onUseInStudio={() => navigate('/content-studio')}
              onDownload={handleDownload}
              onReindex={handleReindex}
              onDelete={(id) => {
                const name = selectedDoc.name;
                void deleteDocument(id)
                  .then(() => {
                    setSelectedDocId(null);
                    addToast({
                      title: 'Document deleted',
                      description: `${name} removed from Knowledge Base.`,
                      variant: 'warning',
                    });
                  })
                  .catch((error: unknown) => addToast({
                    title: 'Could not delete document',
                    description: error instanceof Error ? error.message : 'Please try again.',
                    variant: 'error',
                  }));
              }}
            />
          </div>
        )}
      </div>

      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          setDroppedFile(null);
        }}
        defaultClientId={clientFilter !== 'all' ? clientFilter : undefined}
        initialFile={droppedFile}
      />
    </div>
  );
}
