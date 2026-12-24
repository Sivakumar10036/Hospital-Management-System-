import { useEffect, useState } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { appointmentApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';
import LoadingSpinner from '../LoadingSpinner';

export default function BookAppointmentView({
  patient,
  doctors,
  preselectedDoctor,
  onBooked,
}) {
  const [department, setDepartment] = useState(
    preselectedDoctor?.department || preselectedDoctor?.specialization || ''
  );
  const [doctorId, setDoctorId] = useState(preselectedDoctor?.doctorId || '');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [consultationType, setConsultationType] = useState('In-person');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmedApt, setConfirmedApt] = useState(null);

  useEffect(() => {
    if (preselectedDoctor) {
      setDepartment(preselectedDoctor.department || preselectedDoctor.specialization || '');
      setDoctorId(preselectedDoctor.doctorId);
    }
  }, [preselectedDoctor]);

  const departments = [
    ...new Set(doctors.map((d) => d.department || d.specialization).filter(Boolean)),
  ];
  const filteredDoctors = department
    ? doctors.filter((d) => (d.department || d.specialization) === department)
    : [];
  const selectedDoctor = doctors.find((d) => d.doctorId === doctorId);

  const todayMin = new Date().toISOString().slice(0, 10);

  const loadSlots = async (targetDocId = doctorId, targetDate = appointmentDate) => {
    if (!targetDocId || !targetDate) return;
    setError('');
    setLoading(true);
    setSelectedSlot(null);
    try {
      const res = await appointmentApi.getAvailableSlots(targetDocId, targetDate);
      const list =
        res.data.allSlots ||
        (res.data.availableSlots || []).map((s) => ({
          ...s,
          available: true,
          reason: 'Available',
        }));
      setSlots(list);
      if ((res.data.availableSlots || []).length === 0 && res.data.reason) {
        setError(res.data.reason);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!patient) {
      setError('Please complete your Patient Profile first before booking.');
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await appointmentApi.book({
        patientId: patient.patientId,
        doctorId,
        appointmentDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        consultationType,
        reason,
      });
      setConfirmedApt(res.data.appointment);
      if (onBooked) await onBooked();
    } catch (err) {
      setError(`${err.message}. Refreshing alternative available slots...`);
      await loadSlots(doctorId, appointmentDate);
    } finally {
      setLoading(false);
    }
  };

  if (confirmedApt) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
        <CheckCircle2 size={44} color="var(--success)" style={{ marginBottom: '0.75rem' }} />
        <h2 style={{ marginBottom: '0.4rem' }}>Appointment Request Submitted!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Booking ID: <strong>{confirmedApt.appointmentId}</strong> — {confirmedApt.appointmentDate} at{' '}
          {confirmedApt.startTime} ({confirmedApt.consultationType}) • Status:{' '}
          <strong>{confirmedApt.status}</strong>
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setConfirmedApt(null);
            setSelectedSlot(null);
            setReason('');
            setDepartment('');
            setDoctorId('');
            setAppointmentDate('');
            setSlots([]);
          }}
        >
          Book Another Appointment
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="card-title" style={{ marginBottom: '1rem' }}>
        Book New Appointment
      </h2>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      {loading && <LoadingSpinner />}

      <form onSubmit={handleConfirm}>
        {/* Step 1: Department Blocks */}
        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
          <label>1. Select Department</label>
          <div className="dept-grid">
            {departments.map((dept) => {
              const count = doctors.filter(
                (d) => (d.department || d.specialization) === dept
              ).length;
              const isSelected = department === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  className={`dept-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    setDepartment(dept);
                    setDoctorId('');
                    setAppointmentDate('');
                    setSlots([]);
                    setSelectedSlot(null);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <Building2 size={16} />
                    <span>{dept}</span>
                  </div>
                  <span style={{ fontSize: '0.76rem', opacity: isSelected ? 0.9 : 0.7 }}>
                    {count} {count === 1 ? 'Doctor' : 'Doctors'} Available
                  </span>
                </button>
              );
            })}
          </div>
          {departments.length === 0 && (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              No departments available right now.
            </p>
          )}
        </div>

        {/* Step 2: Doctor, Date & Consultation Type (shown after Department is chosen) */}
        {department && (
          <div className="form-grid" style={{ marginBottom: '0.75rem' }}>
            <div className="form-group">
              <label>2. Select Doctor ({department})</label>
              <select
                required
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setSlots([]);
                  setSelectedSlot(null);
                  if (e.target.value && appointmentDate) {
                    loadSlots(e.target.value, appointmentDate);
                  }
                }}
              >
                <option value="">Choose a doctor...</option>
                {filteredDoctors.map((doc) => (
                  <option key={doc.doctorId} value={doc.doctorId}>
                    {doc.fullName} — {doc.specialization} (₹{doc.consultationFee})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>3. Select Appointment Date</label>
              <input
                type="date"
                min={todayMin}
                required
                value={appointmentDate}
                onChange={(e) => {
                  setAppointmentDate(e.target.value);
                  if (doctorId) loadSlots(doctorId, e.target.value);
                }}
              />
            </div>

            <div className="form-group">
              <label>4. Consultation Type</label>
              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
              >
                <option value="In-person">In-person</option>
                <option value="Online">Online</option>
              </select>
            </div>
          </div>
        )}

        {/* Step 3: Time Slots (shown after Doctor & Date are chosen) */}
        {department && doctorId && appointmentDate && (
          <div className="form-group">
            <label>5. Select Time Slot</label>
            <div className="slot-legend">
              <span className="slot-legend-item">
                <span className="slot-dot" style={{ background: '#10b981' }} /> Available
              </span>
              <span className="slot-legend-item">
                <span className="slot-dot" style={{ background: '#ef4444' }} /> Not Available
              </span>
              <span className="slot-legend-item">
                <span className="slot-dot" style={{ background: '#0f766e' }} /> Selected
              </span>
            </div>
            {slots.length > 0 ? (
              <div className="slot-grid">
                {slots.map((slot) => {
                  const isAvail = slot.available !== false;
                  const isSelected = selectedSlot?.startTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      disabled={!isAvail}
                      className={`slot-btn ${isSelected ? 'selected' : ''} ${!isAvail ? 'unavailable' : ''}`}
                      onClick={() => isAvail && setSelectedSlot(slot)}
                    >
                      <span>
                        {slot.startTime} – {slot.endTime}
                      </span>
                      <span className="slot-sub">
                        {isSelected ? 'Selected' : isAvail ? 'Available' : slot.reason || 'Unavailable'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                No time slots found for this date.
              </p>
            )}
          </div>
        )}

        {/* Step 4: Reason & Review (shown after a Time Slot is selected) */}
        {selectedSlot && (
          <>
            <div className="form-group">
              <label>6. Reason for Visit</label>
              <textarea
                rows={2}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe your symptoms or consultation purpose..."
              />
            </div>

            {selectedDoctor && (
              <div className="card" style={{ background: 'var(--surface-alt)', marginBottom: '1rem' }}>
                <strong>Review Booking:</strong> {selectedDoctor.fullName} ({selectedDoctor.specialization}) on{' '}
                <strong>{appointmentDate}</strong> at{' '}
                <strong>
                  {selectedSlot.startTime}–{selectedSlot.endTime}
                </strong>{' '}
                ({consultationType}) • Fee: <strong>₹{selectedDoctor.consultationFee}</strong>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              Proceed &amp; Confirm Appointment
            </button>
          </>
        )}
      </form>
    </div>
  );
}
