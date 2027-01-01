import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, AlertCircle, ArrowRight } from 'lucide-react';
import { USERS } from '../lib/constants';

export default function LoginPage({ onLogin, syncConnected }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const p = password.trim();
    const account = USERS[u];
    if (!account || account.password !== p) {
      setError('Invalid username or password. Please try again.');
      return;
    }
    setError('');
    onLogin(account.id);
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-logo-wrap">
          <img
            src="./in-app-logo.png"
            alt="BetterMe"
            className="login-logo"
          />
        </div>
        <p className="login-subtitle">
          Personal goals, shared schedules & finances for Prachi & Shlok
        </p>

        {error && (
          <div className="login-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-username">Username</label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                id="login-username"
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="Enter username (prachi or shlok)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                autoComplete="username"
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">Password</label>
            <div className="input-icon-wrap" style={{ position: 'relative' }}>
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="input-eye-btn"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: 8 }}
          >
            <span>Sign In to BetterMe</span>
            <ArrowRight size={17} />
          </button>
        </form>

        <div
          style={{
            marginTop: 22,
            paddingTop: 16,
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#64748b',
          }}
        >
          <span>Two-user private workspace</span>
          <span
            className={`sync-pill ${syncConnected ? 'connected' : ''}`}
            style={{ padding: '3px 9px' }}
          >
            <span className="sync-dot" />
            {syncConnected ? 'Cloud Sync Active' : 'Local Mode'}
          </span>
        </div>
      </div>
    </div>
  );
}
