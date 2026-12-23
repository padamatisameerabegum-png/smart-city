import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  LogOut,
  Menu,
  X,
  CheckCheck,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo.jsx';
import { AIChatDrawer } from './AIChatDrawer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleMeta } from '../constants/roles.js';
import { apiRequest } from '../api/client.js';

export function DashboardLayout({ title, subtitle, navItems = [], activeTab, onTabChange, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const meta = getRoleMeta(user?.role);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadNotifications() {
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient error
    }
  }

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  async function markAllRead() {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      loadNotifications();
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-white">
      <div className="px-5 py-5 border-b border-white/10">
        <Logo light size="sm" />
      </div>

      {/* Role Pill */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Authorized Session</span>
          </div>
          <div className="mt-1.5 text-sm font-bold text-white truncate">{user?.fullName}</div>
          <div className="text-[11px] text-slate-300 truncate">{meta.label}</div>
          {user?.employeeId && (
            <div className="mt-1 text-[10px] font-mono text-sky-300/80">ID: {user.employeeId}</div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                onTabChange?.(item.key);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-sky-600 text-white shadow-lg shadow-blue-900/40'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {Icon && <Icon className="w-4 h-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
              {item.badge > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-navy-950">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* AI Agent + Logout */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <button
          onClick={() => setAiOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-semibold transition"
        >
          <Bot className="w-4 h-4" /> AI Problem Agent
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-red-600/80 text-slate-200 hover:text-white text-xs font-semibold transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white text-navy-900 shadow"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-navy-900"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-navy-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-slate-500 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setAiOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition"
            >
              <Bot className="w-4 h-4" /> AI Assistant
            </button>

            {/* Notifications dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 z-20 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-3 bg-navy-900 text-white flex items-center justify-between">
                      <span className="text-xs font-bold">Notifications ({unreadCount} unread)</span>
                      <button
                        onClick={markAllRead}
                        className="text-[11px] text-sky-300 hover:text-white inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 ${n.read ? 'bg-white' : 'bg-blue-50/60'}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-navy-900">{n.title}</p>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <span
              className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.badgeColor}`}
            >
              {meta.label}
            </span>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      <AIChatDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
