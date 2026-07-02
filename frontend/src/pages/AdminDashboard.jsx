import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

export const AdminDashboard = () => {
  const { showToast } = useToast();

  // Active Tab: 'overview' | 'users' | 'stores' | 'applications'
  const [activeTab, setActiveTab] = useState('overview');

  // Stats
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });

  // Store Applications State
  const [applications, setApplications] = useState([]);
  const [appStatusFilter, setAppStatusFilter] = useState('pending');

  // Users List State
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSortBy, setUserSortBy] = useState('name');
  const [userSortOrder, setUserSortOrder] = useState('ASC');

  // Stores List State
  const [stores, setStores] = useState([]);
  const [storeSearch, setStoreSearch] = useState('');
  const [debouncedStoreSearch, setDebouncedStoreSearch] = useState('');
  const [storeSortBy, setStoreSortBy] = useState('name');
  const [storeSortOrder, setStoreSortOrder] = useState('ASC');

  // Modal / Form States
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddStoreModal, setShowAddStoreModal] = useState(false);
  const [selectedUserDetails, setSelectedUserDetails] = useState(null);

  // Form Fields - Add User
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserAddress, setNewUserAddress] = useState('');
  const [newUserRole, setNewUserRole] = useState('user');
  const [addUserErrors, setAddUserErrors] = useState({});

  // Form Fields - Add Store (Store + Owner details)
  const [storeName, setStoreName] = useState('');
  const [storeEmail, setStoreEmail] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerAddress, setOwnerAddress] = useState('');
  const [addStoreErrors, setAddStoreErrors] = useState({});

  const [loading, setLoading] = useState(false);

  // Fetch stats and lists
  const fetchStats = async () => {
    try {
      const data = await apiRequest('/admin/stats', 'GET');
      setStats(data);
    } catch (err) {
      showToast('Failed to fetch dashboard stats.', 'error');
    }
  };

  const fetchUsers = async (searchVal = debouncedUserSearch) => {
    try {
      const queryParams = new URLSearchParams({
        search: searchVal,
        role: userRoleFilter,
        sortBy: userSortBy,
        sortOrder: userSortOrder,
      });
      const data = await apiRequest(`/admin/users?${queryParams.toString()}`, 'GET');
      setUsers(data);
    } catch (err) {
      showToast('Failed to fetch users list.', 'error');
    }
  };

  const fetchStores = async (searchVal = debouncedStoreSearch) => {
    try {
      const queryParams = new URLSearchParams({
        search: searchVal,
        sortBy: storeSortBy,
        sortOrder: storeSortOrder,
      });
      const data = await apiRequest(`/admin/stores?${queryParams.toString()}`, 'GET');
      setStores(data);
    } catch (err) {
      showToast('Failed to fetch stores list.', 'error');
    }
  };

  const fetchApplications = async () => {
    try {
      const queryParams = new URLSearchParams({
        status: appStatusFilter,
      });
      const data = await apiRequest(`/admin/applications?${queryParams.toString()}`, 'GET');
      setApplications(data);
    } catch (err) {
      showToast('Failed to fetch store applications.', 'error');
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Debounce User Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedUserSearch(userSearch);
    }, 400);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // Debounce Store Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedStoreSearch(storeSearch);
    }, 400);
    return () => clearTimeout(timer);
  }, [storeSearch]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers(debouncedUserSearch);
    }
  }, [activeTab, debouncedUserSearch, userRoleFilter, userSortBy, userSortOrder]);

  useEffect(() => {
    if (activeTab === 'stores') {
      fetchStores(debouncedStoreSearch);
    }
  }, [activeTab, debouncedStoreSearch, storeSortBy, storeSortOrder]);

  useEffect(() => {
    if (activeTab === 'applications') {
      fetchApplications();
    }
  }, [activeTab, appStatusFilter]);

  // Handle User Sort Toggles
  const handleUserSort = (field) => {
    if (userSortBy === field) {
      setUserSortOrder(userSortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setUserSortBy(field);
      setUserSortOrder('ASC');
    }
  };

  // Handle Store Sort Toggles
  const handleStoreSort = (field) => {
    if (storeSortBy === field) {
      setStoreSortOrder(storeSortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setStoreSortBy(field);
      setStoreSortOrder('ASC');
    }
  };

  const handleApproveApplication = async (id, nameVal) => {
    try {
      await apiRequest(`/admin/applications/${id}/approve`, 'POST');
      showToast(`Store "${nameVal}" approved and registered successfully!`);
      fetchApplications();
      fetchStats();
    } catch (err) {
      showToast(err.message || 'Failed to approve application.', 'error');
    }
  };

  const handleRejectApplication = async (id, nameVal) => {
    try {
      await apiRequest(`/admin/applications/${id}/reject`, 'POST');
      showToast(`Store "${nameVal}" registration request rejected.`);
      fetchApplications();
    } catch (err) {
      showToast(err.message || 'Failed to reject application.', 'error');
    }
  };

  // View User Details
  const viewUserDetails = async (userId) => {
    try {
      const userDetails = await apiRequest(`/admin/users/${userId}`, 'GET');
      setSelectedUserDetails(userDetails);
    } catch (err) {
      showToast('Failed to fetch user details.', 'error');
    }
  };

  // Add User validation and submit
  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddUserErrors({});

    const errs = {};
    if (newUserName.length < 20 || newUserName.length > 60) {
      errs.name = 'Name must be between 20 and 60 characters.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newUserEmail)) {
      errs.email = 'Must follow standard email validation rules.';
    }
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(newUserPassword)) {
      errs.password = 'Password must be 8-16 chars with 1 uppercase & 1 special character.';
    }
    if (newUserAddress.length > 400) {
      errs.address = 'Address cannot exceed 400 characters.';
    }

    if (Object.keys(errs).length > 0) {
      setAddUserErrors(errs);
      showToast('Please fix the form errors.', 'error');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/admin/users', 'POST', {
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        address: newUserAddress,
        role: newUserRole,
      });

      showToast('User account created successfully!');
      setShowAddUserModal(false);
      fetchUsers();
      fetchStats();

      // Clear fields
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserAddress('');
      setNewUserRole('user');
    } catch (err) {
      showToast(err.message || 'Failed to create user account.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Add Store validation and submit
  const handleAddStore = async (e) => {
    e.preventDefault();
    setAddStoreErrors({});

    const errs = {};
    if (storeName.length < 20 || storeName.length > 60) {
      errs.storeName = 'Store name must be between 20 and 60 characters.';
    }
    if (ownerName.length < 20 || ownerName.length > 60) {
      errs.ownerName = 'Owner name must be between 20 and 60 characters.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(storeEmail)) {
      errs.storeEmail = 'Store email must be a valid email.';
    }
    if (!emailRegex.test(ownerEmail)) {
      errs.ownerEmail = 'Owner email must be a valid email.';
    }
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(ownerPassword)) {
      errs.ownerPassword = 'Password must be 8-16 chars with 1 uppercase & 1 special character.';
    }
    if (storeAddress.length > 400) {
      errs.storeAddress = 'Store address cannot exceed 400 characters.';
    }
    if (ownerAddress.length > 400) {
      errs.ownerAddress = 'Owner address cannot exceed 400 characters.';
    }

    if (Object.keys(errs).length > 0) {
      setAddStoreErrors(errs);
      showToast('Please fix the form errors.', 'error');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/admin/stores', 'POST', {
        storeName,
        storeEmail,
        storeAddress,
        ownerName,
        ownerEmail,
        ownerPassword,
        ownerAddress,
      });

      showToast('Store and Owner created successfully!');
      setShowAddStoreModal(false);
      fetchStores();
      fetchStats();

      // Clear fields
      setStoreName('');
      setStoreEmail('');
      setStoreAddress('');
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      setOwnerAddress('');
    } catch (err) {
      showToast(err.message || 'Failed to register store.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getSortIndicator = (field, currentSort, direction) => {
    if (currentSort !== field) return <span className="sort-icon">↕</span>;
    return direction === 'ASC' ? <span className="sort-icon">▲</span> : <span className="sort-icon">▼</span>;
  };

  return (
    <div className="main-content">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.25rem' }}>Administrator Portal</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Monitor application statistics, manage store registries, and create user accounts.</p>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview & Stats
        </button>
        <button
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Manage Users
        </button>
        <button
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          Manage Stores
        </button>
        <button
          className={`tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('applications')}
        >
          Store Applications
        </button>
      </div>

      {/* OVERVIEW PANEL */}
      {activeTab === 'overview' && (
        <div>
          <div className="dashboard-grid">
            <div className="stat-card">
              <div className="stat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div className="stat-info">
                <h3>Total Registered Users</h3>
                <p>{stats.totalUsers}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--color-primary)' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <div className="stat-info">
                <h3>Total Listed Stores</h3>
                <p>{stats.totalStores}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <div className="stat-info">
                <h3>Overall Ratings Submitted</h3>
                <p>{stats.totalRatings}</p>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ marginTop: '2rem', padding: '2.5rem' }}>
            <h2 className="panel-title" style={{ marginBottom: '1rem' }}>Welcome to Admin Control Panel</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '800px' }}>
              Use the tab controls above to review all platform actions. As an administrator, you can view full contact information of registered users, list physical store addresses, register stores directly with pre-allocated owner accounts, and moderate pending store listing applications submitted by new shop owners.
            </p>
          </div>
        </div>
      )}

      {/* USERS REGISTRY PANEL */}
      {activeTab === 'users' && (
        <div className="glass-panel">
          <div className="panel-header">
            <h2 className="panel-title">Platform Users Directory</h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', width: '100%', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: '280px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search user name/email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <select
                  className="select-input"
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="store_owner">Store Owner</option>
                  <option value="user">Normal User</option>
                </select>
              </div>
              <button className="btn btn-primary" onClick={() => setShowAddUserModal(true)}>
                Add User Account
              </button>
            </div>
          </div>

          {users.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👤</div>
              <p>No user records match your filter criteria.</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="table-responsive desktop-view">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th className="sortable" onClick={() => handleUserSort('name')}>
                        Name {getSortIndicator('name', userSortBy, userSortOrder)}
                      </th>
                      <th className="sortable" onClick={() => handleUserSort('email')}>
                        Email Address {getSortIndicator('email', userSortBy, userSortOrder)}
                      </th>
                      <th>Role</th>
                      <th>Detail Profile</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 500 }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span
                            className={`badge-role ${
                              u.role === 'admin'
                                ? 'role-admin'
                                : u.role === 'store_owner'
                                ? 'role-owner'
                                : 'role-user'
                            }`}
                          >
                            {u.role === 'store_owner' ? 'Store Owner' : u.role === 'admin' ? 'Admin' : 'Normal User'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                            onClick={() => viewUserDetails(u.id)}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="mobile-view">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {users.map((u) => (
                    <div key={u.id} className="store-mobile-card">
                      <div className="store-mobile-header">
                        <h3>{u.name}</h3>
                        <span
                          className={`badge-role ${
                            u.role === 'admin'
                              ? 'role-admin'
                              : u.role === 'store_owner'
                              ? 'role-owner'
                              : 'role-user'
                          }`}
                        >
                          {u.role === 'store_owner' ? 'Store Owner' : u.role === 'admin' ? 'Admin' : 'Normal User'}
                        </span>
                      </div>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Email:</strong> {u.email}
                      </p>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Address:</strong> {u.address}
                      </p>
                      <div className="store-mobile-footer" style={{ borderTop: 'none', paddingTop: 0, justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                          onClick={() => viewUserDetails(u.id)}
                        >
                          View Full Profile
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STORES REGISTRY PANEL */}
      {activeTab === 'stores' && (
        <div className="glass-panel">
          <div className="panel-header">
            <h2 className="panel-title">Listed Stores Registry</h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', width: '100%', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: '240px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search stores by name/address..."
                  value={storeSearch}
                  onChange={(e) => setStoreSearch(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={() => setShowAddStoreModal(true)}>
                Register New Store
              </button>
            </div>
          </div>

          {stores.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🏪</div>
              <p>No store listings found matching search criteria.</p>
            </div>
          ) : (
            <>
              <div className="table-responsive desktop-view">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th className="sortable" onClick={() => handleStoreSort('name')}>
                        Store Name {getSortIndicator('name', storeSortBy, storeSortOrder)}
                      </th>
                      <th className="sortable" onClick={() => handleStoreSort('email')}>
                        Email {getSortIndicator('email', storeSortBy, storeSortOrder)}
                      </th>
                      <th className="sortable" onClick={() => handleStoreSort('address')}>
                        Address {getSortIndicator('address', storeSortBy, storeSortOrder)}
                      </th>
                      <th className="sortable" onClick={() => handleStoreSort('averageRating')}>
                        Overall Rating {getSortIndicator('averageRating', storeSortBy, storeSortOrder)}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stores.map((s) => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 500 }}>{s.name}</td>
                        <td>{s.email}</td>
                        <td style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.address}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ color: '#eab308', fontWeight: 600 }}>★</span>
                            <span>{s.averageRating > 0 ? s.averageRating.toFixed(1) : 'No ratings'}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Stores Mobile Card View */}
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
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Email:</strong> {s.email}
                      </p>
                      <p className="store-mobile-address">
                        <strong>Address:</strong> {s.address}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* APPLICATIONS PANEL */}
      {activeTab === 'applications' && (
        <div className="glass-panel">
          <div className="panel-header">
            <h2 className="panel-title">Store Applications Moderation</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select
                className="select-input"
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
              >
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {applications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <p>No store applications found matching status "{appStatusFilter}".</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="table-responsive desktop-view">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Store Name</th>
                      <th>Store Email</th>
                      <th>Store Address</th>
                      <th>Owner Name</th>
                      <th>Owner Email</th>
                      <th>Status</th>
                      {appStatusFilter === 'pending' && <th style={{ textAlign: 'center' }}>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td style={{ fontWeight: 500 }}>{app.storeName}</td>
                        <td>{app.storeEmail}</td>
                        <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {app.storeAddress}
                        </td>
                        <td>{app.ownerName}</td>
                        <td>{app.ownerEmail}</td>
                        <td>
                          <span
                            className={`badge-role ${
                              app.status === 'approved'
                                ? 'role-user'
                                : app.status === 'rejected'
                                ? 'role-admin'
                                : 'role-owner'
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>
                        {appStatusFilter === 'pending' && (
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                              <button
                                className="btn btn-primary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: 'var(--color-success)', boxShadow: 'none' }}
                                onClick={() => handleApproveApplication(app.id, app.storeName)}
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', color: 'var(--color-danger)' }}
                                onClick={() => handleRejectApplication(app.id, app.storeName)}
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="mobile-view">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {applications.map((app) => (
                    <div key={app.id} className="store-mobile-card">
                      <div className="store-mobile-header">
                        <h3>{app.storeName}</h3>
                        <span
                          className={`badge-role ${
                            app.status === 'approved'
                              ? 'role-user'
                              : app.status === 'rejected'
                              ? 'role-admin'
                              : 'role-owner'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Store Email:</strong> {app.storeEmail}
                      </p>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Store Address:</strong> {app.storeAddress}
                      </p>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Owner Name:</strong> {app.ownerName}
                      </p>
                      <p className="store-mobile-address" style={{ marginBottom: '0.25rem' }}>
                        <strong>Owner Email:</strong> {app.ownerEmail}
                      </p>
                      {app.status === 'pending' && (
                        <div className="store-mobile-footer" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', color: 'var(--color-danger)' }}
                            onClick={() => handleRejectApplication(app.id, app.storeName)}
                          >
                            Reject
                          </button>
                          <button
                            className="btn btn-primary"
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', background: 'var(--color-success)', boxShadow: 'none' }}
                            onClick={() => handleApproveApplication(app.id, app.storeName)}
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODAL: ADD USER */}
      {showAddUserModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Add New User Account</h2>
              <button className="close-btn" onClick={() => setShowAddUserModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="modal-user-name">Full Name</label>
                  <input
                    type="text"
                    id="modal-user-name"
                    className="form-control"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Enter user's name"
                    required
                  />
                  {addUserErrors.name ? (
                    <span className="validation-error">✕ {addUserErrors.name}</span>
                  ) : (
                    <span className="validation-hint">Must be 20 to 60 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-user-email">Email Address</label>
                  <input
                    type="email"
                    id="modal-user-email"
                    className="form-control"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Enter user's email address"
                    required
                  />
                  {addUserErrors.email && <span className="validation-error">✕ {addUserErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-user-pass">Password</label>
                  <input
                    type="password"
                    id="modal-user-pass"
                    className="form-control"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                  {addUserErrors.password ? (
                    <span className="validation-error">✕ {addUserErrors.password}</span>
                  ) : (
                    <span className="validation-hint">8-16 chars, 1+ uppercase letter, 1+ special char.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-user-addr">Address</label>
                  <textarea
                    id="modal-user-addr"
                    className="form-control"
                    value={newUserAddress}
                    onChange={(e) => setNewUserAddress(e.target.value)}
                    placeholder="Enter residential address"
                    required
                  />
                  {addUserErrors.address ? (
                    <span className="validation-error">✕ {addUserErrors.address}</span>
                  ) : (
                    <span className="validation-hint">Max 400 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-user-role">Account Role</label>
                  <select
                    id="modal-user-role"
                    className="select-input"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    <option value="user">Normal User (Customer)</option>
                    <option value="admin">System Administrator</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD STORE */}
      {showAddStoreModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Register New Store & Owner</h2>
              <button className="close-btn" onClick={() => setShowAddStoreModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddStore}>
              <div className="modal-body">
                <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.4rem', marginBottom: '1rem', color: 'var(--accent-secondary)' }}>
                  1. Store Details
                </h3>

                <div className="form-group">
                  <label htmlFor="modal-store-name">Store Name</label>
                  <input
                    type="text"
                    id="modal-store-name"
                    className="form-control"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Traditional Gourmet Foods Store"
                    required
                  />
                  {addStoreErrors.storeName ? (
                    <span className="validation-error">✕ {addStoreErrors.storeName}</span>
                  ) : (
                    <span className="validation-hint">Must be 20 to 60 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-store-email">Store Email</label>
                  <input
                    type="email"
                    id="modal-store-email"
                    className="form-control"
                    value={storeEmail}
                    onChange={(e) => setStoreEmail(e.target.value)}
                    placeholder="e.g. storesupport@company.com"
                    required
                  />
                  {addStoreErrors.storeEmail && <span className="validation-error">✕ {addStoreErrors.storeEmail}</span>}
                </div>

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label htmlFor="modal-store-addr">Store Address</label>
                  <textarea
                    id="modal-store-addr"
                    className="form-control"
                    value={storeAddress}
                    onChange={(e) => setStoreAddress(e.target.value)}
                    placeholder="Enter complete physical address of your store"
                    required
                  />
                  {addStoreErrors.storeAddress ? (
                    <span className="validation-error">✕ {addStoreErrors.storeAddress}</span>
                  ) : (
                    <span className="validation-hint">Max 400 characters.</span>
                  )}
                </div>

                <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.4rem', marginBottom: '1rem', color: 'var(--accent-secondary)' }}>
                  2. Store Owner Details
                </h3>

                <div className="form-group">
                  <label htmlFor="modal-owner-name">Owner Full Name</label>
                  <input
                    type="text"
                    id="modal-owner-name"
                    className="form-control"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Chef Michael Jackson Jenkins"
                    required
                  />
                  {addStoreErrors.ownerName ? (
                    <span className="validation-error">✕ {addStoreErrors.ownerName}</span>
                  ) : (
                    <span className="validation-hint">Must be 20 to 60 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-owner-email">Owner Email (For Login)</label>
                  <input
                    type="email"
                    id="modal-owner-email"
                    className="form-control"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="e.g. owner@example.com"
                    required
                  />
                  {addStoreErrors.ownerEmail && <span className="validation-error">✕ {addStoreErrors.ownerEmail}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-owner-pass">Owner Password</label>
                  <input
                    type="password"
                    id="modal-owner-pass"
                    className="form-control"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                  {addStoreErrors.ownerPassword ? (
                    <span className="validation-error">✕ {addStoreErrors.ownerPassword}</span>
                  ) : (
                    <span className="validation-hint">8-16 chars, 1+ uppercase letter, 1+ special char.</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="modal-owner-addr">Owner Address</label>
                  <textarea
                    id="modal-owner-addr"
                    className="form-control"
                    value={ownerAddress}
                    onChange={(e) => setOwnerAddress(e.target.value)}
                    placeholder="Enter owner's home address"
                    required
                  />
                  {addStoreErrors.ownerAddress ? (
                    <span className="validation-error">✕ {addStoreErrors.ownerAddress}</span>
                  ) : (
                    <span className="validation-hint">Max 400 characters.</span>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddStoreModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Registering...' : 'Register Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL: USER DETAILS */}
      {selectedUserDetails && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '560px' }}>
            <div className="modal-header">
              <h2>User Details Profile</h2>
              <button className="close-btn" onClick={() => setSelectedUserDetails(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="details-row">
                  <span className="details-label">User ID:</span>
                  <span className="details-value">{selectedUserDetails.user.id}</span>
                </div>
                <div className="details-row">
                  <span className="details-label">Full Name:</span>
                  <span className="details-value" style={{ fontWeight: 500 }}>{selectedUserDetails.user.name}</span>
                </div>
                <div className="details-row">
                  <span className="details-label">Email:</span>
                  <span className="details-value">{selectedUserDetails.user.email}</span>
                </div>
                <div className="details-row">
                  <span className="details-label">Address:</span>
                  <span className="details-value">{selectedUserDetails.user.address}</span>
                </div>
                <div className="details-row">
                  <span className="details-label">Registered Role:</span>
                  <span className="details-value">
                    <span
                      className={`badge-role ${
                        selectedUserDetails.user.role === 'admin'
                          ? 'role-admin'
                          : selectedUserDetails.user.role === 'store_owner'
                          ? 'role-owner'
                          : 'role-user'
                      }`}
                    >
                      {selectedUserDetails.user.role === 'store_owner' ? 'Store Owner' : selectedUserDetails.user.role === 'admin' ? 'Admin' : 'Normal User'}
                    </span>
                  </span>
                </div>

                {selectedUserDetails.user.role === 'store_owner' && selectedUserDetails.store && (
                  <div style={{ marginTop: '1rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                    <h3 style={{ fontSize: '1rem', color: 'var(--accent-secondary)', marginBottom: '0.75rem' }}>Associated Store Registry</h3>
                    <div className="details-row">
                      <span className="details-label">Store ID:</span>
                      <span className="details-value">{selectedUserDetails.store.id}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Store Name:</span>
                      <span className="details-value" style={{ fontWeight: 500 }}>{selectedUserDetails.store.name}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Store Email:</span>
                      <span className="details-value">{selectedUserDetails.store.email}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Store Address:</span>
                      <span className="details-value">{selectedUserDetails.store.address}</span>
                    </div>
                  </div>
                )}

                {selectedUserDetails.user.role === 'user' && (
                  <div style={{ marginTop: '1rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                    <h3 style={{ fontSize: '1rem', color: 'var(--accent-secondary)', marginBottom: '0.75rem' }}>Submitted Ratings History</h3>
                    {selectedUserDetails.ratings.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>This customer has not submitted any store ratings yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                        {selectedUserDetails.ratings.map((rating) => (
                          <div
                            key={rating.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              background: 'var(--glass-bg)',
                              border: '1px solid var(--glass-border)',
                              padding: '0.5rem 0.75rem',
                              borderRadius: '0.5rem',
                              fontSize: '0.85rem',
                            }}
                          >
                            <span style={{ fontWeight: 500 }}>{rating.store.name}</span>
                            <span style={{ color: '#eab308' }}>★ {rating.rating}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedUserDetails(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
