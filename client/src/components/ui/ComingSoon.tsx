import type { ReactNode } from 'react';

interface ComingSoonProps {
  icon: ReactNode;
  title: string;
  description: string;
  points?: string[];
}

export function ComingSoon({ icon, title, description, points }: ComingSoonProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-sm text-muted mt-1">{description}</p>
      </div>

      <div className="bg-surface rounded-xl border border-line p-8 sm:p-12 flex flex-col items-center text-center">
        <div className="h-12 w-12 rounded-xl bg-brand/[0.08] text-brand flex items-center justify-center">
          {icon}
        </div>
        <span className="mt-4 inline-flex items-center rounded-full bg-subtle px-3 py-1 text-xs font-medium text-body">
          Coming soon
        </span>
        <h2 className="mt-3 text-lg font-semibold text-ink">{title} is on the roadmap</h2>
        <p className="mt-1 max-w-md text-sm text-muted">
          We are building this with real data. It will show up here once it is ready.
        </p>
        {points && points.length > 0 && (
          <ul className="mt-5 space-y-1.5 text-sm text-body text-left">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand shrink-0" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
