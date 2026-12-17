import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, Sparkles, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { authRequest } from '../utils/auth';
import { ThemeToggle } from '../components/layout/ThemeToggle';

// Original lines (kisi real insaan ke naam se nahi, taaki galat attribution na ho)
const QUOTES = [
  'Great agencies are built on small promises, kept every single day.',
  'Clear briefs today save long calls tomorrow.',
  'Consistency beats intensity. Show up for your clients, every week.',
  'Done and delivered beats perfect and promised.',
  'Your best work happens when the busywork is out of the way.',
  'A happy client is just a deadline kept and a question answered early.',
  'Small wins, shipped daily, become a brand people trust.',
];

const delay = (n: number) => ({ animationDelay: `${n * 70}ms` });

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [quote, setQuote] = useState(0);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');
  const invitePath = inviteToken ? `/invite?token=${encodeURIComponent(inviteToken)}` : null;

  // Har 6 second mein agla quote (hover par ruk jata hai)
  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setQuote((q) => (q + 1) % QUOTES.length), 6000);
    return () => window.clearTimeout(id);
  }, [quote, paused]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setMessage(null);
    if (signup && name.trim().length < 2) { setMessage({ text: 'Please enter your name (at least 2 characters).', ok: false }); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setMessage({ text: 'Enter a valid email address.', ok: false }); return; }
    if (password.length < (signup ? 8 : 1) || password.length > 128) { setMessage({ text: signup ? 'Password must be between 8 and 128 characters.' : 'Enter your password.', ok: false }); return; }
    setBusy(true);
    try {
      await authRequest(signup ? 'signup' : 'login', signup ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password });
      setMessage({ text: signup ? 'Your account is ready. Welcome to AgencyOS!' : 'You’re signed in. Welcome back!', ok: true });
      window.setTimeout(() => navigate(invitePath ?? '/'), 700);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Unable to sign in. Please try again.', ok: false });
    } finally { setBusy(false); }
  }

  return <main className="relative min-h-screen bg-canvas flex items-center justify-center p-4 sm:p-8">
    <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10"><ThemeToggle /></div>

    <section className="anim-rise w-full max-w-[1000px] min-h-[600px] grid lg:grid-cols-[1fr_0.92fr] bg-surface rounded-3xl border border-line shadow-[0_24px_80px_-36px_rgba(17,24,39,.28)] overflow-hidden">

      {/* ---------- Left brand panel ---------- */}
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-brand via-[#5A55E9] to-accent text-white relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div aria-hidden className="anim-float-a absolute w-72 h-72 rounded-full bg-white/15 blur-3xl -right-24 -top-16" />
        <div aria-hidden className="anim-float-b absolute w-64 h-64 rounded-full bg-black/15 blur-3xl -left-24 bottom-10" />
        <div aria-hidden className="absolute w-80 h-80 rounded-full border border-white/10 -right-32 -top-20" />
        <div aria-hidden className="absolute w-64 h-64 rounded-full border border-white/10 -left-28 bottom-8" />

        <div className="relative flex items-center gap-3 font-bold text-lg"><span className="w-10 h-10 bg-white/15 backdrop-blur rounded-xl flex items-center justify-center"><Sparkles size={20}/></span>AgencyOS</div>

        <div className="relative max-w-sm">
          <p className="text-white/70 text-sm font-medium tracking-wide uppercase">Your agency, in sync</p>
          <h1 className="font-display text-4xl font-bold leading-tight mt-4">Make room for the work that matters.</h1>
          <p className="text-white/80 mt-5 leading-relaxed">Bring your team, clients and creative operations together in one calm workspace.</p>
        </div>

        {/* Rotating motivation quote */}
        <div className="relative rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div key={quote} className="anim-quote min-h-[72px]">
            <p className="text-[15px] leading-relaxed text-white/95">“{QUOTES[quote]}”</p>
          </div>
          <div className="mt-4 flex items-center gap-1.5" role="tablist" aria-label="Motivation quotes">
            {QUOTES.map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === quote} aria-label={`Quote ${i + 1}`} onClick={() => setQuote(i)}
                className={`h-1.5 rounded-full overflow-hidden transition-all duration-300 ${i === quote ? 'w-8 bg-white/30' : 'w-1.5 bg-white/40 hover:bg-white/60'}`}>
                {i === quote && !paused && <span key={quote} className="anim-progress block h-full w-full bg-white" />}
                {i === quote && paused && <span className="block h-full w-full bg-white" />}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* ---------- Right form ---------- */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
        <div className="lg:hidden flex items-center gap-2 font-bold text-ink mb-10"><span className="w-9 h-9 bg-brand/10 text-brand rounded-xl flex items-center justify-center"><Sparkles size={18}/></span>AgencyOS</div>
        <div className="max-w-[400px] w-full mx-auto">
          <p className="anim-rise text-sm font-semibold text-brand" style={delay(1)}>{signup ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2 className="anim-rise font-display text-3xl font-bold text-ink mt-2" style={delay(2)}>{signup ? 'Create your account' : 'Sign in to AgencyOS'}</h2>
          <p className="anim-rise text-sm text-muted mt-2" style={delay(3)}>{signup ? 'A better rhythm for your agency starts here.' : 'Pick up right where your team left off.'}</p>

          {message && <div role="status" className={`anim-rise mt-6 rounded-xl px-4 py-3 flex gap-2.5 text-sm ${message.ok ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300'}`}>{message.ok ? <CheckCircle2 size={18} className="shrink-0 mt-0.5"/> : <AlertCircle size={18} className="shrink-0 mt-0.5"/>}<span>{message.text}</span></div>}

          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            {signup && <label className="anim-rise block" style={delay(4)}><span className="block text-sm font-medium text-body mb-2">Full name</span><input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" className="auth-input"/></label>}
            <label className="anim-rise block" style={delay(signup ? 5 : 4)}><span className="block text-sm font-medium text-body mb-2">Work email</span><input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" className="auth-input"/></label>
            <label className="anim-rise block" style={delay(signup ? 6 : 5)}><span className="block text-sm font-medium text-body mb-2">Password</span><span className="relative block"><input autoComplete={signup ? 'new-password' : 'current-password'} type={visible ? 'text' : 'password'} required minLength={signup ? 8 : 1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup ? 'At least 8 characters' : 'Enter your password'} className="auth-input pr-12"/><button type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink transition-colors">{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>{signup && <span className="block text-xs text-faint mt-2">Use at least 8 characters.</span>}</label>
            {!signup && <div className="text-right -mt-2"><Link to="/forgot-password" className="text-sm font-medium text-brand hover:text-brand-hover transition-colors">Forgot password?</Link></div>}
            <button disabled={busy} className="anim-rise group w-full h-12 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_-8px] shadow-brand/60 hover:shadow-[0_12px_26px_-8px] hover:shadow-brand/70 active:scale-[0.985] transition-all" style={delay(signup ? 7 : 6)}>
              {busy && <LoaderCircle size={17} className="animate-spin"/>}
              {busy ? (signup ? 'Creating account…' : 'Signing in…') : (signup ? 'Create account' : 'Sign in')}
              {!busy && <ArrowRight size={16} className="transition-transform group-hover:translate-x-1"/>}
            </button>
          </form>

          <p className="anim-rise text-center text-sm text-muted mt-7" style={delay(signup ? 8 : 7)}>{signup ? 'Already have an account?' : 'New to AgencyOS?'} <Link to={`${signup ? '/login' : '/signup'}${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ''}`} className="font-semibold text-brand hover:text-brand-hover transition-colors">{signup ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="text-center text-xs text-faint mt-10">By continuing, you agree to our Terms of Service and Privacy Policy.</p>
        </div>
      </div>
    </section>
  </main>;
}
