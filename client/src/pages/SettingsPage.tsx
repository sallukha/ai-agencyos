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
import { TeamMembers } from '../components/TeamMembers';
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
  { id: 'billing', label: 'Plans & Billing (soon)', icon: CreditCard },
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
                <Avatar name={settings.userName} size="lg" />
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
                <h2 className="text-base font-semibold text-[#111827]">Team Members</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Apni agency ki team yahan manage karo.
                </p>
              </div>
              <TeamMembers />
            </div>
          )}

          {activeSection === 'roles' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Roles &amp; Permissions</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  What each role can do in your agency. Change a member&apos;s role in Team Members.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#64748B]">
                      <th className="py-2.5 pr-4">Capability</th>
                      <th className="py-2.5 px-3 text-center">Owner</th>
                      <th className="py-2.5 px-3 text-center">Admin</th>
                      <th className="py-2.5 px-3 text-center">Editor</th>
                      <th className="py-2.5 px-3 text-center">Approver</th>
                      <th className="py-2.5 px-3 text-center">Viewer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {[
                      { cap: 'View clients, drafts, agents and approvals', r: [true, true, true, true, true] },
                      { cap: 'Run AI agents', r: [true, true, true, false, false] },
                      { cap: 'Create, edit and archive agents', r: [true, true, false, false, false] },
                      { cap: 'Send content for approval', r: [true, true, true, false, false] },
                      { cap: 'Approve or reject content', r: [true, true, false, true, false] },
                      { cap: 'Approve own submissions', r: [true, false, false, false, false] },
                    ].map((row) => (
                      <tr key={row.cap}>
                        <td className="py-3 pr-4 text-[#111827]">{row.cap}</td>
                        {row.r.map((allowed, idx) => (
                          <td key={idx} className="py-3 px-3 text-center">
                            {allowed ? (
                              <Check className="h-4 w-4 text-[#15803D] mx-auto" />
                            ) : (
                              <span className="text-[#CBD5E1]">-</span>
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
                <h2 className="text-base font-semibold text-[#111827]">Plans &amp; Billing</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Subscription plans, usage limits and invoices.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-medium text-[#475569]">
                  Coming soon
                </span>
                <p className="text-sm text-[#475569] mt-3 max-w-lg">
                  Plans and billing will be available here once pricing is final. You can already
                  see your real AI usage on the Analytics page.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'models' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">AI Model Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">How AI generates content for your agency.</p>
              </div>
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-2 text-sm text-[#475569]">
                <p>The AI model is managed by the platform, so you do not need to choose one.</p>
                <p>
                  Content is always grounded in the documents you upload for each client. Add brand
                  voice and audience details on the client page for better results.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Notification Preferences</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Alerts for approvals, finished agent runs and weekly summaries.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-medium text-[#475569]">
                  Coming soon
                </span>
                <p className="text-sm text-[#475569] mt-3 max-w-lg">
                  Email and in-app notifications are being built. For now, check the Approvals page
                  for items waiting on you.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'security' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#111827]">Security</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Protect your account and client data.</p>
              </div>
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]">
                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-medium text-[#475569]">
                  Coming soon
                </span>
                <p className="text-sm text-[#475569] mt-3 max-w-lg">
                  Two-factor authentication and session management are on the roadmap. Your
                  sessions already expire automatically and each agency only sees its own data.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
