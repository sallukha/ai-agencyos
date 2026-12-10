import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { BookOpen, MessageSquare, Sparkles } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { QuickCreateModal } from './QuickCreateModal';
import { Modal } from '../ui/Modal';
import { ToastContainer } from '../ui/ToastContainer';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenQuickCreate={() => setQuickCreateOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1400px] w-full mx-auto">
          <Outlet context={{ onOpenQuickCreate: () => setQuickCreateOpen(true) }} />
        </main>
      </div>

      <QuickCreateModal open={quickCreateOpen} onClose={() => setQuickCreateOpen(false)} />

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
              <h4 className="text-sm font-semibold text-[#111827]">1. Ground AI in client knowledge</h4>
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
              <h4 className="text-sm font-semibold text-[#111827]">2. Generate and send for approval</h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Draft articles or captions in Content Studio, edit inline, and send them to the Approvals queue for team review.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="h-9 w-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#475569] flex items-center justify-center shrink-0">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#111827]">3. Let AI agents write the first draft</h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Run an agent from the AI Agents page for any client. The finished draft opens in Content Studio, ready to edit.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      <ToastContainer />
    </div>
  );
}
