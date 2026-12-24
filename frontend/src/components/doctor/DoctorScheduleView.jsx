import { useState } from 'react';
import { doctorApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function DoctorScheduleView({ doctor, mode = 'schedule', onUpdated }) {
  const [form, setForm] = useState({
    availableDays: doctor?.availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    start: doctor?.workingHours?.start || '09:00',
    end: doctor?.workingHours?.end || '17:00',
    breakStart: doctor?.breakTime?.start || '13:00',
    breakEnd: doctor?.breakTime?.end || '14:00',
    slotDurationMinutes: doctor?.slotDurationMinutes || 30,
    maxDailyAppointments: doctor?.maxDailyAppointments || 20,
    isAvailable: doctor?.isAvailable ?? true,
    leaveDate: '',
    leaveReason: '',
    blockDate: '',
    blockStart: '',
    blockEnd: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!doctor) return;
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        availableDays: form.availableDays,
        workingHours: { start: form.start, end: form.end },
        breakTime: { start: form.breakStart, end: form.breakEnd },
        slotDurationMinutes: Number(form.slotDurationMinutes),
        maxDailyAppointments: Number(form.maxDailyAppointments),
        isAvailable: form.isAvailable,
      };
      if (form.leaveDate) {
        payload.unavailableDates = [
          { date: form.leaveDate, reason: form.leaveReason || 'Leave' },
        ];
      }
      if (form.blockDate && form.blockStart && form.blockEnd) {
        payload.blockedSlots = [
          { date: form.blockDate, startTime: form.blockStart, endTime: form.blockEnd },
        ];
      }
      await doctorApi.updateSchedule(doctor.doctorId, payload);
      setSuccess('Schedule & availability updated successfully.');
      setForm((p) => ({ ...p, leaveDate: '', leaveReason: '', blockDate: '', blockStart: '', blockEnd: '' }));
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <h2 className="card-title" style={{ marginBottom: '1rem' }}>
        {mode === 'availability' ? 'Availability, Leaves & Blocked Slots' : 'Weekly Working Schedule'}
      </h2>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <form onSubmit={handleSave}>
        <div className="toggle-row" style={{ marginBottom: '1rem' }}>
          <div>
            <strong>Accepting Appointments</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Toggle your live availability on the Patient Portal
            </div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        <div className="form-group">
          <label>Working Days</label>
          <div className="slot-grid">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                className={`slot-btn ${form.availableDays.includes(day) ? 'selected' : ''}`}
                onClick={() => toggleDay(day)}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>Working Hours Start</label>
            <input
              type="time"
              value={form.start}
              onChange={(e) => setForm({ ...form, start: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Working Hours End</label>
            <input
              type="time"
              value={form.end}
              onChange={(e) => setForm({ ...form, end: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Break Start</label>
            <input
              type="time"
              value={form.breakStart}
              onChange={(e) => setForm({ ...form, breakStart: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Break End</label>
            <input
              type="time"
              value={form.breakEnd}
              onChange={(e) => setForm({ ...form, breakEnd: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Slot Duration (Minutes)</label>
            <input
              type="number"
              min="10"
              max="120"
              value={form.slotDurationMinutes}
              onChange={(e) => setForm({ ...form, slotDurationMinutes: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Daily Capacity</label>
            <input
              type="number"
              min="1"
              max="100"
              value={form.maxDailyAppointments}
              onChange={(e) => setForm({ ...form, maxDailyAppointments: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Add Leave / Unavailable Date</label>
            <input
              type="date"
              value={form.leaveDate}
              onChange={(e) => setForm({ ...form, leaveDate: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Leave Reason</label>
            <input
              value={form.leaveReason}
              onChange={(e) => setForm({ ...form, leaveReason: e.target.value })}
              placeholder="Medical Conference / Leave"
            />
          </div>
          <div className="form-group">
            <label>Block Specific Slot Date</label>
            <input
              type="date"
              value={form.blockDate}
              onChange={(e) => setForm({ ...form, blockDate: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Block Slot Start – End</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                type="time"
                value={form.blockStart}
                onChange={(e) => setForm({ ...form, blockStart: e.target.value })}
              />
              <input
                type="time"
                value={form.blockEnd}
                onChange={(e) => setForm({ ...form, blockEnd: e.target.value })}
              />
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving || !doctor}>
          {saving ? 'Saving...' : 'Save Schedule & Availability'}
        </button>
      </form>
    </div>
  );
}
