import { CheckCircle2, Clock, HelpCircle, XCircle } from 'lucide-react';
import type { AttendanceStatus } from '../types/hr.ts';

export function AttendanceStatusBadge({
  status,
}: {
  status: AttendanceStatus | 'Unmarked';
}) {
  if (status === 'Present') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Present
      </span>
    );
  }

  if (status === 'Absent') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        Absent
      </span>
    );
  }

  if (status === 'Leave') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        Leave
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      Not Marked
    </span>
  );
}
