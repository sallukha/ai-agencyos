import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, LoaderCircle, Sparkles } from 'lucide-react';
import { API, logout } from '../utils/auth';
import { apiRequest } from '../utils/api';

type InviteInfo = { agencyName: string; email: string; role: string; expiresAt: string };
type Me = { user: { id: string; name: string; email: string } };

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  EDITOR: 'Editor',
  APPROVER: 'Approver',
  VIEWER: 'Viewer',
};

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-8">
      <section className="w-full max-w-[460px] bg-surface rounded-3xl border border-line shadow-[0_24px_80px_-36px_rgba(17,24,39,.24)] px-6 py-10 sm:px-10">
        <div className="flex items-center gap-2 font-bold text-ink mb-8">
          <span className="w-9 h-9 bg-brand/10 text-brand rounded-xl flex items-center justify-center">
            <Sparkles size={18} />
          </span>
          AgencyOS
        </div>
        {children}
      </section>
    </main>
  );
}

const primaryBtn =
  'w-full h-12 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors';
const secondaryBtn =
  'w-full h-12 rounded-xl border border-line bg-surface hover:bg-canvas text-ink font-semibold text-sm flex items-center justify-center';

export function InvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [me, setMe] = useState<Me['user'] | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'invalid'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (token.length < 32) {
        setError('This invitation link is invalid.');
        setState('invalid');
        return;
      }
      try {
        const response = await fetch(`${API}/api/v1/auth/invite?token=${encodeURIComponent(token)}`);
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error?.message ?? 'This invitation is invalid or has expired.');
        if (cancelled) return;
        setInvite(payload.data as InviteInfo);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'This invitation is invalid or has expired.');
          setState('invalid');
        }
        return;
      }
      try {
        const who = await apiRequest<Me>('/me');
        if (!cancelled) setMe(who.user);
      } catch {
        // Not signed in; show the signup and sign-in options below.
      }
      if (!cancelled) setState('ready');
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function accept() {
    setBusy(true);
    setError('');
    try {
      await apiRequest('/auth/invite/accept', 'POST', { token });
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount() {
    await logout();
    setMe(null);
  }

  if (state === 'loading') {
    return (
      <Shell>
        <p className="text-sm text-muted flex items-center gap-2">
          <LoaderCircle size={16} className="animate-spin" /> Checking your invitation...
        </p>
      </Shell>
    );
  }

  if (state === 'invalid' || !invite) {
    return (
      <Shell>
        <div className="rounded-xl px-4 py-3 flex gap-2.5 text-sm bg-red-500/10 text-red-700 dark:text-red-300">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error || 'This invitation is invalid or has expired.'}</span>
        </div>
        <p className="text-center text-sm text-muted mt-6">
          <Link to="/login" className="font-semibold text-brand hover:text-brand-hover">
            Go to sign in
          </Link>
        </p>
      </Shell>
    );
  }

  const invited = invite.email.toLowerCase();
  const wrongAccount = me !== null && me.email.toLowerCase() !== invited;

  return (
    <Shell>
      <p className="text-sm font-semibold text-brand">YOU ARE INVITED</p>
      <h1 className="font-display text-3xl font-bold text-ink mt-2">Join {invite.agencyName}</h1>
      <p className="text-sm text-muted mt-2">
        You will join as <strong className="text-ink">{ROLE_LABEL[invite.role] ?? invite.role}</strong>. This
        invitation is for <strong className="text-ink">{invite.email}</strong>.
      </p>

      {error && (
        <div className="mt-6 rounded-xl px-4 py-3 flex gap-2.5 text-sm bg-red-500/10 text-red-700 dark:text-red-300">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 space-y-3">
        {me && !wrongAccount && (
          <button type="button" onClick={() => void accept()} disabled={busy} className={primaryBtn}>
            {busy && <LoaderCircle size={17} className="animate-spin" />}
            {busy ? 'Joining...' : `Join ${invite.agencyName}`}
          </button>
        )}

        {me && wrongAccount && (
          <>
            <p className="text-sm text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/35 rounded-xl px-4 py-3">
              You are signed in as {me.email}, but this invitation is for {invite.email}.
            </p>
            <button type="button" onClick={() => void switchAccount()} className={primaryBtn}>
              Sign out and continue
            </button>
          </>
        )}

        {!me && (
          <>
            <Link to={`/signup?invite=${encodeURIComponent(token)}`} className={primaryBtn}>
              Create account
            </Link>
            <Link to={`/login?invite=${encodeURIComponent(token)}`} className={secondaryBtn}>
              I already have an account
            </Link>
            <p className="text-xs text-faint text-center">Use {invite.email} so the invitation matches.</p>
          </>
        )}
      </div>
    </Shell>
  );
}
