import { useState } from 'react';
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({
  title,
  navItems,
  activeTab,
  onTabChange,
  unreadCount = 0,
  onBellClick,
  children,
}) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleSelect = (key) => {
    onTabChange(key);
    setSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      <div
        className={`mobile-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Activity size={22} color="#2dd4bf" />
            {!collapsed && <span>MedCore HMS</span>}
          </div>
          <button
            type="button"
            className="collapse-btn"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button
            type="button"
            className="menu-btn"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                title={collapsed ? item.label : undefined}
                className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
                onClick={() => handleSelect(item.key)}
              >
                {Icon && <Icon size={18} style={{ flexShrink: 0 }} />}
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'rgba(45, 212, 191, 0.2)',
                  color: '#2dd4bf',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <User size={16} />
              </div>
            )}
            {!collapsed && (
              <div style={{ fontSize: '0.82rem', overflow: 'hidden' }}>
                <div style={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {user?.name}
                </div>
                <div style={{ color: '#94a3b8' }}>{user?.role}</div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="nav-item"
            style={{ width: '100%' }}
            title={collapsed ? 'Logout' : undefined}
            onClick={logout}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      <div className={`main-area ${collapsed ? 'collapsed' : ''}`}>
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="menu-btn" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{title}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {onBellClick && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ position: 'relative', padding: '0.45rem 0.65rem' }}
                onClick={onBellClick}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>
            )}
            <span className="badge badge-info">{user?.role} Portal</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={logout}
              title="Logout"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
