import { STATUS_LABELS } from '../constants/roles.js';

export function StatusBadge({ status }) {
  const styles = {
    SUBMITTED: 'bg-slate-100 text-slate-700 border-slate-200',
    AI_CLASSIFIED: 'bg-sky-100 text-sky-800 border-sky-200',
    ASSIGNED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    IN_PROGRESS: 'bg-amber-100 text-amber-800 border-amber-200',
    AWAITING_APPROVAL: 'bg-purple-100 text-purple-800 border-purple-200',
    RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    REJECTED: 'bg-red-100 text-red-800 border-red-200',
    APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {STATUS_LABELS[status] || status?.replace(/_/g, ' ') || 'Unknown'}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const styles = {
    CRITICAL: 'bg-red-600 text-white border-red-700',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
    MEDIUM: 'bg-blue-100 text-blue-800 border-blue-200',
    LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border whitespace-nowrap ${
        styles[priority] || styles.MEDIUM
      }`}
    >
      {priority || 'MEDIUM'}
    </span>
  );
}
