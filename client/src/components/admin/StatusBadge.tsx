import React from 'react';
import { CheckCircle2, Activity, Wrench, PowerOff } from 'lucide-react';

const STYLES: Record<string, { cls: string; label: string; Icon: React.FC<{ className?: string }> }> = {
  AVAILABLE: { cls: 'bg-voltix-primarySoft text-voltix-primary border-[#BFE2D1]', label: 'Available', Icon: CheckCircle2 },
  BUSY: { cls: 'bg-[#FEF3C7] text-voltix-warning border-[#FDE68A]', label: 'Busy', Icon: Activity },
  MAINTENANCE: { cls: 'bg-voltix-surface text-voltix-muted border-voltix-borderHighlight', label: 'Maintenance', Icon: Wrench },
  OFFLINE: { cls: 'bg-[#FEE2E2] text-voltix-danger border-[#FECACA]', label: 'Offline', Icon: PowerOff },
};

/** Station status pill — always icon + label, never colour alone. */
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = STYLES[status] || STYLES.OFFLINE;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${s.cls}`}>
      <s.Icon className="w-3 h-3" />
      {s.label}
    </span>
  );
};
