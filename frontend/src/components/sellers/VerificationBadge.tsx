import { CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';

interface VerificationBadgeProps {
  level: 0 | 1 | 2 | 3;
  compact?: boolean;
}

export function VerificationBadge({ level, compact = false }: VerificationBadgeProps) {
  if (level >= 3) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
        style={{ backgroundColor: 'var(--badge-l3-bg)', color: 'var(--badge-l3-text)' }}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>{compact ? 'Level 3 Video' : 'Video Verified Factory'}</span>
      </span>
    );
  }
  if (level === 2) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
        style={{ backgroundColor: 'var(--badge-l2-bg)', color: 'var(--badge-l2-text)' }}
      >
        <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
        <span>{compact ? 'Level 2 Docs' : 'Document Verified'}</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: 'var(--badge-l1-bg)', color: 'var(--badge-l1-text)' }}
    >
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? 'Level 1' : 'Registered Supplier'}</span>
    </span>
  );
}
