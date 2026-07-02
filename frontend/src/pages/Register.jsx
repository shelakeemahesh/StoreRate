import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

export const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};

    // Name length check: 20-60 characters
    if (name.length < 20 || name.length > 60) {
      newErrors.name = 'Name must be between 20 and 60 characters.';
    }

    // Email check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      newErrors.email = 'Must follow standard email validation rules.';
    }

    // Address check
    if (address.length > 400) {
      newErrors.address = 'Address cannot exceed 400 characters.';
    }

    // Password check: 8-16 chars, 1 uppercase, 1 special character
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(password)) {
      newErrors.password =
        'Password must be 8-16 characters, include at least one uppercase letter and one special character.';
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
      await apiRequest('/auth/register', 'POST', {
        name,
        email,
        address,
        password,
      });

      showToast('Registration successful! Please log in.');
      navigate('/login');
    } catch (err) {
      setFormError(err.message || 'Registration failed. Please try again.');
      showToast(err.message || 'Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '540px' }}>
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
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
          <h1>Create Account</h1>
          <p>Sign up to submit ratings for registered stores</p>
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

          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Jonathan Fitzgerald Kennedy"
              required
            />
            {errors.name ? (
              <span className="validation-error">✕ {errors.name}</span>
            ) : (
              <span className="validation-hint">Must be 20 to 60 characters (Current: {name.length}).</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. email@example.com"
              required
            />
            {errors.email && <span className="validation-error">✕ {errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              className="form-control"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter your residential address"
              required
            />
            {errors.address ? (
              <span className="validation-error">✕ {errors.address}</span>
            ) : (
              <span className="validation-hint">Max 400 characters (Current: {address.length}).</span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            {errors.password ? (
              <span className="validation-error">✕ {errors.password}</span>
            ) : (
              <span className="validation-hint">
                8-16 chars, 1+ uppercase letter, 1+ special char.
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Creating Account...' : 'Register'}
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
