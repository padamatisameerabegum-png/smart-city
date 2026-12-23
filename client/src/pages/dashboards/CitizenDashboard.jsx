import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  Sparkles,
  Bell,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ComplaintTable } from '../../components/ComplaintTable.jsx';
import { ComplaintModal } from '../../components/ComplaintModal.jsx';
import { ReportComplaintModal } from '../../components/ReportComplaintModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../api/client.js';

export function CitizenDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [complaints, setComplaints] = useState([]);
  const [insights, setInsights] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [cmpRes, aiRes, ntfRes] = await Promise.all([
        apiRequest('/complaints'),
        apiRequest('/ai/insights'),
        apiRequest('/notifications'),
      ]);
      setComplaints(cmpRes.complaints || []);
      setInsights(aiRes.recommendations || []);
      setNotifications(ntfRes.notifications || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const total = complaints.length;
  const active = complaints.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED').length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const critical = complaints.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;

  const navItems = [
    { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'complaints', label: 'My Complaints', icon: ClipboardList, badge: active },
    { key: 'ai', label: 'AI Recommendations', icon: Sparkles },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.read).length,
    },
  ];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName}`}
      subtitle={`Citizen Service Portal • ${user?.city || 'Smart City'}`}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      {/* Top Action Banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-blue-700 text-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Spot a city issue? Report it in seconds.</h2>
          <p className="text-xs text-sky-200 mt-1">
            Upload a photo and location — our AI agent immediately classifies, prioritizes, and routes it to the right department.
          </p>
        </div>
        <button
          onClick={() => setReportOpen(true)}
          className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-navy-900 hover:bg-sky-50 text-sm font-bold shadow transition"
        >
          <FilePlus2 className="w-4 h-4 text-blue-600" /> Report City Problem
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="My Reports" value={total} subtitle="All submitted tickets" icon={ClipboardList} accent="blue" />
        <StatCard title="In Progress" value={active} subtitle="Being tracked" icon={Clock} accent="amber" />
        <StatCard title="Resolved" value={resolved} subtitle="Completed fixes" icon={CheckCircle2} accent="emerald" />
        <StatCard title="Critical Open" value={critical} subtitle="Priority escalations" icon={AlertTriangle} accent="red" />
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-navy-900">Recent Complaint Tracking</h3>
                <button
                  onClick={() => setTab('complaints')}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View all
                </button>
              </div>
              <ComplaintTable complaints={complaints.slice(0, 5)} onSelect={setSelected} />
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600" /> AI Insights & Advisories
              </h3>
              <div className="space-y-3">
                {insights.map((ins, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card"
                  >
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ins.level === 'CRITICAL'
                          ? 'bg-red-100 text-red-700'
                          : ins.level === 'HIGH'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {ins.level}
                    </span>
                    <h4 className="text-xs font-bold text-navy-900 mt-2">{ins.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{ins.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-navy-900">All My Submitted Complaints</h3>
          <ComplaintTable complaints={complaints} onSelect={setSelected} />
        </div>
      )}

      {tab === 'ai' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelected(c)}
              className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 shadow-card p-5 cursor-pointer transition space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-700">{c.ticketCode}</span>
                <span className="text-xs font-semibold text-slate-500">{c.department}</span>
              </div>
              <h4 className="text-sm font-bold text-navy-900">{c.title}</h4>
              <p className="text-xs text-slate-600">{c.aiAnalysis?.summary}</p>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] font-bold text-blue-700 mb-1">Recommended Action:</p>
                <p className="text-xs text-slate-700">{c.aiAnalysis?.recommendations?.[0]}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`p-4 ${n.read ? '' : 'bg-blue-50/50'}`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-navy-900">{n.title}</p>
                  <span className="text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      <ReportComplaintModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onCreated={() => loadData()}
      />

      {selected && (
        <ComplaintModal
          complaint={selected}
          user={user}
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
