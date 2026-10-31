import React, { useState } from 'react'
import { Landmark, Lock, ArrowRight, ShieldCheck } from 'lucide-react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

const DEMO_ACCOUNTS = [
  { role: 'Treasury Officer', username: 'treasury', password: 'Treasury@123',
    desc: 'Forecast, optimize physical cassettes & reconcile actuals', badgeClass: 'badge-primary' },
  { role: 'Risk Auditor', username: 'auditor', password: 'Auditor@123',
    desc: 'Read-only compliance audit & accuracy verification', badgeClass: 'badge-warning' },
  { role: 'System Admin', username: 'admin', password: 'Admin@123',
    desc: 'Full administrative access & node configuration', badgeClass: 'badge-success' }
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
      setError(err.message || 'Unable to authenticate. Ensure the FastAPI backend is running.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box enterprise-login-box">
        <div className="login-header-section">
          <div className="login-bank-logo">
            <Landmark size={28} color="#0f2850" />
          </div>
          <h2 className="modal-title">Cash Logistics Core Portal</h2>
          <p className="text-muted text-sm">P136 — ATM Cash Demand Predictor & Cassette Optimizer</p>
        </div>

        {/* Quick account selector */}
        <div className="demo-accounts-strip">
          <div className="demo-strip-label">Select Pre-Configured Demo Persona:</div>
          <div className="demo-cards-col">
            {DEMO_ACCOUNTS.map((acc, i) => (
              <div
                key={i}
                className={`demo-account-card ${username === acc.username ? 'selected' : ''}`}
                onClick={() => selectAccount(acc)}
              >
                <div className="demo-card-top">
                  <span className="demo-card-role font-bold">{acc.role}</span>
                  <span className={`badge ${acc.badgeClass} text-xs font-mono`}>{acc.username}</span>
                </div>
                <div className="demo-card-desc text-xs text-muted">{acc.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="notice-banner danger" style={{ marginTop: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={{ marginTop: 20 }}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input font-mono"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input font-mono"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: 16 }}
            disabled={isLoading}
          >
            {isLoading ? 'Authenticating...' : (
              <>
                <Lock size={15} />
                <span>Sign In to Treasury Portal</span>
              </>
            )}
          </button>
        </form>

        <div className="login-footer-meta">
          <ShieldCheck size={13} className="text-emerald" />
          <span>PBKDF2-HMAC-SHA256 • Cryptographic JWT Session</span>
        </div>
      </div>
    </div>
  )
}
