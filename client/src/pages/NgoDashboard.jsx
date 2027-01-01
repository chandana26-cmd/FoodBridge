import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Package,
  Truck,
  XCircle,
  Eye,
  Upload,
  FileText,
} from 'lucide-react';
import { donationAPI, requestAPI, authAPI, uploadAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, FoodTypeBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { LoadingSpinner, EmptyState, Alert } from '../components/Feedback';
import { formatDateTime, timeUntil, capitalize, toAssetUrl } from '../utils/format';

export function NgoDashboard({ section = 'browse' }) {
  const { user, refreshUser } = useAuth();
  const verification = user?.ngoVerification || { status: 'pending', documentUrls: [] };
  const isVerified = verification.status === 'verified';

  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [foodTypeFilter, setFoodTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [requestModal, setRequestModal] = useState({ open: false, donation: null, qty: '', note: '' });
  const [submitting, setSubmitting] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [resubmitForm, setResubmitForm] = useState({
    organizationName: user?.organizationName || '',
    registrationNumber: verification.registrationNumber || '',
    phone: user?.phone || '',
    address: user?.address || '',
    capacity: verification.capacity || '',
    description: verification.description || '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [donRes, reqRes] = await Promise.all([
        donationAPI.list({
          status: statusFilter !== 'all' ? statusFilter : undefined,
          foodType: foodTypeFilter !== 'all' ? foodTypeFilter : undefined,
          city: cityFilter.trim() || undefined,
          search: search.trim() || undefined,
        }),
        requestAPI.list(),
      ]);
      setDonations(donRes.data.data.donations);
      setRequests(reqRes.data.data.requests);
    } catch (err) {
      setFeedback({ type: 'error', text: err.friendlyMessage });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, foodTypeFilter, cityFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!requestModal.donation) return;
    setSubmitting(true);
    try {
      const { data } = await requestAPI.create({
        donationId: requestModal.donation._id,
        requestedQuantity: Number(requestModal.qty),
        note: requestModal.note,
      });
      setRequestModal({ open: false, donation: null, qty: '', note: '' });
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCollected = async (requestId) => {
    try {
      const { data } = await requestAPI.markCollected(requestId);
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleCancelRequest = async (requestId) => {
    const reason = window.prompt('Reason for cancelling (optional):', 'Unable to arrange pickup');
    if (reason === null) return;
    try {
      const { data } = await requestAPI.cancel(requestId, reason);
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      await uploadAPI.ngoDocument(file);
      await refreshUser();
      showNotice('success', 'Verification document uploaded for Admin review!');
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await authAPI.resubmitVerification({
        ...resubmitForm,
        capacity: Number(resubmitForm.capacity) || 0,
        documentUrls: verification.documentUrls || [],
      });
      await refreshUser();
      showNotice('success', data.message);
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const VerificationBanner = () => {
    if (verification.status === 'verified') return null;
    if (verification.status === 'pending') {
      return (
        <Alert type="warning" className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">NGO Verification Pending</p>
            <p className="mt-0.5 text-xs">
              You can browse donations now, but requesting food is locked until an Admin approves your registration ({verification.registrationNumber || 'N/A'}).
            </p>
          </div>
        </Alert>
      );
    }
    return (
      <Alert type="error" className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldX className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">NGO Verification Rejected</p>
            <p className="mt-0.5 text-xs">
              Reason: {verification.rejectionReason || 'Please update your details and resubmit.'}
            </p>
          </div>
        </div>
        <Link to="/ngo/verification" className="shrink-0 text-xs font-semibold underline">
          Resubmit details →
        </Link>
      </Alert>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {section === 'browse' && 'Browse Surplus Donations'}
          {section === 'requests' && 'My Food Requests'}
          {section === 'verification' && 'NGO Verification & Documents'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {section === 'browse' && 'Discover surplus meals from restaurants, hotels, hostels, and events.'}
          {section === 'requests' && 'Track your requests and schedule pickups once approved.'}
          {section === 'verification' && 'Upload official registration documents to speed up admin verification.'}
        </p>
      </div>

      <VerificationBanner />
      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      {section === 'browse' && (
        <>
          <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by food name, area, or location..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="City (e.g. Hyderabad)"
                className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="all">All Statuses (incl. Expired)</option>
                <option value="available">Available</option>
                <option value="requested">Requested</option>
                <option value="approved">Approved</option>
                <option value="completed">Completed</option>
                <option value="expired">Expired</option>
              </select>
              <select
                value={foodTypeFilter}
                onChange={(e) => setFoodTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="all">All Food Types</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Finding surplus donations..." />
          ) : donations.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No donations found"
              description="Try adjusting your city or status filters."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {donations.map((d) => {
                const canRequest =
                  isVerified &&
                  ['available', 'requested', 'approved'].includes(d.status) &&
                  !d.isPastDeadline &&
                  !['pending', 'approved', 'collected'].includes(d.myRequest?.status);

                return (
                  <div key={d._id} className="card flex flex-col justify-between overflow-hidden transition hover:border-emerald-300">
                    <div>
                      {d.imageUrl && (
                        <img
                          src={toAssetUrl(d.imageUrl)}
                          alt={d.foodName}
                          className="h-40 w-full object-cover"
                        />
                      )}
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <FoodTypeBadge foodType={d.foodType} />
                          <StatusBadge status={d.status} />
                        </div>
                        <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                          {d.foodName}
                        </h3>
                        <p className="text-xs font-medium text-emerald-700">
                          {d.donorId?.organizationName || d.donorId?.name}
                          {d.donorId?.donorType ? ` · ${capitalize(d.donorId.donorType)}` : ''}
                        </p>
                        {d.eventId?.title && (
                          <p className="text-[11px] text-slate-500">Event: {d.eventId.title}</p>
                        )}
                        {d.description && (
                          <p className="mt-2 line-clamp-2 text-sm text-slate-600">{d.description}</p>
                        )}

                        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                          <p className="font-semibold text-slate-900">
                            {d.quantity} {d.unit} available
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {d.area ? `${d.area}, ` : ''}{d.city || d.location}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {formatDateTime(d.pickupDeadline)}
                            <span className={`font-semibold ${d.isPastDeadline ? 'text-rose-600' : 'text-emerald-600'}`}>
                              ({timeUntil(d.pickupDeadline)})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Allergens: {d.foodSafety?.allergens || 'None specified'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-4">
                      <Link
                        to={`/donations/${d._id}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </Link>
                      {d.myRequest ? (
                        <div className="flex flex-1 items-center justify-end gap-2">
                          <span className="text-xs text-slate-500">Your request:</span>
                          <StatusBadge status={d.myRequest.status} />
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canRequest}
                          onClick={() =>
                            setRequestModal({
                              open: true,
                              donation: d,
                              qty: String(d.quantity),
                              note: '',
                            })
                          }
                          className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {!isVerified
                            ? 'Verification Required'
                            : d.status === 'approved'
                            ? 'Backup Request'
                            : d.isPastDeadline || !['available', 'requested'].includes(d.status)
                            ? 'Unavailable'
                            : 'Request Food'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {section === 'requests' && (
        <div className="card overflow-hidden">
          {loading ? (
            <LoadingSpinner />
          ) : requests.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No food requests yet.{' '}
              <Link to="/ngo" className="font-semibold text-emerald-700 hover:underline">
                Browse donations →
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Donation &amp; Pickup</th>
                    <th className="px-5 py-3">Servings</th>
                    <th className="px-5 py-3">Deadline</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {requests.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <Link to={`/donations/${r.donationId?._id}`} className="font-semibold text-emerald-700 hover:underline">
                          {r.donationId?.foodName || '—'}
                        </Link>
                        <p className="text-xs text-slate-500">{r.donationId?.location}</p>
                        {r.status === 'approved' && r.donationId?.pickupInstructions && (
                          <p className="mt-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800">
                            Pickup note: {r.donationId.pickupInstructions}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {r.requestedQuantity} {r.donationId?.unit || 'servings'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatDateTime(r.donationId?.pickupDeadline)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={r.status} />
                        {r.autoRejected && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">Auto-rejected</p>
                        )}
                        {r.rejectionReason && (
                          <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">{r.rejectionReason}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {r.status === 'approved' && (
                            <>
                              <Link
                                to="/pickups"
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                              >
                                <Clock className="h-3.5 w-3.5" /> Schedule Pickup
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleCollected(r._id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                              >
                                <Truck className="h-3.5 w-3.5" /> Collected
                              </button>
                            </>
                          )}
                          {['pending', 'approved'].includes(r.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelRequest(r._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                          {r.status === 'completed' && (
                            <span className="text-xs font-semibold text-teal-700">Counted in impact ✓</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === 'verification' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5">
            <div className="flex items-center gap-3">
              {verification.status === 'verified' ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-6 w-6" />
                </div>
              ) : verification.status === 'rejected' ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
                  <ShieldX className="h-6 w-6" />
                </div>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  <ShieldAlert className="h-6 w-6" />
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-slate-500">Current Status</p>
                <StatusBadge status={verification.status} className="mt-1" />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-700">Verification Documents</p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50">
                <Upload className="h-4 w-4 text-emerald-600" />
                {uploadingDoc ? 'Uploading...' : 'Upload PDF / Image'}
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={handleDocUpload}
                  className="hidden"
                />
              </label>
              <div className="mt-3 space-y-1.5">
                {(verification.documentUrls || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No documents uploaded yet.</p>
                ) : (
                  verification.documentUrls.map((url, idx) => (
                    <a
                      key={url}
                      href={toAssetUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" /> Document #{idx + 1}
                    </a>
                  ))
                )}
              </div>
            </div>

            {verification.rejectionReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <strong>Rejection Reason:</strong> {verification.rejectionReason}
              </div>
            )}
          </div>

          <div className="card p-6 lg:col-span-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              {verification.status === 'rejected'
                ? 'Update & Resubmit Verification Details'
                : 'Organization Details'}
            </h2>
            <form onSubmit={handleResubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Organization Name</label>
                <input
                  type="text"
                  disabled={verification.status === 'verified'}
                  value={resubmitForm.organizationName}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, organizationName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Registration Number *</label>
                <input
                  type="text"
                  required
                  disabled={verification.status === 'verified'}
                  value={resubmitForm.registrationNumber}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, registrationNumber: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Phone (+91)</label>
                <input
                  type="tel"
                  disabled={verification.status === 'verified'}
                  placeholder="+91 98480 11223"
                  value={resubmitForm.phone}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Daily Capacity</label>
                <input
                  type="number"
                  min="0"
                  disabled={verification.status === 'verified'}
                  value={resubmitForm.capacity}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, capacity: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Address</label>
                <input
                  type="text"
                  disabled={verification.status === 'verified'}
                  value={resubmitForm.address}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Mission &amp; Coverage</label>
                <textarea
                  rows={3}
                  disabled={verification.status === 'verified'}
                  value={resubmitForm.description}
                  onChange={(e) => setResubmitForm({ ...resubmitForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              {verification.status !== 'verified' && (
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit for Admin Review'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      <Modal
        open={requestModal.open}
        onClose={() => setRequestModal({ open: false, donation: null, qty: '', note: '' })}
        title="Request Food Donation"
        subtitle={requestModal.donation ? `${requestModal.donation.foodName} (max ${requestModal.donation.quantity} ${requestModal.donation.unit})` : ''}
        size="sm"
      >
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Servings Needed *</label>
            <input
              type="number"
              required
              min="1"
              max={requestModal.donation?.quantity || 1}
              value={requestModal.qty}
              onChange={(e) => setRequestModal({ ...requestModal, qty: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Pickup Note (optional)</label>
            <textarea
              rows={3}
              value={requestModal.note}
              onChange={(e) => setRequestModal({ ...requestModal, note: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRequestModal({ open: false, donation: null, qty: '', note: '' })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              {submitting ? 'Sending...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
