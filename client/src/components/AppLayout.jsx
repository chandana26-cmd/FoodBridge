import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Package,
  ClipboardList,
  ShieldCheck,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  UtensilsCrossed,
  HeartHandshake,
  Truck,
  ScrollText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationBell } from './NotificationBell';
import { capitalize } from '../utils/format';

const NAV_BY_ROLE = {
  donor: [
    { to: '/donor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/donor/donations', label: 'My Donations', icon: Package },
    { to: '/donor/requests', label: 'NGO Requests', icon: ClipboardList },
    { to: '/pickups', label: 'Pickups', icon: Truck },
    { to: '/donor/events', label: 'Events (Optional)', icon: Calendar },
    { to: '/impact', label: 'Impact Dashboard', icon: BarChart3 },
  ],
  ngo: [
    { to: '/ngo', label: 'Browse Donations', icon: Package, end: true },
    { to: '/ngo/requests', label: 'My Requests', icon: ClipboardList },
    { to: '/pickups', label: 'Pickups & Distribution', icon: Truck },
    { to: '/ngo/verification', label: 'Verification & Docs', icon: ShieldCheck },
    { to: '/impact', label: 'Impact Dashboard', icon: BarChart3 },
  ],
  admin: [
    { to: '/admin', label: 'NGO Verifications', icon: ShieldCheck, end: true },
    { to: '/admin/users', label: 'All Users', icon: Users },
    { to: '/admin/donations', label: 'Events & Donations', icon: UtensilsCrossed },
    { to: '/pickups', label: 'Pickups', icon: Truck },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
    { to: '/impact', label: 'Impact Dashboard', icon: BarChart3 },
  ],
};

export function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadgeColor = {
    donor: 'bg-emerald-50 text-emerald-700',
    ngo: 'bg-blue-50 text-blue-700',
    admin: 'bg-purple-50 text-purple-700',
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <HeartHandshake className="h-5 w-5" />
        </div>
        <div>
          <Link to="/" className="font-display text-lg font-extrabold tracking-tight text-slate-900">
            Food<span className="text-emerald-600">Bridge</span>
          </Link>
          <p className="text-[11px] font-medium text-slate-400">Share Hope</p>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-1 px-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user?.organizationName || user?.name}
          </p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
          <span
            className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              roleBadgeColor[user?.role] || 'bg-slate-100 text-slate-700'
            }`}
          >
            {capitalize(user?.role)}
            {user?.role === 'donor' && user?.donorType
              ? ` · ${capitalize(user.donorType)}`
              : ''}
            {user?.role === 'ngo' && user?.ngoVerification?.status
              ? ` · ${capitalize(user.ngoVerification.status)}`
              : ''}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-72 flex-col bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-bold text-slate-900 lg:hidden">
              Food<span className="text-emerald-600">Bridge</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="hidden text-sm text-slate-500 sm:inline">
              Welcome, <strong className="font-semibold text-slate-900">{user?.name}</strong>
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                roleBadgeColor[user?.role] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {capitalize(user?.role)}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
          <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-[11px] text-slate-400">
            FoodBridge collects preparation &amp; storage details but does not certify food as safe. Donors and NGOs share food-handling responsibility.
          </footer>
        </main>
      </div>
    </div>
  );
}
