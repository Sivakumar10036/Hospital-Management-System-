import { useState } from 'react';
import { Building2, Eye, Search, Stethoscope, UserCheck, Users } from 'lucide-react';
import StatusBadge from '../StatusBadge';
import { authApi, doctorApi, patientApi } from '../../services/hmsApi';

export function AdminPatientsView({ patients, appointments, onReload, onError, onSuccess }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);

  const filtered = patients.filter((p) => {
    const active = p.isActive !== false ? 'ACTIVE' : 'INACTIVE';
    if (statusFilter !== 'ALL' && active !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      p.fullName?.toLowerCase().includes(q) ||
      p.patientId?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
  });

  const handleDeactivate = async (patientId) => {
    onError('');
    onSuccess('');
    try {
      await patientApi.deactivate(patientId);
      onSuccess(`Patient ${patientId} deactivated.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>
            <Users size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Patient Administration ({filtered.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
              <input className="input" style={{ paddingLeft: '2rem' }} placeholder="Search name, ID, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Accounts</option>
              <option value="ACTIVE">Active</option>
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
                <th>Email</th>
                <th>Phone</th>
                <th>Appointments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.patientId}>
                  <td><code>{p.patientId}</code></td>
                  <td><strong>{p.fullName}</strong></td>
                  <td>{p.email}</td>
                  <td>{p.phone}</td>
                  <td>{appointments.filter((a) => a.patientId === p.patientId).length}</td>
                  <td><StatusBadge status={p.isActive === false ? 'INACTIVE' : 'ACTIVE'} /></td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setSelected(p)}>
                      <Eye size={14} /> View
                    </button>
                    {p.isActive !== false ? (
                      <button type="button" className="btn btn-danger" onClick={() => handleDeactivate(p.patientId)}>
                        Deactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={async () => {
                          onError('');
                          onSuccess('');
                          try {
                            await patientApi.update(p.patientId, { isActive: true });
                            onSuccess(`Patient ${p.patientId} activated.`);
                            await onReload();
                          } catch (err) {
                            onError(err.message);
                          }
                        }}
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="muted">No patients found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Patient Account — {selected.fullName}</h3>
            <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>Close</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.85rem' }}>
            <div><strong>Patient ID:</strong> {selected.patientId}</div>
            <div><strong>Email:</strong> {selected.email}</div>
            <div><strong>Phone:</strong> {selected.phone}</div>
            <div><strong>Gender:</strong> {selected.gender}</div>
            <div><strong>Registered:</strong> {selected.createdAt ? String(selected.createdAt).slice(0, 10) : '—'}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminDoctorsView({ doctors, appointments, onReload, onError, onSuccess }) {
  const [form, setForm] = useState({
    userId: '',
    fullName: '',
    specialization: '',
    qualification: '',
    experience: 5,
    phone: '',
    email: '',
    consultationFee: 500,
  });
  const [editingDoc, setEditingDoc] = useState(null);

  const handleRegisterDoctor = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      const res = await doctorApi.create({
        ...form,
        experience: Number(form.experience),
        consultationFee: Number(form.consultationFee),
      });
      onSuccess(`Doctor registered: ${res.data.doctor.doctorId}`);
      setForm({ userId: '', fullName: '', specialization: '', qualification: '', experience: 5, phone: '', email: '', consultationFee: 500 });
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      await doctorApi.update(editingDoc.doctorId, {
        fullName: editingDoc.fullName,
        specialization: editingDoc.specialization,
        qualification: editingDoc.qualification,
        experience: Number(editingDoc.experience),
        consultationFee: Number(editingDoc.consultationFee),
      });
      onSuccess(`Doctor ${editingDoc.doctorId} updated.`);
      setEditingDoc(null);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleDeactivate = async (doctorId) => {
    onError('');
    onSuccess('');
    try {
      await doctorApi.deactivate(doctorId);
      onSuccess(`Doctor ${doctorId} deactivated.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <Stethoscope size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Register Doctor Profile
        </h3>
        <form onSubmit={handleRegisterDoctor} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
          <input className="input" placeholder="Auth User ID" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} required />
          <input className="input" placeholder="Full Name (Dr. ...)" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <input className="input" placeholder="Specialization / Dept" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} required />
          <input className="input" placeholder="Qualification" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} required />
          <input className="input" type="number" placeholder="Experience (yrs)" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} required />
          <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="input" type="number" placeholder="Fee (₹)" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} required />
          <button type="submit" className="btn btn-primary">Register Doctor</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Doctors Directory ({doctors.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Doctor ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Qualification</th>
                <th>Fee</th>
                <th>Appointments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.doctorId}>
                  <td><code>{d.doctorId}</code></td>
                  <td><strong>{d.fullName}</strong></td>
                  <td>{d.specialization}</td>
                  <td>{d.qualification} ({d.experience}y)</td>
                  <td>₹{d.consultationFee}</td>
                  <td>{appointments.filter((a) => a.doctorId === d.doctorId).length}</td>
                  <td><StatusBadge status={d.isActive === false ? 'INACTIVE' : 'ACTIVE'} /></td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setEditingDoc({ ...d })}>Edit</button>
                    {d.isActive !== false ? (
                      <button type="button" className="btn btn-danger" onClick={() => handleDeactivate(d.doctorId)}>Deactivate</button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={async () => {
                          onError('');
                          onSuccess('');
                          try {
                            await doctorApi.update(d.doctorId, { isActive: true });
                            onSuccess(`Doctor ${d.doctorId} activated.`);
                            await onReload();
                          } catch (err) {
                            onError(err.message);
                          }
                        }}
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setEditingDoc(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 520, margin: 0, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Edit Doctor — {editingDoc.doctorId}</h3>
              <button type="button" className="btn btn-outline" onClick={() => setEditingDoc(null)}>✕</button>
            </div>
            <form onSubmit={handleSaveDoctor} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div>
                <label className="label">Full Name</label>
                <input className="input" value={editingDoc.fullName} onChange={(e) => setEditingDoc({ ...editingDoc, fullName: e.target.value })} required />
              </div>
              <div>
                <label className="label">Specialization / Department</label>
                <input className="input" value={editingDoc.specialization} onChange={(e) => setEditingDoc({ ...editingDoc, specialization: e.target.value })} required />
              </div>
              <div>
                <label className="label">Qualification</label>
                <input className="input" value={editingDoc.qualification} onChange={(e) => setEditingDoc({ ...editingDoc, qualification: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Experience (Years)</label>
                  <input className="input" type="number" value={editingDoc.experience || 0} onChange={(e) => setEditingDoc({ ...editingDoc, experience: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Consultation Fee (₹)</label>
                  <input className="input" type="number" value={editingDoc.consultationFee} onChange={(e) => setEditingDoc({ ...editingDoc, consultationFee: e.target.value })} required />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditingDoc(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminStaffView({ allUsers, onReload, onError, onSuccess }) {
  const staff = allUsers.filter((u) => u.role !== 'Patient');

  const handleToggleStaffStatus = async (u) => {
    onError('');
    onSuccess('');
    try {
      const nextActive = u.isActive === false;
      await authApi.updateUser(u._id, { isActive: nextActive });
      onSuccess(`${u.role} ${u.name} ${nextActive ? 'activated' : 'deactivated'}.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <UserCheck size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Hospital Staff Administration ({staff.length})
      </h3>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Staff ID</th>
              <th>Name</th>
              <th>Role / Designation</th>
              <th>Email</th>
              <th>Departments</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((u) => (
              <tr key={u._id}>
                <td><code>{String(u._id).slice(-6).toUpperCase()}</code></td>
                <td><strong>{u.name}</strong></td>
                <td>{u.role}</td>
                <td>{u.email}</td>
                <td>{(u.approvedDepartments || []).join(', ') || 'All / Administrative'}</td>
                <td><StatusBadge status={u.isActive === false ? 'INACTIVE' : u.approvalStatus || 'ACTIVE'} /></td>
                <td>
                  {u.role !== 'Admin' && (
                    <button
                      type="button"
                      className={`btn ${u.isActive === false ? 'btn-primary' : 'btn-danger'}`}
                      onClick={() => handleToggleStaffStatus(u)}
                    >
                      {u.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminDepartmentsView({ doctors, appointments, allUsers }) {
  const deptMap = {};
  doctors.forEach((d) => {
    const dept = d.specialization || 'General';
    if (!deptMap[dept]) deptMap[dept] = { name: dept, doctors: [], appointments: 0 };
    deptMap[dept].doctors.push(d);
  });
  const docById = doctors.reduce((acc, d) => {
    acc[d.doctorId] = d;
    return acc;
  }, {});
  appointments.forEach((a) => {
    const dept = docById[a.doctorId]?.specialization || 'General';
    if (!deptMap[dept]) deptMap[dept] = { name: dept, doctors: [], appointments: 0 };
    deptMap[dept].appointments += 1;
  });

  const departments = Object.values(deptMap);

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <Building2 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Department Management ({departments.length})
      </h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Departments are derived from active Doctor specializations and Superintendent department assignments.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Dept ID</th>
              <th>Department Name</th>
              <th>Department Head</th>
              <th>Assigned Doctors</th>
              <th>Superintendents</th>
              <th>Appointments</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((dept, i) => (
              <tr key={dept.name}>
                <td><code>DEPT-{String(i + 1).padStart(3, '0')}</code></td>
                <td><strong>{dept.name}</strong></td>
                <td>{dept.doctors[0]?.fullName || 'Unassigned'}</td>
                <td>{dept.doctors.length}</td>
                <td>
                  {allUsers.filter((u) => u.role === 'Superintendent' && u.approvedDepartments?.includes(dept.name)).length}
                </td>
                <td>{dept.appointments}</td>
                <td><StatusBadge status="ACTIVE" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
