import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, LayoutGrid, List, Building2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Client, ClientIndustry, ClientStatus } from '../types';
import { SearchInput } from '../components/ui/SearchInput';
import { EmptyState } from '../components/ui/EmptyState';
import { DataTable, Column } from '../components/ui/DataTable';
import { Avatar } from '../components/ui/Avatar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ClientCard } from '../components/clients/ClientCard';
import { AddClientModal } from '../components/clients/AddClientModal';

const INDUSTRIES: Array<'All' | ClientIndustry> = [
  'All',
  'Healthcare',
  'Real Estate',
  'Fitness',
  'E-commerce',
  'Education',
  'Food',
  'SaaS',
  'Finance',
];

export function ClientsPage() {
  const navigate = useNavigate();
  const { clients } = useApp();

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<'All' | ClientIndustry>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [addOpen, setAddOpen] = useState(false);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (industryFilter !== 'All' && c.industry !== industryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.industry.toLowerCase().includes(q) &&
        !c.location.toLowerCase().includes(q) &&
        !c.website.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [clients, industryFilter, search, statusFilter]);

  const columns: Column<Client>[] = [
    {
      key: 'client',
      header: 'Client',
      render: (client) => (
        <div className="flex items-center gap-3">
          <Avatar name={client.name} accentColor={client.accentColor} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-[#111827] truncate">{client.name}</p>
            <p className="text-xs text-[#64748B] truncate">
              {client.website.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'industry',
      header: 'Industry',
      render: (c) => <span className="text-[#475569]">{c.industry}</span>,
    },
    {
      key: 'location',
      header: 'City',
      render: (c) => <span className="text-[#64748B]">{c.location}</span>,
    },
    {
      key: 'projects',
      header: 'Active Projects',
      align: 'right',
      render: (c) => <span className="font-mono font-medium text-[#111827]">{c.activeProjects}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: 'lastActivity',
      header: 'Last Activity',
      align: 'right',
      render: (c) => <span className="text-xs text-[#64748B]">{c.lastActivity}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Clients</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Manage all your agency clients in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Filters & View Toggle */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search clients, cities, or domains..."
            className="w-full sm:max-w-xs"
          />

          <select
            aria-label="Filter by industry"
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value as 'All' | ClientIndustry)}
            className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          >
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind === 'All' ? 'All Industries' : ind}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
            {(['all', 'active', 'onboarding', 'paused'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Grid / Table Toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#64748B] hover:text-[#111827]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#64748B] hover:text-[#111827]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Results */}
      {filteredClients.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No clients found"
          description="Adjust your filters or onboard a new client workspace."
          actionLabel="Add Client"
          onAction={() => setAddOpen(true)}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((client) => (
            <ClientCard key={client.id} client={client} />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredClients}
          rowKey={(c) => c.id}
          onRowClick={(c) => navigate(`/clients/${c.id}`)}
        />
      )}

      <AddClientModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
