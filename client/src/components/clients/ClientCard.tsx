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
      className="group bg-white rounded-xl border border-[#E5E7EB] hover:border-[#635BFF]/40 transition-colors p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={client.name} accentColor={client.accentColor} size="md" />
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold text-[#111827] group-hover:text-[#635BFF] transition-colors truncate">
                {client.name}
              </h3>
              <p className="text-xs text-[#64748B] truncate mt-0.5">
                {client.industry} · {client.location}
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-[#94A3B8] group-hover:text-[#635BFF] transition-colors shrink-0 mt-1" />
        </div>

        <p className="text-sm text-[#475569] mt-3.5 line-clamp-2 leading-relaxed">
          {client.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-[#64748B] truncate">
          <Globe className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
          <span className="truncate">{cleanHost}</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <FolderKanban className="h-3.5 w-3.5 text-[#94A3B8]" />
            <strong className="font-semibold text-[#111827]">{client.activeProjects}</strong> projects
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{client.lastActivity}</span>
        </div>
        <StatusBadge status={client.status} />
      </div>
    </Link>
  );
}
