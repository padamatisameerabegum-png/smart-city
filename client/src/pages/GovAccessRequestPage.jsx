import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, CheckCircle2, AlertCircle, BadgeCheck } from 'lucide-react';
import { SmartCityBg } from '../components/SmartCityBg.jsx';
import { Logo } from '../components/Logo.jsx';
import { GOV_ROLE_OPTIONS, ROLES } from '../constants/roles.js';
import { apiRequest } from '../api/client.js';

export function GovAccessRequestPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    role: ROLES.MUNICIPAL_OFFICER,
    employeeId: '',
    designation: '',
    city: '',
    address: '',
    verificationNote: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/auth/government/request-account', {
        method: 'POST',
        body: form,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SmartCityBg>
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="mb-6">
          <Logo light size="md" />
        </div>

        <div className="w-full max-w-2xl rounded-3xl bg-white text-slate-900 shadow-glass overflow-hidden">
          <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-indigo-900 px-7 py-5 text-white flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Government Account Verification</h1>
              <p className="text-xs text-sky-200 mt-1">
                Submit official credentials for Government Admin approval
              </p>
            </div>
            <BadgeCheck className="w-8 h-8 text-amber-300 shrink-0" />
          </div>

          {submitted ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-xl font-bold text-navy-900">Verification Request Submitted</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your request is now queued with status <strong>PENDING APPROVAL</strong>. You will
                not be able to log in until an authorized Government Admin verifies and approves
                your official credentials.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Submitting this form does <strong>NOT</strong> grant immediate dashboard access.
                  All government accounts are locked until verified by the Government Admin.
                </span>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => update('fullName', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Requested Government Role *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => update('role', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50 focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  >
                    {GOV_ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Official Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="name@smartcity.gov"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.mobile}
                    onChange={(e) => update('mobile', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Employee / Service ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.employeeId}
                    onChange={(e) => update('employeeId', e.target.value)}
                    placeholder="e.g. MUN-OFF-902"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => update('designation', e.target.value)}
                    placeholder="e.g. Assistant Engineer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    placeholder="Min 8 chars, letters & numbers"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={form.confirmPassword}
                    onChange={(e) => update('confirmPassword', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Verification Justification / Office Details
                </label>
                <textarea
                  rows={2}
                  value={form.verificationNote}
                  onChange={(e) => update('verificationNote', e.target.value)}
                  placeholder="Specify department branch, reporting officer, or authorization reference."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600/30 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-navy-900 to-blue-700 text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-60"
              >
                {loading ? 'Submitting Request...' : 'Submit for Admin Verification'}
              </button>

              <div className="text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </SmartCityBg>
  );
}
