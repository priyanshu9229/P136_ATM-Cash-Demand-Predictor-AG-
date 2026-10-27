import React, { useState, useEffect } from 'react'
import PredictionForm from './components/PredictionForm.jsx'
import CassetteVisualizer from './components/CassetteVisualizer.jsx'
import HistoryTable from './components/HistoryTable.jsx'
import LoginModal from './components/LoginModal.jsx'

// Use environment-configured API base URL or fall back to local development server
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export default function App() {
  const [apiHealth, setApiHealth] = useState({ status: 'checking', model_loaded: false, database_connected: false })
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('atm_auth_token'))
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('atm_auth_user')) } catch { return null }
  })
  const [showLogin, setShowLogin] = useState(!authToken)
  const [activeTab, setActiveTab] = useState('forecast')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [prediction, setPrediction] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  // Health probe
  useEffect(() => {
    const check = async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/health`)
        if (r.ok) setApiHealth(await r.json())
        else setApiHealth({ status: 'degraded', model_loaded: false, database_connected: false })
      } catch {
        setApiHealth({ status: 'offline', model_loaded: false, database_connected: false })
      }
    }
    check()
    const t = setInterval(check, 30000)
    return () => clearInterval(t)
  }, [])

  const handleLogin = (user, token) => {
    setCurrentUser(user)
    setAuthToken(token)
    setShowLogin(false)
    setErrorMsg(null)
  }

  const handleLogout = () => {
    localStorage.removeItem('atm_auth_token')
    localStorage.removeItem('atm_auth_user')
    setAuthToken(null)
    setCurrentUser(null)
    setShowLogin(true)
  }

  const handleForecast = async (formData) => {
    if (!authToken) { setShowLogin(true); return }
    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
        body: JSON.stringify(formData)
      })
      if (res.status === 401) { handleLogout(); throw new Error('Session expired. Please sign in again.') }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Prediction failed (${res.status})`)
      }
      setPrediction(await res.json())
    } catch (err) {
      setErrorMsg(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const roleName = currentUser?.role?.replace('_', ' ')?.replace(/\b\w/g, c => c.toUpperCase())
  const statusOk = apiHealth.status === 'healthy'

  return (
    <div>
      {showLogin && <LoginModal onLoginSuccess={handleLogin} />}

      <header className="app-header">
        <div className="header-content">
          <div className="header-branding">
            <div className="header-logo">🏦</div>
            <div>
              <h1 className="header-title">Cash Operations Portal</h1>
              <p className="header-subtitle">ATM Replenishment Forecasting & Indent Management</p>
            </div>
          </div>

          <div className="header-right">
            {currentUser && (
              <div className="user-pill">
                <div>
                  <div className="user-name">{currentUser.full_name}</div>
                  <div className="user-role">{roleName}</div>
                </div>
                <button onClick={handleLogout} className="btn btn-outline btn-sm">Sign Out</button>
              </div>
            )}
            <div className={`status-pill ${statusOk ? 'online' : 'offline'}`}>
              <span className="status-dot" />
              {statusOk ? 'Systems Online' : apiHealth.status === 'checking' ? 'Connecting...' : 'Offline'}
            </div>
          </div>
        </div>
      </header>

      <main className="container">
        {/* Navigation */}
        <nav className="tab-nav">
          <button className={`tab-btn ${activeTab === 'forecast' ? 'active' : ''}`}
            onClick={() => setActiveTab('forecast')}>
            Cash Indent & Forecast
          </button>
          <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}>
            Audit Log & Reconciliation
          </button>
        </nav>

        {/* Error */}
        {errorMsg && (
          <div className="notice notice-danger" style={{ marginBottom: 20 }}>
            <span><strong>Error:</strong> {errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="notice-close">✕</button>
          </div>
        )}

        {/* Content */}
        {activeTab === 'forecast' ? (
          <div className="dashboard-grid">
            <PredictionForm onSubmit={handleForecast} isSubmitting={isSubmitting} userRole={currentUser?.role} />
            <CassetteVisualizer prediction={prediction} />
          </div>
        ) : (
          <HistoryTable token={authToken} userRole={currentUser?.role} />
        )}
      </main>
    </div>
  )
}
