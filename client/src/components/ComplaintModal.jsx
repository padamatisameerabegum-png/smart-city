import { useState } from 'react';
import {
  X,
  MapPin,
  Sparkles,
  Clock,
  CheckCircle2,
  UserCheck,
  Send,
  AlertTriangle,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from './StatusBadge.jsx';
import { COMPLAINT_STATUSES, DEPARTMENTS, ROLES, STATUS_LABELS } from '../constants/roles.js';
import { apiRequest, getApiAssetUrl } from '../api/client.js';

export function ComplaintModal({ complaint, user, assignees = [], onClose, onUpdated }) {
  const [status, setStatus] = useState(complaint?.status || 'IN_PROGRESS');
  const [note, setNote] = useState('');
  const [department, setDepartment] = useState(complaint?.department || 'PWD');
  const [assignedToId, setAssignedToId] = useState(complaint?.assignedToId || '');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!complaint) return null;

  const isCitizen = user?.role === ROLES.CITIZEN;
  const canAssign = [
    ROLES.GOV_ADMIN,
    ROLES.MUNICIPAL_COMMISSIONER,
    ROLES.MUNICIPAL_OFFICER,
  ].includes(user?.role);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/complaints/${complaint.id}/status`, {
        method: 'PATCH',
        body: { status, note },
      });
      setSuccess('Complaint status updated and citizen notified.');
      setNote('');
      onUpdated?.(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/complaints/${complaint.id}/assign`, {
        method: 'PATCH',
        body: { department, assignedToId: assignedToId || undefined },
      });
      setSuccess(`Assigned to ${department} department.`);
      onUpdated?.(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleComment(e) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/complaints/${complaint.id}/comment`, {
        method: 'POST',
        body: { message: comment.trim() },
      });
      setComment('');
      onUpdated?.(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEscalate() {
    setSaving(true);
    setError('');
    try {
      await apiRequest('/commissioner/approvals', {
        method: 'POST',
        body: {
          title: `Escalated Action: ${complaint.title}`,
          description: `Department requested Commissioner approval for high-impact resolution of ${complaint.ticketCode} at ${complaint.location}.`,
          actionType: 'MAJOR_REPAIR',
          department: complaint.department,
          estimatedCost: complaint.aiAnalysis?.estimatedBudget || 'TBD',
          priority: complaint.priority,
          complaintId: complaint.id,
        },
      });
      setSuccess('Escalated to Municipal Commissioner for approval.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-navy-900 to-blue-900 px-6 py-4 text-white flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-lg">
                {complaint.ticketCode}
              </span>
              <PriorityBadge priority={complaint.priority} />
              <StatusBadge status={complaint.status} />
            </div>
            <h2 className="text-lg font-bold mt-2 leading-snug">{complaint.title}</h2>
            <p className="text-xs text-sky-200 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> {complaint.location} • {complaint.ward}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {success}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left Details */}
            <div className="lg:col-span-3 space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Complaint Description
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  {complaint.description}
                </p>
              </div>

              {complaint.imageUrl && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Uploaded Evidence Photo
                  </h3>
                  <img
                    src={getApiAssetUrl(complaint.imageUrl)}
                    alt={complaint.title}
                    className="w-full max-h-64 object-cover rounded-2xl border border-slate-200"
                  />
                </div>
              )}

              {/* AI Recommendations Box */}
              {complaint.aiAnalysis && (
                <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-50 border border-blue-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" /> AI Agent Diagnosis & Action Plan
                    </h3>
                    <span className="text-[11px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200">
                      {Math.round((complaint.aiAnalysis.confidence || 0.85) * 100)}% confidence
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{complaint.aiAnalysis.summary}</p>
                  <p className="text-xs text-slate-600">
                    <strong>Root Cause:</strong> {complaint.aiAnalysis.rootCause}
                  </p>
                  <ul className="space-y-1 pt-1">
                    {(complaint.aiAnalysis.recommendations || []).map((rec, i) => (
                      <li key={i} className="text-xs text-navy-900 flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-3 pt-2 border-t border-blue-200/70 text-[11px] text-slate-600">
                    <span>
                      <strong>Est. Budget:</strong> {complaint.aiAnalysis.estimatedBudget}
                    </span>
                    <span>
                      <strong>SLA:</strong> {complaint.estimatedSlaHours}h
                    </span>
                  </div>
                </div>
              )}

              {/* Timeline */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Resolution Timeline
                </h3>
                <div className="space-y-3 border-l-2 border-blue-200 pl-4 ml-1.5">
                  {(complaint.timeline || []).map((t, idx) => (
                    <div key={idx} className="relative">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 absolute -left-[22px] top-1.5 ring-4 ring-white" />
                      <div className="text-xs font-semibold text-navy-900">
                        {STATUS_LABELS[t.status] || t.status}
                        <span className="font-normal text-slate-500 ml-2">
                          {new Date(t.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
                      <p className="text-[10px] text-slate-400">By {t.actorName}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Controls */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="font-bold text-navy-900">{complaint.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reported By</span>
                  <span className="font-semibold text-slate-800">{complaint.citizenName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned To</span>
                  <span className="font-semibold text-slate-800">
                    {complaint.assignedToName || 'Unassigned'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Severity Score</span>
                  <span className="font-bold text-blue-700">{complaint.severityScore}/100</span>
                </div>
              </div>

              {!isCitizen && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                    Update Resolution Status
                  </h4>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-blue-600/30"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add progress or resolution note..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-600/30 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition disabled:opacity-60"
                  >
                    Save Status Update
                  </button>
                </form>
              )}

              {canAssign && (
                <form
                  onSubmit={handleAssign}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" /> Assign Department / Officer
                  </h4>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="">Auto-assign department head</option>
                    {assignees.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.roleLabel})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition disabled:opacity-60"
                  >
                    Assign Task
                  </button>
                </form>
              )}

              {!isCitizen && user?.role !== ROLES.MUNICIPAL_COMMISSIONER && (
                <button
                  type="button"
                  onClick={handleEscalate}
                  disabled={saving}
                  className="w-full py-2.5 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Request Commissioner Approval
                </button>
              )}

              {/* Add Comment */}
              <form
                onSubmit={handleComment}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Add Follow-up Note
                </h4>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Write a note..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-600/30"
                  />
                  <button
                    type="submit"
                    disabled={saving || !comment.trim()}
                    className="p-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
