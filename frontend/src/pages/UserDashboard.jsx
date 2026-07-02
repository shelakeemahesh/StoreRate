import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

export const UserDashboard = () => {
  const { showToast } = useToast();

  // Stores State
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [error, setError] = useState('');

  // Change Password State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Rating Modal State
  const [activeRatingStore, setActiveRatingStore] = useState(null);
  const [selectedStars, setSelectedStars] = useState(0);
  const [hoverStars, setHoverStars] = useState(0);
  const [ratingLoading, setRatingLoading] = useState(false);

  const fetchStores = async (searchVal = debouncedSearch) => {
    try {
      setError('');
      const queryParams = new URLSearchParams({
        search: searchVal,
        sortBy,
        sortOrder,
      });
      const data = await apiRequest(`/stores?${queryParams.toString()}`, 'GET');
      setStores(data);
    } catch (err) {
      setError('Failed to fetch stores. Please check if backend is running.');
    }
  };

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchStores(debouncedSearch);
  }, [debouncedSearch, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
  };

  // Submit/Modify Rating
  const handleRatingSubmit = async () => {
    if (!activeRatingStore) return;
    if (selectedStars < 1 || selectedStars > 5) {
      showToast('Please select a rating between 1 and 5 stars.', 'error');
      return;
    }

    setRatingLoading(true);
    try {
      await apiRequest(`/stores/${activeRatingStore.id}/rate`, 'POST', {
        rating: selectedStars,
      });

      showToast(`Successfully rated "${activeRatingStore.name}" ${selectedStars} stars!`);
      setActiveRatingStore(null);
      fetchStores();
    } catch (err) {
      showToast(err.message || 'Failed to submit rating.', 'error');
    } finally {
      setRatingLoading(false);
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

    // Password regex validation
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
      <div className="dashboard-layout">
        {/* Stores List Column */}
        <div>
          <div className="glass-panel">
            <div className="panel-header">
              <h2 className="panel-title">Explore & Rate Registered Stores</h2>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
              <div className="search-input-wrapper" style={{ width: '100%' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search stores by name or address..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Stores Table */}
            {error ? (
              <div className="empty-state" style={{ color: 'var(--color-danger)' }}>
                <div className="empty-state-icon">⚠️</div>
                <p>{error}</p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ marginTop: '1rem' }}
                  onClick={() => fetchStores(debouncedSearch)}
                >
                  Retry
                </button>
              </div>
            ) : stores.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🏪</div>
                <p>No stores matching your search term.</p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="table-responsive desktop-view">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th className="sortable" onClick={() => handleSort('name')}>
                          Store Name {getSortIndicator('name')}
                        </th>
                        <th className="sortable" onClick={() => handleSort('address')}>
                          Address {getSortIndicator('address')}
                        </th>
                        <th className="sortable" style={{ textAlign: 'center' }} onClick={() => handleSort('averageRating')}>
                          Overall Rating {getSortIndicator('averageRating')}
                        </th>
                        <th style={{ textAlign: 'center' }}>My Rating</th>
                        <th style={{ textAlign: 'center' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stores.map((s) => (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 500 }}>{s.name}</td>
                          <td style={{ maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {s.address}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              <span style={{ color: '#eab308' }}>★</span>
                              <span>{s.averageRating > 0 ? s.averageRating.toFixed(1) : 'No ratings'}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {s.userRating !== null ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <span
                                    key={i}
                                    style={{
                                      color: i < (s.userRating || 0) ? '#eab308' : 'var(--text-muted)',
                                      fontSize: '1.1rem',
                                    }}
                                  >
                                    ★
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Not rated yet</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              className={`btn ${s.userRating !== null ? 'btn-secondary' : 'btn-primary'}`}
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                              onClick={() => {
                                setActiveRatingStore(s);
                                setSelectedStars(s.userRating || 0);
                              }}
                            >
                              {s.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="mobile-view">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {stores.map((s) => (
                      <div key={s.id} className="store-mobile-card">
                        <div className="store-mobile-header">
                          <h3>{s.name}</h3>
                          <div className="store-mobile-rating">
                            <span>★</span>
                            <span>{s.averageRating > 0 ? s.averageRating.toFixed(1) : '0.0'}</span>
                          </div>
                        </div>
                        <p className="store-mobile-address">{s.address}</p>
                        <div className="store-mobile-footer">
                          <div className="store-mobile-my-rating">
                            <span className="my-rating-label">My Rating:</span>
                            {s.userRating !== null ? (
                              <div className="stars-mini">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <span
                                    key={i}
                                    style={{
                                      color: i < (s.userRating || 0) ? '#eab308' : 'var(--text-muted)',
                                    }}
                                  >
                                    ★
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="not-rated-label">Not rated yet</span>
                            )}
                          </div>
                          <button
                            type="button"
                            className={`btn ${s.userRating !== null ? 'btn-secondary' : 'btn-primary'}`}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                            onClick={() => {
                              setActiveRatingStore(s);
                              setSelectedStars(s.userRating || 0);
                            }}
                          >
                            {s.userRating !== null ? 'Modify' : 'Rate Store'}
                          </button>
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
              Account Password Settings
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
                <label htmlFor="old-pass">Current Password</label>
                <input
                  type="password"
                  id="old-pass"
                  className="form-control"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-pass">New Password</label>
                <input
                  type="password"
                  id="new-pass"
                  className="form-control"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="confirm-pass">Confirm New Password</label>
                <input
                  type="password"
                  id="confirm-pass"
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

      {/* RATING MODAL POPUP */}
      {activeRatingStore && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h2>
                {activeRatingStore.userRating !== null ? 'Modify Your Rating' : 'Submit Store Rating'}
              </h2>
              <button className="close-btn" onClick={() => setActiveRatingStore(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Rate your experience with <strong>{activeRatingStore.name}</strong>
              </p>
              
              <div className="stars-container" style={{ gap: '0.75rem', marginBottom: '1.5rem' }}>
                {Array.from({ length: 5 }).map((_, i) => {
                  const starVal = i + 1;
                  const isActive = hoverStars >= starVal || (hoverStars === 0 && selectedStars >= starVal);
                  return (
                    <span
                      key={i}
                      className="star interactive"
                      style={{
                        fontSize: '2.5rem',
                        color: isActive ? '#eab308' : 'var(--text-muted)',
                      }}
                      onMouseEnter={() => setHoverStars(starVal)}
                      onMouseLeave={() => setHoverStars(0)}
                      onClick={() => setSelectedStars(starVal)}
                    >
                      ★
                    </span>
                  );
                })}
              </div>

              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {selectedStars > 0 ? (
                  <span>Selected: <strong>{selectedStars} out of 5 stars</strong></span>
                ) : (
                  <span>Click to select stars</span>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setActiveRatingStore(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleRatingSubmit}
                disabled={selectedStars === 0 || ratingLoading}
              >
                {ratingLoading ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
