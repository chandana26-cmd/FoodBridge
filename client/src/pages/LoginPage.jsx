import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartHandshake,
  ShieldCheck,
  BarChart3,
  Clock,
  ArrowRight,
  UtensilsCrossed,
  Building2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/Feedback';

const ROLE_TABS = [
  {
    id: 'donor',
    label: 'Donor',
    icon: UtensilsCrossed,
    heading: 'Donor Sign in',
    subtitle: 'Share surplus meals from restaurants, hotels, hostels, or events.',
    emailLabel: 'Donor email address',
    emailPlaceholder: 'you@restaurant-or-org.com',
    accent: 'text-emerald-700 border-emerald-500 bg-emerald-50',
  },
  {
    id: 'ngo',
    label: 'NGO',
    icon: Building2,
    heading: 'NGO Partner Sign in',
    subtitle: 'Browse donations, schedule pickups, and manage verification docs.',
    emailLabel: 'NGO registered email',
    emailPlaceholder: 'contact@yourngo.org',
    accent: 'text-blue-700 border-blue-500 bg-blue-50',
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    heading: 'Admin Sign in',
    subtitle: 'Verify NGO documents, inspect audit logs, and track impact.',
    emailLabel: 'Admin email address',
    emailPlaceholder: 'admin@domain.org',
    accent: 'text-purple-700 border-purple-500 bg-purple-50',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('donor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeTab = ROLE_TABS.find((t) => t.id === selectedRole) || ROLE_TABS[0];

  const redirectByRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'ngo') return '/ngo';
    return '/donor';
  };

  const handleTabChange = (roleId) => {
    setSelectedRole(roleId);
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(redirectByRole(user.role), { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 p-12 text-white lg:flex">
        <Link to="/landing" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <HeartHandshake className="h-6 w-6 text-emerald-100" />
          </div>
          <span className="font-display text-2xl font-extrabold tracking-tight">
            Food<span className="text-emerald-300">Bridge</span>
          </span>
        </Link>

        <div className="max-w-lg">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100 ring-1 ring-white/20">
            Don&apos;t Waste Food. Share Hope.
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight">
            Connect surplus meals with communities that need them.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-emerald-100/90">
            Restaurants, hotels, hostels, individuals, and event organizers share surplus food
            safely with document-verified NGOs.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur ring-1 ring-white/15">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
              <p className="mt-2 text-sm font-semibold">NGO Verification</p>
              <p className="mt-1 text-xs text-emerald-100/80">Admin-reviewed documents</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur ring-1 ring-white/15">
              <Clock className="h-5 w-5 text-emerald-300" />
              <p className="mt-2 text-sm font-semibold">Pickup &amp; Alerts</p>
              <p className="mt-1 text-xs text-emerald-100/80">Expiry alerts &amp; tracking</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur ring-1 ring-white/15">
              <BarChart3 className="h-5 w-5 text-emerald-300" />
              <p className="mt-2 text-sm font-semibold">Verified Impact</p>
              <p className="mt-1 text-xs text-emerald-100/80">Meals &amp; beneficiaries fed</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-emerald-200/75">
          FoodBridge · MERN Stack · Zod Validation · Audit Logs
        </p>
      </div>

      {/* Right Login Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/landing" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold text-slate-900">
              Food<span className="text-emerald-600">Bridge</span>
            </span>
          </Link>

          {/* Role Switcher Tabs */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
            {ROLE_TABS.map(({ id, label, icon: Icon, accent }) => {
              const isActive = selectedRole === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabChange(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isActive
                      ? `${accent} shadow-sm`
                      : 'border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <h2 className="mt-6 font-display text-2xl font-bold text-slate-900">
            {activeTab.heading}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{activeTab.subtitle}</p>

          {error && (
            <Alert type="error" className="mt-5">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {activeTab.emailLabel}
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={activeTab.emailPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
              <div className="mt-1.5 flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : `Sign in as ${activeTab.label}`}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {selectedRole !== 'admin' ? (
            <p className="mt-5 text-center text-sm text-slate-600">
              New {activeTab.label === 'NGO' ? 'NGO partner' : 'donor'}?{' '}
              <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
                Create an account
              </Link>
            </p>
          ) : (
            <p className="mt-5 text-center text-xs text-slate-500">
              Admin accounts are provisioned internally and cannot self-register.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
