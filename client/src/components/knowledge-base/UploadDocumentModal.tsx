 import { useEffect, useRef, useState } from 'react';
import { Upload, FileText } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  defaultClientId?: string;
  initialFile?: File | null;
}

const ALLOWED = ['pdf', 'docx', 'txt', 'csv'];
const MAX_MB = 10;
const CATEGORIES = [
  { value: 'Brand Book', label: 'Brand Book' },
  { value: 'Service Catalog', label: 'Service Catalog' },
  { value: 'SEO Roadmap', label: 'SEO Roadmap' },
  { value: 'Customer Support', label: 'Customer Support / FAQs' },
  { value: 'Market Research', label: 'Market Research' },
];

// Ye sirf jaldi feedback ke liye hai. Asli jaanch backend karta hai.
function validate(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED.includes(ext)) return 'Only PDF, DOCX, TXT and CSV files are allowed.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > MAX_MB * 1024 * 1024) return `File is too large. Maximum size is ${MAX_MB} MB.`;
  return null;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadDocumentModal({ open, onClose, defaultClientId, initialFile }: UploadDocumentModalProps) {
  const { clients, addDocument } = useApp();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [clientId, setClientId] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Modal khulte hi form saaf karo
  useEffect(() => {
    if (!open) return;
    setClientId(defaultClientId || clients[0]?.id || '');
    setCategory(CATEGORIES[0].value);
    setSaving(false);
    const problem = initialFile ? validate(initialFile) : null;
    setError(problem ?? '');
    setFile(initialFile && !problem ? initialFile : null);
  }, [open, defaultClientId, initialFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    const problem = validate(picked);
    setError(problem ?? '');
    setFile(problem ? null : picked);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !clientId || saving) return;
    setSaving(true);
    setError('');
    try {
      await addDocument({ file, clientId, category });
      addToast({
        title: 'Document uploaded',
        description: `${file.name} was added to the Knowledge Base.`,
        variant: 'success',
      });
      setFile(null);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const noClients = clients.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload Knowledge Document"
      description="Add PDFs, Word documents, FAQs, or catalogs to power client-accurate AI outputs."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="upload-doc-form"
            disabled={saving || !file || !clientId}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Uploading...' : 'Upload'}
          </button>
        </>
      }
    >
      <form id="upload-doc-form" onSubmit={handleSubmit} className="space-y-4">
        {noClients && (
          <p className="text-sm text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
            Create a client first. Every document belongs to a client.
          </p>
        )}

        <div
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-[#CBD5E1] hover:border-[#635BFF] rounded-xl p-6 text-center bg-[#F8FAFC] cursor-pointer transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="h-10 w-10 rounded-lg bg-white border border-[#E5E7EB] mx-auto flex items-center justify-center text-[#635BFF]">
            {file ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
          </div>
          <p className="text-sm font-semibold text-[#111827] mt-3">
            {file ? file.name : 'Click to choose a file'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {file ? formatSize(file.size) : `PDF, DOCX, TXT, or CSV up to ${MAX_MB} MB`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="doc-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Client *
            </label>
            <select
              id="doc-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="doc-cat" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Category
            </label>
            <select
              id="doc-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}