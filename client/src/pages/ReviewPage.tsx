import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react';
import { API } from '../utils/auth';

type Decision = 'APPROVED' | 'CHANGES_REQUESTED';
type Review = {
  agencyName: string;
  clientName: string;
  title: string;
  contentType: string;
  body: string;
  expiresAt: string;
  decision: Decision | null;
};

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-canvas px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-[720px]">{children}</div>
      <p className="text-center text-[11px] text-faint mt-8">Secure review link</p>
    </main>
  );
}

const errorBox = 'rounded-xl px-4 py-3 flex gap-2.5 text-sm bg-red-500/10 text-red-700 dark:text-red-300';

export function ReviewPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [review, setReview] = useState<Review | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'invalid'>('loading');
  const [error, setError] = useState('');
  const [done, setDone] = useState<Decision | null>(null);
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  // The token is in the URL, so do not send it to other sites as a referrer.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!/^[a-f0-9]{64}$/.test(token)) {
        setError('This review link is not valid.');
        setState('invalid');
        return;
      }
      try {
        const response = await fetch(`${API}/api/v1/review/${encodeURIComponent(token)}`);
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error?.message ?? 'This review link is invalid or has expired.');
        if (cancelled) return;
        const data = payload.data as Review;
        setReview(data);
        setDone(data.decision);
        setState('ready');
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'This review link is invalid or has expired.');
          setState('invalid');
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function send(action: 'APPROVE' | 'REQUEST_CHANGES') {
    if (action === 'REQUEST_CHANGES' && comment.trim().length < 3) {
      setError('Please write what should change (at least 3 characters).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/v1/review/${encodeURIComponent(token)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          comment: comment.trim() || undefined,
          reviewerName: name.trim() || undefined,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message ?? 'Could not send your response. Please try again.');
      setDone(action === 'APPROVE' ? 'APPROVED' : 'CHANGES_REQUESTED');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send your response. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (state === 'loading') {
    return (
      <Shell>
        <p className="text-sm text-muted flex items-center gap-2">
          <LoaderCircle size={16} className="animate-spin" /> Opening your review...
        </p>
      </Shell>
    );
  }

  if (state === 'invalid' || !review) {
    return (
      <Shell>
        <div className={errorBox}>
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error || 'This review link is invalid or has expired. Ask the agency for a new one.'}</span>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <p className="text-xs font-semibold tracking-wide text-brand uppercase">
        {review.agencyName} sent you something to review
      </p>
      <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mt-2 leading-snug">{review.title}</h1>
      <p className="text-xs text-muted mt-1.5">
        For {review.clientName} · {review.contentType.replace(/_/g, ' ').toLowerCase()}
      </p>

      <article className="mt-5 p-5 rounded-2xl border border-line bg-surface whitespace-pre-wrap break-words text-[15px] text-ink leading-relaxed">
        {review.body}
      </article>

      {done ? (
        <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex gap-3">
          <CheckCircle2 size={22} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
          <div>
            <p className="font-semibold text-[#14532D]">
              {done === 'APPROVED' ? 'You approved this. Thank you!' : 'Your feedback was sent. Thank you!'}
            </p>
            <p className="text-sm text-emerald-800 dark:text-emerald-300 mt-1">
              {review.agencyName} has been notified. You can close this page.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {error && (
            <div className={errorBox}>
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Your name (optional)"
            aria-label="Your name"
            className="w-full h-11 px-3 rounded-xl border border-line bg-surface text-sm"
          />

          {asking && (
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="What should be changed?"
              aria-label="What should be changed"
              className="w-full p-3 rounded-xl border border-line bg-surface text-sm focus:outline-none focus:border-brand"
            />
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void send('APPROVE')}
              className="h-12 flex-1 rounded-xl bg-emerald-700 hover:bg-[#166534] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              {busy ? <LoaderCircle size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
              Approve
            </button>
            {asking ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void send('REQUEST_CHANGES')}
                className="h-12 flex-1 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-700 dark:text-amber-300 font-semibold text-sm"
              >
                Send my changes
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setAsking(true)}
                className="h-12 flex-1 rounded-xl border border-line bg-surface hover:bg-canvas text-ink font-semibold text-sm"
              >
                Request changes
              </button>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}
