import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Building2,
  Activity,
  Cpu,
} from 'lucide-react';
import { SmartCityBg } from '../components/SmartCityBg.jsx';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  DEMO_ACCOUNTS,
  ROLE_OPTIONS,
  ROLES,
  getDashboardRoute,
  getRoleMeta,
} from '../constants/roles.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.CITIZEN);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDemo, setShowDemo] = useState(false);

  const selectedMeta = getRoleMeta(role);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login({ email: email.trim(), password, role });
      // Redirect strictly using the authoritative role returned by the backend
      navigate(getDashboardRoute(data.user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(acc) {
    setRole(acc.role);
    setEmail(acc.email);
    setPassword('Password@123');
    setError('');
  }

  return (
    <SmartCityBg>
      <div className="flex-1 flex flex-col lg:flex-row items-center justify-center max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-8 lg:py-12 gap-10 lg:gap-16">
        {/* Left Hero Branding Panel */}
        <div className="hidden lg:flex flex-col flex-1 max-w-xl">
          <Logo light size="lg" />

          <div className="mt-8 inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-sky-300" />
            AI-Powered Civic Operations & Governance Platform
          </div>

          <h1 className="mt-5 text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
            Smarter Cities,{' '}
            <span className="bg-gradient-to-r from-sky-300 to-blue-400 bg-clip-text text-transparent">
              Faster Problem Resolution.
            </span>
          </h1>

          <p className="mt-4 text-slate-300 text-base leading-relaxed">
            Unified command portal connecting citizens, municipal leadership, and 5 specialized
            city departments with automated AI complaint triage, priority scoring, and real-time
            resolution tracking.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { icon: Cpu, label: 'AI Triage Engine', val: '94% Accuracy' },
              { icon: Building2, label: 'City Departments', val: '5 Connected' },
              { icon: Activity, label: 'RBAC Security', val: '9 Auth Roles' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4"
                >
                  <Icon className="w-5 h-5 text-sky-300 mb-2" />
                  <div className="text-sm font-bold text-white">{item.val}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{item.label}</div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-center gap-3 text-xs text-slate-300/90">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Protected by bcrypt hashing, JWT session verification & strict server-side role
              validation.
            </span>
          </div>
        </div>

        {/* Right Modern Login Card */}
        <div className="w-full max-w-[470px]">
          <div className="lg:hidden mb-6 flex justify-center">
            <Logo light size="md" />
          </div>

          <div className="rounded-3xl bg-white text-slate-900 shadow-glass border border-white/40 overflow-hidden">
            {/* Navy accent header bar */}
            <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-blue-900 px-7 py-5 text-white">
              <h2 className="text-xl font-bold tracking-tight">Sign In to Smart City Portal</h2>
              <p className="text-xs text-sky-200/90 mt-1">
                Select your role and authenticate with your authorized account
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* User Role Dropdown */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  User Role
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      setError('');
                    }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm font-medium text-navy-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition"
                  >
                    <optgroup label="Public Access">
                      <option value={ROLES.CITIZEN}>Citizen</option>
                    </optgroup>
                    <optgroup label="Government & Municipal Leadership">
                      <option value={ROLES.GOV_ADMIN}>Government Admin</option>
                      <option value={ROLES.MUNICIPAL_COMMISSIONER}>Municipal Commissioner</option>
                      <option value={ROLES.MUNICIPAL_OFFICER}>Municipal Officer</option>
                    </optgroup>
                    <optgroup label="City Departments">
                      <option value={ROLES.TRAFFIC_DEPT}>Traffic Department</option>
                      <option value={ROLES.SANITATION_DEPT}>Sanitation Department</option>
                      <option value={ROLES.WATER_DEPT}>Water Department</option>
                      <option value={ROLES.ELECTRICITY_DEPT}>Electricity Department</option>
                      <option value={ROLES.PWD_DEPT}>Public Works Department (PWD)</option>
                    </optgroup>
                  </select>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
                  {selectedMeta.isGov ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Authorized government credentials required (verified server-side).
                    </>
                  ) : (
                    selectedMeta.description
                  )}
                </p>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      selectedMeta.isGov ? 'officer@smartcity.gov' : 'you@example.com'
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition"
                  />
                </div>
              </div>

              {/* Password with Show / Hide */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Primary Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-navy-800 via-blue-700 to-blue-600 hover:from-navy-900 hover:to-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Login as {selectedMeta.label.split(' (')[0]}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Register & Gov Request buttons */}
              <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5">
                <Link
                  to="/register"
                  className="flex-1 py-2.5 px-3 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 text-xs font-semibold text-center transition"
                >
                  Citizen Register
                </Link>
                <Link
                  to="/request-government-access"
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-navy-800 text-xs font-semibold text-center transition"
                >
                  Gov Account Request
                </Link>
              </div>

              {/* Collapsible Demo Credentials Quick-Fill */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowDemo((v) => !v)}
                  className="w-full text-[11px] font-semibold text-slate-500 hover:text-blue-700 transition text-center"
                >
                  {showDemo ? 'Hide' : 'Show'} seeded demo accounts (all passwords: Password@123)
                </button>
                {showDemo && (
                  <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-1.5">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.role}
                        type="button"
                        onClick={() => fillDemo(acc)}
                        className="px-2 py-1.5 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[10px] font-semibold text-navy-800 transition truncate"
                        title={`${acc.email} / Password@123`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </form>
          </div>
          <p className="mt-4 text-center text-[11px] text-slate-400">
            AI Smart City Problem Solving Agent • Secure Role-Based Civic Portal
          </p>
        </div>
      </div>
    </SmartCityBg>
  );
}
