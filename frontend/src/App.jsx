import React, { useState, useEffect } from 'react'
import PredictionForm from './components/PredictionForm.jsx'
import CassetteVisualizer from './components/CassetteVisualizer.jsx'
import HistoryTable from './components/HistoryTable.jsx'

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

            {/* Right Column: Cassette & Headroom Visualizer */}
            <CassetteVisualizer prediction={predictionResult} />
          </div>
        ) : (
          /* Tab 2: Historical Predictions Audit & Post-Day Reconciliation */
          <HistoryTable />
        )}
      </main>
    </div>
  )
}
