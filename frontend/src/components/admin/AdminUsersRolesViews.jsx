import { useState } from 'react';
import { KeyRound, Search, Shield, UserCheck, UserPlus, Users } from 'lucide-react';
import StatusBadge from '../StatusBadge';
import { authApi, doctorApi } from '../../services/hmsApi';

const DEPARTMENTS = ['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Dermatology', 'General Medicine'];
const PERMISSION_LABELS = {
  dashboardAccess: 'Dashboard Access',
  patientManagement: 'Patient Management',
  doctorManagement: 'Doctor Management',
  appointmentManagement: 'Appointment Management',
  departmentManagement: 'Department Management',
  staffManagement: 'Staff Management',
  medicalRecordsAccess: 'Medical Records Access',
  prescriptionAccess: 'Prescription Access',
  billingAccess: 'Billing Access',
  reportsAccess: 'Reports Access',
  systemConfiguration: 'System Configuration',
  userManagement: 'User Management',
};

export function AdminUsersView({ allUsers, pendingUsers, onReload, onError, onSuccess }) {
  const [roleTab, setRoleTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'Doctor',
    requestedDepartments: [],
  });
  const [approvalDeptMap, setApprovalDeptMap] = useState({});
  const [editingUser, setEditingUser] = useState(null);
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const handleCreateUser = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      const res = await authApi.register(userForm);
      onSuccess(`User created: ${res.data.user.email} (${res.data.user.role})`);
      setUserForm({ name: '', email: '', password: '', phone: '', role: 'Doctor', requestedDepartments: [] });
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleApproval = async (u, action) => {
    onError('');
    onSuccess('');
    try {
      const chosenDepts = approvalDeptMap[u._id] || u.requestedDepartments || ['General Medicine'];
      await authApi.reviewUserApproval(u._id, {
        action,
        approvedDepartments: action === 'APPROVE' ? chosenDepts : [],
        rejectionReason: action === 'REJECT' ? 'Rejected by Admin' : undefined,
      });
      if (action === 'APPROVE' && u.role === 'Doctor') {
        await doctorApi
          .create({
            userId: u._id,
            fullName: u.name.startsWith('Dr.') ? u.name : `Dr. ${u.name}`,
            specialization: chosenDepts[0] || 'General Medicine',
            qualification: 'MBBS, MD',
            experience: 1,
            phone: u.phone || '+91-9000000000',
            email: u.email,
            consultationFee: 500,
          })
          .catch(() => {});
      }
      onSuccess(`User ${u.email} ${action === 'APPROVE' ? 'approved' : 'rejected'}.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      await authApi.updateUser(editingUser._id, {
        name: editingUser.name,
        phone: editingUser.phone,
        role: editingUser.role,
        isActive: editingUser.isActive,
        approvedDepartments: editingUser.approvedDepartments,
      });
      onSuccess(`Updated user ${editingUser.email}.`);
      setEditingUser(null);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleToggleActive = async (u) => {
    onError('');
    onSuccess('');
    try {
      await authApi.updateUser(u._id, { isActive: u.isActive === false });
      onSuccess(`Account ${u.email} ${u.isActive === false ? 'activated' : 'deactivated'}.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    try {
      await authApi.resetUserPassword(resetUser._id, newPassword);
      onSuccess(`Password reset for ${resetUser.email}.`);
      setResetUser(null);
      setNewPassword('');
    } catch (err) {
      onError(err.message);
    }
  };

  const filteredUsers = allUsers.filter((u) => {
    if (roleTab !== 'ALL' && u.role !== roleTab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      String(u._id).toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {pendingUsers.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>
            <UserCheck size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Pending Registration Approvals ({pendingUsers.length})
          </h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Departments</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((u) => {
                  const selected = approvalDeptMap[u._id] || u.requestedDepartments || [];
                  return (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                          {DEPARTMENTS.map((dept) => {
                            const active = selected.includes(dept);
                            return (
                              <button
                                key={dept}
                                type="button"
                                className={`btn ${active ? 'btn-primary' : 'btn-outline'}`}
                                style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                                onClick={() =>
                                  setApprovalDeptMap((prev) => ({
                                    ...prev,
                                    [u._id]: active ? selected.filter((d) => d !== dept) : [...selected, dept],
                                  }))
                                }
                              >
                                {dept}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td><StatusBadge status={u.approvalStatus} /></td>
                      <td style={{ display: 'flex', gap: '0.4rem' }}>
                        <button type="button" className="btn btn-primary" onClick={() => handleApproval(u, 'APPROVE')}>Approve</button>
                        <button type="button" className="btn btn-danger" onClick={() => handleApproval(u, 'REJECT')}>Reject</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <UserPlus size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Create User Account
        </h3>
        <form onSubmit={handleCreateUser} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
          <input className="input" placeholder="Full Name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required />
          <input className="input" type="email" placeholder="Email Address" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
          <input className="input" type="password" placeholder="Password (min 8 chars)" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required />
          <input className="input" placeholder="Phone Number" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
          <select className="input" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
            <option value="Patient">Patient</option>
            <option value="Doctor">Doctor</option>
            <option value="Superintendent">Superintendent</option>
            <option value="Admin">Admin</option>
          </select>
          <button type="submit" className="btn btn-primary">Create User</button>
        </form>
      </div>

      {/* User Directory */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <h3 style={{ margin: 0 }}>
            <Users size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            User Directory ({filteredUsers.length})
          </h3>
          <div style={{ position: 'relative', minWidth: 240 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Search name, email, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          {['ALL', 'Patient', 'Doctor', 'Superintendent', 'Admin'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn ${roleTab === tab ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRoleTab(tab)}
            >
              {tab === 'ALL' ? 'All Users' : `${tab}s`}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Departments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u._id}>
                  <td><code>{String(u._id).slice(-6).toUpperCase()}</code></td>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{(u.approvedDepartments || []).join(', ') || '—'}</td>
                  <td><StatusBadge status={u.isActive === false ? 'INACTIVE' : u.approvalStatus || 'ACTIVE'} /></td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setEditingUser({ ...u })}>Edit</button>
                    <button type="button" className="btn btn-outline" onClick={() => handleToggleActive(u)}>
                      {u.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => setResetUser(u)}>
                      <KeyRound size={14} /> Reset PW
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingUser && (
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
          onClick={() => setEditingUser(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 540, margin: 0, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Edit User — {editingUser.email}</h3>
              <button type="button" className="btn btn-outline" onClick={() => setEditingUser(null)}>✕</button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label className="label">Full Name</label>
                <input className="input" value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input className="input" placeholder="Phone" value={editingUser.phone || ''} onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })} />
              </div>
              <div>
                <label className="label">Role</label>
                <select className="input" value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}>
                  <option value="Patient">Patient</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Superintendent">Superintendent</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              {(editingUser.role === 'Doctor' || editingUser.role === 'Superintendent') && (
                <div>
                  <label className="label">Approved Departments</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {DEPARTMENTS.map((dept) => {
                      const active = (editingUser.approvedDepartments || []).includes(dept);
                      return (
                        <button
                          key={dept}
                          type="button"
                          className={`btn ${active ? 'btn-primary' : 'btn-outline'}`}
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                          onClick={() => {
                            const curr = editingUser.approvedDepartments || [];
                            setEditingUser({
                              ...editingUser,
                              approvedDepartments: active ? curr.filter((d) => d !== dept) : [...curr, dept],
                            });
                          }}
                        >
                          {dept}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetUser && (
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
          onClick={() => setResetUser(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 420, margin: 0, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Reset Password — {resetUser.email}</h3>
              <button type="button" className="btn btn-outline" onClick={() => setResetUser(null)}>✕</button>
            </div>
            <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <input
                type="password"
                className="input"
                placeholder="New Password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setResetUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Confirm Reset</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminRolesView({ roles, onReload, onError, onSuccess }) {
  const [savingRole, setSavingRole] = useState('');

  const handleTogglePermission = async (roleObj, permKey) => {
    onError('');
    onSuccess('');
    setSavingRole(roleObj.roleName);
    try {
      const updatedPermissions = {
        ...roleObj.permissions,
        [permKey]: !roleObj.permissions[permKey],
      };
      await authApi.updateRolePermissions(roleObj.roleName, {
        permissions: updatedPermissions,
      });
      onSuccess(`Updated ${PERMISSION_LABELS[permKey] || permKey} for ${roleObj.roleName}.`);
      await onReload();
    } catch (err) {
      onError(err.message);
    } finally {
      setSavingRole('');
    }
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <Shield size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Role & Permission Matrix (RBAC)
      </h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Configure module-level permissions enforced by backend authorization. Core Admin permissions are protected.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Permission Module</th>
              {roles.map((r) => (
                <th key={r.roleName}>{r.roleName}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(PERMISSION_LABELS).map(([permKey, label]) => (
              <tr key={permKey}>
                <td><strong>{label}</strong></td>
                {roles.map((roleObj) => {
                  const enabled = Boolean(roleObj.permissions?.[permKey]);
                  const locked =
                    roleObj.roleName === 'Admin' &&
                    ['dashboardAccess', 'userManagement', 'systemConfiguration'].includes(permKey);
                  return (
                    <td key={`${roleObj.roleName}-${permKey}`}>
                      <button
                        type="button"
                        disabled={locked || savingRole === roleObj.roleName}
                        className={`btn ${enabled ? 'btn-primary' : 'btn-outline'}`}
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                        onClick={() => handleTogglePermission(roleObj, permKey)}
                      >
                        {enabled ? 'Allowed' : 'Restricted'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
