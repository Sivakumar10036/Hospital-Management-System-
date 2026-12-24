import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';

const DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'General Medicine',
  'Emergency',
  'All Departments',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Patient',
    requestedDepartments: [],
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const needsApproval = ['Doctor', 'Superintendent'].includes(form.role);

  const toggleDepartment = (dept) => {
    setForm((prev) => ({
      ...prev,
      requestedDepartments: prev.requestedDepartments.includes(dept)
        ? prev.requestedDepartments.filter((d) => d !== dept)
        : [...prev.requestedDepartments, dept],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (needsApproval && form.requestedDepartments.length === 0) {
      const approver = form.role === 'Doctor' ? 'Superintendent (or Admin)' : 'Admin';
      setError(`Please select at least one department to request ${approver} approval.`);
      return;
    }

    setSubmitting(true);
    try {
      const selectedRole = form.role;
      const result = await register(form);
      if (result.requiresApproval) {
        const defaultMsg =
          selectedRole === 'Doctor'
            ? 'Registration submitted! You are waiting for Superintendent approval (or Admin approval) for department access.'
            : 'Registration submitted! You are waiting for Admin approval for department access.';
        setSuccessMsg(result.message || defaultMsg);
        setForm({
          name: '',
          email: '',
          password: '',
          role: 'Patient',
          requestedDepartments: [],
        });
      } else {
        navigate(getDashboardPathForRole(result.user.role), { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-brand">
          <Activity size={28} />
          <div>
            <h1>Create Account</h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Register for MedCore Hospital Portal
            </p>
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {successMsg ? (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <CheckCircle2 size={46} color="var(--success)" style={{ marginBottom: '0.75rem' }} />
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>Registration Submitted</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              {successMsg}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginBottom: '0.65rem' }}
              onClick={() => navigate('/login')}
            >
              Go to Login
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%' }}
              onClick={() => setSuccessMsg('')}
            >
              Register Another Account
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="John Doe"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="john@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, upper, lower, number"
                style={{ paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: 'absolute',
                  right: '0.6rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-role">Register As</label>
            <select
              id="reg-role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value, requestedDepartments: [] })
              }
            >
              <option value="Patient">Patient </option>
              <option value="Doctor">Doctor </option>
              <option value="Superintendent">Superintendent </option>
            </select>
          </div>

          {needsApproval && (
            <div className="form-group">
              <label>Select Departments to Request Access</label>
              <div className="slot-grid" style={{ marginTop: '0.25rem' }}>
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    className={`slot-btn ${form.requestedDepartments.includes(dept) ? 'selected' : ''
                      }`}
                    onClick={() => toggleDepartment(dept)}
                  >
                    {dept}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                {form.role === 'Doctor'
                  ? 'You will be waiting for Superintendent approval (an Admin can also approve your department access) before signing in.'
                  : 'You will be waiting for Admin approval for department access before signing in.'}
              </p>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem' }}
            disabled={submitting}
          >
            {submitting
              ? 'Submitting...'
              : form.role === 'Doctor'
                ? 'Submit for Superintendent Approval'
                : form.role === 'Superintendent'
                  ? 'Submit for Admin Approval'
                  : 'Register as Patient'}
          </button>
        </form>
        )}

        <p
          style={{
            marginTop: '1.25rem',
            fontSize: '0.86rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
