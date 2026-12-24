import { useEffect, useState } from 'react';
import {
  Award,
  Baby,
  Bone,
  Brain,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  Hospital,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';
import { appointmentApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';
import LoadingSpinner from '../LoadingSpinner';

const getDeptIcon = (dept) => {
  const lower = String(dept || '').toLowerCase();
  if (lower.includes('cardio')) return HeartPulse;
  if (lower.includes('neuro')) return Brain;
  if (lower.includes('pediat')) return Baby;
  if (lower.includes('ortho')) return Bone;
  if (lower.includes('derma')) return Sparkles;
  if (lower.includes('general')) return Stethoscope;
  return Building2;
};

const addDaysIso = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export default function BookAppointmentView({
  patient,
  doctors,
  preselectedDoctor,
  onBooked,
}) {
  const [department, setDepartment] = useState(
    preselectedDoctor?.department || preselectedDoctor?.specialization || ''
  );
  const [deptSearch, setDeptSearch] = useState('');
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
  ].filter((d) => d.toLowerCase().includes(deptSearch.trim().toLowerCase()));

  const filteredDoctors = department
    ? doctors.filter((d) => (d.department || d.specialization) === department)
    : [];
  const selectedDoctor = doctors.find((d) => d.doctorId === doctorId);

  const todayMin = addDaysIso(0);
  const tomorrowIso = addDaysIso(1);
  const dayAfterIso = addDaysIso(2);

  const currentStep = selectedSlot ? 4 : department && doctorId && appointmentDate ? 3 : department ? 2 : 1;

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
      <div className="card" style={{ textAlign: 'center', padding: '2.25rem' }}>
        <CheckCircle2 size={48} color="var(--success)" style={{ marginBottom: '0.75rem' }} />
        <h2 style={{ marginBottom: '0.4rem' }}>Appointment Request Submitted!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Booking ID: <strong>{confirmedApt.appointmentId}</strong> • {confirmedApt.appointmentDate} at{' '}
          {confirmedApt.startTime}–{confirmedApt.endTime} ({confirmedApt.consultationType}) • Status:{' '}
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

  const availableCount = slots.filter((s) => s.available !== false).length;
  const unavailableCount = slots.length - availableCount;
  const morningSlots = slots.filter((s) => Number(String(s.startTime).split(':')[0]) < 12);
  const afternoonSlots = slots.filter((s) => Number(String(s.startTime).split(':')[0]) >= 12);

  const renderSlotButton = (slot) => {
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
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header & Progress Stepper */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ margin: 0, color: '#ffffff' }}>Book New Appointment</h2>
            <p style={{ margin: '0.25rem 0 0', opacity: 0.88, fontSize: '0.9rem' }}>
              Select a specialty, choose your doctor &amp; preferred time slot in 4 easy steps.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              [1, 'Department'],
              [2, 'Doctor & Date'],
              [3, 'Time Slot'],
              [4, 'Confirm'],
            ].map(([stepNum, label]) => {
              const active = currentStep === stepNum;
              const done = currentStep > stepNum;
              return (
                <div
                  key={stepNum}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: 999,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    background: active
                      ? '#ffffff'
                      : done
                        ? 'rgba(16, 185, 129, 0.25)'
                        : 'rgba(255,255,255,0.12)',
                    color: active ? '#0f172a' : '#ffffff',
                    border: done ? '1px solid rgba(16, 185, 129, 0.6)' : '1px solid transparent',
                  }}
                >
                  {done ? '✓ ' : `${stepNum}. `}
                  {label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        {loading && <LoadingSpinner label="Checking doctor availability..." />}

        <form onSubmit={handleConfirm}>
          {/* Step 1: Department Cards */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.65rem' }}>
              <label style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>
                1. Choose Medical Department
              </label>
              <div style={{ position: 'relative', minWidth: 210 }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
                <input
                  className="input"
                  style={{ paddingLeft: '1.9rem', paddingTop: '0.4rem', paddingBottom: '0.4rem', fontSize: '0.85rem' }}
                  placeholder="Filter departments..."
                  value={deptSearch}
                  onChange={(e) => setDeptSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="dept-grid">
              {departments.map((dept) => {
                const deptDocs = doctors.filter((d) => (d.department || d.specialization) === dept);
                const minFee = Math.min(...deptDocs.map((d) => Number(d.consultationFee || 500)));
                const isSelected = department === dept;
                const Icon = getDeptIcon(dept);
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                      <Icon size={18} />
                      <span>{dept}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: '0.76rem', opacity: isSelected ? 0.92 : 0.72, marginTop: '0.25rem' }}>
                      <span>{deptDocs.length} {deptDocs.length === 1 ? 'Doctor' : 'Doctors'}</span>
                      <span>From ₹{minFee}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {departments.length === 0 && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No matching departments found.
              </p>
            )}
          </div>

          {/* Step 2: Visual Doctor Cards + Date + Consultation Type */}
          {department && (
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.98rem', fontWeight: 700, marginBottom: '0.65rem' }}>
                2. Select Doctor in {department}
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
                {filteredDoctors.map((doc) => {
                  const isSelected = doctorId === doc.doctorId;
                  const initials = String(doc.fullName || 'DR')
                    .replace(/^Dr\.\s*/i, '')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <button
                      key={doc.doctorId}
                      type="button"
                      onClick={() => {
                        setDoctorId(doc.doctorId);
                        setSlots([]);
                        setSelectedSlot(null);
                        if (appointmentDate) loadSlots(doc.doctorId, appointmentDate);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '0.9rem',
                        borderRadius: 12,
                        cursor: 'pointer',
                        border: isSelected ? '2px solid #0f766e' : '1px solid #cbd5e1',
                        background: isSelected ? '#f0fdfa' : '#ffffff',
                        boxShadow: isSelected ? '0 4px 12px rgba(15, 118, 110, 0.14)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.5rem' }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: isSelected ? '#0f766e' : '#e2e8f0',
                            color: isSelected ? '#ffffff' : '#0f172a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                            {doc.fullName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                            {doc.qualification}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#334155', marginTop: '0.35rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Award size={13} color="#0f766e" /> {doc.experience} yrs exp
                        </span>
                        <strong style={{ color: '#0f766e', fontSize: '0.9rem' }}>
                          ₹{doc.consultationFee}
                        </strong>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Date & Consultation Type */}
              <div className="form-grid">
                <div className="form-group">
                  <label style={{ fontWeight: 700 }}>
                    <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    3. Select Appointment Date
                  </label>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                    {[
                      ['Today', todayMin],
                      ['Tomorrow', tomorrowIso],
                      ['In 2 Days', dayAfterIso],
                    ].map(([label, iso]) => (
                      <button
                        key={label}
                        type="button"
                        className={`btn ${appointmentDate === iso ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
                        onClick={() => {
                          setAppointmentDate(iso);
                          if (doctorId) loadSlots(doctorId, iso);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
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
                  <label style={{ fontWeight: 700 }}>4. Consultation Type</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.2rem' }}>
                    {[
                      ['In-person', Hospital, 'Visit Hospital OPD'],
                      ['Online', Video, 'Video Consultation'],
                    ].map(([type, Icon, desc]) => {
                      const active = consultationType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setConsultationType(type)}
                          style={{
                            padding: '0.65rem 0.75rem',
                            borderRadius: 10,
                            border: active ? '2px solid #0f766e' : '1px solid #cbd5e1',
                            background: active ? '#f0fdfa' : '#ffffff',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>
                            <Icon size={15} color={active ? '#0f766e' : '#64748b'} /> {type}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                            {desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Time Slots */}
          {department && doctorId && appointmentDate && (
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <label style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>
                  <Clock size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  5. Select Time Slot
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.82rem' }}>
                  <span style={{ color: '#059669', fontWeight: 700 }}>{availableCount} Available</span>
                  <span style={{ color: '#dc2626', fontWeight: 700 }}>{unavailableCount} Booked / Blocked</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.76rem' }}
                    onClick={() => loadSlots(doctorId, appointmentDate)}
                  >
                    <RefreshCw size={12} /> Refresh
                  </button>
                </div>
              </div>

              <div className="slot-legend" style={{ marginTop: '0.5rem' }}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginTop: '0.5rem' }}>
                  {morningSlots.length > 0 && (
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                        Morning Slots (Before 12:00)
                      </div>
                      <div className="slot-grid">{morningSlots.map(renderSlotButton)}</div>
                    </div>
                  )}
                  {afternoonSlots.length > 0 && (
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                        Afternoon &amp; Evening Slots (12:00+)
                      </div>
                      <div className="slot-grid">{afternoonSlots.map(renderSlotButton)}</div>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  No time slots found for this date.
                </p>
              )}
            </div>
          )}

          {/* Step 4: Reason & High-Visibility Booking Summary */}
          {selectedSlot && (
            <>
              <div className="form-group">
                <label style={{ fontWeight: 700 }}>6. Reason for Visit</label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe your symptoms or consultation purpose..."
                />
              </div>

              {selectedDoctor && (
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderLeft: '4px solid #0f766e',
                    borderRadius: 10,
                    padding: '1rem',
                    marginBottom: '1rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div className="muted" style={{ fontSize: '0.75rem' }}>Doctor</div>
                    <strong>{selectedDoctor.fullName}</strong>
                  </div>
                  <div>
                    <div className="muted" style={{ fontSize: '0.75rem' }}>Department</div>
                    <strong>{selectedDoctor.specialization}</strong>
                  </div>
                  <div>
                    <div className="muted" style={{ fontSize: '0.75rem' }}>Date &amp; Time</div>
                    <strong>{appointmentDate} • {selectedSlot.startTime}–{selectedSlot.endTime}</strong>
                  </div>
                  <div>
                    <div className="muted" style={{ fontSize: '0.75rem' }}>Mode &amp; Fee</div>
                    <strong>{consultationType} • ₹{selectedDoctor.consultationFee}</strong>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                Proceed &amp; Confirm Appointment
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
