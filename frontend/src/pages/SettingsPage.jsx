import { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  LogOut,
  Server,
  Shield,
  Sliders,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationApi, settingsApi } from '../services/hmsApi';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 25, label: 'Weak', color: 'var(--danger)' };
  if (score === 2) return { score: 50, label: 'Fair', color: 'var(--warning)' };
  if (score === 3) return { score: 75, label: 'Good', color: '#0ea5e9' };
  return { score: 100, label: 'Strong', color: 'var(--success)' };
}

function ToggleSwitch({ checked, onChange, disabled }) {
  return (
    <label className="toggle-switch">
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} />
      <span className="toggle-slider" />
    </label>
  );
}

export default function SettingsPage() {
  const { user, logout, refreshProfile, updateSessionToken, clearSession } = useAuth();
  const isAdmin = user?.role === 'Admin';
  const isAdminOrSupt = ['Admin', 'Superintendent'].includes(user?.role);

  const [section, setSection] = useState('account');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Account Profile state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    profilePicture: user?.profilePicture || '',
    personalInfo: {
      dateOfBirth: user?.personalInfo?.dateOfBirth || '',
      gender: user?.personalInfo?.gender || '',
      address: user?.personalInfo?.address || '',
      bio: user?.personalInfo?.bio || '',
    },
  });

  // Change Password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });

  // Security, Preferences, Privacy state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loginHistory, setLoginHistory] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [preferences, setPreferences] = useState({
    theme: 'light',
    language: 'en',
    dateFormat: 'YYYY-MM-DD',
    timeZone: 'Asia/Kolkata',
  });
  const [privacy, setPrivacy] = useState({
    shareDataForResearch: false,
    marketingConsent: false,
    analyticsConsent: true,
  });

  // Notification preferences state
  const [notifPrefs, setNotifPrefs] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    appointmentConfirmations: true,
    prescriptionNotifications: true,
    paymentNotifications: true,
  });

  // System Settings (Admin / Superintendent)
  const [systemSettings, setSystemSettings] = useState({
    hospitalName: 'MedCore Hospital',
    maintenanceMode: false,
    defaultAppointmentSlotMinutes: 30,
    requireSuperintendentForDoctor: true,
  });

  // Support form
  const [supportForm, setSupportForm] = useState({
    category: 'SUPPORT',
    subject: '',
    description: '',
  });

  // Confirmation modal for Deactivate / Delete Account
  const [confirmModal, setConfirmModal] = useState({ open: false, type: null, password: '' });

  const loadAllSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const requests = [settingsApi.getSettings(), notificationApi.getPreferences()];
      if (isAdminOrSupt) {
        requests.push(settingsApi.getSystemSettings());
      }
      const [authSettRes, notifRes, sysRes] = await Promise.allSettled(requests);

      if (authSettRes.status === 'fulfilled') {
        const d = authSettRes.value.data;
        setTwoFactorEnabled(Boolean(d.twoFactorEnabled));
        setLoginHistory(d.loginHistory || []);
        setActiveSessions(d.activeSessions || []);
        if (d.preferences) setPreferences(d.preferences);
        if (d.privacy) setPrivacy(d.privacy);
      }
      if (notifRes.status === 'fulfilled' && notifRes.value.data?.preferences) {
        setNotifPrefs(notifRes.value.data.preferences);
      }
      if (sysRes?.status === 'fulfilled' && sysRes.value.data?.settings) {
        setSystemSettings(sysRes.value.data.settings);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllSettings();
  }, []);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900 * 1024) {
      setError('Profile picture must be under 900 KB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfileForm((prev) => ({ ...prev, profilePicture: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await settingsApi.updateProfile(profileForm);
      await refreshProfile();
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await settingsApi.changePassword(pwForm);
      if (res.data?.token) {
        updateSessionToken(res.data.token);
      }
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSuccess('Password changed successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle2FA = async () => {
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.toggleTwoFactor(!twoFactorEnabled);
      setTwoFactorEnabled(res.data.twoFactorEnabled);
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.revokeSession(sessionId);
      setActiveSessions(res.data.activeSessions || []);
      setSuccess('Session revoked.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogoutAll = async () => {
    setError('');
    try {
      await settingsApi.logoutAllDevices();
      clearSession();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveNotifPrefs = async (key) => {
    const updated = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(updated);
    setError('');
    setSuccess('');
    try {
      await notificationApi.updatePreferences(updated);
      setSuccess('Notification preferences saved.');
    } catch (err) {
      setNotifPrefs(notifPrefs);
      setError(err.message);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.updatePreferences(preferences);
      localStorage.setItem('hms_theme', res.data.preferences.theme);
      document.documentElement.setAttribute('data-theme', res.data.preferences.theme);
      await refreshProfile();
      setSuccess('Preferences saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSavePrivacy = async (key) => {
    const updated = { ...privacy, [key]: !privacy[key] };
    setPrivacy(updated);
    setError('');
    setSuccess('');
    try {
      await settingsApi.updatePrivacy(updated);
      setSuccess('Privacy consent updated.');
    } catch (err) {
      setPrivacy(privacy);
      setError(err.message);
    }
  };

  const handleDownloadData = async () => {
    setError('');
    try {
      const res = await settingsApi.exportData();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hms-personal-data-${user?.role?.toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess('Your data export has been downloaded.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmAccountAction = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (confirmModal.type === 'deactivate') {
        await settingsApi.deactivateAccount(confirmModal.password);
      } else {
        await settingsApi.deleteAccount(confirmModal.password);
      }
      setConfirmModal({ open: false, type: null, password: '' });
      clearSession();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSystemSettings = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.updateSystemSettings({
        ...systemSettings,
        defaultAppointmentSlotMinutes: Number(systemSettings.defaultAppointmentSlotMinutes),
      });
      setSystemSettings(res.data.settings);
      setSuccess('System configuration updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitSupport = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await settingsApi.submitSupport(supportForm);
      setSuccess(res.message);
      setSupportForm({ category: 'SUPPORT', subject: '', description: '' });
    } catch (err) {
      setError(err.message);
    }
  };

  const strength = getPasswordStrength(pwForm.newPassword);

  const menuItems = [
    { key: 'account', label: 'Account & Password', icon: User },
    { key: 'security', label: 'Security & Sessions', icon: Shield },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'preferences', label: 'Preferences', icon: Sliders },
    { key: 'privacy', label: 'Privacy & Data', icon: Lock },
    ...(isAdminOrSupt ? [{ key: 'system', label: 'System Config', icon: Server }] : []),
    { key: 'help', label: 'Help & Support', icon: HelpCircle },
    { key: 'session', label: 'Account Actions', icon: LogOut },
  ];

  return (
    <div>
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />
      {loading && <LoadingSpinner />}

      <div className="settings-layout">
        <div className="settings-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`settings-nav-item ${section === item.key ? 'active' : ''}`}
                onClick={() => setSection(item.key)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          {section === 'account' && (
            <>
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '1rem' }}>
                  Profile Information
                </h2>
                <form onSubmit={handleSaveProfile}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    {profileForm.profilePicture ? (
                      <img
                        src={profileForm.profilePicture}
                        alt="Avatar"
                        style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="stat-icon" style={{ width: 64, height: 64, borderRadius: '50%' }}>
                        <User size={28} />
                      </div>
                    )}
                    <div>
                      <label style={{ fontSize: '0.84rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                        Profile Picture
                      </label>
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} />
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Full Name</label>
                      <input
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Email Address</label>
                      <input
                        type="email"
                        required
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Phone Number</label>
                      <input
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        placeholder="+91-9876543210"
                      />
                    </div>
                    <div className="form-group">
                      <label>Date of Birth</label>
                      <input
                        type="date"
                        value={profileForm.personalInfo.dateOfBirth}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            personalInfo: { ...profileForm.personalInfo, dateOfBirth: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Gender</label>
                      <select
                        value={profileForm.personalInfo.gender}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            personalInfo: { ...profileForm.personalInfo, gender: e.target.value },
                          })
                        }
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Address</label>
                      <input
                        value={profileForm.personalInfo.address}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            personalInfo: { ...profileForm.personalInfo, address: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Bio / Notes</label>
                    <textarea
                      rows={2}
                      value={profileForm.personalInfo.bio}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          personalInfo: { ...profileForm.personalInfo, bio: e.target.value },
                        })
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    Save Profile
                  </button>
                </form>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '1rem' }}>
                  Change Password
                </h2>
                <form onSubmit={handleChangePassword} style={{ maxWidth: '480px' }}>
                  {[
                    { key: 'currentPassword', label: 'Current Password', visKey: 'current' },
                    { key: 'newPassword', label: 'New Password', visKey: 'next' },
                    { key: 'confirmPassword', label: 'Confirm New Password', visKey: 'confirm' },
                  ].map((f) => (
                    <div className="form-group" key={f.key}>
                      <label>{f.label}</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPw[f.visKey] ? 'text' : 'password'}
                          required
                          value={pwForm[f.key]}
                          onChange={(e) => setPwForm({ ...pwForm, [f.key]: e.target.value })}
                          style={{ paddingRight: '2.5rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw({ ...showPw, [f.visKey]: !showPw[f.visKey] })}
                          style={{
                            position: 'absolute',
                            right: '0.6rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {showPw[f.visKey] ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                      {f.key === 'newPassword' && pwForm.newPassword && (
                        <div>
                          <div className="strength-bar">
                            <div
                              className="strength-fill"
                              style={{ width: `${strength.score}%`, backgroundColor: strength.color }}
                            />
                          </div>
                          <span style={{ fontSize: '0.76rem', color: strength.color }}>
                            Strength: {strength.label}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    Update Password
                  </button>
                </form>
              </div>
            </>
          )}

          {section === 'security' && (
            <>
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>
                  Security Controls
                </h2>
                <div className="toggle-row">
                  <div>
                    <strong>Two-Factor Authentication (2FA)</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Add an extra layer of account protection
                    </div>
                  </div>
                  <ToggleSwitch checked={twoFactorEnabled} onChange={handleToggle2FA} />
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline" onClick={handleLogoutAll}>
                    Logout From All Devices
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setConfirmModal({ open: true, type: 'deactivate', password: '' })}
                  >
                    Deactivate Account
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirmModal({ open: true, type: 'delete', password: '' })}
                  >
                    Delete Account
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
                  Active Sessions ({activeSessions.length})
                </h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Session ID</th>
                        <th>IP Address</th>
                        <th>Device / Agent</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeSessions.map((s) => (
                        <tr key={s.sessionId}>
                          <td>{s.sessionId.slice(0, 8)}...</td>
                          <td>{s.ipAddress}</td>
                          <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {s.userAgent}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleRevokeSession(s.sessionId)}
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                      {activeSessions.length === 0 && (
                        <tr>
                          <td colSpan={4}>No active sessions recorded.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
                  Recent Login History
                </h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>IP Address</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loginHistory.map((item, idx) => (
                        <tr key={idx}>
                          <td>{new Date(item.loginAt).toLocaleString()}</td>
                          <td>{item.ipAddress}</td>
                          <td>
                            <StatusBadge status={item.status} />
                          </td>
                        </tr>
                      ))}
                      {loginHistory.length === 0 && (
                        <tr>
                          <td colSpan={3}>No login history yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {section === 'notifications' && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>
                Notification Preferences
              </h2>
              {[
                { key: 'emailNotifications', label: 'Email Notifications' },
                { key: 'smsNotifications', label: 'SMS Notifications' },
                { key: 'appointmentReminders', label: 'Appointment Reminders' },
                { key: 'appointmentConfirmations', label: 'Appointment Confirmation Alerts' },
                { key: 'prescriptionNotifications', label: 'Prescription Notifications' },
                { key: 'paymentNotifications', label: 'Payment Notifications' },
              ].map((item) => (
                <div className="toggle-row" key={item.key}>
                  <span>{item.label}</span>
                  <ToggleSwitch
                    checked={Boolean(notifPrefs[item.key])}
                    onChange={() => handleSaveNotifPrefs(item.key)}
                  />
                </div>
              ))}
            </div>
          )}

          {section === 'preferences' && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '1rem' }}>
                Application Preferences
              </h2>
              <form onSubmit={handleSavePreferences} style={{ maxWidth: '480px' }}>
                <div className="form-group">
                  <label>Theme</label>
                  <select
                    value={preferences.theme}
                    onChange={(e) => setPreferences({ ...preferences, theme: e.target.value })}
                  >
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Language</label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                    <option value="es">Spanish</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Date Format</label>
                  <select
                    value={preferences.dateFormat}
                    onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Time Zone</label>
                  <input
                    value={preferences.timeZone}
                    onChange={(e) => setPreferences({ ...preferences, timeZone: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Save Preferences
                </button>
              </form>
            </div>
          )}

          {section === 'privacy' && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>
                Privacy & Data Consent
              </h2>
              {[
                { key: 'analyticsConsent', label: 'Hospital Portal Usage Analytics' },
                { key: 'shareDataForResearch', label: 'Anonymized Clinical Research Consent' },
                { key: 'marketingConsent', label: 'Health Camp & Wellness Updates' },
              ].map((item) => (
                <div className="toggle-row" key={item.key}>
                  <span>{item.label}</span>
                  <ToggleSwitch
                    checked={Boolean(privacy[item.key])}
                    onChange={() => handleSavePrivacy(item.key)}
                  />
                </div>
              ))}
              <div style={{ marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-outline" onClick={handleDownloadData}>
                  <Download size={16} /> Download My Data (JSON)
                </button>
              </div>
            </div>
          )}

          {section === 'system' && isAdminOrSupt && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '1rem' }}>
                System Administration Settings {!isAdmin && '(Read-Only)'}
              </h2>
              <form onSubmit={handleSaveSystemSettings} style={{ maxWidth: '500px' }}>
                <div className="form-group">
                  <label>Hospital Name</label>
                  <input
                    disabled={!isAdmin}
                    value={systemSettings.hospitalName}
                    onChange={(e) =>
                      setSystemSettings({ ...systemSettings, hospitalName: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Default Appointment Slot Duration (Minutes)</label>
                  <input
                    type="number"
                    min="10"
                    max="120"
                    disabled={!isAdmin}
                    value={systemSettings.defaultAppointmentSlotMinutes}
                    onChange={(e) =>
                      setSystemSettings({
                        ...systemSettings,
                        defaultAppointmentSlotMinutes: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="toggle-row">
                  <span>Maintenance Mode</span>
                  <ToggleSwitch
                    disabled={!isAdmin}
                    checked={Boolean(systemSettings.maintenanceMode)}
                    onChange={() =>
                      setSystemSettings({
                        ...systemSettings,
                        maintenanceMode: !systemSettings.maintenanceMode,
                      })
                    }
                  />
                </div>
                <div className="toggle-row">
                  <span>Require Superintendent Approval for Doctors</span>
                  <ToggleSwitch
                    disabled={!isAdmin}
                    checked={Boolean(systemSettings.requireSuperintendentForDoctor)}
                    onChange={() =>
                      setSystemSettings({
                        ...systemSettings,
                        requireSuperintendentForDoctor: !systemSettings.requireSuperintendentForDoctor,
                      })
                    }
                  />
                </div>
                {isAdmin && (
                  <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                    Save System Configuration
                  </button>
                )}
              </form>
            </div>
          )}

          {section === 'help' && (
            <div className="grid-2">
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
                  Help Center & FAQs
                </h2>
                <p style={{ fontSize: '0.88rem', marginBottom: '0.6rem' }}>
                  <strong>How do I book an appointment?</strong> Use the Find Doctors tab, choose an available date/slot, and confirm.
                </p>
                <p style={{ fontSize: '0.88rem', marginBottom: '0.6rem' }}>
                  <strong>How are medical records protected?</strong> Records are encrypted in transit and accessible only to authorized clinicians and the patient.
                </p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                  Terms & Conditions • Privacy Policy — MedCore HMS v1.0
                </p>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
                  Contact Support / Report a Problem
                </h2>
                <form onSubmit={handleSubmitSupport}>
                  <div className="form-group">
                    <label>Category</label>
                    <select
                      value={supportForm.category}
                      onChange={(e) => setSupportForm({ ...supportForm, category: e.target.value })}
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
                      value={supportForm.subject}
                      onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      rows={3}
                      required
                      value={supportForm.description}
                      onChange={(e) =>
                        setSupportForm({ ...supportForm, description: e.target.value })
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Submit Ticket
                  </button>
                </form>
              </div>
            </div>
          )}

          {section === 'session' && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '1rem' }}>
                Account Management
              </h2>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline" onClick={logout}>
                  Logout Current Session
                </button>
                <button type="button" className="btn btn-danger" onClick={handleLogoutAll}>
                  Logout From All Devices
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {confirmModal.open && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              {confirmModal.type === 'deactivate' ? 'Deactivate Account' : 'Delete Account Permanently'}
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Please enter your password to confirm this action.
            </p>
            <form onSubmit={handleConfirmAccountAction}>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  required
                  value={confirmModal.password}
                  onChange={(e) => setConfirmModal({ ...confirmModal, password: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setConfirmModal({ open: false, type: null, password: '' })}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
