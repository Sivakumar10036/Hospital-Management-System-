import { useState } from 'react';
import { CalendarPlus, Search, Star, User } from 'lucide-react';
import { doctorApi } from '../../services/hmsApi';
import StatusBadge from '../StatusBadge';

export default function FindDoctorsView({ doctors, onRefreshDoctors, onBookWithDoctor }) {
  const [filters, setFilters] = useState({
    name: '',
    specialization: '',
    department: '',
    consultationType: '',
    isAvailable: '',
  });
  const [profileModal, setProfileModal] = useState(null);
  const [scheduleInfo, setScheduleInfo] = useState(null);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '') params[k] = v;
    });
    onRefreshDoctors(params);
  };

  const handleOpenProfile = async (doc) => {
    setProfileModal(doc);
    setScheduleInfo(null);
    try {
      const res = await doctorApi.getSchedule(doc.doctorId);
      setScheduleInfo(res.data.schedule);
    } catch {
      // Ignore if schedule fetch fails
    }
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Find Doctors</h2>
        </div>
        <form onSubmit={handleSearch} className="form-grid">
          <div className="form-group">
            <label>Doctor Name</label>
            <input
              placeholder="Search by name..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Specialization</label>
            <input
              placeholder="e.g. Cardiology"
              value={filters.specialization}
              onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Department</label>
            <input
              placeholder="e.g. Cardiology"
              value={filters.department}
              onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Consultation Type</label>
            <select
              value={filters.consultationType}
              onChange={(e) => setFilters({ ...filters, consultationType: e.target.value })}
            >
              <option value="">All Types</option>
              <option value="In-person">In-person</option>
              <option value="Online">Online</option>
            </select>
          </div>
          <div className="form-group">
            <label>Availability</label>
            <select
              value={filters.isAvailable}
              onChange={(e) => setFilters({ ...filters, isAvailable: e.target.value })}
            >
              <option value="">All</option>
              <option value="true">Available Only</option>
            </select>
          </div>
          <div className="form-group" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Search size={16} /> Apply Filters
            </button>
          </div>
        </form>
      </div>

      <div className="grid-2">
        {doctors.map((doc) => (
          <div className="card" key={doc.doctorId}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
                {doc.profilePicture ? (
                  <img
                    src={doc.profilePicture}
                    alt={doc.fullName}
                    style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="stat-icon" style={{ borderRadius: '50%', width: 52, height: 52 }}>
                    <User size={22} />
                  </div>
                )}
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{doc.fullName}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {doc.qualification} • {doc.specialization}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    {doc.experience} yrs exp • {doc.consultationType || 'Both'} •{' '}
                    <Star size={12} style={{ verticalAlign: 'middle', color: '#f59e0b' }} />{' '}
                    {doc.rating ?? 4.8} ({doc.reviewCount ?? 12})
                  </div>
                </div>
              </div>
              <StatusBadge status={doc.isAvailable ? 'CONFIRMED' : 'CANCELLED'} />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1rem',
                paddingTop: '0.85rem',
                borderTop: '1px solid var(--border)',
              }}
            >
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Consultation Fee</span>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>₹{doc.consultationFee}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleOpenProfile(doc)}
                >
                  View Profile
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onBookWithDoctor(doc)}
                >
                  <CalendarPlus size={14} /> Book
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {doctors.length === 0 && (
        <div className="card empty-state">No doctors match your current filters.</div>
      )}

      {profileModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 500 }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              {profileModal.fullName}
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '0.9rem' }}>
              {profileModal.qualification} — {profileModal.specialization} ({profileModal.department || profileModal.specialization})
            </p>
            <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.4rem', marginBottom: '1rem' }}>
              <div><strong>Doctor ID:</strong> {profileModal.doctorId}</div>
              <div><strong>Experience:</strong> {profileModal.experience} years</div>
              <div><strong>Consultation Fee:</strong> ₹{profileModal.consultationFee}</div>
              <div><strong>Consultation Mode:</strong> {profileModal.consultationType || 'Both'}</div>
              {scheduleInfo && (
                <>
                  <div><strong>Available Days:</strong> {(scheduleInfo.availableDays || []).join(', ')}</div>
                  <div><strong>Working Hours:</strong> {scheduleInfo.workingHours?.start} – {scheduleInfo.workingHours?.end}</div>
                </>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setProfileModal(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const chosen = profileModal;
                  setProfileModal(null);
                  onBookWithDoctor(chosen);
                }}
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
