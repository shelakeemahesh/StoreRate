import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return { text: 'Admin', class: 'role-admin' };
      case 'store_owner':
        return { text: 'Store Owner', class: 'role-owner' };
      default:
        return { text: 'Normal User', class: 'role-user' };
    }
  };

  const roleInfo = getRoleLabel(user.role);

  return (
    <nav className="navbar">
      <div className="nav-container">
        <div className="logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: '#a855f7' }}
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          <span>StoreRate</span>
        </div>

        <div className="nav-user">
          <div className="user-badge">
            <span className="user-name" style={{ fontWeight: 500 }}>
              {user.name.length > 22 ? user.name.slice(0, 20) + '...' : user.name}
            </span>
            <span className={`badge-role ${roleInfo.class}`}>{roleInfo.text}</span>
          </div>

          <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};
