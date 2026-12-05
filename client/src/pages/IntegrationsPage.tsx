import { useState } from 'react';
import {
  HardDrive,
  Mail,
  Globe,
  Table2,
  MessageSquare,
  MessageCircle,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { IntegrationItem } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchInput } from '../components/ui/SearchInput';

export function IntegrationsPage() {
  const { integrations, toggleIntegration } = useApp();
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'connected' | 'available'>('all');

  const connectedCount = integrations.filter((i) => i.connected).length;

  const filtered = integrations.filter((item) => {
    if (filter === 'connected' && !item.connected) return false;
    if (filter === 'available' && item.connected) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !item.name.toLowerCase().includes(q) &&
      !item.description.toLowerCase().includes(q) &&
      !item.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const renderIcon = (key: IntegrationItem['iconKey']) => {
    switch (key) {
      case 'drive':
        return <HardDrive className="h-5 w-5 text-[#2563EB]" />;
      case 'gmail':
        return <Mail className="h-5 w-5 text-[#DC2626]" />;
      case 'wordpress':
        return <Globe className="h-5 w-5 text-[#0F766E]" />;
      case 'sheets':
        return <Table2 className="h-5 w-5 text-[#15803D]" />;
      case 'slack':
        return <MessageSquare className="h-5 w-5 text-[#7C3AED]" />;
      case 'whatsapp':
        return <MessageCircle className="h-5 w-5 text-[#16A34A]" />;
      case 'analytics':
        return <BarChart3 className="h-5 w-5 text-[#EA580C]" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Integrations</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Connect the tools your agency already uses.
          </p>
        </div>
        <p className="text-xs font-medium text-[#64748B] tabular-nums">
          <strong className="text-[#111827] font-mono">{connectedCount}</strong> of{' '}
          <strong className="text-[#111827] font-mono">{integrations.length}</strong> connected
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search integrations..."
          className="w-full sm:max-w-xs"
        />

        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
          {(['all', 'connected', 'available'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-xl border border-[#E5E7EB] hover:border-[#CBD5E1] transition-colors p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                    {renderIcon(item.iconKey)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-[#111827] truncate">
                      {item.name}
                    </h2>
                    <p className="text-xs text-[#64748B] truncate">{item.category}</p>
                  </div>
                </div>
                <StatusBadge status={item.connected ? 'connected' : 'disconnected'} />
              </div>

              <p className="text-sm text-[#475569] mt-3.5 leading-relaxed">{item.description}</p>

              {item.connected && item.accountLabel && (
                <p className="text-xs text-[#64748B] mt-3 truncate">
                  {item.accountLabel} · {item.lastSynced}
                </p>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-[#F1F5F9]">
              <button
                type="button"
                onClick={() => {
                  toggleIntegration(item.id);
                  addToast({
                    title: item.connected
                      ? `Disconnected ${item.name}`
                      : `Connected ${item.name}`,
                    description: item.connected
                      ? 'Integration paused for this workspace.'
                      : 'Simulated workspace sync is now active.',
                    variant: item.connected ? 'info' : 'success',
                  });
                }}
                className={`w-full h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  item.connected
                    ? 'border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#111827]'
                    : 'bg-[#635BFF] hover:bg-[#5248E5] text-white'
                }`}
              >
                {item.connected ? 'Disconnect' : `Connect ${item.name}`}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
