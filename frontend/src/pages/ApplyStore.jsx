import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

export const ApplyStore = () => {
  const [storeName, setStoreName] = useState('');
  const [storeEmail, setStoreEmail] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerAddress, setOwnerAddress] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};

    // Store Name checks
    if (storeName.length < 20 || storeName.length > 60) {
      newErrors.storeName = 'Store name must be between 20 and 60 characters.';
    }

    // Owner Name checks
    if (ownerName.length < 20 || ownerName.length > 60) {
      newErrors.ownerName = 'Owner name must be between 20 and 60 characters.';
    }

    // Address checks
    if (storeAddress.length > 400) {
      newErrors.storeAddress = 'Store address cannot exceed 400 characters.';
    }
    if (ownerAddress.length > 400) {
      newErrors.ownerAddress = 'Owner address cannot exceed 400 characters.';
    }

    // Email checks
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(storeEmail)) {
      newErrors.storeEmail = 'Please enter a valid store email address.';
    }
    if (!emailRegex.test(ownerEmail)) {
      newErrors.ownerEmail = 'Please enter a valid owner email address.';
    }

    // Password validation: 8-16 chars, 1+ uppercase, 1+ special char
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(ownerPassword)) {
      newErrors.ownerPassword =
        'Password must be 8-16 characters and contain at least one uppercase letter and one special character.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate()) {
      setFormError('Please resolve all validation errors.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/stores/apply', 'POST', {
        storeName,
        storeEmail,
        storeAddress,
        ownerName,
        ownerEmail,
        ownerPassword,
        ownerAddress,
      });

      showToast('Application submitted successfully! Our administrators will verify and approve your shop soon.');
      navigate('/login');
    } catch (err) {
      setFormError(err.message || 'Failed to submit application. Please check your inputs.');
      showToast(err.message || 'Submission failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ padding: '2rem 1rem' }}>
      <div className="auth-card" style={{ maxWidth: '640px', padding: '2.5rem 2rem' }}>
        <div className="auth-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: '#a855f7' }}
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <h1>Apply for Store Listing</h1>
          <p>Register your store and owner account on StoreRate</p>
        </div>

        <form onSubmit={handleSubmit}>
          {formError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid var(--color-danger)',
                color: 'var(--color-danger)',
                padding: '0.75rem',
                borderRadius: '0.75rem',
                fontSize: '0.85rem',
                marginBottom: '1.25rem',
                textAlign: 'center',
              }}
            >
              {formError}
            </div>
          )}

          {/* SECTION 1: STORE DETAILS */}
          <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.4rem', marginBottom: '1rem', color: 'var(--accent-secondary)' }}>
            1. Store Details
          </h3>

          <div className="form-group">
            <label htmlFor="storeName">Store Name</label>
            <input
              type="text"
              id="storeName"
              className="form-control"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="e.g. Traditional Gourmet Foods Store"
              required
            />
            {errors.storeName ? (
              <span className="validation-error">✕ {errors.storeName}</span>
            ) : (
              <span className="validation-hint">Must be 20 to 60 characters (Current: {storeName.length}).</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="storeEmail">Store Email</label>
            <input
              type="email"
              id="storeEmail"
              className="form-control"
              value={storeEmail}
              onChange={(e) => setStoreEmail(e.target.value)}
              placeholder="e.g. storesupport@company.com"
              required
            />
            {errors.storeEmail && <span className="validation-error">✕ {errors.storeEmail}</span>}
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label htmlFor="storeAddress">Store Address</label>
            <textarea
              id="storeAddress"
              className="form-control"
              value={storeAddress}
              onChange={(e) => setStoreAddress(e.target.value)}
              placeholder="Enter complete physical address of your store"
              required
            />
            {errors.storeAddress ? (
              <span className="validation-error">✕ {errors.storeAddress}</span>
            ) : (
              <span className="validation-hint">Max 400 characters (Current: {storeAddress.length}).</span>
            )}
          </div>

          {/* SECTION 2: OWNER DETAILS */}
          <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.4rem', marginBottom: '1rem', color: 'var(--accent-secondary)' }}>
            2. Owner Details
          </h3>

          <div className="form-group">
            <label htmlFor="ownerName">Owner Full Name</label>
            <input
              type="text"
              id="ownerName"
              className="form-control"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Chef Michael Jackson Jenkins"
              required
            />
            {errors.ownerName ? (
              <span className="validation-error">✕ {errors.ownerName}</span>
            ) : (
              <span className="validation-hint">Must be 20 to 60 characters (Current: {ownerName.length}).</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="ownerEmail">Owner Email (For Login)</label>
            <input
              type="email"
              id="ownerEmail"
              className="form-control"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="e.g. owner@example.com"
              required
            />
            {errors.ownerEmail && <span className="validation-error">✕ {errors.ownerEmail}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="ownerPassword">Desired Password</label>
            <input
              type="password"
              id="ownerPassword"
              className="form-control"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            {errors.ownerPassword ? (
              <span className="validation-error">✕ {errors.ownerPassword}</span>
            ) : (
              <span className="validation-hint">
                8-16 characters, 1+ uppercase letter, 1+ special character.
              </span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '2.5rem' }}>
            <label htmlFor="ownerAddress">Owner Residential Address</label>
            <textarea
              id="ownerAddress"
              className="form-control"
              value={ownerAddress}
              onChange={(e) => setOwnerAddress(e.target.value)}
              placeholder="Enter owner's personal address"
              required
            />
            {errors.ownerAddress ? (
              <span className="validation-error">✕ {errors.ownerAddress}</span>
            ) : (
              <span className="validation-hint">Max 400 characters (Current: {ownerAddress.length}).</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Submitting Application...' : 'Submit Application'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.5rem',
            textAlign: 'center',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)',
          }}
        >
          Already have an account? <Link to="/login" style={{ fontWeight: 500 }}>Log in here</Link>
        </div>
      </div>
    </div>
  );
};
