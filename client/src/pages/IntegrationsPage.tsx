import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Mail, MessageSquare, Send } from 'lucide-react';
import {
  fetchIntegrations,
  removeIntegrationApi,
  saveIntegrationApi,
  testIntegrationApi,
  type IntegrationType,
  type IntegrationView,
  type IntegrationsData,
} from '../utils/integrationsApi';

const EVENT_LABELS: Record<string, string> = {
  APPROVAL_SUBMITTED: 'New content sent for approval',
  APPROVAL_DECIDED: 'Approved, rejected or changes requested',
  CLIENT_DECIDED: 'Client approved or asked for changes',
};

function timeAgo(iso: string | null): string {
  if (!iso) return '';
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${checked ? 'bg-brand' : 'bg-line'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

function Note({ note }: { note: { text: string; ok: boolean } }) {
  return (
    <div role="status" className={`mt-4 rounded-lg px-3 py-2.5 flex gap-2 text-sm ${note.ok ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300'}`}>
      {note.ok ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <AlertCircle size={16} className="shrink-0 mt-0.5" />}
      <span>{note.text}</span>
    </div>
  );
}

interface CardProps {
  title: string;
  description: string;
  icon: ReactNode;
  item: IntegrationView;
  busy: boolean;
  note?: { text: string; ok: boolean };
  disconnectedForm: ReactNode;
  extra?: ReactNode;
  onToggle: (enabled: boolean) => void;
  onEvent: (key: string, on: boolean) => void;
  onTest: () => void;
  onDisconnect: () => void;
}

function IntegrationCard({ title, description, icon, item, busy, note, disconnectedForm, extra, onToggle, onEvent, onTest, onDisconnect }: CardProps) {
  const status = !item.connected ? 'Not connected' : item.enabled ? 'Connected' : 'Paused';
  const statusClass = !item.connected
    ? 'bg-subtle text-body'
    : item.enabled
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300';

  return (
    <section className="bg-surface rounded-xl border border-line p-6">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}>{status}</span>
          </div>
          <p className="text-sm text-muted mt-1">{description}</p>
        </div>
        {item.connected && <Switch checked={item.enabled} onChange={onToggle} disabled={busy} label={`Turn ${title} alerts ${item.enabled ? 'off' : 'on'}`} />}
      </div>

      {!item.connected ? (
        <div className="mt-5">{disconnectedForm}</div>
      ) : (
        <div className="mt-5 space-y-5">
          <div>
            <p className="text-sm font-medium text-body mb-2">Send an alert when</p>
            <div className="space-y-2">
              {Object.entries(EVENT_LABELS).map(([key, label]) => {
                const on = item.events.includes(key);
                return (
                  <label key={key} className="flex items-center gap-2.5 text-sm text-body">
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={busy || (on && item.events.length === 1)}
                      onChange={(e) => onEvent(key, e.target.checked)}
                      className="h-4 w-4 accent-[var(--brand)]"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </div>

          {extra}

          {item.lastStatus && (
            <p className={`text-xs ${item.lastStatus === 'OK' ? 'text-muted' : 'text-red-600 dark:text-red-400'}`}>
              Last alert: {item.lastStatus === 'OK' ? 'sent' : `failed${item.lastError ? ` (${item.lastError})` : ''}`}
              {item.lastSentAt ? ` · ${timeAgo(item.lastSentAt)}` : ''}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onTest} disabled={busy} className="h-9 px-3.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-70 text-white text-sm font-semibold flex items-center gap-2 transition-colors">
              {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />} Send test
            </button>
            <button type="button" onClick={onDisconnect} disabled={busy} className="h-9 px-3.5 rounded-lg border border-line text-sm font-medium text-body hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-70">
              Disconnect
            </button>
          </div>
        </div>
      )}

      {note && <Note note={note} />}
    </section>
  );
}

export function IntegrationsPage() {
  const [items, setItems] = useState<IntegrationView[]>([]);
  const [smtpOk, setSmtpOk] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<IntegrationType | null>(null);
  const [notes, setNotes] = useState<Partial<Record<IntegrationType, { text: string; ok: boolean }>>>({});
  const [webhook, setWebhook] = useState('');
  const [replacing, setReplacing] = useState(false);

  const apply = useCallback((data: IntegrationsData) => {
    setItems(data.integrations);
    setSmtpOk(data.smtpConfigured);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchIntegrations()
      .then((d) => alive && apply(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Could not load integrations.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [apply]);

  async function act(type: IntegrationType, work: () => Promise<{ text: string; ok: boolean } | void>) {
    setBusy(type);
    setNotes((n) => ({ ...n, [type]: undefined }));
    try {
      const note = await work();
      if (note) setNotes((n) => ({ ...n, [type]: note }));
    } catch (e) {
      setNotes((n) => ({ ...n, [type]: { text: e instanceof Error ? e.message : 'Something went wrong.', ok: false } }));
    } finally {
      setBusy(null);
    }
  }

  const save = (type: IntegrationType, input: { enabled?: boolean; events?: string[]; webhookUrl?: string }) =>
    saveIntegrationApi(type, input).then(apply);

  const test = (type: IntegrationType) =>
    act(type, async () => {
      const result = await testIntegrationApi(type);
      const fresh = await fetchIntegrations();
      apply(fresh);
      return result.ok
        ? { text: type === 'SLACK' ? 'Test message sent. Check your Slack channel.' : 'Test email sent to your address.', ok: true }
        : { text: result.error ?? 'The test failed.', ok: false };
    });

  const disconnect = (type: IntegrationType) =>
    act(type, async () => {
      apply(await removeIntegrationApi(type));
      setReplacing(false);
      return { text: 'Disconnected.', ok: true };
    });

  const toggleEvent = (item: IntegrationView, key: string, on: boolean) =>
    act(item.type, async () => {
      const events = on ? [...item.events, key] : item.events.filter((e) => e !== key);
      await save(item.type, { events });
    });

  if (loading) {
    return <div className="flex items-center gap-2 text-sm text-muted"><LoaderCircle size={16} className="animate-spin" /> Loading integrations…</div>;
  }
  if (error) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-ink">Integrations</h1>
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        <p className="text-sm text-muted">Only owners and admins can manage integrations.</p>
      </div>
    );
  }

  const slack = items.find((i) => i.type === 'SLACK')!;
  const email = items.find((i) => i.type === 'EMAIL')!;

  const webhookForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void act('SLACK', async () => {
          await save('SLACK', { webhookUrl: webhook.trim(), enabled: true });
          setWebhook('');
          setReplacing(false);
          return { text: 'Slack connected. Use "Send test" to check it.', ok: true };
        });
      }}
      className="space-y-3"
    >
      <label className="block">
        <span className="block text-sm font-medium text-body mb-2">Slack webhook link</span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={webhook}
          onChange={(e) => setWebhook(e.target.value)}
          placeholder="https://hooks.slack.com/services/…"
          className="auth-input"
        />
      </label>
      <p className="text-xs text-faint leading-relaxed">
        In Slack: api.slack.com/apps → Create New App → Incoming Webhooks → turn on → Add New Webhook → pick a channel → copy the link. It is a secret: it is stored encrypted and never shown again.
      </p>
      <div className="flex gap-2">
        <button disabled={busy === 'SLACK' || webhook.trim().length < 20} className="h-9 px-3.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 transition-colors">
          {busy === 'SLACK' && <LoaderCircle size={15} className="animate-spin" />} Connect Slack
        </button>
        {replacing && (
          <button type="button" onClick={() => { setReplacing(false); setWebhook(''); }} className="h-9 px-3.5 rounded-lg border border-line text-sm font-medium text-body hover:bg-subtle transition-colors">
            Cancel
          </button>
        )}
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-ink">Integrations</h1>
        <p className="text-sm text-muted mt-1">Get alerts where your team already works. Social publishing, Google Drive and Notion are coming later.</p>
      </div>

      {!smtpOk && (
        <div className="rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 px-4 py-3 text-sm flex gap-2.5">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>Email is not set up on the server yet (SMTP settings are missing), so email alerts cannot be delivered. Slack works without it.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <IntegrationCard
          title="Slack"
          description="Post an alert to a Slack channel."
          icon={<MessageSquare size={20} />}
          item={slack}
          busy={busy === 'SLACK'}
          note={notes.SLACK}
          disconnectedForm={webhookForm}
          extra={replacing ? webhookForm : (
            <button type="button" onClick={() => setReplacing(true)} className="text-sm font-medium text-brand hover:text-brand-hover transition-colors">
              Replace webhook link
            </button>
          )}
          onToggle={(enabled) => void act('SLACK', async () => { await save('SLACK', { enabled }); })}
          onEvent={(key, on) => void toggleEvent(slack, key, on)}
          onTest={() => void test('SLACK')}
          onDisconnect={() => void disconnect('SLACK')}
        />

        <IntegrationCard
          title="Email"
          description="Send an email to your agency's owners and admins."
          icon={<Mail size={20} />}
          item={email}
          busy={busy === 'EMAIL'}
          note={notes.EMAIL}
          disconnectedForm={
            <button
              type="button"
              disabled={busy === 'EMAIL'}
              onClick={() => void act('EMAIL', async () => { await save('EMAIL', { enabled: true }); return { text: 'Email alerts are on.', ok: true }; })}
              className="h-9 px-3.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              {busy === 'EMAIL' && <LoaderCircle size={15} className="animate-spin" />} Turn on email alerts
            </button>
          }
          onToggle={(enabled) => void act('EMAIL', async () => { await save('EMAIL', { enabled }); })}
          onEvent={(key, on) => void toggleEvent(email, key, on)}
          onTest={() => void test('EMAIL')}
          onDisconnect={() => void disconnect('EMAIL')}
        />
      </div>
    </div>
  );
}
