import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  UserCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ComplaintTable } from '../../components/ComplaintTable.jsx';
import { ComplaintModal } from '../../components/ComplaintModal.jsx';
import { PriorityBarChart } from '../../components/Charts.jsx';
import { DEPARTMENTS } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../api/client.js';

export function OfficerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [complaints, setComplaints] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [cmpRes, asgRes, depRes] = await Promise.all([
        apiRequest('/complaints'),
        apiRequest('/admin/assignees'),
        apiRequest('/admin/departments'),
      ]);
      setComplaints(cmpRes.complaints || []);
      setAssignees(asgRes.assignees || []);
      setDeptStats(depRes.departments || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = complaints.filter((c) => {
    const okDept = !deptFilter || c.department === deptFilter;
    const q = search.toLowerCase().trim();
    const okSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.ticketCode.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q);
    return okDept && okSearch;
  });

  const unassigned = complaints.filter((c) => !c.assignedToId && c.status !== 'RESOLVED').length;
  const inProgress = complaints.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const critical = complaints.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;

  const navItems = [
    { key: 'overview', label: 'Operations Hub', icon: LayoutDashboard },
    { key: 'unassigned', label: 'Assign Tasks', icon: UserCheck, badge: unassigned },
    { key: 'all', label: 'All Complaints', icon: ClipboardList },
  ];

  return (
    <DashboardLayout
      title="Municipal Officer Operations Desk"
      subtitle="View complaints, assign field teams, update statuses & monitor resolution progress"
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Awaiting Assignment" value={unassigned} subtitle="Need dispatch" icon={UserCheck} accent="amber" />
        <StatCard title="Active Field Tasks" value={inProgress} subtitle="Assigned / In Progress" icon={Clock} accent="blue" />
        <StatCard title="Resolved" value={resolved} subtitle="Completed tickets" icon={CheckCircle2} accent="emerald" />
        <StatCard title="Critical Open" value={critical} subtitle="Urgent attention" icon={AlertTriangle} accent="red" />
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Department Resolution Progress</h3>
            <div className="space-y-3">
              {deptStats.map((d) => (
                <div key={d.department}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-navy-900">{d.label}</span>
                    <span className="text-slate-500">
                      {d.resolved}/{d.total} resolved ({d.resolutionRate}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-sky-500"
                      style={{ width: `${d.resolutionRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-2">Priority Breakdown</h3>
            <PriorityBarChart complaints={complaints} />
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ticket code, location, or problem..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      <ComplaintTable
        complaints={
          tab === 'unassigned'
            ? filtered.filter((c) => !c.assignedToId && c.status !== 'RESOLVED')
            : filtered
        }
        showCitizen
        onSelect={setSelected}
      />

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
