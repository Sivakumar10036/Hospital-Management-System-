import { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { notificationApi } from '../../services/hmsApi';
import AlertBanner from '../AlertBanner';

export default function PatientNotificationsView({ notifications, onRefresh }) {
  const [filter, setFilter] = useState('ALL');
  const [error, setError] = useState('');

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayed =
    filter === 'UNREAD' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleMarkRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationApi.deleteNotification(id);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Notifications ({unreadCount} Unread)</h2>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={14} /> Mark All Read
          </button>
        )}
      </div>

      <div className="tab-bar">
        {['ALL', 'UNREAD'].map((t) => (
          <button
            key={t}
            type="button"
            className={`tab-pill ${filter === t ? 'active' : ''}`}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {displayed.map((ntf) => (
        <div
          key={ntf.notificationId}
          className="card"
          style={{
            background: ntf.isRead ? 'var(--surface)' : 'var(--primary-soft)',
            marginBottom: '0.75rem',
          }}
        >
          <div className="card-header" style={{ marginBottom: '0.35rem' }}>
            <div>
              <strong>{ntf.title}</strong>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {new Date(ntf.createdAt).toLocaleString()}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {!ntf.isRead && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleMarkRead(ntf.notificationId)}
                >
                  Mark Read
                </button>
              )}
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => handleDelete(ntf.notificationId)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
          <p style={{ fontSize: '0.88rem' }}>{ntf.message}</p>
        </div>
      ))}

      {displayed.length === 0 && (
        <div className="empty-state">
          <Bell size={32} style={{ opacity: 0.45, marginBottom: '0.4rem' }} />
          <p>You're all caught up!</p>
        </div>
      )}
    </div>
  );
}
