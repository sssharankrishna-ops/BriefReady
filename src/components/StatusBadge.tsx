import type { Priority, RequirementStatus, RiskSeverity } from '../types/brief';
import { priorityLabel } from '../engine/export';

export function StatusBadge({ status }: { status: RequirementStatus | 'To be confirmed' }) {
  const styles: Record<string, string> = {
    Confirmed: 'bg-[#E8EFED] text-[#1D544A] border-[#C8D7D3]',
    Unclear: 'bg-[#FAF0E6] text-[#874B1B] border-[#E7C2A2]',
    Missing: 'bg-[#FCECEB] text-[#8F2D2D] border-[#ECC2BF]',
    'To be confirmed': 'bg-[#FAF0E6] text-[#874B1B] border-[#E7C2A2]',
  };
  const dot: Record<string, string> = {
    Confirmed: 'bg-[#1D544A]',
    Unclear: 'bg-[#C98B68]',
    Missing: 'bg-[#B8433E]',
    'To be confirmed': 'bg-[#C98B68]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, showWord = true }: { priority: Priority; showWord?: boolean }) {
  const styles: Record<Priority, string> = {
    P1: 'bg-[#FCECEB] text-[#8F2D2D] border-[#E9BEBB]',
    P2: 'bg-[#FAF0E6] text-[#874B1B] border-[#E7C2A2]',
    P3: 'bg-[#E8EFED] text-[#19343A] border-[#C8D7D3]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap ${styles[priority]}`}
    >
      {priority}
      {showWord && <span className="font-sans font-medium">· {priorityLabel(priority)}</span>}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: RiskSeverity }) {
  const styles: Record<RiskSeverity, string> = {
    High: 'bg-[#F9EAF0] text-[#6E213C] border-[#E4BECE]',
    Medium: 'bg-[#FAF0E6] text-[#874B1B] border-[#E7C2A2]',
    Low: 'bg-[#E8EFED] text-[#19343A] border-[#C8D7D3]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}
