import { useNotifications } from '../../hooks/useNotifications';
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
  X,
  LogOut,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../utils/auth';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../utils/helpers';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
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

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const navigate = useNavigate();
  const { settings } = useApp();
  const { count: pendingCount } = useNotifications();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface border-r border-line w-64 select-none">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-line shrink-0">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="h-8 w-8 rounded-lg bg-brand flex items-center justify-center shrink-0">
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
          <span className="font-display font-bold text-[16px] tracking-tight text-ink">
            AI AgencyOS
          </span>
        </NavLink>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-canvas"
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
                    ? 'bg-brand/[0.08] text-brand'
                    : 'text-body hover:text-ink hover:bg-canvas'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0',
                        isActive ? 'text-brand' : 'text-muted'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.showPending && pendingCount > 0 && (
                    <span className="text-xs font-mono font-semibold tabular-nums text-brand">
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
      <div className="p-3.5 border-t border-line space-y-3 shrink-0 bg-canvas/60">
        <div className="px-1">
          <span className="block text-xs font-semibold text-ink truncate">
            {settings.workspaceName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-line bg-surface p-1.5">
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 min-w-0 flex-1 p-1.5 rounded-lg hover:bg-subtle transition-colors"
          >
            <Avatar name={settings.userName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink truncate">{settings.userName}</p>
              <p className="text-[11px] text-muted truncate">{settings.userRole}</p>
            </div>
          </NavLink>

          <button
            type="button"
            title="Sign out"
            aria-label="Sign out"
            onClick={async () => { await logout(); onCloseMobile(); navigate('/login'); }}
            className="h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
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
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
