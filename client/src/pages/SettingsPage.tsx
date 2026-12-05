import { useState } from 'react';
import {
  Building,
  User,
  Users,
  ShieldCheck,
  CreditCard,
  Cpu,
  Bell,
  Lock,
  Plus,
  Trash2,
  Check,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { AVATARS } from '../data/mockData';
import { TeamMember } from '../types';
import { Avatar } from '../components/ui/Avatar';

type SettingsSection =
  | 'workspace'
  | 'profile'
  | 'team'
  | 'roles'
  | 'billing'
  | 'models'
  | 'notifications'
  | 'security';

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'workspace', label: 'Workspace Settings', icon: Building },
  { id: 'profile', label: 'Profile Settings', icon: User },
  { id: 'team', label: 'Team Members', icon: Users },
  { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { id: 'billing', label: 'Subscription & Billing', icon: CreditCard },
  { id: 'models', label: 'AI Model Preferences', icon: Cpu },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Lock },
];

export function SettingsPage() {
  const {
    settings,
    teamMembers,
    updateSettings,
    addTeamMember,
    removeTeamMember,
    resetDemoData,
  } = useApp();
  const { addToast } = useToast();

  const [activeSection, setActiveSection] = useState<SettingsSection>('workspace');
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamMember['role']>('Content Strategist');

  const handleSaveToast = (sectionTitle: string) => {
    addToast({
      title: `${sectionTitle} saved`,
      description: 'Your preferences have been persisted to this workspace.',
      variant: 'success',
    });
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    addTeamMember({
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
    });
    addToast({
      title: 'Team invite sent',
      description: `${inviteName.trim()} invited as ${inviteRole}.`,
      variant: 'success',
    });
    setInviteName('');
    setInviteEmail('');
  };

  const renderToggle = (checked: boolean, onChange: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
        checked ? 'bg-[#635BFF]' : 'bg-[#CBD5E1]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Settings</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Configure workspace preferences, team access, AI model defaults, and billing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation */}
        <nav className="lg:col-span-3 bg-white rounded-xl border border-[#E5E7EB] p-2 space-y-0.5">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors ${
                  active
                    ? 'bg-[#635BFF]/[0.08] text-[#635BFF]'
                    : 'text-[#475569] hover:text-[#111827] hover:bg-[#F8FAFC]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Panel */}
        <div className="lg:col-span-9 bg-white rounded-xl border border-[#E5E7EB] p-6">
          {activeSection === 'workspace' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Workspace Settings</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Core identity, timezone, and regional defaults for your agency workspace.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="st-ws-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Agency / Workspace Name
                  </label>
                  <input
                    id="st-ws-name"
                    type="text"
                    value={settings.workspaceName}
                    onChange={(e) => updateSettings({ workspaceName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
                <div>
                  <label htmlFor="st-ws-site" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Agency Website
                  </label>
                  <input
                    id="st-ws-site"
                    type="text"
                    value={settings.agencyWebsite}
                    onChange={(e) => updateSettings({ agencyWebsite: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
                  />
                </div>
                <div>
                  <label htmlFor="st-tz" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Timezone
                  </label>
                  <select
                    id="st-tz"
                    value={settings.timezone}
                    onChange={(e) => updateSettings({ timezone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827]"
                  >
                    <option value="Asia/Kolkata (IST, UTC+5:30)">Asia/Kolkata (IST, UTC+5:30)</option>
                    <option value="Asia/Dubai (GST, UTC+4:00)">Asia/Dubai (GST, UTC+4:00)</option>
                    <option value="Asia/Singapore (SGT, UTC+8:00)">Asia/Singapore (SGT, UTC+8:00)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="st-curr" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Billing &amp; Reporting Currency
                  </label>
                  <select
                    id="st-curr"
                    value={settings.currency}
                    onChange={(e) => updateSettings({ currency: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827]"
                  >
                    <option value="INR (₹)">INR (₹)</option>
                    <option value="USD ($)">USD ($)</option>
                    <option value="AED (د.إ)">AED (د.إ)</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveToast('Workspace settings')}
                  className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {activeSection === 'profile' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Profile Settings</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Manage your display identity across approvals, comments, and client digests.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Avatar src={AVATARS.haris} name={settings.userName} size="lg" />
                <div>
                  <p className="text-sm font-semibold text-[#111827]">{settings.userName}</p>
                  <p className="text-xs text-[#64748B]">{settings.userRole}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="pf-name"
                    type="text"
                    value={settings.userName}
                    onChange={(e) => updateSettings({ userName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827]"
                  />
                </div>
                <div>
                  <label htmlFor="pf-role" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Job Title
                  </label>
                  <input
                    id="pf-role"
                    type="text"
                    value={settings.userRole}
                    onChange={(e) => updateSettings({ userRole: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="pf-email" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Work Email
                  </label>
                  <input
                    id="pf-email"
                    type="email"
                    value={settings.userEmail}
                    onChange={(e) => updateSettings({ userEmail: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827]"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveToast('Profile settings')}
                  className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
                >
                  Update Profile
                </button>
              </div>
            </div>
          )}

          {activeSection === 'team' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">
                  Team Members ({teamMembers.length})
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Invite SEO specialists, content writers, and account leads into {settings.workspaceName}.
                </p>
              </div>

              <form onSubmit={handleInvite} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="sm:col-span-3 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827]"
                />
                <input
                  type="email"
                  required
                  placeholder="colleague@agency.in"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="sm:col-span-4 h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827]"
                />
                <select
                  aria-label="Member role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as TeamMember['role'])}
                  className="sm:col-span-3 h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827]"
                >
                  <option value="SEO Lead">SEO Lead</option>
                  <option value="Content Strategist">Content Strategist</option>
                  <option value="Account Manager">Account Manager</option>
                  <option value="Analyst">Analyst</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Invite</span>
                </button>
              </form>

              <div className="divide-y divide-[#F1F5F9]">
                {teamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={member.avatar} name={member.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {member.email} · {member.role}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[#64748B] hidden sm:inline">
                        {member.lastActive}
                      </span>
                      {member.role !== 'Agency Owner' && (
                        <button
                          type="button"
                          onClick={() => {
                            removeTeamMember(member.id);
                            addToast({
                              title: `Removed ${member.name}`,
                              variant: 'info',
                            });
                          }}
                          aria-label={`Remove ${member.name}`}
                          className="h-8 w-8 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 flex items-center justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'roles' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Roles &amp; Permissions</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Structured access controls across client workspaces, agents, and approval gates.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#64748B]">
                      <th className="py-2.5 pr-4">Capability</th>
                      <th className="py-2.5 px-3 text-center">Agency Owner</th>
                      <th className="py-2.5 px-3 text-center">SEO / Account Lead</th>
                      <th className="py-2.5 px-3 text-center">Content Strategist</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {[
                      { cap: 'Create & delete client workspaces', owner: true, lead: true, writer: false },
                      { cap: 'Upload & index Knowledge Base files', owner: true, lead: true, writer: true },
                      { cap: 'Run AI Agents & generate content', owner: true, lead: true, writer: true },
                      { cap: 'Approve & publish final content', owner: true, lead: true, writer: false },
                      { cap: 'Manage billing & integrations', owner: true, lead: false, writer: false },
                    ].map((row) => (
                      <tr key={row.cap}>
                        <td className="py-3 pr-4 text-[#111827]">{row.cap}</td>
                        {[row.owner, row.lead, row.writer].map((allowed, idx) => (
                          <td key={idx} className="py-3 px-3 text-center">
                            {allowed ? (
                              <Check className="h-4 w-4 text-[#15803D] mx-auto" />
                            ) : (
                              <span className="text-[#CBD5E1]">—</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSection === 'billing' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Subscription &amp; Billing</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Active plan, credit allocation, and GST-compliant invoices.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Current Subscription</p>
                  <p className="text-lg font-bold text-[#111827] mt-0.5">{settings.planName}</p>
                  <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                    ₹24,999 / month + 18% GST · Renews Jan 01, 2027
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({
                      planName:
                        settings.planName === 'Agency Scale'
                          ? 'Agency Enterprise'
                          : 'Agency Scale',
                    });
                    addToast({
                      title: 'Plan updated',
                      description: 'Workspace subscription updated immediately.',
                      variant: 'success',
                    });
                  }}
                  className="h-9 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                >
                  {settings.planName === 'Agency Enterprise' ? 'Switch to Scale' : 'Upgrade to Enterprise'}
                </button>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#111827] mb-2.5">Recent Invoices</h3>
                <div className="divide-y divide-[#F1F5F9] text-sm">
                  {[
                    { id: 'INV-2026-12', date: 'Dec 01, 2026', amount: '₹29,499', status: 'Paid' },
                    { id: 'INV-2026-11', date: 'Nov 01, 2026', amount: '₹29,499', status: 'Paid' },
                    { id: 'INV-2026-10', date: 'Oct 01, 2026', amount: '₹29,499', status: 'Paid' },
                  ].map((inv) => (
                    <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#111827]">{inv.id}</p>
                        <p className="text-xs text-[#64748B]">{inv.date}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono font-semibold text-[#111827] tabular-nums">
                          {inv.amount}
                        </span>
                        <span className="text-xs font-medium text-[#15803D]">{inv.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'models' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">AI Model Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Configure default simulated model routing and grounding discipline.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="md-default" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Default Content &amp; Research Model
                  </label>
                  <select
                    id="md-default"
                    value={settings.defaultModel}
                    onChange={(e) => updateSettings({ defaultModel: e.target.value })}
                    className="w-full sm:max-w-md h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827]"
                  >
                    <option value="AgencyOS Pro 2.5">AgencyOS Pro 2.5 (Balanced SEO &amp; Copy)</option>
                    <option value="AgencyOS Reasoning">AgencyOS Reasoning (Deep Research &amp; Reports)</option>
                    <option value="AgencyOS Fast">AgencyOS Fast (Social Captions &amp; Short Copy)</option>
                  </select>
                </div>

                <div className="max-w-md">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#111827] mb-1.5">
                    <label htmlFor="md-temp">Editorial Creativity Balance</label>
                    <span className="font-mono tabular-nums text-[#635BFF]">{settings.creativity}%</span>
                  </div>
                  <input
                    id="md-temp"
                    type="range"
                    min={10}
                    max={100}
                    value={settings.creativity}
                    onChange={(e) => updateSettings({ creativity: Number(e.target.value) })}
                    className="w-full accent-[#635BFF]"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] mt-1">
                    <span>Strict / Factual</span>
                    <span>Creative / Campaign</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#111827]">
                      Require Knowledge Base Grounding
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Always prioritize uploaded client PDFs and brand voice docs during generation.
                    </p>
                  </div>
                  {renderToggle(
                    settings.autoCitation,
                    () => updateSettings({ autoCitation: !settings.autoCitation }),
                    'Require Knowledge Base Grounding'
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveToast('AI model preferences')}
                  className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Notification Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Decide when your team receives workflow and client approval alerts.
                </p>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {[
                  {
                    key: 'approvalAlerts' as const,
                    title: 'Content Approval Requests',
                    desc: 'Alert reviewers immediately when new assets enter the Approvals queue.',
                  },
                  {
                    key: 'emailAlerts' as const,
                    title: 'Email Workflow Summaries',
                    desc: 'Receive a concise email recap when scheduled SEO or competitor workflows finish.',
                  },
                  {
                    key: 'weeklyDigest' as const,
                    title: 'Monday Morning Agency Digest',
                    desc: 'Weekly summary of tasks completed, hours saved, and client deliverables.',
                  },
                  {
                    key: 'slackAlerts' as const,
                    title: 'Slack Channel Notifications',
                    desc: 'Post approval sign-offs and failed run warnings to connected Slack channels.',
                  },
                ].map((item) => (
                  <div key={item.key} className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#111827]">{item.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.desc}</p>
                    </div>
                    {renderToggle(
                      settings[item.key],
                      () => {
                        updateSettings({ [item.key]: !settings[item.key] });
                        addToast({ title: 'Notification setting updated', variant: 'info' });
                      },
                      item.title
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'security' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Security &amp; Data Controls</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Protect client data and manage local prototype state.
                </p>
              </div>

              <div className="py-2 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    Two-Factor Authentication (2FA)
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Require authenticator verification for agency admins accessing client documents.
                  </p>
                </div>
                {renderToggle(
                  settings.twoFactorEnabled,
                  () => {
                    updateSettings({ twoFactorEnabled: !settings.twoFactorEnabled });
                    addToast({
                      title: settings.twoFactorEnabled ? '2FA disabled' : '2FA enabled',
                      variant: 'info',
                    });
                  },
                  'Two-Factor Authentication'
                )}
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#111827]">Reset Prototype Data</p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Restore initial mock clients, agents, documents, workflows, and approvals in localStorage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    addToast({
                      title: 'Demo workspace reset',
                      description: 'All default mock records have been restored.',
                      variant: 'info',
                    });
                  }}
                  className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Demo Data</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
