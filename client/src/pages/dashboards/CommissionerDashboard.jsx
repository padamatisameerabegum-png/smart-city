import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Sparkles,
  Building2,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Activity,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ComplaintTable } from '../../components/ComplaintTable.jsx';
import { ComplaintModal } from '../../components/ComplaintModal.jsx';
import { DepartmentBarChart } from '../../components/Charts.jsx';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../api/client.js';

export function CommissionerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [ovRes, cmpRes, asgRes] = await Promise.all([
        apiRequest('/commissioner/overview'),
        apiRequest('/complaints'),
        apiRequest('/admin/assignees'),
      ]);
      setOverview(ovRes);
      setComplaints(cmpRes.complaints || []);
      setAssignees(asgRes.assignees || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function decide(id, decision) {
    try {
      await apiRequest(`/commissioner/approvals/${id}`, {
        method: 'PATCH',
        body: {
          decision,
          decisionNote:
            decision === 'APPROVED'
              ? 'Approved by Municipal Commissioner for immediate execution.'
              : 'Returned for budget/scope revision.',
        },
      });
      setToast(`Proposal ${decision.toLowerCase()}.`);
      setTimeout(() => setToast(''), 3000);
      loadData();
    } catch (err) {
      setToast(err.message);
    }
  }

  const aiReport = overview?.aiReport;
  const approvals = overview?.approvals || [];
  const pendingCount = overview?.pendingApprovalsCount || 0;

  const navItems = [
    { key: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
    { key: 'approvals', label: 'Action Approvals', icon: CheckSquare, badge: pendingCount },
    { key: 'ai-report', label: 'AI Executive Report', icon: Sparkles },
    { key: 'departments', label: 'Department KPIs', icon: Building2 },
    { key: 'complaints', label: 'City-Wide Issues', icon: ClipboardList },
  ];

  return (
    <DashboardLayout
      title="Municipal Commissioner Office"
      subtitle="Executive oversight, department performance, AI strategic briefs & approvals"
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      {toast && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="City Health Index"
          value={`${aiReport?.healthIndex ?? 72}/100`}
          subtitle="AI composite score"
          icon={Activity}
          accent="blue"
        />
        <StatCard
          title="Resolution Rate"
          value={`${aiReport?.metrics?.resolutionRate ?? 0}%`}
          subtitle={`${aiReport?.metrics?.resolved ?? 0} resolved`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Pending Approvals"
          value={pendingCount}
          subtitle="Require decision"
          icon={CheckSquare}
          accent="purple"
        />
        <StatCard
          title="Critical Hazards"
          value={aiReport?.metrics?.critical ?? 0}
          subtitle="Open priority cases"
          icon={Sparkles}
          accent="red"
        />
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-indigo-900 text-white rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> Live AI Executive Brief
            </div>
            <p className="mt-2 text-sm text-slate-100 leading-relaxed">{aiReport?.summary}</p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              {aiReport?.bestPerformer && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200">
                  Top Performer: {aiReport.bestPerformer.department} ({aiReport.bestPerformer.resolutionRate}%)
                </span>
              )}
              {aiReport?.topBottleneck && (
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200">
                  Focus Area: {aiReport.topBottleneck.department} ({aiReport.topBottleneck.open} open)
                </span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Department Performance</h3>
            <DepartmentBarChart data={overview?.departments || []} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-navy-900 mb-3">High-Priority City Issues</h3>
            <ComplaintTable complaints={complaints.slice(0, 6)} showCitizen onSelect={setSelected} />
          </div>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-4">
          {approvals.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={a.priority} />
                  <StatusBadge status={a.status} />
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {a.department}
                  </span>
                  <span className="text-xs font-bold text-navy-900">{a.estimatedCost}</span>
                </div>
                <h4 className="text-sm font-bold text-navy-900">{a.title}</h4>
                <p className="text-xs text-slate-600">{a.description}</p>
                <p className="text-[11px] text-slate-400">
                  Requested by {a.requestedByName} • {new Date(a.createdAt).toLocaleString()}
                </p>
                {a.decisionNote && (
                  <p className="text-xs italic text-emerald-700">Note: {a.decisionNote}</p>
                )}
              </div>
              {a.status === 'PENDING' && (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => decide(a.id, 'APPROVED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => decide(a.id, 'REJECTED')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'ai-report' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" /> AI Strategic Governance Report
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generated {aiReport?.generatedAt ? new Date(aiReport.generatedAt).toLocaleString() : 'just now'}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-blue-700">
                {aiReport?.healthIndex ?? 0}
              </div>
              <div className="text-[10px] uppercase font-bold text-slate-500">Health Index</div>
            </div>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{aiReport?.summary}</p>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-3">
              Recommended Executive Actions
            </h4>
            <ul className="space-y-2.5">
              {(aiReport?.strategicActions || []).map((act, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-navy-900 font-medium"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(overview?.departments || []).map((d) => (
            <div
              key={d.department}
              className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-2.5"
            >
              <h4 className="text-sm font-bold text-navy-900">{d.label}</h4>
              <div className="text-2xl font-extrabold text-blue-700">{d.resolutionRate}%</div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600" style={{ width: `${d.resolutionRate}%` }} />
              </div>
              <div className="text-xs text-slate-600">
                Open: <strong>{d.open}</strong> • Critical: <strong>{d.critical}</strong> •
                Resolved: <strong>{d.resolved}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'complaints' && (
        <ComplaintTable complaints={complaints} showCitizen onSelect={setSelected} />
      )}

      {selected && (
        <ComplaintModal
          complaint={selected}
          user={user}
          assignees={assignees}
          onClose={() => setSelected(null)}
          onUpdated={(updated) => {
            setSelected(updated);
            loadData();
          }}
        />
      )}
    </DashboardLayout>
  );
}
