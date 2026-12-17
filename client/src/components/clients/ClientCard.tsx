import { Link } from 'react-router-dom';
import { Globe, ArrowUpRight, FolderKanban } from 'lucide-react';
import { Client } from '../../types';
import { Avatar } from '../ui/Avatar';
import { StatusBadge } from '../ui/StatusBadge';

interface ClientCardProps {
  client: Client;
}

export function ClientCard({ client }: ClientCardProps) {
  const cleanHost = client.website.replace(/^https?:\/\//, '');

  return (
    <Link
      to={`/clients/${client.id}`}
      className="group bg-surface rounded-xl border border-line hover:border-brand/40 transition-colors p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={client.name} accentColor={client.accentColor} size="md" />
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold text-ink group-hover:text-brand transition-colors truncate">
                {client.name}
              </h3>
              <p className="text-xs text-muted truncate mt-0.5">
                {client.industry} · {client.location}
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-faint group-hover:text-brand transition-colors shrink-0 mt-1" />
        </div>

        <p className="text-sm text-body mt-3.5 line-clamp-2 leading-relaxed">
          {client.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted truncate">
          <Globe className="h-3.5 w-3.5 shrink-0 text-faint" />
          <span className="truncate">{cleanHost}</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-line-soft flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <FolderKanban className="h-3.5 w-3.5 text-faint" />
            <strong className="font-semibold text-ink">{client.activeProjects}</strong> projects
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{client.lastActivity}</span>
        </div>
        <StatusBadge status={client.status} />
      </div>
    </Link>
  );
}
