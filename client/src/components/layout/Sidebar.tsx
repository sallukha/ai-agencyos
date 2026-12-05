import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  Building2,
  BookOpen,
  FilePenLine,
  GitBranch,
  CheckSquare,
  BarChart3,
  Plug,
  Settings,
  ArrowUpRight,
  X,
  LogOut,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../utils/auth';
import { useApp } from '../../context/AppContext';
import { AVATARS } from '../../data/mockData';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../utils/helpers';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenUpgrade: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/agents', label: 'AI Agents', icon: Bot },
  { to: '/clients', label: 'Clients', icon: Building2 },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/content-studio', label: 'Content Studio', icon: FilePenLine },
  { to: '/workflows', label: 'Workflows', icon: GitBranch },
  { to: '/approvals', label: 'Approvals', icon: CheckSquare, showPending: true },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/integrations', label: 'Integrations', icon: Plug },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ mobileOpen, onCloseMobile, onOpenUpgrade }: SidebarProps) {
  const navigate = useNavigate();
  const { settings, approvals } = useApp();
  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E7EB] w-64 select-none">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E7EB] shrink-0">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="h-8 w-8 rounded-lg bg-[#635BFF] flex items-center justify-center shrink-0">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M12 12L20 7.5M12 12V21M12 12L4 7.5"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display font-bold text-[16px] tracking-tight text-[#111827]">
            AI AgencyOS
          </span>
        </NavLink>
        <button
          type="button"
          onClick={async () => { await logout(); onCloseMobile(); navigate('/login'); }}
          className="w-full flex items-center gap-2.5 p-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#B91C1C] hover:bg-white transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-[#635BFF]/[0.08] text-[#635BFF]'
                    : 'text-[#475569] hover:text-[#111827] hover:bg-[#F8FAFC]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0',
                        isActive ? 'text-[#635BFF]' : 'text-[#64748B]'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.showPending && pendingCount > 0 && (
                    <span className="text-xs font-mono font-semibold tabular-nums text-[#635BFF]">
                      {pendingCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Workspace & Profile */}
      <div className="p-3.5 border-t border-[#E5E7EB] space-y-3 shrink-0 bg-[#F8FAFC]/60">
        <div className="px-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#111827] truncate">
              {settings.workspaceName}
            </span>
            <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap shrink-0">
              {settings.planName}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
            <div className="h-full w-[72%] rounded-full bg-[#635BFF]" />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
            <span>18,420 / 25,000 credits</span>
            <span>74%</span>
          </div>
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="mt-3 w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#635BFF]/40 hover:text-[#635BFF] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>Upgrade Plan</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <NavLink
          to="/settings"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white transition-colors"
        >
          <Avatar src={AVATARS.haris} name={settings.userName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#111827] truncate">{settings.userName}</p>
            <p className="text-[11px] text-[#64748B] truncate">{settings.userRole}</p>
          </div>
        </NavLink>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
