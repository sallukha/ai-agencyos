import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Check, BookOpen, MessageSquare, Sparkles } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { QuickCreateModal } from './QuickCreateModal';
import { Modal } from '../ui/Modal';
import { ToastContainer } from '../ui/ToastContainer';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

export function AppLayout() {
  const { settings, updateSettings } = useApp();
  const { addToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const plans = [
    {
      name: 'Agency Starter',
      audience: 'For boutique teams',
      price: '₹9,999',
      cadence: '/month',
      limits: ['Up to 8 client workspaces', '10,000 AI credits / month', '5 custom AI agents', 'Standard email support'],
    },
    {
      name: 'Agency Scale',
      audience: 'For growing agencies',
      price: '₹24,999',
      cadence: '/month',
      limits: ['Up to 25 client workspaces', '25,000 AI credits / month', 'Unlimited AI agents & workflows', 'Client approval portals + Slack'],
    },
    {
      name: 'Agency Enterprise',
      audience: 'For multi-city operations',
      price: '₹59,999',
      cadence: '/month',
      limits: ['Unlimited client workspaces', '100,000 AI credits / month', 'Dedicated pgvector RAG cluster', 'Custom SLA & WhatsApp API'],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenUpgrade={() => setUpgradeOpen(true)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenQuickCreate={() => setQuickCreateOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenUpgrade={() => setUpgradeOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1400px] w-full mx-auto">
          <Outlet context={{ onOpenQuickCreate: () => setQuickCreateOpen(true) }} />
        </main>
      </div>

      <QuickCreateModal open={quickCreateOpen} onClose={() => setQuickCreateOpen(false)} />

      {/* Upgrade Plan Modal */}
      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Manage Workspace Plan"
        description="Transparent pricing tailored for Indian digital marketing agencies. GST invoice included."
        size="xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isCurrent = settings.planName === plan.name;
            return (
              <div
                key={plan.name}
                className={`rounded-xl border p-5 flex flex-col justify-between ${
                  isCurrent
                    ? 'border-[#635BFF] bg-[#635BFF]/[0.02]'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{plan.audience}</p>
                  <h3 className="text-base font-bold text-[#111827] mt-1">{plan.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-[#111827] tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[#64748B]">{plan.cadence}</span>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
                    {plan.limits.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[#14B8A6] shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    updateSettings({ planName: plan.name });
                    setUpgradeOpen(false);
                    addToast({
                      title: `Switched to ${plan.name}`,
                      description: 'Your workspace limits have been updated immediately.',
                      variant: 'success',
                    });
                  }}
                  className={`mt-6 w-full h-10 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#F1F5F9] text-[#64748B] cursor-default'
                      : 'bg-[#635BFF] hover:bg-[#5248E5] text-white'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Select ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Help & Onboarding Guide Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="AI AgencyOS Workspace Guide"
        description="Your AI-powered workspace for smarter marketing operations."
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#E5E7EB]">
            <div className="h-9 w-9 rounded-lg bg-[#EEF2FF] text-[#635BFF] flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#111827]">1. Ground agents in client knowledge</h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Upload service PDFs, brand books, and SEO strategies in Knowledge Base so every AI output stays accurate and on-brand.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#E5E7EB]">
            <div className="h-9 w-9 rounded-lg bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#111827]">2. Generate & route through Approvals</h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Draft articles or captions in Content Studio, edit inline, and submit directly to the Approvals queue for client sign-off.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="h-9 w-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#475569] flex items-center justify-center shrink-0">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#111827]">3. Interactive Prototype Persistence</h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                All new clients, agents, workflows, approvals, and uploaded documents are stored locally in your browser. Use &ldquo;Reset Demo Data&rdquo; from your profile menu anytime.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      <ToastContainer />
    </div>
  );
}
