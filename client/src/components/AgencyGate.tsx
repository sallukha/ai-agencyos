import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { getAccessToken } from '../utils/auth';

type Me = { agencies: { id: string; name: string; role: string }[] };

export function AgencyGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'login' | 'create' | 'ready' | 'error'>('loading');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const { loadClients, loadDocuments, updateSettings } = useApp();

  useEffect(() => {
    apiRequest<Me>('/me')
      .then(async (me) => {
        if (!me.agencies.length) return setStatus('create');
        updateSettings({ workspaceName: me.agencies[0].name });
        await Promise.all([loadClients(), loadDocuments()]);
        setStatus('ready');
      })
      .catch((error: Error) => {
        setMessage(error.message);
        setStatus(getAccessToken() ? 'error' : 'login');
      });
  }, [loadClients, loadDocuments, updateSettings]);

  async function createAgency(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await apiRequest('/agencies', 'POST', { name });
      updateSettings({ workspaceName: name.trim() });
      await Promise.all([loadClients(), loadDocuments()]);
      setStatus('ready');
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  if (status === 'loading') return <p className="p-8">Loading...</p>;
  if (status === 'login') return <Navigate to="/login" replace />;
  if (status === 'error') return <p className="p-8 text-red-600">{message}</p>;
  if (status === 'ready') return <>{children}</>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <form onSubmit={createAgency} className="w-full max-w-sm bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-bold text-[#111827]">Apni agency banao</h1>
        <input
          required
          minLength={2}
          maxLength={160}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Agency ka naam"
          aria-label="Agency ka naam"
          className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm"
        />
        {message && <p className="text-sm text-red-600">{message}</p>}
        <button type="submit" className="w-full h-10 rounded-lg bg-[#635BFF] text-white text-sm font-medium">
          Create Agency
        </button>
      </form>
    </div>
  );
}
