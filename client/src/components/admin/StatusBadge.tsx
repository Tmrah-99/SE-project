import React from 'react';
import { CheckCircle2, Activity, Wrench, PowerOff } from 'lucide-react';

const STYLES: Record<string, { cls: string; label: string; Icon: React.FC<{ className?: string }> }> = {
  AVAILABLE: { cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', label: 'Available', Icon: CheckCircle2 },
  BUSY: { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30', label: 'Busy', Icon: Activity },
  MAINTENANCE: { cls: 'bg-slate-500/10 text-slate-300 border-slate-500/30', label: 'Maintenance', Icon: Wrench },
  OFFLINE: { cls: 'bg-rose-500/10 text-rose-400 border-rose-500/30', label: 'Offline', Icon: PowerOff },
};

/** Station status pill — always icon + label, never colour alone. */
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = STYLES[status] || STYLES.OFFLINE;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold uppercase ${s.cls}`}>
      <s.Icon className="w-3 h-3" />
      {s.label}
    </span>
  );
};
