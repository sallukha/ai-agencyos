import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckSquare, ArrowUpRight, FilePenLine } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import type { ApprovalItem, ApprovalStatus } from '../types';
import {
  cancelApprovalApi,
  decideApprovalApi,
  fetchApproval,
  fetchApprovals,
  fetchMyAccess,
  type DecisionAction,
} from '../utils/approvalsApi';
import { SearchInput } from '../components/ui/SearchInput';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { ApprovalDetailModal } from '../components/approvals/ApprovalDetailModal';

const TABS: Array<{ id: ApprovalStatus; label: string }> = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'changes_requested', label: 'Changes Requested' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'cancelled', label: 'Cancelled' },
];

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Please try again.');

export function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get('open');
  const { clients, getClientById } = useApp();
  const { addToast } = useToast();

  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [access, setAccess] = useState<{ userId: string; role: string; roles: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ApprovalStatus>('pending');
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState<ApprovalItem | null>(null);

  const reload = async () => {
    try {
      setApprovals(await fetchApprovals());
    } catch (error) {
      addToast({ title: 'Could not refresh approvals', description: errorText(error), variant: 'error' });
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchApprovals(), fetchMyAccess()])
      .then(([items, me]) => {
        if (cancelled) return;
        setApprovals(items);
        setAccess(me);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          addToast({ title: 'Could not load approvals', description: errorText(error), variant: 'error' });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addToast]);

  const counts = useMemo(() => {
    const result: Record<ApprovalStatus, number> = {
      pending: 0,
      approved: 0,
      changes_requested: 0,
      rejected: 0,
      cancelled: 0,
    };
    approvals.forEach((approval) => {
      result[approval.status] += 1;
    });
    return result;
  }, [approvals]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return approvals.filter((item) => {
      if (item.status !== activeTab) return false;
      if (clientFilter !== 'all' && item.clientId !== clientFilter) return false;
      if (
        query &&
        !item.title.toLowerCase().includes(query) &&
        !item.contentType.toLowerCase().includes(query) &&
        !item.submittedBy.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, approvals, clientFilter, search]);

  const openItem = async (item: ApprovalItem) => {
    setSelectedItem(item);
    setLoadingDetailId(item.id);
    try {
      const full = await fetchApproval(item.id);
      setSelectedItem((current) => (current && current.id === full.id ? full : current));
    } catch (error) {
      addToast({ title: 'Could not load approval history', description: errorText(error), variant: 'error' });
    } finally {
      setLoadingDetailId((current) => (current === item.id ? null : current));
    }
  };

  // Notification se aaya link: sahi tab aur uska dialog khol do
  useEffect(() => {
    if (!openId || loading) return;
    const item = approvals.find((approval) => approval.id === openId);
    setSearchParams({}, { replace: true });
    if (item) {
      setActiveTab(item.status);
      void openItem(item);
    } else {
      addToast({ title: 'Approval not found', description: 'It may have been removed.', variant: 'warning' });
    }
  }, [openId, loading, approvals]);

  const roles = access?.roles ?? [];
  const isOwner = roles.includes('OWNER');
  const isOwnSubmission = Boolean(selectedItem && access && selectedItem.submittedByUserId === access.userId);
  const isPending = selectedItem?.status === 'pending';
  const roleCanReview = roles.some((r) => r === 'OWNER' || r === 'ADMIN' || r === 'APPROVER');
  const canReview = Boolean(isPending && roleCanReview && (!isOwnSubmission || isOwner));
  const canCancel = Boolean(isPending && access && (isOwnSubmission || isOwner || roles.includes('ADMIN')));
  const reviewHint = !roleCanReview
    ? 'Only owners, admins and approvers can review submissions.'
    : isOwnSubmission
      ? 'You cannot review your own submission. Another reviewer needs to approve it.'
      : '';

  const handleDecide = async (action: DecisionAction, note: string) => {
    if (!selectedItem) return;
    try {
      const updated = await decideApprovalApi(selectedItem.id, action, note);
      setApprovals((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedItem(null);
      addToast({
        title:
          action === 'APPROVE' ? 'Content approved' : action === 'REJECT' ? 'Content rejected' : 'Changes requested',
        description:
          action === 'APPROVE'
            ? 'Moved to the Approved tab and recorded in the history.'
            : action === 'REJECT'
              ? 'The draft was rejected and the team was notified in the history.'
              : 'Your note was sent back. The author can edit and send it again.',
        variant: action === 'APPROVE' ? 'success' : 'warning',
      });
    } catch (error) {
      await reload();
      throw error;
    }
  };

  const handleCancel = async (note: string) => {
    if (!selectedItem) return;
    try {
      const updated = await cancelApprovalApi(selectedItem.id, note);
      setApprovals((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedItem(null);
      addToast({
        title: 'Submission cancelled',
        description: 'The draft is back in Content Studio and can be edited.',
        variant: 'info',
      });
    } catch (error) {
      await reload();
      throw error;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Content Approvals</h1>
          <p className="text-sm text-[#64748B] mt-1">Review and manage content before it goes live.</p>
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

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start overflow-x-auto max-w-full">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id ? 'bg-white text-[#111827] shadow-xs' : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums opacity-75">{counts[tab.id]}</span>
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
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#64748B]">Loading approvals...</p>
      ) : filteredItems.length === 0 ? (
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
                onClick={() => void openItem(item)}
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
                    <span>{item.status === 'pending' ? 'Review' : 'View'}</span>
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
        canReview={canReview}
        canCancel={canCancel}
        reviewHint={reviewHint}
        loadingDetail={loadingDetailId === selectedItem?.id}
        onClose={() => setSelectedItem(null)}
        onDecide={handleDecide}
        onCancel={handleCancel}
      />
    </div>
  );
}
