import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  PackageCheck,
  UtensilsCrossed,
  ShieldCheck,
  Calendar,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { dashboardAPI } from '../services/api';
import { StatCard } from '../components/StatCard';
import { LoadingSpinner, Alert } from '../components/Feedback';
import { FoodTypeBadge } from '../components/Badges';
import { capitalize, formatDate } from '../utils/format';

const STATUS_COLORS = {
  available: '#10b981',
  requested: '#f59e0b',
  approved: '#3b82f6',
  collected: '#6366f1',
  completed: '#0d9488',
  expired: '#f43f5e',
  cancelled: '#94a3b8',
};

const FOOD_COLORS = ['#059669', '#84cc16', '#f97316', '#8b5cf6'];

export function ImpactDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardAPI
      .getImpact()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.friendlyMessage))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Calculating verified impact..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const { metrics, statusBreakdown, servingsByFoodType, servingsOverTime, topNgos, recentCompleted } = data;

  const statusChartData = statusBreakdown.map((item) => ({
    name: capitalize(item.status),
    rawStatus: item.status,
    count: item.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Donation Impact Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verified meal impact calculated strictly from{' '}
            <strong className="text-slate-700">completed handovers</strong> (using claimed servings).
          </p>
        </div>
        {metrics.expiredDonations > 0 && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            {metrics.expiredDonations} expired donation(s) logged
          </div>
        )}
      </div>

      {/* 5 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Donations"
          value={metrics.totalDonations}
          subtext="Published listings"
          icon={Package}
          tone="slate"
        />
        <StatCard
          label="Completed"
          value={metrics.completedDonations}
          subtext="Handover confirmed"
          icon={PackageCheck}
          tone="teal"
        />
        <StatCard
          label="Servings Donated"
          value={metrics.foodServingsDonated}
          subtext="From completed requests"
          icon={UtensilsCrossed}
          tone="emerald"
        />
        <StatCard
          label="Active NGOs"
          value={metrics.activeNgos}
          subtext={`${metrics.pendingNgos} pending review`}
          icon={ShieldCheck}
          tone="blue"
        />
        <StatCard
          label="Beneficiaries Fed"
          value={metrics.beneficiariesReached ?? 0}
          subtext={`${metrics.distributedPickups ?? 0} distributed pickup(s)`}
          icon={Calendar}
          tone="indigo"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            Donations by Lifecycle Status
          </h2>
          <p className="text-xs text-slate-500">
            Includes expired donations as an accountability audit log
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="count" name="Donations" radius={[8, 8, 0, 0]}>
                  {statusChartData.map((entry) => (
                    <Cell
                      key={entry.rawStatus}
                      fill={STATUS_COLORS[entry.rawStatus] || '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Completed Servings by Food Type
          </h2>
          <p className="text-xs text-slate-500">Verified completed deliveries only</p>
          {servingsByFoodType.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-slate-400">
              No completed donations yet
            </div>
          ) : (
            <div className="mt-4 flex h-72 flex-col">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={servingsByFoodType}
                      dataKey="servings"
                      nameKey="foodType"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                    >
                      {servingsByFoodType.map((entry, idx) => (
                        <Cell key={entry.foodType} fill={FOOD_COLORS[idx % FOOD_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val, name) => [`${val} servings`, capitalize(name)]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {servingsByFoodType.map((item, idx) => (
                  <div key={item.foodType} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: FOOD_COLORS[idx % FOOD_COLORS.length] }}
                      />
                      {capitalize(item.foodType)}
                    </span>
                    <span className="font-semibold text-slate-900">{item.servings} servings</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Trend & Top NGOs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            Servings Donated Over Time
          </h2>
          <p className="text-xs text-slate-500">Grouped by handover completion date</p>
          {servingsOverTime.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Complete a donation handover to see timeline growth
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={servingsOverTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="servingsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="servings"
                    name="Servings Donated"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#servingsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-slate-900">Top Receiving NGOs</h2>
          <p className="text-xs text-slate-500">By confirmed servings collected</p>
          {topNgos.length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-400">No completed pickups yet</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topNgos.map((ngo, idx) => (
                <div
                  key={ngo.ngoId}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{ngo.name}</p>
                      <p className="text-xs text-slate-500">
                        {ngo.completedPickups} completed pickup(s)
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold text-emerald-700">
                    {ngo.servings}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Completed Handovers */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Recent Completed Handovers
          </h2>
          <p className="text-xs text-slate-500">
            Audit trail of verified meal transfers counted in impact metrics
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Food Item</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Donor</th>
                <th className="px-5 py-3">NGO</th>
                <th className="px-5 py-3">Servings</th>
                <th className="px-5 py-3">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {recentCompleted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No completed handovers yet.
                  </td>
                </tr>
              ) : (
                recentCompleted.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {item.donationId?.foodName || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <FoodTypeBadge foodType={item.donationId?.foodType} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.donorId?.organizationName || item.donorId?.name || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.ngoId?.organizationName || item.ngoId?.name || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-700">
                      {item.requestedQuantity} {item.donationId?.unit || 'servings'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {formatDate(item.completedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
