import {
  Search,
  PenTool,
  Radar,
  Share2,
  BarChart2,
  Users,
  Megaphone,
  MapPin,
  MoreHorizontal,
  Play,
  Eye,
  Pause,
  Trash2,
} from 'lucide-react';
import { AIAgent } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { Dropdown } from '../ui/Dropdown';

interface AgentCardProps {
  agent: AIAgent;
  clientName?: string;
  canManage?: boolean;
  canRun?: boolean;
  onViewDetails: (agent: AIAgent) => void;
  onRunAgent: (agent: AIAgent) => void;
  onToggleStatus: (agent: AIAgent) => void;
  onDelete: (agent: AIAgent) => void;
}

export function getAgentIcon(iconKey: AIAgent['iconKey']) {
  switch (iconKey) {
    case 'search':
      return <Search className="h-4 w-4" />;
    case 'pen':
      return <PenTool className="h-4 w-4" />;
    case 'radar':
      return <Radar className="h-4 w-4" />;
    case 'share':
      return <Share2 className="h-4 w-4" />;
    case 'chart':
      return <BarChart2 className="h-4 w-4" />;
    case 'users':
      return <Users className="h-4 w-4" />;
    case 'megaphone':
      return <Megaphone className="h-4 w-4" />;
    case 'map':
      return <MapPin className="h-4 w-4" />;
  }
}

export function AgentCard({
  agent,
  clientName,
  canManage = true,
  canRun = true,
  onViewDetails,
  onRunAgent,
  onToggleStatus,
  onDelete,
}: AgentCardProps) {
  const paused = agent.status === 'paused';
  const runDisabled = !canRun || paused;
  const runHint = !canRun
    ? 'Only owners, admins and editors can run agents'
    : paused
    ? 'This agent is paused'
    : undefined;

  return (
    <div className="bg-surface rounded-xl border border-line hover:border-line transition-colors p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-lg bg-brand/[0.08] text-brand flex items-center justify-center shrink-0">
              {getAgentIcon(agent.iconKey)}
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold text-ink truncate">{agent.name}</h3>
              <p className="text-xs text-muted truncate mt-0.5">
                {agent.category} · {agent.model}
              </p>
            </div>
          </div>

          <Dropdown
            trigger={
              <button
                type="button"
                aria-label={`More options for ${agent.name}`}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-canvas transition-colors"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            }
            options={[
              {
                label: 'View Details',
                icon: <Eye className="h-4 w-4" />,
                onClick: () => onViewDetails(agent),
              },
              ...(canManage
                ? [
                    {
                      label: paused ? 'Activate Agent' : 'Pause Agent',
                      icon: paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />,
                      onClick: () => onToggleStatus(agent),
                    },
                    {
                      label: 'Archive Agent',
                      icon: <Trash2 className="h-4 w-4" />,
                      onClick: () => onDelete(agent),
                      danger: true,
                      dividerBefore: true,
                    },
                  ]
                : []),
            ]}
          />
        </div>

        <p className="text-sm text-body mt-3.5 leading-relaxed line-clamp-2">
          {agent.description}
        </p>

        <div className="mt-4 pt-4 border-t border-line-soft grid grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-muted">Status</p>
            <div className="mt-1">
              <StatusBadge status={agent.status} />
            </div>
          </div>
          <div>
            <p className="text-muted">Recent Runs</p>
            <p className="mt-1 font-semibold text-ink tabular-nums font-mono">
              {agent.executions}
            </p>
          </div>
          <div>
            <p className="text-muted">Last Run</p>
            <p className="mt-1 font-medium text-ink truncate">{agent.lastExecuted}</p>
          </div>
        </div>

        {clientName && (
          <p className="mt-3 text-xs text-muted truncate">
            Scope: <span className="text-ink font-medium">{clientName}</span>
          </p>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-line flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onViewDetails(agent)}
          className="flex-1 h-9 px-3 rounded-lg border border-line bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors whitespace-nowrap"
        >
          View Details
        </button>
        <button
          type="button"
          onClick={() => onRunAgent(agent)}
          disabled={runDisabled}
          title={runHint}
          className="flex-1 h-9 px-3 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Run Agent</span>
        </button>
      </div>
    </div>
  );
}
