import React, { useState, useEffect } from 'react'
import PredictionForm from './components/PredictionForm.jsx'
import CassetteVisualizer from './components/CassetteVisualizer.jsx'
import HistoryTable from './components/HistoryTable.jsx'
import LoginModal from './components/LoginModal.jsx'
import { Landmark, SlidersHorizontal, FileSpreadsheet, LogOut, AlertCircle, ShieldCheck } from 'lucide-react'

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

  // Auto-establish demo session if token is missing or expired
  useEffect(() => {
    if (!authToken) {
      fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'treasury', password: 'Treasury@123' })
      })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setAuthToken(data.access_token)
          setCurrentUser(data.user)
          localStorage.setItem('atm_auth_token', data.access_token)
          localStorage.setItem('atm_auth_user', JSON.stringify(data.user))
          setShowLogin(false)
        }
      })
      .catch(() => {})
    }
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
        throw new Error(err.detail || `Indent calculation failed (${res.status})`)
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
    <div className="app-shell">
      {showLogin && <LoginModal onLoginSuccess={handleLogin} />}

      {/* Top Corporate Banking Header */}
      <header className="app-topbar">
        <div className="topbar-container">
          <div className="topbar-left">
            <div className="brand-icon-box">
              <Landmark size={22} color="#ffffff" />
            </div>
            <div>
              <div className="brand-title">RESERVE BANK & CASH LOGISTICS</div>
              <div className="brand-subtitle">ATM Replenishment & Indent Management Portal</div>
            </div>
          </div>

          <div className="topbar-right">
            {/* Live Operational Status */}
            <div className={`status-pill ${statusOk ? 'online' : 'offline'}`}>
              <span className="status-dot" />
              <span>{statusOk ? 'Core Services Operational' : 'Connecting to Core...'}</span>
            </div>

            {/* User profile */}
            {currentUser && (
              <div className="user-profile-menu">
                <div className="user-avatar-initial">
                  {currentUser.full_name?.charAt(0) || 'U'}
                </div>
                <div className="user-meta-text">
                  <div className="user-full-name">{currentUser.full_name}</div>
                  <div className="user-role-badge">{roleName}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn btn-icon-ghost"
                  title="Sign Out of Session"
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Navigation Sub-bar */}
      <div className="app-subbar">
        <div className="subbar-container">
          <nav className="tab-pill-nav">
            <button
              className={`tab-pill-btn ${activeTab === 'forecast' ? 'active' : ''}`}
              onClick={() => setActiveTab('forecast')}
            >
              <SlidersHorizontal size={15} />
              <span>Cash Indent & Dispatch</span>
            </button>

            <button
              className={`tab-pill-btn ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <FileSpreadsheet size={15} />
              <span>Audit Log & Reconciliation</span>
            </button>
          </nav>

          <div className="subbar-cluster-tag">
            <ShieldCheck size={14} className="text-emerald" />
            <span>Node: Connaught Place Central Hub #104 • Currency: INR (₹)</span>
          </div>
        </div>
      </div>

      {/* Main Fluid Workspace */}
      <main className="main-viewport">
        {/* Error notification */}
        {errorMsg && (
          <div className="notice-banner danger" style={{ marginBottom: 20 }}>
            <AlertCircle size={18} />
            <div className="notice-content">
              <strong>Operational Alert:</strong> {errorMsg}
            </div>
            <button onClick={() => setErrorMsg(null)} className="notice-close-btn">✕</button>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'forecast' ? (
          <div className="operational-workspace-grid">
            <PredictionForm
              onSubmit={handleForecast}
              isSubmitting={isSubmitting}
              userRole={currentUser?.role}
            />
            <CassetteVisualizer prediction={prediction} />
          </div>
        ) : (
          <div className="card enterprise-table-card">
            <HistoryTable
              token={authToken}
              userRole={currentUser?.role}
              onRequestLogin={() => setShowLogin(true)}
            />
          </div>
        )}
      </main>
    </div>
  )
}
