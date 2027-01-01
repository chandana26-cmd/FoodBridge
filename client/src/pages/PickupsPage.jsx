import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Truck, PackageCheck, HeartHandshake, MapPin, Clock, Plus } from 'lucide-react';
import { pickupAPI, requestAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { LoadingSpinner, EmptyState, Alert } from '../components/Feedback';
import { formatDateTime, toDatetimeLocal } from '../utils/format';

export function PickupsPage() {
  const { user } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [approvedRequests, setApprovedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [scheduleModal, setScheduleModal] = useState({
    open: false,
    requestId: '',
    scheduledPickupTime: toDatetimeLocal(new Date(Date.now() + 60 * 60 * 1000)),
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
    vehicleInfo: '',
  });
  const [distModal, setDistModal] = useState({
    open: false,
    pickup: null,
    beneficiariesCount: '',
    distributionNotes: '',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, rRes] = await Promise.all([
        pickupAPI.list(),
        requestAPI.list({ status: 'approved' }),
      ]);
      setPickups(pRes.data.data.pickups || []);
      setApprovedRequests(rRes.data.data.requests || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.friendlyMessage });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await pickupAPI.schedule({
        requestId: scheduleModal.requestId,
        scheduledPickupTime: new Date(scheduleModal.scheduledPickupTime).toISOString(),
        contactName: scheduleModal.contactName,
        contactPhone: scheduleModal.contactPhone,
        vehicleInfo: scheduleModal.vehicleInfo,
      });
      setScheduleModal((prev) => ({ ...prev, open: false, vehicleInfo: '' }));
      showNotice('success', 'Pickup scheduled and other party notified!');
      await load();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleCollected = async (id) => {
    try {
      const { data } = await pickupAPI.markCollected(id);
      showNotice('success', data.message);
      await load();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleHandover = async (id) => {
    try {
      const { data } = await pickupAPI.confirmHandover(id);
      showNotice('success', data.message);
      await load();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    }
  };

  const handleDistribute = async (e) => {
    e.preventDefault();
    if (!distModal.pickup) return;
    setSaving(true);
    try {
      const { data } = await pickupAPI.confirmDistribution(distModal.pickup._id, {
        beneficiariesCount: Number(distModal.beneficiariesCount) || 0,
        distributionNotes: distModal.distributionNotes,
      });
      setDistModal({ open: false, pickup: null, beneficiariesCount: '', distributionNotes: '' });
      showNotice('success', data.message);
      await load();
    } catch (err) {
      showNotice('error', err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  // Approved requests that do not have a pickup record yet
  const pickupReqIds = new Set(pickups.map((p) => String(p.requestId?._id || p.requestId)));
  const unscheduledApproved = approvedRequests.filter((r) => !pickupReqIds.has(String(r._id)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Pickups &amp; Distribution
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track the full logistics loop: Scheduled → Collected → Handed Over → Distributed.
          </p>
        </div>
        {unscheduledApproved.length > 0 && (
          <button
            type="button"
            onClick={() =>
              setScheduleModal({
                open: true,
                requestId: unscheduledApproved[0]._id,
                scheduledPickupTime: toDatetimeLocal(new Date(Date.now() + 3600000)),
                contactName: user?.name || '',
                contactPhone: user?.phone || '',
                vehicleInfo: '',
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" /> Schedule Pickup ({unscheduledApproved.length})
          </button>
        )}
      </div>

      {feedback && <Alert type={feedback.type}>{feedback.text}</Alert>}

      {loading ? (
        <LoadingSpinner label="Loading pickups..." />
      ) : pickups.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No pickups scheduled yet"
          description="Once a donor approves an NGO request, schedule the pickup time here to track collection and distribution."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pickups.map((p) => (
            <div key={p._id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    to={`/donations/${p.donationId?._id}`}
                    className="font-display text-base font-bold text-slate-900 hover:text-emerald-700 hover:underline"
                  >
                    {p.donationId?.foodName || 'Donation'}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {p.requestId?.requestedQuantity || p.donationId?.quantity}{' '}
                    {p.donationId?.unit || 'servings'}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Scheduled: <strong className="text-slate-800">{formatDateTime(p.scheduledPickupTime)}</strong>
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {p.pickupLocation}
                </p>
                <p>
                  Donor: <strong>{p.donorId?.organizationName || p.donorId?.name}</strong> · NGO:{' '}
                  <strong>{p.ngoId?.organizationName || p.ngoId?.name}</strong>
                </p>
                {p.vehicleInfo && <p>Vehicle: {p.vehicleInfo}</p>}
                {p.status === 'distributed' && (
                  <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-medium text-emerald-800">
                    Reached <strong>{p.beneficiariesCount}</strong> beneficiaries
                    {p.distributionNotes ? ` — ${p.distributionNotes}` : ''}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                {(user?.role === 'ngo' || user?.role === 'admin') && p.status === 'scheduled' && (
                  <button
                    type="button"
                    onClick={() => handleCollected(p._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Truck className="h-3.5 w-3.5" /> Mark Collected
                  </button>
                )}
                {(user?.role === 'donor' || user?.role === 'admin') && p.status === 'collected' && (
                  <button
                    type="button"
                    onClick={() => handleHandover(p._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <PackageCheck className="h-3.5 w-3.5" /> Confirm Handover
                  </button>
                )}
                {(user?.role === 'ngo' || user?.role === 'admin') && p.status === 'handed_over' && (
                  <button
                    type="button"
                    onClick={() =>
                      setDistModal({
                        open: true,
                        pickup: p,
                        beneficiariesCount: String(p.requestId?.requestedQuantity || ''),
                        distributionNotes: '',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" /> Confirm Distribution
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      <Modal
        open={scheduleModal.open}
        onClose={() => setScheduleModal((prev) => ({ ...prev, open: false }))}
        title="Schedule Pickup"
        subtitle="Coordinate pickup time before the donation deadline."
        size="sm"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Approved Request *</label>
            <select
              required
              value={scheduleModal.requestId}
              onChange={(e) => setScheduleModal({ ...scheduleModal, requestId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {unscheduledApproved.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.donationId?.foodName} ({r.requestedQuantity} {r.donationId?.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Pickup Time *</label>
            <input
              type="datetime-local"
              required
              value={scheduleModal.scheduledPickupTime}
              onChange={(e) =>
                setScheduleModal({ ...scheduleModal, scheduledPickupTime: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Contact Name</label>
            <input
              type="text"
              value={scheduleModal.contactName}
              onChange={(e) => setScheduleModal({ ...scheduleModal, contactName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Contact Phone (+91)</label>
            <input
              type="tel"
              placeholder="+91 98480 11223"
              value={scheduleModal.contactPhone}
              onChange={(e) => setScheduleModal({ ...scheduleModal, contactPhone: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Vehicle / Volunteer Note</label>
            <input
              type="text"
              value={scheduleModal.vehicleInfo}
              onChange={(e) => setScheduleModal({ ...scheduleModal, vehicleInfo: e.target.value })}
              placeholder="e.g. Insulated van TS-09-FB-1024"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleModal((prev) => ({ ...prev, open: false }))} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              {saving ? 'Scheduling...' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Distribution Modal */}
      <Modal
        open={distModal.open}
        onClose={() => setDistModal({ open: false, pickup: null, beneficiariesCount: '', distributionNotes: '' })}
        title="Confirm Community Distribution"
        subtitle="Record how many people received the rescued food."
        size="sm"
      >
        <form onSubmit={handleDistribute} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Beneficiaries Reached *</label>
            <input
              type="number"
              required
              min="1"
              value={distModal.beneficiariesCount}
              onChange={(e) => setDistModal({ ...distModal, beneficiariesCount: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Distribution Notes</label>
            <textarea
              rows={3}
              value={distModal.distributionNotes}
              onChange={(e) => setDistModal({ ...distModal, distributionNotes: e.target.value })}
              placeholder="e.g. Distributed at Madhapur shelter home evening meal."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDistModal({ open: false, pickup: null, beneficiariesCount: '', distributionNotes: '' })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              {saving ? 'Saving...' : 'Confirm Distribution'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
