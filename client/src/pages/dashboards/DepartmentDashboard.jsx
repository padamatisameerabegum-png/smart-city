import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrafficCone,
  Trash2,
  Droplets,
  Zap,
  Construction,
  Activity,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout.jsx';
import { StatCard } from '../../components/StatCard.jsx';
import { ComplaintTable } from '../../components/ComplaintTable.jsx';
import { ComplaintModal } from '../../components/ComplaintModal.jsx';
import { PriorityBarChart } from '../../components/Charts.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../api/client.js';

const DEPT_CONFIG = {
  TRAFFIC: {
    title: 'Traffic Department Dashboard',
    subtitle: 'Monitor traffic complaints, analyze congestion hotspots & manage signal issues',
    icon: TrafficCone,
    bannerGradient: 'from-navy-900 via-slate-800 to-amber-700',
    focusLabel: 'Congestion & Signal Operations',
    actionVerb: 'Traffic Control',
    operationalCards: [
      { label: 'Avg Corridor Congestion', value: '64%', note: 'Peak-hour AI index' },
      { label: 'Adaptive Signals Active', value: '42 / 46', note: '4 under maintenance' },
      { label: 'Ambulance Green Corridors', value: '3 Today', note: 'Zero signal delays' },
    ],
  },
  SANITATION: {
    title: 'Sanitation Department Dashboard',
    subtitle: 'Track garbage complaints, manage waste collection routes & update cleanup status',
    icon: Trash2,
    bannerGradient: 'from-navy-900 via-teal-900 to-emerald-700',
    focusLabel: 'Waste Collection & Cleanup',
    actionVerb: 'Cleanup Drive',
    operationalCards: [
      { label: 'Daily Waste Cleared', value: '18.4 Tons', note: 'GPS-verified compactor trips' },
      { label: 'Active Collection Trucks', value: '27 / 30', note: 'Route efficiency 91%' },
      { label: 'Sanitized Hotspots', value: '14 Zones', note: 'Completed last 24h' },
    ],
  },
  WATER: {
    title: 'Water Department Dashboard',
    subtitle: 'View water leakage complaints, manage supply pressure & update repair status',
    icon: Droplets,
    bannerGradient: 'from-navy-900 via-blue-900 to-cyan-700',
    focusLabel: 'Pipeline & Supply Management',
    actionVerb: 'Leakage Repair',
    operationalCards: [
      { label: 'Estimated Water Saved', value: '48,200 L', note: 'Isolated leaks today' },
      { label: 'Avg Network Pressure', value: '2.4 bar', note: 'Target range 2.2–3.0' },
      { label: 'Emergency Tankers Ready', value: '9 Units', note: 'Standby for outage wards' },
    ],
  },
  ELECTRICITY: {
    title: 'Electricity Department Dashboard',
    subtitle: 'Manage streetlight complaints, power outages & high-priority electrical hazards',
    icon: Zap,
    bannerGradient: 'from-navy-900 via-indigo-900 to-amber-600',
    focusLabel: 'Smart Grid & Streetlighting',
    actionVerb: 'Grid Repair',
    operationalCards: [
      { label: 'Smart LED Uptime', value: '96.2%', note: 'City-wide illumination' },
      { label: 'Lineman Crews Active', value: '11 Teams', note: '24×7 emergency dispatch' },
      { label: 'Transformer Load Health', value: 'Nominal', note: 'No overload alerts' },
    ],
  },
  PWD: {
    title: 'Public Works Department (PWD)',
    subtitle: 'View road damage complaints, manage pothole repairs & track resurfacing progress',
    icon: Construction,
    bannerGradient: 'from-navy-900 via-slate-900 to-rose-800',
    focusLabel: 'Road & Pothole Repairs',
    actionVerb: 'Road Repair',
    operationalCards: [
      { label: 'Potholes Patched (Month)', value: '126', note: 'Cold-mix + hot-mix units' },
      { label: 'Active Paving Crews', value: '8 Units', note: 'GIS photo verified' },
      { label: 'Road Surface Index', value: '82 / 100', note: '+4 pts vs last quarter' },
    ],
  },
};

export function DepartmentDashboard({ department }) {
  const { user } = useAuth();
  const cfg = DEPT_CONFIG[department] || DEPT_CONFIG.PWD;
  const DeptIcon = cfg.icon;

  const [tab, setTab] = useState('overview');
  const [complaints, setComplaints] = useState([]);
  const [insights, setInsights] = useState([]);
  const [selected, setSelected] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [cmpRes, aiRes] = await Promise.all([
        apiRequest('/complaints'),
        apiRequest('/ai/insights'),
      ]);
      setComplaints(cmpRes.complaints || []);
      setInsights(aiRes.recommendations || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const open = complaints.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED').length;
  const inProgress = complaints.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const critical = complaints.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;

  const navItems = [
    { key: 'overview', label: 'Department Hub', icon: LayoutDashboard },
    { key: 'queue', label: `${cfg.actionVerb} Queue`, icon: ClipboardList, badge: open },
    { key: 'ai', label: 'AI Analysis', icon: Sparkles },
  ];

  return (
    <DashboardLayout
      title={cfg.title}
      subtitle={cfg.subtitle}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
    >
      {/* Department Banner */}
      <div
        className={`mb-6 rounded-2xl bg-gradient-to-r ${cfg.bannerGradient} text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card`}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <DeptIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">
              {cfg.focusLabel}
            </p>
            <h2 className="text-xl font-bold">{cfg.title}</h2>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs bg-white/15 px-3.5 py-2 rounded-xl border border-white/20">
          <Activity className="w-4 h-4 text-sky-200" />
          <span>Authorized Dept Scope: <strong>{department}</strong></span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Open Tickets" value={open} subtitle={`${department} queue`} icon={ClipboardList} accent="blue" />
        <StatCard title="In Progress" value={inProgress} subtitle="Crews dispatched" icon={Clock} accent="amber" />
        <StatCard title="Resolved" value={resolved} subtitle="Verified completions" icon={CheckCircle2} accent="emerald" />
        <StatCard title="Critical" value={critical} subtitle="Immediate SLA" icon={AlertTriangle} accent="red" />
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Specialized Department Telemetry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cfg.operationalCards.map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-slate-200 shadow-card p-5"
              >
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-navy-900">{card.value}</p>
                <p className="text-xs text-slate-500 mt-1">{card.note}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold text-navy-900 mb-3">
                Active {department} Complaints
              </h3>
              <ComplaintTable
                complaints={complaints}
                showCitizen
                showDepartment={false}
                onSelect={setSelected}
              />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <h3 className="text-sm font-bold text-navy-900 mb-2">Priority Load</h3>
              <PriorityBarChart complaints={complaints} />
            </div>
          </div>
        </div>
      )}

      {tab === 'queue' && (
        <ComplaintTable
          complaints={complaints}
          showCitizen
          showDepartment={false}
          onSelect={setSelected}
        />
      )}

      {tab === 'ai' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                {ins.level}
              </span>
              <h4 className="text-sm font-bold text-navy-900 mt-2">{ins.title}</h4>
              <p className="text-xs text-slate-600 mt-1">{ins.detail}</p>
            </div>
          ))}
        </div>
      )}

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
