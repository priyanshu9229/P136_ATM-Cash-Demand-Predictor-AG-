import React, { useState } from 'react'

const API_BASE_URL = 'http://localhost:8000'

// Quick demo login accounts for effortless evaluator and presentation demonstration
const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Treasury Officer',
    badgeClass: 'badge-info',
    username: 'treasury',
    password: 'Treasury@123',
    desc: 'Full prediction & replenishment access'
  },
  {
    roleLabel: 'Risk Auditor',
    badgeClass: 'badge-warning',
    username: 'auditor',
    password: 'Auditor@123',
    desc: 'Read-only audit log inspection'
  },
  {
    roleLabel: 'System Admin',
    badgeClass: 'badge-success',
    username: 'admin',
    password: 'Admin@123',
    desc: 'Full administrative privileges'
  }
]

export default function LoginModal({ onLoginSuccess }) {
  const [username, setUsername] = useState('treasury')
  const [password, setPassword] = useState('Treasury@123')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  // One-click demo account auto-filler
  const selectDemoAccount = (acc) => {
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
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Authentication failed (HTTP ${res.status})`)
      }

      const data = await res.json()
      // Persist authentication in localStorage
      localStorage.setItem('atm_auth_token', data.access_token)
      localStorage.setItem('atm_auth_user', JSON.stringify(data.user))

      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.access_token)
      }
    } catch (err) {
      setError(err.message || 'Unable to authenticate. Verify backend is running.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '20px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: 'var(--radius-lg)',
        maxWidth: '440px',
        width: '100%',
        padding: '32px 28px',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--border)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
            color: '#fff',
            borderRadius: '12px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.4rem',
            fontWeight: 700,
            marginBottom: '12px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            🔐
          </div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Treasury Portal Login
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            HCL Tech P136 — ATM Cash Demand Predictor
          </p>
        </div>

        {/* 1-Click Demo Account Quick Fill */}
        <div style={{ marginBottom: '20px', padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            1-Click Demo Accounts:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.username}
                type="button"
                onClick={() => selectDemoAccount(acc)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: username === acc.username ? '1px solid var(--primary)' : '1px solid var(--border)',
                  background: username === acc.username ? 'var(--primary-subtle)' : '#ffffff',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <div>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                    {acc.roleLabel}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-light)', marginLeft: '6px' }}>
                    ({acc.username})
                  </span>
                </div>
                <span className={`badge ${acc.badgeClass}`} style={{ fontSize: '0.68rem' }}>
                  Select
                </span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            border: '1px solid var(--danger-border)',
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '16px',
            fontSize: '0.82rem'
          }}>
            <strong>Authentication Error:</strong> {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="e.g. treasury"
            />
          </div>

          <div className="form-group" style={{ marginBottom: '22px' }}>
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
            disabled={isLoading}
          >
            {isLoading ? 'Verifying Credentials...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}
