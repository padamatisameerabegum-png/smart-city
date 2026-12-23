import { useState } from 'react';
import { X, Upload, Sparkles, MapPin, AlertCircle } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { PriorityBadge } from './StatusBadge.jsx';

const CATEGORIES = [
  { key: 'TRAFFIC', label: 'Traffic & Congestion' },
  { key: 'SANITATION', label: 'Garbage & Sanitation' },
  { key: 'WATER', label: 'Water Supply & Leakage' },
  { key: 'ELECTRICITY', label: 'Streetlights & Power' },
  { key: 'PWD', label: 'Roads & Potholes (PWD)' },
  { key: 'OTHER', label: 'Other Civic Problem (Auto-Detect)' },
];

export function ReportComplaintModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'OTHER',
    location: '',
    ward: 'Ward 80',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [aiPreview, setAiPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function runAiPreview() {
    if (!form.title && !form.description) return;
    setAnalyzing(true);
    try {
      const data = await apiRequest('/ai/analyze', {
        method: 'POST',
        body: form,
      });
      setAiPreview(data.analysis);
    } catch {
      // ignore
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('location', form.location);
      fd.append('ward', form.ward);
      if (imageFile) fd.append('image', imageFile);

      const data = await apiRequest('/complaints', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      onCreated?.(data.complaint);
      setForm({ title: '', description: '', category: 'OTHER', location: '', ward: 'Ward 80' });
      setImageFile(null);
      setPreviewUrl('');
      setAiPreview(null);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col">
        <div className="bg-gradient-to-r from-navy-900 to-blue-800 px-6 py-4 text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Report a Smart City Problem</h2>
            <p className="text-xs text-sky-200">
              AI automatically assigns the right department, priority & SLA
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Problem Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Deep pothole near metro station entrance"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Ward
              </label>
              <input
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                placeholder="Ward 80"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Location / Landmark *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Street name, junction, or nearby landmark"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Problem Description *
            </label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe severity, safety impact, and how long the issue has existed."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none resize-none"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Upload Problem Image (optional, max 5 MB)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 cursor-pointer bg-slate-50 hover:bg-blue-50/40 transition">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-40 rounded-xl object-cover"
                />
              ) : (
                <div className="text-center">
                  <Upload className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                  <p className="text-xs font-medium text-slate-600">
                    Click to attach JPG, PNG, or WebP evidence photo
                  </p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </label>
          </div>

          {/* Live AI Triage Preview */}
          <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> AI Problem Triage Preview
              </span>
              <button
                type="button"
                onClick={runAiPreview}
                disabled={analyzing || (!form.title && !form.description)}
                className="text-xs font-semibold px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                {analyzing ? 'Analyzing...' : 'Run AI Analysis'}
              </button>
            </div>
            {aiPreview && (
              <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <span>Routed Dept:</span>
                  <strong className="text-navy-900">{aiPreview.department}</strong>
                  <PriorityBadge priority={aiPreview.priority} />
                  <span className="text-slate-500">SLA {aiPreview.estimatedSlaHours}h</span>
                </div>
                <p>{aiPreview.summary}</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-navy-800 to-blue-600 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Problem Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
