import React, { useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

const DEMO_ACCOUNTS = [
  { role: 'Treasury Officer', username: 'treasury', password: 'Treasury@123',
    desc: 'Forecast, plan cassettes, reconcile actuals', badgeClass: 'badge-info' },
  { role: 'Risk Auditor', username: 'auditor', password: 'Auditor@123',
    desc: 'Read-only audit and compliance view', badgeClass: 'badge-warning' },
  { role: 'System Admin', username: 'admin', password: 'Admin@123',
    desc: 'Full administrative access', badgeClass: 'badge-success' }
]

export default function LoginModal({ onLoginSuccess }) {
  const [username, setUsername] = useState('treasury')
  const [password, setPassword] = useState('Treasury@123')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const selectAccount = (acc) => {
    setUsername(acc.username)
    setPassword(acc.password)
    setError(null)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Authentication failed (HTTP ${res.status})`)
      }
      const data = await res.json()
      localStorage.setItem('atm_auth_token', data.access_token)
      localStorage.setItem('atm_auth_user', JSON.stringify(data.user))
      if (onLoginSuccess) onLoginSuccess(data.user, data.access_token)
    } catch (err) {
      setError(err.message || 'Unable to authenticate. Is the backend running?')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="login-icon">🏦</div>
          <h2 className="modal-title" style={{ marginBottom: 4 }}>Cash Operations Portal</h2>
          <p className="text-muted text-sm">P136 — ATM Cash Demand Predictor</p>
        </div>

        {/* Quick account selector */}
        <div className="demo-accounts">
          <div className="text-muted text-xs bold" style={{ marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Demo Accounts
          </div>
          {DEMO_ACCOUNTS.map(acc => (
            <button key={acc.username} type="button"
              className={`demo-account-btn ${username === acc.username ? 'active' : ''}`}
              onClick={() => selectAccount(acc)}>
              <div>
                <span className="bold">{acc.role}</span>
                <span className="text-muted text-sm" style={{ marginLeft: 6 }}>({acc.username})</span>
              </div>
              <span className={`badge ${acc.badgeClass}`} style={{ fontSize: '0.68rem' }}>
                {username === acc.username ? '✓' : 'Select'}
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div className="notice notice-danger" style={{ marginBottom: 16 }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Username</label>
            <input type="text" className="form-input" value={username}
              onChange={e => setUsername(e.target.value)} required />
          </div>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Password</label>
            <input type="password" className="form-input" value={password}
              onChange={e => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
            {isLoading ? 'Verifying...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
