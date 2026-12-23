import { Eye, MapPin, Image as ImageIcon } from 'lucide-react';
import { PriorityBadge, StatusBadge } from './StatusBadge.jsx';

export function ComplaintTable({ complaints = [], onSelect, showCitizen = false, showDepartment = true }) {
  if (complaints.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        No complaints found matching the current filters.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4 font-semibold">Ticket</th>
              <th className="py-3 px-4 font-semibold">Problem</th>
              {showDepartment && <th className="py-3 px-4 font-semibold">Department</th>}
              {showCitizen && <th className="py-3 px-4 font-semibold">Citizen</th>}
              <th className="py-3 px-4 font-semibold">Priority</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {complaints.map((c) => (
              <tr
                key={c.id}
                className="hover:bg-blue-50/40 transition cursor-pointer"
                onClick={() => onSelect?.(c)}
              >
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="font-mono text-xs font-bold text-blue-700">{c.ticketCode}</div>
                  <div className="text-[10px] text-slate-400">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </div>
                </td>
                <td className="py-3.5 px-4 max-w-xs">
                  <div className="font-semibold text-navy-900 truncate flex items-center gap-1.5">
                    {c.title}
                    {c.imageUrl && <ImageIcon className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {c.location}
                  </div>
                </td>
                {showDepartment && (
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-xs font-semibold text-navy-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                      {c.department}
                    </span>
                  </td>
                )}
                {showCitizen && (
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="text-xs font-semibold text-slate-800">{c.citizenName}</div>
                    <div className="text-[11px] text-slate-400">{c.ward}</div>
                  </td>
                )}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <PriorityBadge priority={c.priority} />
                  <div className="text-[10px] text-slate-400 mt-1">
                    Score {c.severityScore}/100
                  </div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <StatusBadge status={c.status} />
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect?.(c);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
