import { useState } from 'react';
import { Building2, Download, Eye, FileSpreadsheet, Search, Stethoscope, UserCheck, Users } from 'lucide-react';
import StatusBadge from '../StatusBadge';

export function SuperintendentDepartmentsView({ doctors, appointments, usersList }) {
  const [selectedDept, setSelectedDept] = useState('');

  const docById = doctors.reduce((acc, d) => {
    acc[d.doctorId] = d;
    return acc;
  }, {});

  const deptMap = {};
  doctors.forEach((doc) => {
    const dept = doc.specialization || 'General';
    if (!deptMap[dept]) {
      deptMap[dept] = { name: dept, doctors: [], appointments: [], patients: new Set() };
    }
    deptMap[dept].doctors.push(doc);
  });

  appointments.forEach((appt) => {
    const dept = docById[appt.doctorId]?.specialization || 'General';
    if (!deptMap[dept]) {
      deptMap[dept] = { name: dept, doctors: [], appointments: [], patients: new Set() };
    }
    deptMap[dept].appointments.push(appt);
    if (appt.patientId) deptMap[dept].patients.add(appt.patientId);
  });

  const departments = Object.values(deptMap).sort((a, b) => b.appointments.length - a.appointments.length);
  const activeDept = departments.find((d) => d.name === selectedDept) || departments[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Department Management ({departments.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Department ID</th>
                <th>Department Name</th>
                <th>Department Head</th>
                <th>Assigned Doctors</th>
                <th>Total Patients</th>
                <th>Appointments</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept, idx) => (
                <tr key={dept.name}>
                  <td><code>DEPT-{String(idx + 1).padStart(3, '0')}</code></td>
                  <td><strong>{dept.name}</strong></td>
                  <td>{dept.doctors[0]?.fullName || 'Unassigned'}</td>
                  <td>{dept.doctors.length}</td>
                  <td>{dept.patients.size}</td>
                  <td>{dept.appointments.length}</td>
                  <td><StatusBadge status="ACTIVE" /></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setSelectedDept(dept.name)}
                    >
                      <Eye size={14} /> Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {departments.length === 0 && (
                <tr><td colSpan="8" className="muted">No departments found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeDept && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>
            <Building2 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {activeDept.name} — Assigned Doctors & Workload
          </h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Doctor ID</th>
                  <th>Name</th>
                  <th>Qualification</th>
                  <th>Experience</th>
                  <th>Fee</th>
                  <th>Availability</th>
                  <th>Staff Support</th>
                </tr>
              </thead>
              <tbody>
                {activeDept.doctors.map((doc) => (
                  <tr key={doc.doctorId}>
                    <td><code>{doc.doctorId}</code></td>
                    <td>{doc.fullName}</td>
                    <td>{doc.qualification}</td>
                    <td>{doc.experience} yrs</td>
                    <td>₹{doc.consultationFee}</td>
                    <td><StatusBadge status={doc.isAcceptingAppointments !== false ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td>{usersList.filter((u) => u.approvedDepartments?.includes(activeDept.name)).length} Assigned</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function SuperintendentDoctorsView({
  doctors,
  pendingDoctors,
  appointments,
  onReviewDoctor,
  onDownloadDoctorWiseExcel,
}) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const departments = ['ALL', ...Array.from(new Set(doctors.map((d) => d.specialization || 'General')))];

  const filtered = doctors.filter((doc) => {
    const matchDept = deptFilter === 'ALL' || (doc.specialization || 'General') === deptFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      doc.fullName?.toLowerCase().includes(q) ||
      doc.doctorId?.toLowerCase().includes(q) ||
      doc.specialization?.toLowerCase().includes(q);
    return matchDept && matchQ;
  });

  const getDoctorStats = (doctorId) => {
    const list = appointments.filter((a) => a.doctorId === doctorId);
    return {
      total: list.length,
      completed: list.filter((a) => a.status === 'COMPLETED').length,
      pending: list.filter((a) => a.status === 'PENDING').length,
      confirmed: list.filter((a) => a.status === 'CONFIRMED').length,
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {pendingDoctors.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Pending Doctor Approvals ({pendingDoctors.length})</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Requested Departments</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingDoctors.map((docUser) => (
                  <tr key={docUser._id}>
                    <td>{docUser.name}</td>
                    <td>{docUser.email}</td>
                    <td>{(docUser.requestedDepartments || ['General Medicine']).join(', ')}</td>
                    <td><StatusBadge status={docUser.approvalStatus} /></td>
                    <td style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          onReviewDoctor(docUser, 'APPROVE', docUser.requestedDepartments || ['General Medicine'])
                        }
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onReviewDoctor(docUser, 'REJECT', [])}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>
            <Stethoscope size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Doctor Management & Workload ({filtered.length})
          </h3>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onDownloadDoctorWiseExcel('')}
          >
            <FileSpreadsheet size={16} /> Download All Doctors Appointments (.xls)
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Search by doctor name, ID, or specialization..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input" style={{ maxWidth: 220 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            {departments.map((d) => (
              <option key={d} value={d}>{d === 'ALL' ? 'All Departments' : d}</option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Doctor ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Qualification</th>
                <th>Availability</th>
                <th>Appointments</th>
                <th>Completed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => {
                const st = getDoctorStats(doc.doctorId);
                return (
                  <tr key={doc.doctorId}>
                    <td><code>{doc.doctorId}</code></td>
                    <td><strong>{doc.fullName}</strong></td>
                    <td>{doc.specialization}</td>
                    <td>{doc.qualification} ({doc.experience}y)</td>
                    <td><StatusBadge status={doc.isAcceptingAppointments !== false ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td>{st.total}</td>
                    <td>{st.completed}</td>
                    <td style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline" onClick={() => setSelectedDoctor(doc)}>
                        <Eye size={14} /> Profile
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        title="Download this doctor's appointments in Excel"
                        onClick={() => onDownloadDoctorWiseExcel(doc.doctorId)}
                      >
                        <Download size={14} /> Excel
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="muted">No doctors match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedDoctor && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>{selectedDoctor.fullName} — Operational Profile</h3>
            <button type="button" className="btn btn-outline" onClick={() => setSelectedDoctor(null)}>Close</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.85rem' }}>
            <div><strong>Doctor ID:</strong> {selectedDoctor.doctorId}</div>
            <div><strong>Specialization:</strong> {selectedDoctor.specialization}</div>
            <div><strong>Qualification:</strong> {selectedDoctor.qualification}</div>
            <div><strong>Experience:</strong> {selectedDoctor.experience} years</div>
            <div><strong>Consultation Fee:</strong> ₹{selectedDoctor.consultationFee}</div>
            <div><strong>Working Hours:</strong> {selectedDoctor.workingHours?.start || '09:00'} – {selectedDoctor.workingHours?.end || '17:00'}</div>
            <div><strong>Available Days:</strong> {(selectedDoctor.availableDays || []).join(', ') || 'Mon–Fri'}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SuperintendentStaffView({ usersList }) {
  const [roleFilter, setRoleFilter] = useState('STAFF');
  const [search, setSearch] = useState('');

  const filtered = usersList.filter((u) => {
    const isStaff = u.role !== 'Patient';
    const matchRole =
      roleFilter === 'STAFF'
        ? isStaff
        : roleFilter === 'ALL'
          ? true
          : u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchQ = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>
          <UserCheck size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Staff & Personnel Directory ({filtered.length})
        </h3>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            className="input"
            placeholder="Search staff name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="STAFF">All Assigned Clinical Staff</option>
            <option value="Doctor">Doctors</option>
            <option value="Superintendent">Superintendents</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Staff ID</th>
              <th>Name</th>
              <th>Role / Designation</th>
              <th>Departments</th>
              <th>Shift</th>
              <th>Approval Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u._id}>
                <td><code>{String(u._id).slice(-6).toUpperCase()}</code></td>
                <td><strong>{u.name}</strong></td>
                <td>{u.role}</td>
                <td>{(u.approvedDepartments || u.requestedDepartments || ['General']).join(', ')}</td>
                <td>{u.role === 'Doctor' ? 'Day OPD (09:00–17:00)' : 'Administrative Shift'}</td>
                <td><StatusBadge status={u.approvalStatus || 'APPROVED'} /></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="6" className="muted">No staff records found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SuperintendentPatientsView({ patients, appointments }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPatient, setSelectedPatient] = useState(null);

  const filtered = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.fullName?.toLowerCase().includes(q) ||
      p.patientId?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q);
    const activeStatus = p.isActive === false ? 'INACTIVE' : 'ACTIVE';
    const matchStatus = statusFilter === 'ALL' || activeStatus === statusFilter;
    return matchQ && matchStatus;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>
            <Users size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Patient Monitoring ({filtered.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              className="input"
              placeholder="Search patient name, ID, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active / Outpatient</option>
              <option value="INACTIVE">Deactivated</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Blood Group</th>
                <th>Phone</th>
                <th>Visits</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const visitCount = appointments.filter((a) => a.patientId === p.patientId).length;
                return (
                  <tr key={p.patientId}>
                    <td><code>{p.patientId}</code></td>
                    <td><strong>{p.fullName}</strong></td>
                    <td>{p.gender}</td>
                    <td>{p.bloodGroup || '—'}</td>
                    <td>{p.phone}</td>
                    <td>{visitCount}</td>
                    <td><StatusBadge status={p.isActive === false ? 'INACTIVE' : 'ACTIVE'} /></td>
                    <td>
                      <button type="button" className="btn btn-outline" onClick={() => setSelectedPatient(p)}>
                        <Eye size={14} /> Details
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="muted">No patients found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPatient && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Patient Overview — {selectedPatient.fullName}</h3>
            <button type="button" className="btn btn-outline" onClick={() => setSelectedPatient(null)}>Close</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.85rem' }}>
            <div><strong>Patient ID:</strong> {selectedPatient.patientId}</div>
            <div><strong>DOB:</strong> {selectedPatient.dateOfBirth ? String(selectedPatient.dateOfBirth).slice(0, 10) : '—'}</div>
            <div><strong>Gender:</strong> {selectedPatient.gender}</div>
            <div><strong>Blood Group:</strong> {selectedPatient.bloodGroup || '—'}</div>
            <div><strong>Phone:</strong> {selectedPatient.phone}</div>
            <div><strong>Email:</strong> {selectedPatient.email}</div>
          </div>
        </div>
      )}
    </div>
  );
}
