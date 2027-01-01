import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Package,
  ClipboardList,
  Plus,
  CheckCircle2,
  XCircle,
  PackageCheck,
  UtensilsCrossed,
  Clock,
  MapPin,
  Eye,
  Trash2,
  Ban,
  Upload,
} from 'lucide-react';
import { eventAPI, donationAPI, requestAPI, dashboardAPI, uploadAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { StatusBadge, FoodTypeBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { LoadingSpinner, Alert } from '../components/Feedback';
import { formatDate, formatDateTime, timeUntil, toDatetimeLocal, toAssetUrl } from '../utils/format';

export function DonorDashboard({ section = 'overview' }) {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, request: null, reason: '' });
  const [donationFilter, setDonationFilter] = useState('all');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    eventDate: toDatetimeLocal(new Date(Date.now() + 2 * 3600000)),
    location: user?.address || '',
    expectedAttendees: '',
  });

  const [donationForm, setDonationForm] = useState({
    eventId: '',
    foodName: '',
    description: '',
    foodType: 'vegetarian',
    quantity: '',
    unit: 'servings',
    imageUrl: '',
    preparedAt: toDatetimeLocal(new Date()),
    pickupDeadline: toDatetimeLocal(new Date(Date.now() + 6 * 3600000)),
    location: user?.address || '',
    city: user?.location?.city || '',
    area: user?.location?.area || '',
    pickupInstructions: '',
    storageInstructions: '',
    allergens: '',
    handlingNotes: '',
    donorConfirmedFresh: true,
  });

  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, donRes, reqRes, impRes] = await Promise.all([
        eventAPI.list({ mine: true }),
        donationAPI.list({ mine: true }),
        requestAPI.list(),
        dashboardAPI.getImpact(),
      ]);
      setEvents(evRes.data.data.events);
      setDonations(donRes.data.data.donations);
      setRequests(reqRes.data.data.requests);
      setSummary(impRes.data.data.roleSummary);
    } catch (err) {
      setFeedback({ type: 'error', text: err.friendlyMessage });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const { data } = await uploadAPI.foodImage(file);
      setDonationForm((prev) => ({ ...prev, imageUrl: data.data.imageUrl }));
      showNotice('success', 'Food image uploaded!');
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await eventAPI.create({
        ...eventForm,
        eventDate: new Date(eventForm.eventDate).toISOString(),
        expectedAttendees: Number(eventForm.expectedAttendees) || 0,
      });
      setEventModalOpen(false);
      setEventForm({
        title: '',
        description: '',
        eventDate: toDatetimeLocal(new Date(Date.now() + 2 * 3600000)),
        location: user?.address || '',
        expectedAttendees: '',
      });
      showNotice('success', 'Event created successfully.');
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Delete this event? This works only if no donations are linked.')) return;
    try {
      await eventAPI.remove(eventId);
      showNotice('success', 'Event deleted.');
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleCreateDonation = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await donationAPI.create({
        ...donationForm,
        eventId: donationForm.eventId || null,
        quantity: Number(donationForm.quantity),
        preparedAt: new Date(donationForm.preparedAt).toISOString(),
        pickupDeadline: new Date(donationForm.pickupDeadline).toISOString(),
      });
      setDonationModalOpen(false);
      setDonationForm({
        eventId: '',
        foodName: '',
        description: '',
        foodType: 'vegetarian',
        quantity: '',
        unit: 'servings',
        imageUrl: '',
        preparedAt: toDatetimeLocal(new Date()),
        pickupDeadline: toDatetimeLocal(new Date(Date.now() + 6 * 3600000)),
        location: user?.address || '',
        city: user?.location?.city || '',
        area: user?.location?.area || '',
        pickupInstructions: '',
        storageInstructions: '',
        allergens: '',
        handlingNotes: '',
        donorConfirmedFresh: true,
      });
      showNotice('success', 'Surplus food donation published and visible to verified NGOs!');
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelDonation = async (donationId) => {
    const reason = window.prompt('Reason for cancelling this donation:', 'Food no longer available');
    if (reason === null) return;
    try {
      const { data } = await donationAPI.cancel(donationId, reason);
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleApprove = async (requestId) => {
    try {
      const { data } = await requestAPI.approve(requestId);
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice(err.response?.data?.autoRejected ? 'warning' : 'error', err.friendlyMessage);
      await loadData();
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectModal.request) return;
    try {
      const { data } = await requestAPI.reject(rejectModal.request._id, rejectModal.reason);
      setRejectModal({ open: false, request: null, reason: '' });
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleComplete = async (requestId) => {
    try {
      const { data } = await requestAPI.confirmComplete(requestId);
      showNotice('success', data.message);
      await loadData();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  if (loading) return <LoadingSpinner label="Loading donor workspace..." />;

  const filteredDonations =
    donationFilter === 'all'
      ? donations
      : donations.filter((d) => d.status === donationFilter);

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const collectedRequests = requests.filter((r) => r.status === 'collected');

  const pageTitles = {
    overview: { title: 'Donor Dashboard', sub: 'Publish surplus food anytime — linking an event is completely optional.' },
    events: { title: 'Events (Optional)', sub: 'Optionally group donations under an event (tech fest, wedding, summit, etc.).' },
    donations: { title: 'My Donations', sub: 'Track all published donations — including expired listings for audit.' },
    requests: { title: 'NGO Requests', sub: 'Approve or reject requests. Competing requests remain pending as backups.' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {pageTitles[section]?.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{pageTitles[section]?.sub}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setEventModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
          <button
            type="button"
            onClick={() => setDonationModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Publish Donation
          </button>
        </div>
      </div>

      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      {section === 'overview' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Donations Published" value={summary?.myDonations ?? donations.length} icon={Package} tone="emerald" />
          <StatCard label="Pending Requests" value={summary?.myPendingRequests ?? pendingRequests.length} icon={ClipboardList} tone="amber" />
          <StatCard label="Servings Completed" value={summary?.myServingsDonated ?? 0} subtext="Handover confirmed" icon={UtensilsCrossed} tone="teal" />
          <StatCard label="Linked Events" value={summary?.myEvents ?? events.length} subtext="Optional grouping" icon={Calendar} tone="indigo" />
        </div>
      )}

      {section === 'overview' && collectedRequests.length > 0 && (
        <Alert type="info" className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <strong>{collectedRequests.length} pickup(s)</strong> marked collected by NGOs and awaiting your handover confirmation.
          </span>
          <Link to="/donor/requests" className="font-semibold underline">
            Review now →
          </Link>
        </Alert>
      )}

      {(section === 'events' || section === 'overview') && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">Your Events (Optional)</h2>
            {section === 'overview' && (
              <Link to="/donor/events" className="text-xs font-semibold text-emerald-700 hover:underline">
                Manage events
              </Link>
            )}
          </div>
          {events.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No events linked yet — you can still click <strong>Publish Donation</strong> anytime without creating an event!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
              {events.map((ev) => (
                <div key={ev._id} className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">{ev.title}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {ev.location}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {formatDate(ev.eventDate)} · {ev.expectedAttendees} expected
                      </p>
                    </div>
                    {ev.stats?.totalDonations === 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev._id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete event"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {ev.stats?.totalDonations || 0} donations
                    </span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      {ev.stats?.activeDonations || 0} active
                    </span>
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 font-medium text-teal-700">
                      {ev.stats?.completedDonations || 0} completed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(section === 'donations' || section === 'overview') && (
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Published Donations</h2>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'available', 'requested', 'approved', 'collected', 'completed', 'expired'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setDonationFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                    donationFilter === st
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Food &amp; Source</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Qty</th>
                  <th className="px-5 py-3">Deadline</th>
                  <th className="px-5 py-3">Requests</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDonations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                      No donations match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredDonations.map((d) => (
                    <tr key={d._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {d.imageUrl && (
                            <img
                              src={toAssetUrl(d.imageUrl)}
                              alt={d.foodName}
                              className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-slate-900">{d.foodName}</p>
                            <p className="text-xs text-slate-500">
                              {d.eventId?.title ? `Event: ${d.eventId.title}` : 'Direct surplus donation'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5"><FoodTypeBadge foodType={d.foodType} /></td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">{d.quantity} {d.unit}</td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-medium text-slate-700">{formatDateTime(d.pickupDeadline)}</p>
                        <p className={`text-[11px] font-medium ${d.isPastDeadline ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {timeUntil(d.pickupDeadline)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {d.requestSummary?.totalRequests || 0} total
                        {d.requestSummary?.pendingRequests > 0 && (
                          <span className="ml-1 font-semibold text-amber-700">
                            ({d.requestSummary.pendingRequests} pending)
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={d.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/donations/${d._id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </Link>
                          {['available', 'requested', 'approved'].includes(d.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelDonation(d._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                            >
                              <Ban className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(section === 'requests' || section === 'overview') && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">Incoming NGO Requests</h2>
            <p className="text-xs text-slate-500">
              One NGO can be approved per donation; competing requests stay pending as backups unless criteria fail.
            </p>
          </div>
          {requests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No NGO requests yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">NGO</th>
                    <th className="px-5 py-3">Donation</th>
                    <th className="px-5 py-3">Requested Qty</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {requests.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{r.ngoId?.organizationName || r.ngoId?.name}</p>
                        <p className="text-xs text-slate-500">{r.ngoId?.phone || r.ngoId?.email}</p>
                        {r.note && <p className="mt-0.5 text-xs italic text-slate-500">&ldquo;{r.note}&rdquo;</p>}
                      </td>
                      <td className="px-5 py-3.5">
                        <Link to={`/donations/${r.donationId?._id}`} className="font-medium text-emerald-700 hover:underline">
                          {r.donationId?.foodName || '—'}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Donation: <span className="font-medium capitalize">{r.donationId?.status}</span>
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {r.requestedQuantity} {r.donationId?.unit || 'servings'}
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
                          {r.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(r._id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectModal({ open: true, request: r, reason: '' })}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {r.status === 'collected' && (
                            <button
                              type="button"
                              onClick={() => handleComplete(r._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <PackageCheck className="h-3.5 w-3.5" /> Confirm Handover
                            </button>
                          )}
                          {r.status === 'approved' && (
                            <Link to="/pickups" className="text-xs font-semibold text-blue-700 hover:underline">
                              Track pickup →
                            </Link>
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

      {/* Create Event Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title="Create Event (Optional)"
        subtitle="Useful if you want to group multiple surplus listings under one event."
      >
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Event Title *</label>
            <input
              type="text"
              required
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Event Date &amp; Time *</label>
              <input
                type="datetime-local"
                required
                value={eventForm.eventDate}
                onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Expected Attendees</label>
              <input
                type="number"
                min="0"
                value={eventForm.expectedAttendees}
                onChange={(e) => setEventForm({ ...eventForm, expectedAttendees: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Location *</label>
            <input
              type="text"
              required
              value={eventForm.location}
              onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEventModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Create Event'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Publish Donation Modal */}
      <Modal
        open={donationModalOpen}
        onClose={() => setDonationModalOpen(false)}
        title="Publish Surplus Food Donation"
        subtitle="Event linking is optional — include accurate preparation and storage details."
        size="lg"
      >
        <form onSubmit={handleCreateDonation} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Link to Event (Optional)</label>
            <select
              value={donationForm.eventId}
              onChange={(e) => {
                const chosen = events.find((ev) => ev._id === e.target.value);
                setDonationForm({
                  ...donationForm,
                  eventId: e.target.value,
                  location: chosen?.location || donationForm.location,
                });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">None — direct surplus donation</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} ({formatDate(ev.eventDate)})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Food Name *</label>
            <input
              type="text"
              required
              value={donationForm.foodName}
              onChange={(e) => setDonationForm({ ...donationForm, foodName: e.target.value })}
              placeholder="e.g. Dal Tadka & Jeera Rice Trays"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Food Type *</label>
            <select
              value={donationForm.foodType}
              onChange={(e) => setDonationForm({ ...donationForm, foodType: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non-vegetarian">Non-Vegetarian</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Quantity *</label>
              <input
                type="number"
                required
                min="1"
                value={donationForm.quantity}
                onChange={(e) => setDonationForm({ ...donationForm, quantity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Unit</label>
              <input
                type="text"
                value={donationForm.unit}
                onChange={(e) => setDonationForm({ ...donationForm, unit: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Prepared At *</label>
            <input
              type="datetime-local"
              required
              value={donationForm.preparedAt}
              onChange={(e) => setDonationForm({ ...donationForm, preparedAt: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Pickup Deadline / Best Before *</label>
            <input
              type="datetime-local"
              required
              value={donationForm.pickupDeadline}
              onChange={(e) => setDonationForm({ ...donationForm, pickupDeadline: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">City</label>
            <input
              type="text"
              value={donationForm.city}
              onChange={(e) => setDonationForm({ ...donationForm, city: e.target.value })}
              placeholder="Hyderabad"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Area</label>
            <input
              type="text"
              value={donationForm.area}
              onChange={(e) => setDonationForm({ ...donationForm, area: e.target.value })}
              placeholder="Banjara Hills"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Pickup Address *</label>
            <input
              type="text"
              required
              value={donationForm.location}
              onChange={(e) => setDonationForm({ ...donationForm, location: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Storage Instructions</label>
            <input
              type="text"
              value={donationForm.storageInstructions}
              onChange={(e) => setDonationForm({ ...donationForm, storageInstructions: e.target.value })}
              placeholder="Kept warm in sealed containers"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Allergens</label>
            <input
              type="text"
              value={donationForm.allergens}
              onChange={(e) => setDonationForm({ ...donationForm, allergens: e.target.value })}
              placeholder="Dairy, Nuts, Gluten, or None"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          {/* Food Image Upload */}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Food Photo (optional, JPG/PNG/WEBP ≤ 5 MB)</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50">
                <Upload className="h-4 w-4 text-emerald-600" />
                {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {donationForm.imageUrl && (
                <img
                  src={toAssetUrl(donationForm.imageUrl)}
                  alt="Preview"
                  className="h-12 w-12 rounded-lg object-cover ring-1 ring-emerald-300"
                />
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Pickup Instructions</label>
            <textarea
              rows={2}
              value={donationForm.pickupInstructions}
              onChange={(e) => setDonationForm({ ...donationForm, pickupInstructions: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <input
                type="checkbox"
                required
                checked={donationForm.donorConfirmedFresh}
                onChange={(e) => setDonationForm({ ...donationForm, donorConfirmedFresh: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
              />
              <span>
                I confirm this food was freshly prepared and stored hygienically to the best of my knowledge.
                (FoodBridge does not automatically certify food safety.)
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" onClick={() => setDonationModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving || uploadingImage} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              {saving ? 'Publishing...' : 'Publish Donation'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={rejectModal.open}
        onClose={() => setRejectModal({ open: false, request: null, reason: '' })}
        title="Reject NGO Request"
        subtitle="Other pending requests on this donation will remain active."
        size="sm"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <textarea
            rows={3}
            value={rejectModal.reason}
            onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
            placeholder="Reason (optional)"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal({ open: false, request: null, reason: '' })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700">
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
