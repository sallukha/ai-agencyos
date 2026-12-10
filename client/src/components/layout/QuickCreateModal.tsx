import { useNavigate } from 'react-router-dom';
import { FileText, Bot, Building2, BookOpen } from 'lucide-react';
import { Modal } from '../ui/Modal';

interface QuickCreateModalProps {
  open: boolean;
  onClose: () => void;
}

const ACTIONS = [
  {
    label: 'New content draft',
    description: 'Write a blog post, caption or email in Content Studio.',
    to: '/content-studio',
    icon: FileText,
  },
  {
    label: 'Run an AI agent',
    description: 'Let an agent write the first draft for a client.',
    to: '/agents',
    icon: Bot,
  },
  {
    label: 'Add a client',
    description: 'Create a new client workspace with brand details.',
    to: '/clients',
    icon: Building2,
  },
  {
    label: 'Upload a document',
    description: 'Add brand books and PDFs to the Knowledge Base.',
    to: '/knowledge-base',
    icon: BookOpen,
  },
];

export function QuickCreateModal({ open, onClose }: QuickCreateModalProps) {
  const navigate = useNavigate();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create new"
      description="Jump straight to what you want to do."
      size="md"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ACTIONS.map((action) => (
          <button
            key={action.to}
            type="button"
            onClick={() => {
              onClose();
              navigate(action.to);
            }}
            className="text-left rounded-xl border border-[#E5E7EB] bg-white p-4 hover:border-[#635BFF]/40 hover:bg-[#F8FAFC] transition-colors"
          >
            <div className="h-9 w-9 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center">
              <action.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#111827]">{action.label}</p>
            <p className="mt-1 text-xs text-[#64748B] leading-relaxed">{action.description}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
