import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, History } from 'lucide-react';
import { ApprovalItem, ApprovalStatus } from '../../types';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

interface ApprovalDetailModalProps {
  item: ApprovalItem | null;
  clientName: string;
  onClose: () => void;
  onUpdateStatus: (id: string, status: ApprovalStatus, feedback: string) => void;
}

export function ApprovalDetailModal({
  item,
  clientName,
  onClose,
  onUpdateStatus,
}: ApprovalDetailModalProps) {
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (item) {
      setFeedback(item.feedback || '');
    }
  }, [item]);

  if (!item) return null;

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item.title}
      description={`${clientName} · ${item.contentType} · Submitted by ${item.submittedBy} on ${item.submittedDate}`}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateStatus(
                item.id,
                'changes_requested',
                feedback.trim() || 'Please revise headline clarity and local proof points.'
              );
              onClose();
            }}
            className="h-10 px-4 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <AlertCircle className="h-4 w-4" />
            <span>Request Changes</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateStatus(
                item.id,
                'approved',
                feedback.trim() || 'Approved for client publishing.'
              );
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Approve Content</span>
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Content Preview */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#64748B]">Content Preview</h3>
            <StatusBadge status={item.status} />
          </div>

          {(item.seoTitle || item.seoDescription) && (
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] space-y-1.5">
              <p className="text-xs font-semibold text-[#111827]">SEO Search Preview</p>
              {item.seoTitle && (
                <p className="text-sm font-medium text-[#1D4ED8] leading-snug">{item.seoTitle}</p>
              )}
              {item.seoDescription && (
                <p className="text-xs text-[#475569] leading-relaxed">{item.seoDescription}</p>
              )}
            </div>
          )}

          <div className="p-5 rounded-xl border border-[#E5E7EB] bg-white max-h-[380px] overflow-y-auto whitespace-pre-wrap text-sm text-[#1F2937] leading-relaxed">
            {item.content}
          </div>
        </div>

        {/* Right: Review Feedback & Version History */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            <label
              htmlFor="approval-feedback"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Reviewer Feedback / Notes
            </label>
            <textarea
              id="approval-feedback"
              rows={5}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Add editorial notes, compliance adjustments, or sign-off confirmation..."
              className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div className="pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-3">
              <History className="h-3.5 w-3.5 text-[#64748B]" />
              <span>Version History</span>
            </div>
            <div className="space-y-3">
              {item.versions.map((ver, idx) => (
                <div
                  key={`${ver.version}-${idx}`}
                  className="pb-3 border-b border-[#F1F5F9] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#111827]">{ver.version}</span>
                    <span className="text-[11px] text-[#64748B] tabular-nums">{ver.date}</span>
                  </div>
                  <p className="text-xs font-medium text-[#475569] mt-0.5">{ver.author}</p>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{ver.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
