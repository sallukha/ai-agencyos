import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../utils/api';

type Member = {
  userId: string;
  name: string;
  email: string;
  role: string;
  tempRole?: string | null;
  tempRoleExpiresAt?: string | null;
};
type Me = { agencies: { id: string; name: string; role: string }[] };

const KEY = 'agencyos_active_agency';
const ROLES = ['ADMIN', 'EDITOR', 'APPROVER', 'VIEWER'];
const DURATIONS = [
  { label: '1 hour', hours: 1 },
  { label: '8 hours', hours: 8 },
  { label: '24 hours', hours: 24 },
  { label: '7 days', hours: 168 },
  { label: '30 days', hours: 720 },
];

function untilLabel(iso: string): string {
  return new Date(iso).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not update team members.';
}

type Invite = { id: string; email: string; role: string; expiresAt: string; expired: boolean; invitedByName: string };

export function TeamMembers() {
  const [agencyId, setAgencyId] = useState('');
  const [myRole, setMyRole] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('EDITOR');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [invites, setInvites] = useState<Invite[]>([]);
  const [shareLink, setShareLink] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [tempFor, setTempFor] = useState<string | null>(null);
  const [tempRole, setTempRole] = useState('ADMIN');
  const [tempHours, setTempHours] = useState(24);

  async function load(id: string) {
    const data = await apiRequest<{ members: Member[] }>(`/agencies/${id}/members`);
    setMembers(data.members);
    try {
      const pending = await apiRequest<{ invites: Invite[] }>(`/agencies/${id}/members/invites`);
      setInvites(pending.invites);
    } catch {
      setInvites([]); // pending list sirf Owner ko milti hai
    }
  }

  useEffect(() => {
    apiRequest<Me>('/me')
      .then(async (me) => {
        const active = me.agencies.find((a) => a.id === localStorage.getItem(KEY)) ?? me.agencies[0];
        if (!active) {
          setMessage('Create or join an agency first.');
          return;
        }
        setAgencyId(active.id);
        setMyRole(active.role);
        await load(active.id);
      })
      .catch((error: unknown) => setMessage(errorMessage(error)));
  }, []);

  async function run(action: () => Promise<unknown>) {
    setMessage('');
    try {
      await action();
      await load(agencyId);
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      setNotice('');
      setShareLink(null);
      const invitedEmail = email;
      const result = await apiRequest<{ invited?: boolean; link?: string }>(`/agencies/${agencyId}/members`, 'POST', { email, role });
      setNotice(result?.invited ? `Invitation sent to ${invitedEmail}.` : `${invitedEmail} added to the team.`);
      if (result?.link) setShareLink({ email: invitedEmail, link: result.link });
      setEmail('');
    });
  }

  function openTemp(member: Member) {
    const options = ROLES.filter((r) => r !== member.role);
    setTempRole(options.includes('ADMIN') ? 'ADMIN' : options[0]);
    setTempHours(24);
    setTempFor(member.userId);
  }

  function grantTemp(member: Member) {
    void run(async () => {
      await apiRequest(`/agencies/${agencyId}/members/${member.userId}/temp-role`, 'PUT', {
        role: tempRole,
        hours: tempHours,
      });
      setTempFor(null);
    });
  }

  function endTemp(member: Member) {
    void run(() => apiRequest(`/agencies/${agencyId}/members/${member.userId}/temp-role`, 'DELETE'));
  }

  function resendInvite(invite: Invite) {
    void run(async () => {
      const result = await apiRequest<{ link?: string }>(`/agencies/${agencyId}/members/invites/${invite.id}/resend`, 'POST', {});
      setNotice('Invitation sent again.');
      if (result?.link) setShareLink({ email: invite.email, link: result.link });
    });
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copy this link:', link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function cancelInvite(inviteId: string) {
    void run(() => apiRequest(`/agencies/${agencyId}/members/invites/${inviteId}`, 'DELETE'));
  }
  const isOwner = myRole === 'OWNER';

  return (
    <div className="space-y-4">
      {isOwner && (
        <form
          onSubmit={add}
          className="flex flex-col sm:flex-row gap-2 p-4 rounded-xl bg-canvas border border-line"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Member's Email (An invitation email will be sent to the new user)"
            aria-label="Member email"
            className="flex-1 h-9 px-3 rounded-lg border border-line bg-surface text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Role"
            className="h-9 px-2 rounded-lg border border-line bg-surface text-xs"
          >
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button type="submit" className="h-9 px-4 rounded-lg bg-brand text-white text-xs font-semibold">
            Add
          </button>
        </form>
      )}
      {notice && (
        <p role="status" className="text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-500/10 rounded-lg px-3 py-2">
          {notice}
        </p>
      )}
      {shareLink && (
        <div className="rounded-xl border border-brand/30 bg-brand/10 p-3 space-y-2">
          <p className="text-xs font-semibold text-ink">
            Invite link for {shareLink.email} (valid 7 days, works once)
          </p>
          <input
            readOnly
            value={shareLink.link}
            aria-label="Invite link"
            onFocus={(e) => e.currentTarget.select()}
            className="w-full h-9 px-3 rounded-lg border border-line bg-surface text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyLink(shareLink.link)}
              className="h-8 px-3 rounded-lg bg-brand text-white text-xs font-semibold"
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`You are invited to join our agency on Postwells. Open this link and use ${shareLink.email} to sign up or sign in: ${shareLink.link}`)}`}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3 inline-flex items-center rounded-lg border border-line bg-surface text-xs font-medium text-ink"
            >
              Share on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setShareLink(null)}
              className="h-8 px-3 rounded-lg text-xs text-muted hover:bg-surface"
            >
              Hide
            </button>
          </div>
        </div>
      )}
      {isOwner && invites.length > 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <p className="px-4 py-2.5 text-xs font-semibold text-ink border-b border-line">
            Pending invitations ({invites.length})
          </p>
          <ul className="divide-y divide-line">
            {invites.map((invite) => (
              <li key={invite.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{invite.email}</p>
                  <p className="text-xs text-muted">
                    {invite.role} - {invite.expired ? 'Expired' : `Expires ${new Date(invite.expiresAt).toLocaleDateString()}`} - Invited by {invite.invitedByName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resendInvite(invite)}
                    className="h-8 px-3 rounded-lg border border-line bg-surface hover:bg-canvas text-xs font-medium text-ink"
                  >
                    Resend
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelInvite(invite.id)}
                    className="h-8 px-3 rounded-lg border border-red-500/30 bg-surface hover:bg-red-500/10 text-xs font-medium text-red-700 dark:text-red-300"
                  >
                    Cancel
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {message && <p className="text-sm text-red-600">{message}</p>}
      <div className="divide-y divide-line-soft">
        {members.map((m) => (
          <div key={m.userId} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{m.name}</p>
                <p className="text-xs text-muted truncate">{m.email}</p>
                {m.tempRole && m.tempRoleExpiresAt && (
                  <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                    +{m.tempRole} until {untilLabel(m.tempRoleExpiresAt)}
                  </p>
                )}
              </div>
              {isOwner && m.role !== 'OWNER' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={m.role}
                    aria-label={`Role of ${m.name}`}
                    onChange={(e) =>
                      void run(() =>
                        apiRequest(`/agencies/${agencyId}/members/${m.userId}`, 'PATCH', {
                          role: e.target.value,
                        }),
                      )
                    }
                    className="h-8 px-2 rounded-lg border border-line bg-surface text-xs"
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  {m.tempRole ? (
                    <button
                      type="button"
                      onClick={() => endTemp(m)}
                      className="h-8 px-3 rounded-lg border border-line text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-500/10"
                    >
                      End temp access
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (tempFor === m.userId ? setTempFor(null) : openTemp(m))}
                      className="h-8 px-3 rounded-lg border border-line text-xs font-medium text-brand hover:bg-canvas"
                    >
                      Temp access
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void run(() =>
                        apiRequest(`/agencies/${agencyId}/members/${m.userId}`, 'DELETE'),
                      )
                    }
                    className="h-8 px-3 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <span className="text-xs font-medium text-muted">{m.role}</span>
              )}
            </div>

            {isOwner && tempFor === m.userId && (
              <div className="mt-3 p-3 rounded-lg bg-canvas border border-line flex flex-wrap items-end gap-3">
                <label className="text-xs font-semibold text-ink">
                  Extra role
                  <select
                    value={tempRole}
                    onChange={(e) => setTempRole(e.target.value)}
                    className="mt-1 block h-8 px-2 rounded-lg border border-line bg-surface text-xs font-normal"
                  >
                    {ROLES.filter((r) => r !== m.role).map((r) => <option key={r}>{r}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-ink">
                  For how long
                  <select
                    value={tempHours}
                    onChange={(e) => setTempHours(Number(e.target.value))}
                    className="mt-1 block h-8 px-2 rounded-lg border border-line bg-surface text-xs font-normal"
                  >
                    {DURATIONS.map((d) => (
                      <option key={d.hours} value={d.hours}>{d.label}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => grantTemp(m)}
                  className="h-8 px-4 rounded-lg bg-brand text-white text-xs font-semibold"
                >
                  Give access
                </button>
                <button
                  type="button"
                  onClick={() => setTempFor(null)}
                  className="h-8 px-3 rounded-lg text-xs text-muted hover:bg-surface"
                >
                  Cancel
                </button>
                <p className="w-full text-[11px] text-muted">
                  {m.name} will have the permissions of both {m.role} and {tempRole} until the time ends.
                  You can end it earlier any time.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
