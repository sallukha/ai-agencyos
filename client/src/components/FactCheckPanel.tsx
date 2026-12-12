import { HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface FactCheckView {
  status: 'CLEAN' | 'NEEDS_REVIEW';
  issues: Array<{ claim: string; problem: string; severity: 'HIGH' | 'MEDIUM' | 'LOW' }>;
  checkedAt: string;
}

const SEVERITY = {
  HIGH: { label: 'High', cls: 'bg-[#FEE2E2] text-[#B91C1C]' },
  MEDIUM: { label: 'Medium', cls: 'bg-[#FEF3C7] text-[#B45309]' },
  LOW: { label: 'Low', cls: 'bg-[#E2E8F0] text-[#475569]' },
} as const;

export default function FactCheckPanel({ factCheck }: { factCheck?: FactCheckView | null }) {
  if (!factCheck) {
    return (
      <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-start gap-2.5">
        <HelpCircle className="h-4 w-4 text-[#64748B] mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-semibold text-[#111827]">Fact-check: not checked</p>
          <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">
            The automatic check did not run for this draft. Please review prices, offers and claims by hand.
          </p>
        </div>
      </div>
    );
  }

  if (factCheck.status === 'CLEAN') {
    return (
      <div className="p-4 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[#15803D] mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-semibold text-[#15803D]">Fact-check passed</p>
          <p className="text-[11px] text-[#166534] leading-snug mt-0.5">
            Every specific claim matched the client documents. Checked on the AI-written version. Later edits are not re-checked.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A]">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-[#B45309] mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-semibold text-[#B45309]">
            Needs review ({factCheck.issues.length})
          </p>
          <p className="text-[11px] text-[#92400E] leading-snug mt-0.5">
            These claims were not found in the client documents, or a document says something different. Confirm
            them with the client before publishing. Checked on the AI-written version.
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-2.5">
        {factCheck.issues.map((issue, i) => {
          const sev = SEVERITY[issue.severity] ?? SEVERITY.LOW;
          return (
            <li key={`${i}-${issue.claim.slice(0, 20)}`} className="bg-white rounded-lg border border-[#FDE68A] p-2.5">
              <div className="flex items-start gap-2">
                <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold ${sev.cls}`}>
                  {sev.label}
                </span>
                <p className="text-xs font-medium text-[#111827] leading-snug">{issue.claim}</p>
              </div>
              <p className="text-[11px] text-[#64748B] leading-snug mt-1">{issue.problem}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
