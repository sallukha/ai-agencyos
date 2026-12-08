import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  HelpCircle,
  Plus,
  ChevronRight,
  Building2,
  Bot,
  FileText,
  GitBranch,
  CheckSquare,
  Settings,
  CreditCard,
  RotateCcw,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../utils/helpers';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onOpenQuickCreate: () => void;
  onOpenHelp: () => void;
  onOpenUpgrade: () => void;
}

const ROUTE_META: Record<string, { title: string; parent?: string }> = {
  '/': { title: 'Overview' },
  '/agents': { title: 'AI Agents' },
  '/clients': { title: 'Clients' },
  '/knowledge-base': { title: 'Knowledge Base' },
  '/content-studio': { title: 'Content Studio' },
  '/workflows': { title: 'Workflows' },
  '/approvals': { title: 'Approvals' },
  '/analytics': { title: 'Analytics' },
  '/integrations': { title: 'Integrations' },
  '/settings': { title: 'Settings' },
};

export function Header({
  onOpenMobileMenu,
  onOpenQuickCreate,
  onOpenHelp,
  onOpenUpgrade,
}: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    clients,
    agents,
    documents,
    workflows,
    approvals,
    notifications,
    settings,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  } = useApp();
  const { addToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Dynamic breadcrumb & page title
  const clientMatch = location.pathname.match(/^\/clients\/(.+)$/);
  const activeClient = clientMatch ? clients.find((c) => c.id === clientMatch[1]) : undefined;
  const routeInfo = ROUTE_META[location.pathname] ?? { title: activeClient?.name ?? 'Workspace' };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      label: string;
      sublabel: string;
      route: string;
      type: 'client' | 'agent' | 'doc' | 'workflow' | 'approval';
    }> = [];

    clients.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)) {
        results.push({
          id: c.id,
          label: c.name,
          sublabel: `Client · ${c.industry}`,
          route: `/clients/${c.id}`,
          type: 'client',
        });
      }
    });

    agents.forEach((a) => {
      if (a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)) {
        results.push({
          id: a.id,
          label: a.name,
          sublabel: `AI Agent · ${a.category}`,
          route: '/agents',
          type: 'agent',
        });
      }
    });

    documents.forEach((d) => {
      if (d.name.toLowerCase().includes(q)) {
        results.push({
          id: d.id,
          label: d.name,
          sublabel: `Knowledge Base · ${d.type}`,
          route: '/knowledge-base',
          type: 'doc',
        });
      }
    });

    workflows.forEach((w) => {
      if (w.name.toLowerCase().includes(q)) {
        results.push({
          id: w.id,
          label: w.name,
          sublabel: `Workflow · ${w.steps.length} steps`,
          route: '/workflows',
          type: 'workflow',
        });
      }
    });

    approvals.forEach((ap) => {
      if (ap.title.toLowerCase().includes(q)) {
        results.push({
          id: ap.id,
          label: ap.title,
          sublabel: `Approval · ${ap.contentType}`,
          route: '/approvals',
          type: 'approval',
        });
      }
    });

    return results.slice(0, 8);
  }, [agents, approvals, clients, documents, searchQuery, workflows]);

  const resultIcon = (type: string) => {
    switch (type) {
      case 'client':
        return <Building2 className="h-4 w-4 text-[#635BFF]" />;
      case 'agent':
        return <Bot className="h-4 w-4 text-[#14B8A6]" />;
      case 'doc':
        return <FileText className="h-4 w-4 text-[#64748B]" />;
      case 'workflow':
        return <GitBranch className="h-4 w-4 text-[#635BFF]" />;
      default:
        return <CheckSquare className="h-4 w-4 text-[#D97706]" />;
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Breadcrumb & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#475569] hover:text-[#111827] hover:bg-[#F8FAFC] shrink-0"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-sm min-w-0">
          <Link
            to="/"
            className="text-[#64748B] hover:text-[#111827] transition-colors hidden sm:inline whitespace-nowrap shrink-0"
          >
            {settings.workspaceName}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] hidden sm:inline shrink-0" />
          {activeClient ? (
            <>
              <Link
                to="/clients"
                className="text-[#64748B] hover:text-[#111827] transition-colors whitespace-nowrap shrink-0"
              >
                Clients
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
              <span className="font-semibold text-[#111827] truncate">{activeClient.name}</span>
            </>
          ) : (
            <span className="font-semibold text-[#111827] truncate">{routeInfo.title}</span>
          )}
        </div>
      </div>

      {/* Right: Global Search + Actions + Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
          <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search clients, agents, docs..."
            aria-label="Global workspace search"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#111827] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/15 transition-all"
          />

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white rounded-xl border border-[#E5E7EB] shadow-lg overflow-hidden z-40">
              {searchResults.length === 0 ? (
                <div className="p-4 text-sm text-[#64748B] text-center">
                  No matches for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <div className="py-1.5 max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
                  {searchResults.map((res) => (
                    <button
                      key={`${res.type}-${res.id}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(res.route);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#F8FAFC] text-left transition-colors"
                    >
                      <span className="shrink-0">{resultIcon(res.type)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#111827] truncate">{res.label}</p>
                        <p className="text-xs text-[#64748B] truncate">{res.sublabel}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#111827] transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#635BFF] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-[#E5E7EB] shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#111827]">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-[#635BFF] hover:text-[#5248E5]"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                      navigate(n.route);
                    }}
                    className={cn(
                      'w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors block',
                      !n.read && 'bg-[#635BFF]/[0.03]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#111827] leading-snug">{n.title}</p>
                      <span className="text-[11px] text-[#64748B] whitespace-nowrap shrink-0">
                        {n.time}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{n.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Help */}
        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Help and documentation"
          className="h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569] hover:text-[#111827] transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Create New Primary Action */}
        <button
          type="button"
          onClick={onOpenQuickCreate}
          className="h-9 px-3.5 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Create New</span>
        </button>

        {/* User Avatar & Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-label="Open account menu"
            className="flex items-center gap-2 rounded-lg p-1 hover:bg-[#F8FAFC] transition-colors"
          >
            <Avatar name={settings.userName} size="sm" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#E5E7EB] shadow-lg py-1.5 z-40">
              <div className="px-4 py-2.5 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#111827] truncate">{settings.userName}</p>
                <p className="text-xs text-[#64748B] truncate">{settings.userEmail}</p>
                <p className="text-[11px] font-medium text-[#635BFF] truncate">{settings.userRole}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/settings');
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#111827] hover:bg-[#F8FAFC] flex items-center gap-2.5"
              >
                <User className="h-4 w-4 text-[#64748B]" />
                <span>Profile Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/settings');
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#111827] hover:bg-[#F8FAFC] flex items-center gap-2.5"
              >
                <Settings className="h-4 w-4 text-[#64748B]" />
                <span>Workspace Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenUpgrade();
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#111827] hover:bg-[#F8FAFC] flex items-center gap-2.5"
              >
                <CreditCard className="h-4 w-4 text-[#64748B]" />
                <span>Subscription & Billing</span>
              </button>
              <div className="my-1 border-t border-[#E5E7EB]" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  resetDemoData();
                  addToast({
                    title: 'Workspace reset',
                    description: 'Sample clients, agents, and activity restored to defaults.',
                    variant: 'info',
                  });
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] flex items-center gap-2.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
