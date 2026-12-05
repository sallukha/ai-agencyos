import { useState, useRef } from 'react';
import { Upload, FileText } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { DocumentType } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  defaultClientId?: string;
}

export function UploadDocumentModal({ open, onClose, defaultClientId }: UploadDocumentModalProps) {
  const { clients, addDocument } = useApp();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [clientId, setClientId] = useState(defaultClientId || clients[0]?.id || '');
  const [type, setType] = useState<DocumentType>('PDF');
  const [size, setSize] = useState('1.8 MB');
  const [category, setCategory] = useState('Brand Book');
  const [previewText, setPreviewText] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    const ext = file.name.split('.').pop()?.toUpperCase();
    if (ext === 'PDF' || ext === 'DOCX' || ext === 'TXT' || ext === 'CSV') {
      setType(ext);
    }
    const kb = Math.max(120, Math.round(file.size / 1024));
    setSize(kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const selectedClient = clients.find((c) => c.id === clientId);

    addDocument({
      name: name.trim(),
      clientId,
      type,
      size,
      category,
      extractedPreview:
        previewText.trim() ||
        `Extracted knowledge summary from ${name.trim()} for ${
          selectedClient?.name ?? 'client'
        }. Includes core product/service differentiators, regional pricing references, tone of voice dos and don'ts, and approved FAQs ready for AI agent retrieval.`,
    });

    addToast({
      title: 'Document uploaded & indexed',
      description: `${name.trim()} is now available to AI agents.`,
      variant: 'success',
    });

    setName('');
    setPreviewText('');
    onClose();
  };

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
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
          >
            Upload &amp; Index
          </button>
        </>
      }
    >
      <form id="upload-doc-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Dropzone */}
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
            {name ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
          </div>
          <p className="text-sm font-semibold text-[#111827] mt-3">
            {name ? name : 'Click to choose a file or simulate an upload'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Supports PDF, DOCX, TXT, and CSV up to 25 MB (frontend simulation)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="doc-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Document Name *
            </label>
            <input
              id="doc-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q1 Campaign Messaging.pdf"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label htmlFor="doc-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Associated Client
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="doc-type" className="block text-xs font-semibold text-[#111827] mb-1.5">
              File Format
            </label>
            <select
              id="doc-type"
              value={type}
              onChange={(e) => setType(e.target.value as DocumentType)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              <option value="PDF">PDF</option>
              <option value="DOCX">DOCX</option>
              <option value="TXT">TXT</option>
              <option value="CSV">CSV</option>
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
              <option value="Brand Book">Brand Book</option>
              <option value="Service Catalog">Service Catalog</option>
              <option value="SEO Roadmap">SEO Roadmap</option>
              <option value="Customer Support">Customer Support / FAQs</option>
              <option value="Market Research">Market Research</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="doc-preview" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Key Excerpt / Notes (Optional)
          </label>
          <textarea
            id="doc-preview"
            rows={3}
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            placeholder="Paste key positioning notes or leave blank to auto-generate an extracted preview..."
            className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          />
        </div>
      </form>
    </Modal>
  );
}
