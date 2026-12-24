import { useState } from 'react';
import { Bell, CheckCheck, HelpCircle, Trash2, User } from 'lucide-react';
import { notificationApi, settingsApi } from '../../services/hmsApi';

export function SuperintendentNotificationsView({ notifications, onReload }) {
  const handleMarkRead = async (id) => {
    await notificationApi.markRead(id);
    await onReload();
  };

  const handleMarkAll = async () => {
    await notificationApi.markAllRead();
    await onReload();
  };

  const handleDelete = async (id) => {
    await notificationApi.deleteNotification(id);
    await onReload();
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>
          <Bell size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Hospital Operational Notifications ({notifications.length})
        </h3>
        {notifications.length > 0 && (
          <button type="button" className="btn btn-outline" onClick={handleMarkAll}>
            <CheckCheck size={15} /> Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="muted">No operational alerts or notifications at the moment.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <div
              key={n._id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '0.85rem 1rem',
                background: n.isRead ? '#ffffff' : '#f0fdfa',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{n.subject || n.eventType}</div>
                <div style={{ fontSize: '0.9rem', marginTop: '0.2rem' }}>{n.message}</div>
                <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {!n.isRead && (
                  <button type="button" className="btn btn-outline" onClick={() => handleMarkRead(n._id)}>
                    Mark Read
                  </button>
                )}
                <button type="button" className="btn btn-outline" onClick={() => handleDelete(n._id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SuperintendentProfileView({ user, onProfileUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [status, setStatus] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus('');
    try {
      await settingsApi.updateProfile({ name, phone });
      setStatus('Superintendent profile updated.');
      if (onProfileUpdated) await onProfileUpdated();
    } catch (err) {
      setStatus(err.message);
    }
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        <User size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        Superintendent Profile
      </h3>
      {status && <p style={{ color: '#0f766e', fontWeight: 600 }}>{status}</p>}
      <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label className="label">Full Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label">Email Address (Admin Managed)</label>
          <input className="input" value={user?.email || ''} disabled />
        </div>
        <div>
          <label className="label">Phone Number</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label">Designation</label>
          <input className="input" value="Medical Superintendent" disabled />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" className="btn btn-primary">Save Profile</button>
        </div>
      </form>
    </div>
  );
}

export function SuperintendentHelpView() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await settingsApi.submitSupport({ subject, message, category: 'Superintendent Support' });
      setFeedback('Support ticket submitted to Hospital Administration.');
      setSubject('');
      setMessage('');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <HelpCircle size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Raise Administrative / IT Support Ticket
        </h3>
        {feedback && <p style={{ color: '#0f766e', fontWeight: 600 }}>{feedback}</p>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input className="input" placeholder="Ticket Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <textarea className="input" rows={4} placeholder="Describe operational or technical issue..." value={message} onChange={(e) => setMessage(e.target.value)} required />
          <button type="submit" className="btn btn-primary">Submit Ticket</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Hospital Executive Contacts</h3>
        <p><strong>Hospital IT Desk:</strong> it-support@medcore-hms.local</p>
        <p><strong>Chief Administrator:</strong> admin@medcore-hms.local</p>
        <p><strong>Emergency Command:</strong> Ext. 100 / +91-1800-MEDCORE</p>
      </div>
    </div>
  );
}
