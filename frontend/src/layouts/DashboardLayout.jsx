import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Briefcase, Layers, UserCheck, CalendarCheck,
  CheckSquare, Award, FileCheck2, ShieldCheck, BarChart3, Bell, ScrollText,
  Settings, LogOut, Menu, X, ChevronLeft, ChevronRight, Search, User,
  ClipboardList, TrendingUp, FolderCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ADMIN_NAV = [
  {
    group: 'WORKSPACE',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'Interns', to: '/admin/students', icon: Users },
      { label: 'Attendance', to: '/admin/attendance', icon: CalendarCheck },
      { label: 'Tasks', to: '/admin/tasks', icon: CheckSquare },
      { label: 'Certificates', to: '/admin/certificates', icon: Award }
    ]
  },
  {
    group: 'ORGANIZATION',
    items: [
      { label: 'Programs', to: '/admin/programs', icon: Briefcase },
      { label: 'Mentors', to: '/admin/mentors', icon: UserCheck },
      { label: 'Evaluations', to: '/admin/evaluations', icon: TrendingUp },
      { label: 'Reports', to: '/admin/reports', icon: BarChart3 }
    ]
  }
];

const MENTOR_NAV = [
  {
    group: 'MENTOR WORKSPACE',
    items: [
      { label: 'Dashboard', to: '/mentor', icon: LayoutDashboard, end: true },
      { label: 'My Interns', to: '/mentor/interns', icon: Users },
      { label: 'Attendance', to: '/mentor/attendance', icon: CalendarCheck },
      { label: 'Task Reviews', to: '/mentor/submissions', icon: ClipboardList },
      { label: 'Evaluations', to: '/mentor/evaluations', icon: TrendingUp }
    ]
  }
];

const STUDENT_NAV = [
  {
    group: 'MY INTERNSHIP',
    items: [
      { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
      { label: 'Attendance', to: '/student/attendance', icon: CalendarCheck },
      { label: 'My Tasks', to: '/student/tasks', icon: CheckSquare },
      { label: 'Performance', to: '/student/progress', icon: TrendingUp },
      { label: 'Certificates', to: '/student/certificates', icon: FileCheck2 }
    ]
  }
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');

  const navSections = user?.role === 'admin' ? ADMIN_NAV : user?.role === 'mentor' ? MENTOR_NAV : STUDENT_NAV;

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore background fetch errors
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    const onFocus = () => fetchNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [location.pathname]);

  const markAsRead = async (id, link) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifOpen(false);
      if (link) navigate(link);
    } catch {
      // ignore
    }
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    if (user?.role === 'admin') {
      navigate(`/admin/students?search=${encodeURIComponent(globalSearch.trim())}`);
    } else if (user?.role === 'mentor') {
      navigate(`/mentor/interns?search=${encodeURIComponent(globalSearch.trim())}`);
    }
    setGlobalSearch('');
  };

  const currentTitle = (() => {
    for (const sec of navSections) {
      for (const item of sec.items) {
        if (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)) {
          return item.label;
        }
      }
    }
    return 'Workspace';
  })();

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      {/* Brand */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <img src="/logo.png" alt="InternTrack Logo" className="h-9 w-9 rounded-lg object-contain bg-white shrink-0" />
          {!collapsed && (
            <div className="truncate">
              <span className="font-bold text-base tracking-tight text-[#172554]">InternTrack</span>
              <span className="block text-[10px] font-medium text-[#64748B] -mt-0.5">Company Portal</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Sidebar Navigation">
        {navSections.map((section) => (
          <div key={section.group}>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                {section.group}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[#EFF6FF] text-[#2563EB]'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#111827]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-[#E2E8F0] shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="h-8 w-8 rounded-full bg-[#172554] text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {user?.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111827] truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[#64748B] capitalize">{user?.role}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748B]">
              <span className="capitalize font-medium">{user?.role}</span>
              <span>/</span>
              <span className="text-[#111827] font-semibold truncate">{currentTitle}</span>
            </div>
            <span className="sm:hidden text-sm font-semibold text-[#111827] truncate">{currentTitle}</span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {user?.role !== 'student' && (
              <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative">
                <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-3" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search interns..."
                  className="w-52 lg:w-64 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3 py-1.5 text-xs text-[#111827] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
              </form>
            )}

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
                className="relative p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-elevated z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">Notifications</span>
                    <button
                      onClick={async () => {
                        await api.patch('/notifications/read-all');
                        setNotifications((p) => p.map((n) => ({ ...n, is_read: 1 })));
                        setUnreadCount(0);
                      }}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#64748B] text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => markAsRead(n.id, n.link)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition ${n.is_read ? 'opacity-70' : 'bg-blue-50/30'}`}
                        >
                          <p className="text-xs font-semibold text-[#111827]">{n.title}</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 hover:bg-[#F8FAFC]"
              >
                <div className="h-6 w-6 rounded-full bg-[#172554] text-white text-[10px] font-semibold flex items-center justify-center">
                  {user?.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-[#111827]">{user?.full_name}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E2E8F0] rounded-xl shadow-elevated py-1.5 z-40">
                  <div className="px-3.5 py-2 border-b border-[#E2E8F0]">
                    <p className="text-xs font-semibold text-[#111827] truncate">{user?.full_name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(user?.role === 'admin' ? '/admin/settings' : user?.role === 'mentor' ? '/mentor/profile' : '/student/profile');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#111827] hover:bg-[#F8FAFC]"
                  >
                    Account Settings
                  </button>
                  {user?.role === 'admin' && (
                    <>
                      <button
                        onClick={() => { setProfileOpen(false); navigate('/admin/batches'); }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        Manage Batches
                      </button>
                      <button
                        onClick={() => { setProfileOpen(false); navigate('/admin/audit-logs'); }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        Audit Logs
                      </button>
                      <button
                        onClick={() => { setProfileOpen(false); navigate('/verify'); }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[#111827] hover:bg-[#F8FAFC]"
                      >
                        Verify Certificate
                      </button>
                    </>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#DC2626] hover:bg-red-50"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
