import React, { useState, useEffect } from 'react'

const API_BASE_URL = 'http://localhost:8000'

export default function App() {
  const [apiHealth, setApiHealth] = useState({
    status: 'checking',
    model_loaded: false,
    database_connected: false,
    timestamp: null
  })
  const [activeTab, setActiveTab] = useState('forecast') // 'forecast' | 'history'

  // Probe API health on initial load and every 30 seconds
  useEffect(() => {
    async function checkHealth() {
      try {
        const res = await fetch(`${API_BASE_URL}/health`)
        if (res.ok) {
          const data = await res.json()
          setApiHealth(data)
        } else {
          setApiHealth({ status: 'degraded', model_loaded: false, database_connected: false })
        }
      } catch (err) {
        setApiHealth({ status: 'offline', model_loaded: false, database_connected: false })
      }
    }

    checkHealth()
    const timer = setInterval(checkHealth, 30000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div>
      {/* Top Application Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-branding">
            <div className="header-logo">₹</div>
            <div>
              <h1 className="header-title">ATM Cash Demand Predictor</h1>
              <p className="header-subtitle">HCL Tech Project P136 — Treasury Replenishment Decision Platform</p>
            </div>
          </div>

          <div className="header-status">
            {apiHealth.status === 'healthy' ? (
              <span className="status-badge status-online">
                <span className="status-dot"></span>
                API & Database Connected
              </span>
            ) : apiHealth.status === 'checking' ? (
              <span className="status-badge">
                <span className="status-dot" style={{ background: '#94a3b8' }}></span>
                Connecting to backend...
              </span>
            ) : (
              <span className="status-badge status-offline">
                <span className="status-dot"></span>
                Backend Offline (localhost:8000)
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="container">
        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          <button
            className={`btn ${activeTab === 'forecast' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('forecast')}
          >
            Daily Demand Forecast
          </button>
          <button
            className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('history')}
          >
            Audit History & Reconciliation
          </button>
        </div>

        {/* Dashboard Content Shell */}
        {activeTab === 'forecast' ? (
          <div className="card">
            <h2 className="card-title">Daily Cash Replenishment Forecasting</h2>
            <p className="card-desc">
              Configure operational calendar factors, past withdrawal lags, and rolling volatility to generate ML cash demand recommendations.
            </p>
            <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                Stage 11.1 Frontend Shell Active
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '6px' }}>
                Forecast Form Component & Visualizer will be connected in Stages 11.2 – 11.4.
              </p>
            </div>
          </div>
        ) : (
          <div className="card">
            <h2 className="card-title">Historical Prediction Audit Log</h2>
            <p className="card-desc">
              Track previously generated forecasts, analyze cassette allocation accuracy, and reconcile actual evening withdrawals.
            </p>
            <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                Stage 11.1 Frontend Shell Active
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '6px' }}>
                Historical table and reconciliation modal will be connected in Stage 11.5.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
