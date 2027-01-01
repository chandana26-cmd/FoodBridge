import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Building2,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
} from 'lucide-react';
import { adminAPI, donationAPI, eventAPI } from '../services/api';
import { StatCard } from '../components/StatCard';
import { StatusBadge, FoodTypeBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { LoadingSpinner, Alert } from '../components/Feedback';
import { formatDate, formatDateTime, capitalize, toAssetUrl } from '../utils/format';

export function AdminDashboard({ section = 'verifications' }) {
  const [ngos, setNgos] = useState([]);
  const [ngoCounts, setNgoCounts] = useState({ total: 0, pending: 0, verified: 0, rejected: 0 });
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [events, setEvents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [ngoFilter, setNgoFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [reviewModal, setReviewModal] = useState({ open: false, ngo: null, reason: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ngoRes, usersRes, donRes, evRes, logRes] = await Promise.all([
        adminAPI.getNgos({ status: ngoFilter }),
        adminAPI.getUsers({ role: roleFilter }),
        donationAPI.list({ mine: false }),
        eventAPI.list(),
        adminAPI.getAuditLogs({ limit: 100 }),
      ]);
      setNgos(ngoRes.data.data.ngos);
      setNgoCounts(ngoRes.data.data.counts);
      setUsers(usersRes.data.data.users);
      setDonations(donRes.data.data.donations);
      setEvents(evRes.data.data.events);
      setAuditLogs(logRes.data.data.logs || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.friendlyMessage });
    } finally {
      setLoading(false);
    }
  }, [ngoFilter, roleFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleDecision = async (ngoId, action, rejectionReason = '') => {
    if (action === 'reject' && !rejectionReason.trim()) {
      showNotice('warning', 'Please provide a rejection reason.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await adminAPI.verifyNgo(ngoId, { action, rejectionReason });
      setReviewModal({ open: false, ngo: null, reason: '' });
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {section === 'verifications' && 'NGO Verification Center'}
          {section === 'users' && 'Platform Users'}
          {section === 'donations' && 'Events & Donations Monitor'}
          {section === 'audit' && 'System Audit Logs'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {section === 'verifications' && 'Inspect NGO registrations and uploaded documents before approving.'}
          {section === 'users' && 'Overview of all registered donors, NGOs, and admins.'}
          {section === 'donations' && 'Monitor all platform donations including expired audit logs.'}
          {section === 'audit' && 'Immutable accountability trail of critical admin and system actions.'}
        </p>
      </div>

      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      {section === 'verifications' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total NGOs" value={ngoCounts.total} icon={Building2} tone="slate" />
            <StatCard label="Pending Review" value={ngoCounts.pending} icon={ShieldAlert} tone="amber" />
            <StatCard label="Verified NGOs" value={ngoCounts.verified} icon={ShieldCheck} tone="emerald" />
            <StatCard label="Rejected" value={ngoCounts.rejected} icon={ShieldX} tone="rose" />
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">NGO Applications</h2>
              <div className="flex gap-1.5">
                {['all', 'pending', 'verified', 'rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setNgoFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      ngoFilter === st ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <LoadingSpinner />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Organization</th>
                      <th className="px-5 py-3">Registration #</th>
                      <th className="px-5 py-3">Docs</th>
                      <th className="px-5 py-3">Submitted</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {ngos.map((ngo) => (
                      <tr key={ngo._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{ngo.organizationName || ngo.name}</p>
                          <p className="text-xs text-slate-500">{ngo.email}</p>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700">
                          {ngo.ngoVerification?.registrationNumber || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {(ngo.ngoVerification?.documentUrls || []).length} file(s)
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDate(ngo.ngoVerification?.submittedAt || ngo.createdAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={ngo.ngoVerification?.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setReviewModal({
                                open: true,
                                ngo,
                                reason: ngo.ngoVerification?.rejectionReason || '',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" /> Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {section === 'users' && (
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Registered Accounts</h2>
            <div className="flex gap-1.5">
              {['all', 'donor', 'ngo', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    roleFilter === r ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name / Organization</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role / Type</th>
                  <th className="px-5 py-3">Verification</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      {u.organizationName && <p className="text-xs text-slate-500">{u.organizationName}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">
                      {capitalize(u.role)}
                      {u.donorType ? ` · ${capitalize(u.donorType)}` : ''}
                    </td>
                    <td className="px-5 py-3.5">
                      {u.role === 'ngo' ? (
                        <StatusBadge status={u.ngoVerification?.status} />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'donations' && (
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">All Donations ({donations.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Food Item</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Qty</th>
                    <th className="px-5 py-3">Deadline</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {donations.map((d) => (
                    <tr key={d._id}>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{d.foodName}</p>
                        <p className="text-xs text-slate-500">
                          {d.donorId?.organizationName || d.donorId?.name}
                          {d.eventId?.title ? ` · Event: ${d.eventId.title}` : ' · Direct'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5"><FoodTypeBadge foodType={d.foodType} /></td>
                      <td className="px-5 py-3.5 font-medium">{d.quantity} {d.unit}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{formatDateTime(d.pickupDeadline)}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={d.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/donations/${d._id}`} className="text-xs font-semibold text-emerald-700 hover:underline">
                          Details →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">Linked Events ({events.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Event</th>
                    <th className="px-5 py-3">Donor</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Donations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {events.map((ev) => (
                    <tr key={ev._id}>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{ev.title}</td>
                      <td className="px-5 py-3.5 text-slate-600">{ev.organizerId?.organizationName || ev.organizerId?.name}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(ev.eventDate)}</td>
                      <td className="px-5 py-3.5 text-xs">{ev.stats?.totalDonations || 0} total</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {section === 'audit' && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Audit Trail ({auditLogs.length} entries)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {auditLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-xs text-slate-500">{formatDateTime(log.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {log.actorId?.name || 'System'} ({capitalize(log.actorRole)})
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-800">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={reviewModal.open}
        onClose={() => setReviewModal({ open: false, ngo: null, reason: '' })}
        title={reviewModal.ngo?.organizationName || reviewModal.ngo?.name || 'Review NGO'}
        subtitle="Inspect submitted NGO details and documents."
      >
        {reviewModal.ngo && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <StatusBadge status={reviewModal.ngo.ngoVerification?.status} className="mt-1" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Registration ID</p>
                <p className="mt-1 font-mono text-xs font-semibold text-slate-900">
                  {reviewModal.ngo.ngoVerification?.registrationNumber || '—'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Uploaded Documents</p>
                {(reviewModal.ngo.ngoVerification?.documentUrls || []).length === 0 ? (
                  <p className="mt-1 text-xs text-slate-400">No documents uploaded yet.</p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {reviewModal.ngo.ngoVerification.documentUrls.map((url, idx) => (
                      <a
                        key={url}
                        href={toAssetUrl(url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" /> Document #{idx + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Mission</p>
                <p className="text-xs text-slate-700">
                  {reviewModal.ngo.ngoVerification?.description || '—'}
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Rejection Reason (required if rejecting)
              </label>
              <textarea
                rows={2}
                value={reviewModal.reason}
                onChange={(e) => setReviewModal({ ...reviewModal, reason: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDecision(reviewModal.ngo._id, 'reject', reviewModal.reason)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                <XCircle className="h-4 w-4" /> Reject NGO
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDecision(reviewModal.ngo._id, 'approve')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Verify &amp; Approve
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
