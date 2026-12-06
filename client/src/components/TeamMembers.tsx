import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../utils/api';

type Member = { userId: string; name: string; email: string; role: string };
type Me = { agencies: { id: string; name: string; role: string }[] };

const KEY = 'agencyos_active_agency';
const ROLES = ['ADMIN', 'EDITOR', 'APPROVER', 'VIEWER'];

export function TeamMembers() {
  const [agencyId, setAgencyId] = useState('');
  const [myRole, setMyRole] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('EDITOR');
  const [message, setMessage] = useState('');

  async function load(id: string) {
    const data = await apiRequest<{ members: Member[] }>(`/agencies/${id}/members`);
    setMembers(data.members);
  }

  useEffect(() => {
    apiRequest<Me>('/me')
      .then(async (me) => {
        const active = me.agencies.find((a) => a.id === localStorage.getItem(KEY)) ?? me.agencies[0];
        if (!active) return;
        setAgencyId(active.id);
        setMyRole(active.role);
        await load(active.id);
      })
      .catch((error: Error) => setMessage(error.message));
  }, []);

  async function run(action: () => Promise<unknown>) {
    setMessage('');
    try {
      await action();
      await load(agencyId);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    run(async () => {
      await apiRequest(`/agencies/${agencyId}/members`, 'POST', { email, role });
      setEmail('');
    });
  }

  const isOwner = myRole === 'OWNER';

  return (
    <div className="space-y-4">
      {isOwner && (
        <form onSubmit={add} className="flex flex-col sm:flex-row gap-2 p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Member ka email (signup ho chuka ho)" aria-label="Member email"
            className="flex-1 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs" />
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role"
            className="h-9 px-2 rounded-lg border border-[#E5E7EB] bg-white text-xs">
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button type="submit" className="h-9 px-4 rounded-lg bg-[#635BFF] text-white text-xs font-semibold">Add</button>
        </form>
      )}
      {message && <p className="text-sm text-red-600">{message}</p>}
      <div className="divide-y divide-[#F1F5F9]">
        {members.map((m) => (
          <div key={m.userId} className="py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] truncate">{m.name}</p>
              <p className="text-xs text-[#64748B] truncate">{m.email}</p>
            </div>
            {isOwner && m.role !== 'OWNER' ? (
              <div className="flex items-center gap-2">
                <select value={m.role} aria-label={`Role of ${m.name}`}
                  onChange={(e) => run(() => apiRequest(`/agencies/${agencyId}/members/${m.userId}`, 'PATCH', { role: e.target.value }))}
                  className="h-8 px-2 rounded-lg border border-[#E5E7EB] bg-white text-xs">
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
                <button type="button" onClick={() => run(() => apiRequest(`/agencies/${agencyId}/members/${m.userId}`, 'DELETE'))}
                  className="h-8 px-3 rounded-lg text-xs text-[#DC2626] hover:bg-red-50">Remove</button>
              </div>
            ) : (
              <span className="text-xs font-medium text-[#64748B]">{m.role}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
