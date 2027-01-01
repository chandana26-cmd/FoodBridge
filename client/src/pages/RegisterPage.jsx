import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartHandshake, UtensilsCrossed, Building2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/Feedback';

const DONOR_TYPES = [
  { value: 'restaurant', label: 'Restaurant / Café' },
  { value: 'hotel', label: 'Hotel / Banquet' },
  { value: 'hostel', label: 'Hostel / Mess' },
  { value: 'event_organizer', label: 'Event Organizer' },
  { value: 'caterer', label: 'Caterer' },
  { value: 'individual', label: 'Individual / Household' },
  { value: 'other', label: 'Other' },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('donor');
  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    donorType: 'restaurant',
    email: '',
    password: '',
    phone: '',
    address: '',
    city: '',
    area: '',
    registrationNumber: '',
    description: '',
    capacity: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handlePhoneChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    update('phone', digits);
  };

  const formatIndianPhone = (digits) => {
    if (!digits) return '';
    if (digits.length <= 5) return `+91 ${digits}`;
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        phone: form.phone ? formatIndianPhone(form.phone) : '',
        role,
      };
      if (role !== 'donor') delete payload.donorType;
      if (!payload.capacity) delete payload.capacity;
      const user = await register(payload);
      navigate(user.role === 'ngo' ? '/ngo/verification' : '/donor', {
        replace: true,
      });
    } catch (err) {
      setError(err.friendlyMessage || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="card w-full max-w-2xl p-6 sm:p-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-extrabold text-slate-900">
            Food<span className="text-emerald-600">Bridge</span>
          </span>
        </Link>

        <h1 className="mt-5 font-display text-2xl font-bold text-slate-900">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Join as a Donor (any surplus food source) or register your NGO for verification.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('donor')}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              role === 'donor'
                ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <UtensilsCrossed
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                role === 'donor' ? 'text-emerald-700' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">Donor</p>
              <p className="mt-0.5 text-xs text-slate-500">Restaurants, hotels, hostels, events</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRole('ngo')}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              role === 'ngo'
                ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <Building2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                role === 'ngo' ? 'text-emerald-700' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">NGO Partner</p>
              <p className="mt-0.5 text-xs text-slate-500">Collect &amp; distribute donations</p>
            </div>
          </button>
        </div>

        {role === 'ngo' && (
          <Alert type="info" className="mt-4 flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              New NGO accounts start as <strong>Pending</strong>. You can upload verification
              documents after signup and request food once an Admin approves your account.
            </span>
          </Alert>
        )}

        {error && (
          <Alert type="error" className="mt-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              {role === 'ngo' ? 'Representative Name' : 'Full Name'} *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Organization Name {role === 'ngo' ? '*' : '(optional)'}
            </label>
            <input
              type="text"
              required={role === 'ngo'}
              value={form.organizationName}
              onChange={(e) => update('organizationName', e.target.value)}
              placeholder={role === 'ngo' ? 'e.g. Green Hope Foundation' : 'e.g. Spice Garden Kitchen'}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          {role === 'donor' && (
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Donor Type *
              </label>
              <select
                value={form.donorType}
                onChange={(e) => update('donorType', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {DONOR_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Password (min 6 chars) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Phone (India)
            </label>
            <div className="flex overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-emerald-500">
              <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                value={form.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="9848011223"
                title="10-digit Indian mobile number starting with 6, 7, 8, or 9"
                className="w-full px-3.5 py-2 text-sm outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              10 digits starting with 6–9 (saved as +91 XXXXX XXXXX)
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => update('city', e.target.value)}
              placeholder="Hyderabad"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Area / Locality</label>
            <input
              type="text"
              value={form.area}
              onChange={(e) => update('area', e.target.value)}
              placeholder="Banjara Hills"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Street Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
              placeholder="Road 12, Hyderabad"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          {role === 'ngo' && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  NGO Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.registrationNumber}
                  onChange={(e) => update('registrationNumber', e.target.value)}
                  placeholder="NGO-TS-2026-1234"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Daily Capacity (servings)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.capacity}
                  onChange={(e) => update('capacity', e.target.value)}
                  placeholder="150"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Mission &amp; Distribution Details
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </>
          )}

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting
                ? 'Creating account...'
                : role === 'ngo'
                ? 'Submit NGO Application'
                : 'Create Donor Account'}
            </button>
          </div>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
