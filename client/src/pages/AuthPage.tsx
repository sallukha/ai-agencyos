import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { authRequest } from '../utils/auth';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');
  const invitePath = inviteToken ? `/invite?token=${encodeURIComponent(inviteToken)}` : null;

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

  return <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-8">
    <section className="w-full max-w-[1000px] min-h-[600px] grid lg:grid-cols-[1fr_0.92fr] bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_24px_80px_-36px_rgba(17,24,39,.24)] overflow-hidden">
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#635BFF] via-[#5A55E9] to-[#14B8A6] text-white relative overflow-hidden">
        <div className="absolute w-80 h-80 rounded-full border border-white/10 -right-32 -top-20"/><div className="absolute w-64 h-64 rounded-full border border-white/10 -left-28 bottom-8"/>
        <div className="relative flex items-center gap-3 font-bold text-lg"><span className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center"><Sparkles size={20}/></span>AgencyOS</div>
        <div className="relative max-w-sm"><p className="text-white/70 text-sm font-medium tracking-wide uppercase">Your agency, in sync</p><h1 className="font-display text-4xl font-bold leading-tight mt-4">Make room for the work that matters.</h1><p className="text-white/80 mt-5 leading-relaxed">Bring your team, clients and creative operations together in one calm workspace.</p></div>
        <p className="relative text-xs text-white/65">Thoughtful tools for ambitious agencies.</p>
      </aside>
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
        <div className="lg:hidden flex items-center gap-2 font-bold text-[#111827] mb-10"><span className="w-9 h-9 bg-[#EEF2FF] text-[#635BFF] rounded-xl flex items-center justify-center"><Sparkles size={18}/></span>AgencyOS</div>
        <div className="max-w-[400px] w-full mx-auto">
          <p className="text-sm font-semibold text-[#635BFF]">{signup ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2 className="font-display text-3xl font-bold text-[#111827] mt-2">{signup ? 'Create your account' : 'Sign in to AgencyOS'}</h2>
          <p className="text-sm text-[#64748B] mt-2">{signup ? 'A better rhythm for your agency starts here.' : 'Pick up right where your team left off.'}</p>
          {message && <div role="status" className={`mt-6 rounded-xl px-4 py-3 flex gap-2.5 text-sm ${message.ok ? 'bg-[#F0FDFA] text-[#0F766E]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>{message.ok ? <CheckCircle2 size={18} className="shrink-0 mt-0.5"/> : <AlertCircle size={18} className="shrink-0 mt-0.5"/>}<span>{message.text}</span></div>}
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            {signup && <label className="block"><span className="block text-sm font-medium text-[#334155] mb-2">Full name</span><input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" className="auth-input"/></label>}
            <label className="block"><span className="block text-sm font-medium text-[#334155] mb-2">Work email</span><input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" className="auth-input"/></label>
            <label className="block"><span className="block text-sm font-medium text-[#334155] mb-2">Password</span><span className="relative block"><input autoComplete={signup ? 'new-password' : 'current-password'} type={visible ? 'text' : 'password'} required minLength={signup ? 8 : 1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup ? 'At least 8 characters' : 'Enter your password'} className="auth-input pr-12"/><button type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#111827]">{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span>{signup && <span className="block text-xs text-[#94A3B8] mt-2">Use at least 8 characters.</span>}</label>
            {!signup && <div className="text-right -mt-2"><Link to="/forgot-password" className="text-sm font-medium text-[#635BFF] hover:text-[#5248E5]">Forgot password?</Link></div>}
            <button disabled={busy} className="w-full h-12 rounded-xl bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors">{busy && <LoaderCircle size={17} className="animate-spin"/>}{busy ? (signup ? 'Creating account…' : 'Signing in…') : (signup ? 'Create account' : 'Sign in')}</button>
          </form>
          <p className="text-center text-sm text-[#64748B] mt-7">{signup ? 'Already have an account?' : 'New to AgencyOS?'} <Link to={`${signup ? '/login' : '/signup'}${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ''}`} className="font-semibold text-[#635BFF] hover:text-[#5248E5]">{signup ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="text-center text-xs text-[#94A3B8] mt-10">By continuing, you agree to our Terms of Service and Privacy Policy.</p>
        </div>
      </div>
    </section>
  </main>;
}
