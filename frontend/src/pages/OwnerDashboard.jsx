import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

export const OwnerDashboard = () => {
  const { showToast } = useToast();

  // Dashboard Data State
  const [store, setStore] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('ASC');

  // Change Password State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const queryParams = new URLSearchParams({
        sortBy,
        sortOrder,
      });
      const data = await apiRequest(`/owner/dashboard?${queryParams.toString()}`, 'GET');
      setStore(data.store);
      setReviews(data.ratings);
    } catch (err) {
      showToast(err.message || 'Failed to fetch dashboard data.', 'error');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
  };

  // Change Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordErrors('');
    setPasswordSuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordErrors('All password fields are required.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErrors('New password and confirmation do not match.');
      return;
    }

    // Password validation regex
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(newPassword)) {
      setPasswordErrors('Password must be 8-16 characters and include at least one uppercase letter and one special character.');
      return;
    }

    setPasswordLoading(true);
    try {
      await apiRequest('/auth/change-password', 'PUT', {
        oldPassword,
        newPassword,
      });

      showToast('Password updated successfully!');
      setPasswordSuccess('Password updated successfully.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordErrors(err.message || 'Failed to change password.');
      showToast(err.message || 'Failed to change password.', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const getSortIndicator = (field) => {
    if (sortBy !== field) return <span className="sort-icon">↕</span>;
    return sortOrder === 'ASC' ? <span className="sort-icon">▲</span> : <span className="sort-icon">▼</span>;
  };

  return (
    <div className="main-content">
      {/* Store Owner Header */}
      {store && (
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.25rem' }}>{store.name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Store Owner Management Panel | Registry ID: {store.id}</p>
        </div>
      )}

      <div className="dashboard-layout">
        {/* Main Reviews Table and Stats */}
        <div>
          {/* Average Rating Banner */}
          {store && (
            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#eab308' }}>
                  ★
                </div>
                <div className="stat-info">
                  <h3>Average Rating</h3>
                  <p>{store.averageRating > 0 ? store.averageRating.toFixed(2) : '0.00'} / 5.00</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </div>
                <div className="stat-info">
                  <h3>Total Reviews</h3>
                  <p>{store.totalRatingsCount}</p>
                </div>
              </div>
            </div>
          )}

          {/* Reviews List Panel */}
          <div className="glass-panel">
            <h2 className="panel-title" style={{ marginBottom: '1.5rem' }}>Customer Ratings & Feedback</h2>

            {reviews.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">★</div>
                <p>No customer reviews have been submitted for your store yet.</p>
              </div>
            ) : (
              <>
                <div className="table-responsive desktop-view">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th className="sortable" onClick={() => handleSort('name')}>
                          Customer Name {getSortIndicator('name')}
                        </th>
                        <th className="sortable" onClick={() => handleSort('email')}>
                          Email {getSortIndicator('email')}
                        </th>
                        <th>Address</th>
                        <th className="sortable" style={{ textAlign: 'center' }} onClick={() => handleSort('rating')}>
                          Rating {getSortIndicator('rating')}
                        </th>
                        <th>Submited Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reviews.map((r) => (
                        <tr key={r.ratingId}>
                          <td style={{ fontWeight: 500 }}>{r.user.name}</td>
                          <td>{r.user.email}</td>
                          <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.user.address}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                              <span style={{ color: '#eab308', fontWeight: 600 }}>★</span>
                              <span>{r.rating}</span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {new Date(r.ratedAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Reviews Mobile Card View */}
                <div className="mobile-view">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {reviews.map((r) => (
                      <div key={r.ratingId} className="store-mobile-card">
                        <div className="store-mobile-header">
                          <h3>{r.user.name}</h3>
                          <div className="store-mobile-rating">
                            <span>★</span>
                            <span>{r.rating}</span>
                          </div>
                        </div>
                        <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                          <strong>Email:</strong> {r.user.email}
                        </p>
                        <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                          <strong>Address:</strong> {r.user.address}
                        </p>
                        <div className="store-mobile-footer" style={{ borderTop: 'none', paddingTop: 0 }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Rated on: {new Date(r.ratedAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Change Password Sidebar */}
        <div className="settings-panel">
          <div className="glass-panel">
            <h2 className="panel-title" style={{ marginBottom: '1.25rem' }}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ color: 'var(--accent-secondary)' }}
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Update Owner Password
            </h2>

            <form onSubmit={handlePasswordChange}>
              {passwordErrors && (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    padding: '0.5rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.8rem',
                    marginBottom: '1rem',
                    textAlign: 'center',
                  }}
                >
                  {passwordErrors}
                </div>
              )}

              {passwordSuccess && (
                <div
                  style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid var(--color-success)',
                    color: 'var(--color-success)',
                    padding: '0.5rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.8rem',
                    marginBottom: '1rem',
                    textAlign: 'center',
                  }}
                >
                  {passwordSuccess}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="owner-old-pass">Current Password</label>
                <input
                  type="password"
                  id="owner-old-pass"
                  className="form-control"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="owner-new-pass">New Password</label>
                <input
                  type="password"
                  id="owner-new-pass"
                  className="form-control"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="owner-confirm-pass">Confirm New Password</label>
                <input
                  type="password"
                  id="owner-confirm-pass"
                  className="form-control"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <button type="submit" className="btn btn-secondary btn-block" disabled={passwordLoading}>
                {passwordLoading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
