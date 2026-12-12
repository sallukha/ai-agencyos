import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LoaderCircle, Sparkles } from 'lucide-react';
import { authRequest } from '../utils/auth';

type Msg = { text: string; ok: boolean } | null;

function Shell({ eyebrow, title, subtitle, message, children }: {
  eyebrow: string;
  title: string;
  subtitle: string;
  message: Msg;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-8">
      <section className="w-full max-w-[460px] bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_24px_80px_-36px_rgba(17,24,39,.24)] px-6 py-10 sm:px-10">
        <div className="flex items-center gap-2 font-bold text-[#111827] mb-8">
          <span className="w-9 h-9 bg-[#EEF2FF] text-[#635BFF] rounded-xl flex items-center justify-center">
            <Sparkles size={18} />
          </span>
          AgencyOS
        </div>
        <p className="text-sm font-semibold text-[#635BFF]">{eyebrow}</p>
        <h1 className="font-display text-3xl font-bold text-[#111827] mt-2">{title}</h1>
        <p className="text-sm text-[#64748B] mt-2">{subtitle}</p>
        {message && (
          <div
            role="status"
            className={`mt-6 rounded-xl px-4 py-3 flex gap-2.5 text-sm ${
              message.ok ? 'bg-[#F0FDFA] text-[#0F766E]' : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {message.ok ? (
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}
        {children}
        <p className="text-center text-sm text-[#64748B] mt-7">
          <Link to="/login" className="font-semibold text-[#635BFF] hover:text-[#5248E5]">
            Back to sign in
          </Link>
        </p>
      </section>
    </main>
  );
}

const submitClass =
  'w-full h-12 rounded-xl bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<Msg>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage({ text: 'Enter a valid email address.', ok: false });
      return;
    }
    setBusy(true);
    try {
      await authRequest('forgot-password', { email: email.trim() });
      setDone(true);
      setMessage({
        text: 'If an account exists for this email, a reset link is on its way. The link works once and expires in 1 hour.',
        ok: true,
      });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell
      eyebrow="FORGOT PASSWORD"
      title="Reset your password"
      subtitle="Enter your work email and we will send you a reset link."
      message={message}
    >
      {!done && (
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <label className="block">
            <span className="block text-sm font-medium text-[#334155] mb-2">Work email</span>
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="auth-input"
            />
          </label>
          <button disabled={busy} className={submitClass}>
            {busy && <LoaderCircle size={17} className="animate-spin" />}
            {busy ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<Msg>(
    token.length < 32 ? { text: 'This reset link is invalid. Please request a new one.', ok: false } : null
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (password.length < 8 || password.length > 128) {
      setMessage({ text: 'Password must be between 8 and 128 characters.', ok: false });
      return;
    }
    if (password !== confirm) {
      setMessage({ text: 'The two passwords do not match.', ok: false });
      return;
    }
    setBusy(true);
    try {
      await authRequest('reset-password', { token, password });
      setDone(true);
      setMessage({ text: 'Your password has been changed. Taking you to sign in...', ok: true });
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Please try again.', ok: false });
    } finally {
      setBusy(false);
    }
  }

  const invalid = token.length < 32;

  return (
    <Shell
      eyebrow="NEW PASSWORD"
      title="Choose a new password"
      subtitle="Use at least 8 characters. You will be signed out on all devices."
      message={message}
    >
      {!invalid && !done && (
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <label className="block">
            <span className="block text-sm font-medium text-[#334155] mb-2">New password</span>
            <input
              autoComplete="new-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="auth-input"
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-[#334155] mb-2">Confirm new password</span>
            <input
              autoComplete="new-password"
              type="password"
              required
              maxLength={128}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type it again"
              className="auth-input"
            />
          </label>
          <button disabled={busy} className={submitClass}>
            {busy && <LoaderCircle size={17} className="animate-spin" />}
            {busy ? 'Saving...' : 'Change password'}
          </button>
        </form>
      )}
      {invalid && (
        <p className="text-center text-sm mt-6">
          <Link to="/forgot-password" className="font-semibold text-[#635BFF] hover:text-[#5248E5]">
            Request a new reset link
          </Link>
        </p>
      )}
    </Shell>
  );
}
