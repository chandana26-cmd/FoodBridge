export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeUntil(deadline) {
  if (!deadline) return '';
  const diffMs = new Date(deadline).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h left`;
  }
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

export function toDatetimeLocal(date) {
  const d = date ? new Date(date) : new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export const STATUS_STYLES = {
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  requested: 'bg-amber-50 text-amber-700 ring-amber-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  scheduled: 'bg-sky-50 text-sky-700 ring-sky-200',
  approved: 'bg-blue-50 text-blue-700 ring-blue-200',
  collected: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  handed_over: 'bg-teal-50 text-teal-800 ring-teal-200',
  distributed: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
  completed: 'bg-teal-50 text-teal-800 ring-teal-200',
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  expired: 'bg-rose-50 text-rose-700 ring-rose-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-300',
  not_applicable: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const FOOD_TYPE_STYLES = {
  vegetarian: 'bg-emerald-50 text-emerald-700',
  vegan: 'bg-lime-50 text-lime-700',
  'non-vegetarian': 'bg-orange-50 text-orange-700',
  mixed: 'bg-violet-50 text-violet-700',
};

export function capitalize(str = '') {
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Resolves uploaded asset paths (/uploads/...) against the deployed backend origin
 * when VITE_API_URL is set (e.g. Vercel -> Render). Keeps relative paths in local dev.
 */
export function toAssetUrl(path = '') {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (!apiUrl || apiUrl.startsWith('/')) return path;
  const origin = apiUrl.replace(/\/api\/?$/, '');
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}
