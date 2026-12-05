import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, ArrowUpRight, FilePenLine } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { ApprovalItem, ApprovalStatus } from '../types';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { ApprovalDetailModal } from '../components/approvals/ApprovalDetailModal';

export function ApprovalsPage() {
  const navigate = useNavigate();
  const { approvals, clients, getClientById, updateApprovalStatus } = useApp();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<ApprovalStatus>('pending');
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState<ApprovalItem | null>(null);

  const counts = useMemo(
    () => ({
      pending: approvals.filter((a) => a.status === 'pending').length,
      approved: approvals.filter((a) => a.status === 'approved').length,
      changes_requested: approvals.filter((a) => a.status === 'changes_requested').length,
    }),
    [approvals]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvals.filter((item) => {
      if (item.status !== activeTab) return false;
      if (clientFilter !== 'all' && item.clientId !== clientFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.contentType.toLowerCase().includes(q) &&
        !item.submittedBy.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, approvals, clientFilter, search]);

  const tabs: Array<{ id: ApprovalStatus; label: string; count: number }> = [
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'changes_requested', label: 'Changes Requested', count: counts.changes_requested },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Content Approvals</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Review and manage content before it goes live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/content-studio')}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <FilePenLine className="h-4 w-4" />
          <span>New Content Draft</span>
        </button>
      </div>

      {/* Status Tabs & Filters */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start overflow-x-auto max-w-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums opacity-75">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search submissions..."
            className="w-full sm:w-64"
          />
          <select
            aria-label="Filter approvals by client"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          >
            <option value="all">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Approval Cards */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title={`No ${activeTab.replace('_', ' ')} items`}
          description="Submissions matching this status tab will appear here for review and sign-off."
          actionLabel="Create Content in Studio"
          onAction={() => navigate('/content-studio')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const client = getClientById(item.clientId);
            return (
              <article
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="group bg-white rounded-xl border border-[#E5E7EB] hover:border-[#635BFF]/40 transition-colors p-5 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-[#64748B]">
                      {client?.name ?? 'Client'} · {item.contentType}
                    </p>
                    <StatusBadge status={item.status} />
                  </div>

                  <h2 className="text-[15px] font-semibold text-[#111827] group-hover:text-[#635BFF] transition-colors mt-2 leading-snug">
                    {item.title}
                  </h2>

                  <p className="text-sm text-[#475569] mt-2 line-clamp-2 leading-relaxed">
                    {item.content.replace(/^#+\s*/gm, '')}
                  </p>

                  {item.feedback && (
                    <div className="mt-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#475569]">
                      <span className="font-semibold text-[#111827]">Latest note: </span>
                      {item.feedback}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={item.submittedByAvatar} name={item.submittedBy} size="xs" />
                    <span className="text-xs text-[#64748B] truncate">
                      {item.submittedBy} · {item.submittedDate}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#635BFF] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <span>Review</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ApprovalDetailModal
        item={selectedItem}
        clientName={selectedItem ? getClientById(selectedItem.clientId)?.name ?? 'Client' : ''}
        onClose={() => setSelectedItem(null)}
        onUpdateStatus={(id, status, feedback) => {
          updateApprovalStatus(id, status, feedback);
          addToast({
            title: status === 'approved' ? 'Content approved' : 'Changes requested',
            description:
              status === 'approved'
                ? 'Moved to Approved queue and logged in version history.'
                : 'Editorial feedback sent back to content team.',
            variant: status === 'approved' ? 'success' : 'warning',
          });
        }}
      />
    </div>
  );
}
