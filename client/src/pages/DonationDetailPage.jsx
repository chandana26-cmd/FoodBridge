import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  History,
} from 'lucide-react';
import { donationAPI, requestAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, FoodTypeBadge } from '../components/Badges';
import { LoadingSpinner, Alert } from '../components/Feedback';
import { formatDateTime, timeUntil, capitalize, toAssetUrl } from '../utils/format';

export function DonationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [donation, setDonation] = useState(null);
  const [requests, setRequests] = useState([]);
  const [pickup, setPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await donationAPI.get(id);
      setDonation(data.data.donation);
      setRequests(data.data.requests);
      setPickup(data.data.pickup || null);
    } catch (err) {
      setFeedback({ type: 'error', text: err.friendlyMessage });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (fn, successFallback) => {
    try {
      const { data } = await fn();
      setFeedback({ type: 'success', text: data.message || successFallback });
      await load();
    } catch (err) {
      setFeedback({
        type: err.response?.data?.autoRejected ? 'warning' : 'error',
        text: err.friendlyMessage,
      });
      await load();
    }
  };

  if (loading) return <LoadingSpinner label="Loading donation details..." />;
  if (!donation) return <Alert type="error">{feedback?.text || 'Donation not found.'}</Alert>;

  const isDonorOwner =
    user?.role === 'admin' || String(donation.donorId?._id) === String(user?._id);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          {donation.imageUrl && (
            <img
              src={toAssetUrl(donation.imageUrl)}
              alt={donation.foodName}
              className="h-60 w-full object-cover"
            />
          )}
          <div className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <FoodTypeBadge foodType={donation.foodType} />
              <StatusBadge status={donation.status} />
              <span className={`text-xs font-semibold ${donation.isPastDeadline ? 'text-rose-600' : 'text-emerald-600'}`}>
                {timeUntil(donation.pickupDeadline)}
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
              {donation.foodName}
            </h1>
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {donation.eventId?.title ? `Event: ${donation.eventId.title}` : 'Direct surplus donation'}
            </p>
            {donation.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{donation.description}</p>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Quantity</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {donation.quantity} {donation.unit}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Prepared At</p>
                <p className="mt-0.5 text-slate-800">{formatDateTime(donation.preparedAt)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Pickup Deadline</p>
                <p className="mt-0.5 font-semibold text-slate-900">{formatDateTime(donation.pickupDeadline)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Location</p>
                <p className="mt-0.5 flex items-center gap-1 text-slate-800">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {donation.location}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Storage Instructions</p>
                <p className="mt-0.5 text-slate-700">
                  {donation.foodSafety?.storageInstructions || 'Standard safe transport'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Allergens</p>
                <p className="mt-0.5 flex items-center gap-1 text-slate-700">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />{' '}
                  {donation.foodSafety?.allergens || 'None specified'}
                </p>
              </div>
              {donation.pickupInstructions && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-slate-500">Pickup Instructions</p>
                  <p className="mt-0.5 text-slate-800">{donation.pickupInstructions}</p>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Please inspect temperature, packaging, and smell at handover. FoodBridge does not automatically certify food safety.
              </span>
            </div>

            {pickup && (
              <div className="mt-5 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-sky-900">Pickup Logistics</p>
                  <p className="text-xs text-sky-800">
                    Scheduled: {formatDateTime(pickup.scheduledPickupTime)} · Status:{' '}
                    <strong>{capitalize(pickup.status)}</strong>
                  </p>
                </div>
                <Link to="/pickups" className="text-xs font-semibold text-sky-900 underline">
                  Manage pickup →
                </Link>
              </div>
            )}

            <div className="mt-6">
              <h2 className="font-display text-base font-bold text-slate-900">
                {isDonorOwner ? `NGO Requests (${requests.length})` : 'Your Request Status'}
              </h2>
              {requests.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No requests recorded for this donation.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {requests.map((r) => (
                    <div key={r._id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900">
                              {r.ngoId?.organizationName || r.ngoId?.name}
                            </p>
                            <StatusBadge status={r.status} />
                            {r.autoRejected && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                Auto-rejected
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Requested <strong>{r.requestedQuantity} {donation.unit}</strong>
                            {r.note ? ` · "${r.note}"` : ''}
                          </p>
                          {r.rejectionReason && (
                            <p className="mt-1 text-xs text-rose-600">{r.rejectionReason}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {isDonorOwner && r.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => runAction(() => requestAPI.approve(r._id))}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => runAction(() => requestAPI.reject(r._id, 'Rejected by donor'))}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {isDonorOwner && r.status === 'collected' && (
                            <button
                              type="button"
                              onClick={() => runAction(() => requestAPI.confirmComplete(r._id))}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <PackageCheck className="h-3.5 w-3.5" /> Confirm Handover
                            </button>
                          )}
                          {user?.role === 'ngo' && r.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => runAction(() => requestAPI.markCollected(r._id))}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <Truck className="h-3.5 w-3.5" /> Mark Collected
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Donor Contact
            </h2>
            <p className="mt-3 font-semibold text-slate-900">
              {donation.donorId?.organizationName || donation.donorId?.name}
            </p>
            {donation.donorId?.donorType && (
              <p className="text-xs text-emerald-700">{capitalize(donation.donorId.donorType)}</p>
            )}
            <p className="mt-1 text-xs text-slate-500">{donation.donorId?.email}</p>
            {donation.donorId?.phone && (
              <p className="mt-1 text-xs text-slate-600">{donation.donorId.phone}</p>
            )}
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-slate-500" /> Status Traceability Log
            </h2>
            <ol className="mt-4 space-y-3 border-l-2 border-slate-200 pl-4">
              {(donation.statusHistory || []).map((entry, idx) => (
                <li key={idx} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-white" />
                  <p className="text-xs font-semibold text-slate-900">
                    {capitalize(entry.status)}
                  </p>
                  {entry.note && <p className="text-xs text-slate-500">{entry.note}</p>}
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" /> {formatDateTime(entry.changedAt)}
                    {entry.changedBy?.name ? ` · ${entry.changedBy.name}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
