import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Building2,
  BarChart3,
  UserPlus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ComplaintTable } from '../../components/ComplaintTable.jsx';
import { ComplaintModal } from '../../components/ComplaintModal.jsx';
import { DepartmentBarChart, StatusPieChart } from '../../components/Charts.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { GOV_ROLE_OPTIONS, ROLES } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../api/client.js';

export function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [govForm, setGovForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    role: ROLES.MUNICIPAL_OFFICER,
    employeeId: '',
    designation: '',
    password: '',
  });
  const [formErr, setFormErr] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [anaRes, usrRes, cmpRes, asgRes] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest('/admin/users'),
        apiRequest('/complaints'),
        apiRequest('/admin/assignees'),
      ]);
      setAnalytics(anaRes);
      setUsers(usrRes.users || []);
      setComplaints(cmpRes.complaints || []);
      setAssignees(asgRes.assignees || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  async function handleApproval(userId, decision) {
    try {
      await apiRequest(`/admin/users/${userId}/approval`, {
        method: 'PATCH',
        body: { decision },
      });
      notify(`Government account ${decision.toLowerCase()}.`);
      loadData();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleToggleActive(u) {
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: { isActive: !u.isActive },
      });
      notify(`Account ${!u.isActive ? 'activated' : 'deactivated'}.`);
      loadData();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleCreateGov(e) {
    e.preventDefault();
    setFormErr('');
    try {
      await apiRequest('/admin/users/government', {
        method: 'POST',
        body: govForm,
      });
      setCreateOpen(false);
      setGovForm({
        fullName: '',
        email: '',
        mobile: '',
        role: ROLES.MUNICIPAL_OFFICER,
        employeeId: '',
        designation: '',
        password: '',
      });
      notify('Authorized government account created successfully!');
      loadData();
    } catch (err) {
      setFormErr(err.message);
    }
  }

  const pendingUsers = users.filter((u) => u.approvalStatus === 'PENDING');
  const summary = analytics?.summary || {};

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'users', label: 'Users & Approvals', icon: Users, badge: pendingUsers.length },
    { key: 'complaints', label: 'All Complaints', icon: ClipboardList },
    { key: 'departments', label: 'Departments', icon: Building2 },
    { key: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
  ];

  return (
    <DashboardLayout
      title="Government Admin Command Center"
      subtitle="Manage authorized accounts, departments, complaints & city-wide analytics"
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      {toast && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow">
          {toast}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Users"
          value={summary.totalUsers ?? 0}
          subtitle={`${summary.citizens ?? 0} citizens • ${summary.govUsers ?? 0} gov`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Pending Gov Requests"
          value={pendingUsers.length}
          subtitle="Awaiting verification"
          icon={ShieldCheck}
          accent="amber"
        />
        <StatCard
          title="Total Complaints"
          value={summary.totalComplaints ?? 0}
          subtitle={`${summary.openComplaints ?? 0} currently open`}
          icon={ClipboardList}
          accent="navy"
        />
        <StatCard
          title="Resolution Rate"
          value={`${summary.resolutionRate ?? 0}%`}
          subtitle={`${summary.criticalOpen ?? 0} critical open`}
          icon={AlertTriangle}
          accent="emerald"
        />
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {pendingUsers.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-amber-900">
                  {pendingUsers.length} Government Account Verification Request(s) Pending
                </h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Review employee credentials before granting government dashboard access.
                </p>
              </div>
              <button
                onClick={() => setTab('users')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
              >
                Review Requests
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <h3 className="text-sm font-bold text-navy-900 mb-3">Department Workload</h3>
              <DepartmentBarChart data={analytics?.departments || []} />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <h3 className="text-sm font-bold text-navy-900 mb-3">Complaints by Status</h3>
              <StatusPieChart data={analytics?.statusBreakdown || []} />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-navy-900 mb-3">Latest City Complaints</h3>
            <ComplaintTable
              complaints={complaints.slice(0, 6)}
              showCitizen
              onSelect={setSelectedComplaint}
            />
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-navy-900">
              Authorized Accounts & Verification Queue
            </h3>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow"
            >
              <UserPlus className="w-4 h-4" /> Create Government Account
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th className="py-3 px-4 font-semibold">User</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Employee ID</th>
                    <th className="py-3 px-4 font-semibold">Approval</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-navy-900 text-xs">{u.fullName}</div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700">
                        {u.roleLabel}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        {u.employeeId || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={u.approvalStatus} />
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-semibold ${
                            u.isActive ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {u.approvalStatus === 'PENDING' ? (
                          <>
                            <button
                              onClick={() => handleApproval(u.id, 'APPROVED')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleApproval(u.id, 'REJECTED')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : (
                          u.id !== user?.id && (
                            <button
                              onClick={() => handleToggleActive(u)}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-navy-900">All City Complaints & Assignments</h3>
          <ComplaintTable
            complaints={complaints}
            showCitizen
            onSelect={setSelectedComplaint}
          />
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(analytics?.departments || []).map((d) => (
            <div
              key={d.department}
              className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-navy-900">{d.label}</h4>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  {d.resolutionRate}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-emerald-500"
                  style={{ width: `${d.resolutionRate}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="bg-slate-50 rounded-xl p-2">
                  <div className="font-bold text-navy-900">{d.open}</div>
                  <div className="text-[10px] text-slate-500">Open</div>
                </div>
                <div className="bg-red-50 rounded-xl p-2">
                  <div className="font-bold text-red-700">{d.critical}</div>
                  <div className="text-[10px] text-red-600">Critical</div>
                </div>
                <div className="bg-emerald-50 rounded-xl p-2">
                  <div className="font-bold text-emerald-700">{d.resolved}</div>
                  <div className="text-[10px] text-emerald-600">Resolved</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                Active Authorized Staff: <strong>{d.staffCount}</strong> • Avg Severity:{' '}
                <strong>{d.avgSeverity}/100</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-3">
              Department Performance Comparison
            </h3>
            <DepartmentBarChart data={analytics?.departments || []} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Status Distribution</h3>
            <StatusPieChart data={analytics?.statusBreakdown || []} />
          </div>
        </div>
      )}

      {/* Create Authorized Gov Account Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-navy-900 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Provision Government Account</h3>
              <button onClick={() => setCreateOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateGov} className="p-6 space-y-3">
              {formErr && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {formErr}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Full Name"
                  value={govForm.fullName}
                  onChange={(e) => setGovForm({ ...govForm, fullName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  required
                  placeholder="Mobile Number"
                  value={govForm.mobile}
                  onChange={(e) => setGovForm({ ...govForm, mobile: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <input
                required
                type="email"
                placeholder="Official Email (e.g. name@smartcity.gov)"
                value={govForm.email}
                onChange={(e) => setGovForm({ ...govForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={govForm.role}
                onChange={(e) => setGovForm({ ...govForm, role: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50"
              >
                {GOV_ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Employee ID"
                  value={govForm.employeeId}
                  onChange={(e) => setGovForm({ ...govForm, employeeId: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  placeholder="Designation"
                  value={govForm.designation}
                  onChange={(e) => setGovForm({ ...govForm, designation: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <input
                required
                type="password"
                placeholder="Temporary Password (min 8 chars, letters + numbers)"
                value={govForm.password}
                onChange={(e) => setGovForm({ ...govForm, password: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Create & Authorize Account
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedComplaint && (
        <ComplaintModal
          complaint={selectedComplaint}
          user={user}
          assignees={assignees}
          onClose={() => setSelectedComplaint(null)}
          onUpdated={(updated) => {
            setSelectedComplaint(updated);
            loadData();
          }}
        />
      )}
    </DashboardLayout>
  );
}
