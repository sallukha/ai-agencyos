import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ApprovalItem } from '../../types';
import {
  cancelClientLinkApi,
  fetchClientReviewApi,
  sendToClientApi,
  type ClientReview,
} from '../../utils/approvalsApi';

interface ClientReviewPanelProps {
  approvalId: string;
  content: string;
  factCheck: ApprovalItem['factCheck'];
  clientId: string;
  draftId?: string;
  clientName?: string;
}

function formatDate(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '';
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Please try again.';
}

function findWarnings(content: string, factCheck: ApprovalItem['factCheck']): string[] {
  const warnings: string[] = [];
  const high = factCheck?.issues.filter((issue) => issue.severity === 'HIGH').length ?? 0;
  if (high > 0) {
    warnings.push(
      `The fact-check found ${high} serious issue${high === 1 ? '' : 's'} (prices, offers, contact details or medical claims).`
    );
  }
  const placeholders = Array.from(new Set(content.match(/\[[^\]\n]{2,60}\]/g) ?? []));
  if (placeholders.length > 0) {
    warnings.push(`The text still has placeholders: ${placeholders.slice(0, 3).join(', ')}.`);
  }
  return warnings;
}

export function ClientReviewPanel({ approvalId, content, factCheck, clientId, draftId, clientName }: ClientReviewPanelProps) {
  const navigate = useNavigate();
  const [review, setReview] = useState<ClientReview | null>(null);
  const [share, setShare] = useState<{ link: string; expiresAt: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      setReview(await fetchClientReviewApi(approvalId));
    } catch (e) {
      setError(errorText(e));
    }
  }, [approvalId]);

  useEffect(() => {
    setReview(null);
    setShare(null);
    setConfirm(false);
    setError('');
    void load();
  }, [load]);

  const warnings = findWarnings(content, factCheck);

  async function send() {
    setBusy(true);
    setError('');
    setConfirm(false);
    try {
      setShare(await sendToClientApi(approvalId));
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function cancelLink() {
    setBusy(true);
    setError('');
    try {
      await cancelClientLinkApi(approvalId);
      setShare(null);
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copy this link:', link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const status = review?.status ?? 'NONE';
  const sendLabel = status === 'NONE' ? 'Send to client' : status === 'WAITING' ? 'Create new link' : 'Send new link';

  return (
    <div className="p-3 rounded-lg border border-line bg-surface space-y-2.5">
      <p className="text-xs font-semibold text-ink">Client review</p>

      {!review && !error && (
        <p className="text-xs text-muted flex items-center gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking...
        </p>
      )}

      {status === 'NONE' && review && (
        <p className="text-xs text-muted">Not sent to the client yet. They can approve it without an account.</p>
      )}
      {status === 'WAITING' && (
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/35 rounded-lg p-2">
          Waiting for the client. Link valid until {formatDate(review?.expiresAt ?? null)}.
        </p>
      )}
      {status === 'EXPIRED' && (
        <p className="text-xs text-muted bg-canvas border border-line rounded-lg p-2">
          The client link expired on {formatDate(review?.expiresAt ?? null)}.
        </p>
      )}
      {status === 'APPROVED' && (
        <p className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2 flex gap-1.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Client approved on {formatDate(review?.decidedAt ?? null)}.
            {review?.comment ? ` Note: ${review.comment}` : ''}
          </span>
        </p>
      )}
      {status === 'CHANGES_REQUESTED' && (
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/35 rounded-lg p-2 flex gap-1.5">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Client asked for changes on {formatDate(review?.decidedAt ?? null)}: {review?.comment}
          </span>
        </p>
      )}

      {share && (
        <div className="rounded-lg border border-brand/30 bg-brand/10 p-2.5 space-y-2">
          <p className="text-[11px] text-body">
            Shown only once. Valid until {formatDate(share.expiresAt)}. Works for one answer.
          </p>
          <input
            readOnly
            value={share.link}
            aria-label="Client review link"
            onFocus={(e) => e.currentTarget.select()}
            className="w-full h-8 px-2 rounded-lg border border-line bg-surface text-[11px]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copy(share.link)}
              className="h-8 px-3 rounded-lg bg-brand text-white text-xs font-semibold"
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hi${clientName ? ` ${clientName} team` : ''}! Please review this draft and tell us if it is good to go: ${share.link}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Share on WhatsApp
            </a>
          </div>
        </div>
      )}

      {confirm && (
        <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-2.5 space-y-2">
          <p className="text-xs font-semibold text-red-700 dark:text-red-300">Check before sending to the client:</p>
          <ul className="list-disc pl-4 text-xs text-red-800 dark:text-red-200 space-y-1">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void send()}
              className="h-8 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-60"
            >
              Send anyway
            </button>
            <button
              type="button"
              onClick={() => setConfirm(false)}
              className="h-8 px-3 rounded-lg border border-line bg-surface text-xs font-medium text-ink"
            >
              Go back
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {!confirm && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !review}
            onClick={() => (warnings.length > 0 ? setConfirm(true) : void send())}
            className="h-8 px-3 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {sendLabel}
          </button>
          {status === 'WAITING' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void cancelLink()}
              className="h-8 px-3 rounded-lg border border-red-200 bg-surface hover:bg-red-50 disabled:opacity-60 text-red-600 dark:text-red-400 text-xs font-medium"
            >
              Cancel link
            </button>
          )}
          {status === 'CHANGES_REQUESTED' && draftId && (
            <button
              type="button"
              onClick={() => navigate(`/content-studio?client=${clientId}&draft=${draftId}`)}
              className="h-8 px-3 rounded-lg border border-line bg-surface hover:bg-canvas text-xs font-semibold text-ink"
            >
              Edit in Studio
            </button>
          )}
        </div>
      )}
    </div>
  );
}
