import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { getAccessToken } from '../utils/auth';

type Me = {
  user: { id: string; name: string; email: string };
  agencies: { id: string; name: string; role: string }[];
};

export function AgencyGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'login' | 'waiting' | 'create' | 'ready' | 'error'>('loading');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const { loadClients, loadDocuments, updateSettings } = useApp();

  const load = useCallback(async () => {
    try {
      const me = await apiRequest<Me>('/me');
      if (!me.agencies.length) {
        setStatus((current) => (current === 'create' ? 'create' : 'waiting'));
        return;
      }
      const roleLabels: Record<string, string> = {
        OWNER: 'Owner',
        ADMIN: 'Admin',
        EDITOR: 'Editor',
        APPROVER: 'Approver',
        VIEWER: 'Viewer',
      };
      updateSettings({
        workspaceName: me.agencies[0].name,
        userName: me.user.name,
        userEmail: me.user.email,
        userRole: roleLabels[me.agencies[0].role] ?? me.agencies[0].role,
      });
      await Promise.all([loadClients(), loadDocuments()]);
      setStatus('ready');
    } catch (error) {
      setMessage((error as Error).message);
      setStatus(getAccessToken() ? 'error' : 'login');
    }
  }, [loadClients, loadDocuments, updateSettings]);

  useEffect(() => {
    void load();
  }, [load]);

  async function checkAgain() {
    setChecking(true);
    setMessage('');
    await load();
    setChecking(false);
  }

  async function logout() {
    try {
      await apiRequest('/auth/logout', 'POST', {});
    } catch {
      // logout fail ho to bhi login page par bhej do
    }
    window.location.assign('/login');
  }

  async function createAgency(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await apiRequest('/agencies', 'POST', { name });
      updateSettings({ workspaceName: name.trim(), userRole: 'Owner' });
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

  if (status === 'waiting') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
        <div className="w-full max-w-sm bg-surface border border-line rounded-xl p-6 space-y-4">
          <h1 className="text-lg font-bold text-ink">Waiting for an invitation</h1>
          <p className="text-sm text-body leading-relaxed">
            You have not been added to any agency yet. Ask your agency owner to add you from Settings → Team
            using the email you signed up with. Then press &quot;Check again&quot;.
          </p>
          {message && <p className="text-sm text-red-600">{message}</p>}
          <button
            type="button"
            onClick={() => void checkAgain()}
            disabled={checking}
            className="w-full h-10 rounded-lg bg-brand disabled:opacity-60 text-white text-sm font-medium"
          >
            {checking ? 'Checking...' : 'Check again'}
          </button>
          <button
            type="button"
            onClick={() => setStatus('create')}
            className="w-full h-10 rounded-lg border border-line bg-surface hover:bg-canvas text-sm font-medium text-ink"
          >
            Create my own agency instead
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full text-xs text-muted hover:text-ink"
          >
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
      <form onSubmit={createAgency} className="w-full max-w-sm bg-surface border border-line rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-bold text-ink">Apni agency banao</h1>
        <input
          required
          minLength={2}
          maxLength={160}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Agency ka naam"
          aria-label="Agency ka naam"
          className="w-full h-10 px-3 rounded-lg border border-line text-sm"
        />
        {message && <p className="text-sm text-red-600">{message}</p>}
        <button type="submit" className="w-full h-10 rounded-lg bg-brand text-white text-sm font-medium">
          Create Agency
        </button>
        <button
          type="button"
          onClick={() => setStatus('waiting')}
          className="w-full text-xs text-muted hover:text-ink"
        >
          Back
        </button>
      </form>
    </div>
  );
}