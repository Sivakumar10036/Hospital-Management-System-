import { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { settingsApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';

export default function PatientHelpView() {
  const [form, setForm] = useState({ category: 'SUPPORT', subject: '', description: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.submitSupport(form);
      setSuccess(res.message);
      setForm({ category: 'SUPPORT', subject: '', description: '' });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
          Frequently Asked Questions & Hospital Contact
        </h2>
        <div style={{ fontSize: '0.88rem', display: 'grid', gap: '0.75rem' }}>
          <div>
            <strong>How do I reschedule an appointment?</strong>
            <p style={{ color: 'var(--text-muted)' }}>
              Go to My Appointments, click Reschedule on any upcoming visit, and choose a new open slot.
            </p>
          </div>
          <div>
            <strong>Can I download my prescriptions and lab reports?</strong>
            <p style={{ color: 'var(--text-muted)' }}>
              Yes, both Prescriptions and Lab Reports sections include instant download buttons.
            </p>
          </div>
          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            <strong><PhoneCall size={14} style={{ verticalAlign: 'middle' }} /> 24/7 Hospital Helpline:</strong> +91-44-2815-0000
            <div style={{ color: 'var(--text-muted)' }}>support@medcore-hms.com • 42 Anna Salai, Chennai</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
          Raise a Support Ticket / Report a Problem
        </h2>
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="SUPPORT">General Support</option>
              <option value="BUG_REPORT">Report a Problem</option>
              <option value="ACCOUNT">Account Issue</option>
              <option value="BILLING">Billing Query</option>
            </select>
          </div>
          <div className="form-group">
            <label>Subject</label>
            <input
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Submit Ticket
          </button>
        </form>
      </div>
    </div>
  );
}
