import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FactCheckPanel from '../FactCheckPanel';
import { CheckCircle2, AlertCircle, History, XCircle, Ban, Loader2, FilePenLine } from 'lucide-react';
import type { ApprovalItem } from '../../types';
import type { DecisionAction } from '../../utils/approvalsApi';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ClientReviewPanel } from './ClientReviewPanel';

interface ApprovalDetailModalProps {
  item: ApprovalItem | null;
  clientName: string;
  canReview: boolean;
  canCancel: boolean;
  reviewHint: string;
  loadingDetail: boolean;
  onClose: () => void;
  onDecide: (action: DecisionAction, note: string) => Promise<void>;
  onCancel: (note: string) => Promise<void>;
}

export function ApprovalDetailModal({
  item,
  clientName,
  canReview,
  canCancel,
  reviewHint,
  loadingDetail,
  onClose,
  onDecide,
  onCancel,
}: ApprovalDetailModalProps) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setNote('');
    setError('');
    setBusy(false);
  }, [item?.id]);

  if (!item) return null;

  const decide = async (action: DecisionAction) => {
    if (action !== 'APPROVE' && note.trim().length < 3) {
      setError('Please write a short note explaining your decision.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onDecide(action, note.trim());
      window.dispatchEvent(new Event('notifications:changed'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    setError('');
    try {
      await onCancel(note.trim());
      window.dispatchEvent(new Event('notifications:changed'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const spinner = <Loader2 className="h-4 w-4 animate-spin" />;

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

          {(item.status === 'changes_requested' || item.status === 'cancelled') && (
            <button
              type="button"
              onClick={() => navigate(`/content-studio?client=${item.clientId}&draft=${item.draftId}`)}
              className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <FilePenLine className="h-4 w-4" />
              <span>Edit in Studio</span>
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void cancel()}
              className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] disabled:opacity-60 text-[#475569] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              {busy ? spinner : <Ban className="h-4 w-4" />}
              <span>Cancel Submission</span>
            </button>
          )}

          {canReview && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void decide('REJECT')}
                className="h-10 px-4 rounded-lg border border-red-200 bg-white hover:bg-red-50 disabled:opacity-60 text-[#DC2626] text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void decide('REQUEST_CHANGES')}
                className="h-10 px-4 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-[#B45309] text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <AlertCircle className="h-4 w-4" />
                <span>Request Changes</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void decide('APPROVE')}
                className="h-10 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                {busy ? spinner : <CheckCircle2 className="h-4 w-4" />}
                <span>Approve Content</span>
              </button>
            </>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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

          <FactCheckPanel factCheck={item.factCheck} />

          <div className="p-5 rounded-xl border border-[#E5E7EB] bg-white max-h-[380px] overflow-y-auto whitespace-pre-wrap text-sm text-[#1F2937] leading-relaxed">
            {item.content}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          {canReview || canCancel ? (
            <div>
              <label htmlFor="approval-note" className="block text-xs font-semibold text-[#111827] mb-1.5">
                {canReview ? 'Reviewer Note' : 'Reason (optional)'}
              </label>
              <textarea
                id="approval-note"
                rows={5}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={2000}
                placeholder={
                  canReview
                    ? 'Required for Request Changes and Reject. Optional for Approve.'
                    : 'Why are you cancelling this submission?'
                }
                className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>
          ) : (
            item.status !== 'pending' &&
            item.feedback && (
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#475569] leading-relaxed">
                <span className="font-semibold text-[#111827]">
                  {item.decidedByName ? `${item.decidedByName}'s note: ` : 'Note: '}
                </span>
                {item.feedback}
              </div>
            )
          )}

          {item.status === 'approved' && (
            <ClientReviewPanel
              approvalId={item.id}
              content={item.content}
              factCheck={item.factCheck}
              clientId={item.clientId}
              draftId={item.draftId}
            />
          )}

          {item.selfApproved && (
            <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-2.5">
              Self-approved by the owner.
            </p>
          )}

          {item.status === 'pending' && !canReview && reviewHint && (
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg p-2.5">
              {reviewHint}
            </p>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-3">
              <History className="h-3.5 w-3.5 text-[#64748B]" />
              <span>History</span>
            </div>
            {loadingDetail && item.versions.length === 0 ? (
              <p className="text-xs text-[#64748B]">Loading history...</p>
            ) : (
              <div className="space-y-3">
                {item.versions.map((version, index) => (
                  <div
                    key={`${version.version}-${index}`}
                    className="pb-3 border-b border-[#F1F5F9] last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#111827]">{version.version}</span>
                      <span className="text-[11px] text-[#64748B] tabular-nums">{version.date}</span>
                    </div>
                    <p className="text-xs font-medium text-[#475569] mt-0.5">{version.author}</p>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{version.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
