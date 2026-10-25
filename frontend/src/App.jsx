import React, { useState, useEffect } from 'react'
import PredictionForm from './components/PredictionForm.jsx'

const API_BASE_URL = 'http://localhost:8000'

export default function App() {
  const [apiHealth, setApiHealth] = useState({
    status: 'checking',
    model_loaded: false,
    database_connected: false,
    timestamp: null
  })
  const [activeTab, setActiveTab] = useState('forecast') // 'forecast' | 'history'
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [predictionResult, setPredictionResult] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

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

  // Handle forecast prediction submission to FastAPI POST /predict
  const handleForecastSubmit = async (formData) => {
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.detail || `Prediction failed with status ${response.status}`)
      }

      const result = await response.json()
      setPredictionResult(result)
    } catch (err) {
      setErrorMessage(err.message || 'Unable to connect to forecasting service.')
    } finally {
      setIsSubmitting(false)
    }
  }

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

        {/* Global Error Banner */}
        {errorMessage && (
          <div style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            border: '1px solid var(--danger-border)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '20px',
            fontSize: '0.9rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span><strong>Error:</strong> {errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Tab 1: Daily Demand Forecast */}
        {activeTab === 'forecast' ? (
          <div className="dashboard-grid">
            {/* Left Column: Input Form */}
            <PredictionForm
              onSubmit={handleForecastSubmit}
              isSubmitting={isSubmitting}
            />

            {/* Right Column: Placeholder / Interim Summary */}
            <div className="card">
              <h2 className="card-title">Forecast Output & Cassette Plan</h2>
              <p className="card-desc">
                Machine learning prediction results and physical replenishment recommendations.
              </p>

              {predictionResult ? (
                <div>
                  <div className="metric-highlight">
                    <div className="metric-highlight-label">Recommended Cash Load</div>
                    <div className="metric-highlight-value">
                      ₹{predictionResult.predicted_cash_demand_lakhs} L
                    </div>
                    <div className="metric-highlight-sub">
                      Exact Forecast: ₹{predictionResult.predicted_cash_demand_inr.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ padding: '14px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Cassettes Needed</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
                        {predictionResult.recommended_cassettes} units
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>@ ₹12.50L / cassette</div>
                    </div>

                    <div style={{ padding: '14px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Audit ID</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                        #{predictionResult.prediction_id || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Saved in forecast_records</div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'var(--bg-subtle)', padding: '10px 14px', borderRadius: 'var(--radius-sm)' }}>
                    Generated at: {new Date(predictionResult.timestamp).toLocaleString()}
                  </div>
                </div>
              ) : (
                <div style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                    Awaiting Input Parameters
                  </p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '8px' }}>
                    Select a preset scenario on the left or customize values, then click "Generate Cash Demand Forecast".
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab 2: Historical Predictions Audit */
          <div className="card">
            <h2 className="card-title">Historical Prediction Audit Log</h2>
            <p className="card-desc">
              Track previously generated forecasts, analyze cassette allocation accuracy, and reconcile actual evening withdrawals.
            </p>
            <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                Audit History Component Scheduled
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '6px' }}>
                Historical table and post-day reconciliation modal will be connected in Stage 11.5.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
