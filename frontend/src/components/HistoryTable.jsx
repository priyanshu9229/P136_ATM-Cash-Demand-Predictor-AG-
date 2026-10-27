import React, { useState, useEffect } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function toLakhs(v) { return (v / 1e5).toFixed(2) }

export default function HistoryTable({ token, userRole }) {
  const [history, setHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const [reconcileRecord, setReconcileRecord] = useState(null)
  const [actualInput, setActualInput] = useState('')
  const [isReconciling, setIsReconciling] = useState(false)
  const [reconcileError, setReconcileError] = useState(null)

  const fetchHistory = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {}
      const res = await fetch(`${API_BASE_URL}/history?limit=50&skip=0`, { headers })
      if (!res.ok) throw new Error(`Failed to load audit log (HTTP ${res.status})`)
      setHistory(await res.json())
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchHistory() }, [])

  const openReconcile = (record) => {
    setReconcileRecord(record)
    setActualInput(record.predicted_demand_inr.toString())
    setReconcileError(null)
  }

  const submitReconcile = async (e) => {
    e.preventDefault()
    if (!reconcileRecord) return
    const amount = parseFloat(actualInput)
    if (isNaN(amount) || amount < 0) {
      setReconcileError('Enter a valid amount')
      return
    }
    setIsReconciling(true)
    setReconcileError(null)
    try {
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      const res = await fetch(`${API_BASE_URL}/history/${reconcileRecord.id}/reconcile`, {
        method: 'POST', headers, body: JSON.stringify({ actual_demand_inr: amount })
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Reconciliation failed (HTTP ${res.status})`)
      }
      const data = await res.json()
      setHistory(prev => prev.map(r => r.id === data.id
        ? { ...r, actual_demand_inr: data.actual_demand_inr, error_inr: data.error_inr }
        : r
      ))
      setReconcileRecord(null)
    } catch (err) {
      setReconcileError(err.message)
    } finally {
      setIsReconciling(false)
    }
  }

  const reconciled = history.filter(r => r.actual_demand_inr !== null)
  const totalForecasted = history.reduce((s, r) => s + (r.predicted_demand_inr || 0), 0)
  const avgApe = reconciled.length > 0
    ? (reconciled.reduce((s, r) => s + (Math.abs(r.error_inr || 0) / r.actual_demand_inr) * 100, 0) / reconciled.length).toFixed(2)
    : null

  const isAuditor = userRole === 'auditor'

  return (
    <div className="card">
      <div className="slip-header">
        <div>
          <h2 className="card-title">Forecast Audit Log</h2>
          <p className="card-desc" style={{ marginBottom: 0 }}>
            Every prediction is logged for compliance tracking and model drift analysis.
          </p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={fetchHistory} disabled={isLoading}>
          {isLoading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* KPI summary */}
      <div className="kpi-row four-col">
        <div className="kpi-box">
          <div className="kpi-label">Predictions Logged</div>
          <div className="kpi-value">{history.length}</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">Reconciled</div>
          <div className="kpi-value">{reconciled.length} / {history.length}</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">Live MAPE</div>
          <div className={`kpi-value ${avgApe && avgApe < 10 ? 'success' : 'warning'}`}>
            {avgApe ? `${avgApe}%` : '—'}
          </div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">Total Volume</div>
          <div className="kpi-value">₹{(totalForecasted / 1e7).toFixed(2)} Cr</div>
        </div>
      </div>

      {error && <div className="notice notice-danger"><strong>Error:</strong> {error}</div>}

      {isLoading ? (
        <div className="empty-state"><p>Loading audit records...</p></div>
      ) : history.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p>No predictions recorded yet</p>
          <p className="empty-hint">Run a forecast to start building the audit log</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Timestamp</th>
                <th>Forecast Date</th>
                <th>Predicted</th>
                <th>Cassettes</th>
                <th>Actual</th>
                <th>Error / APE</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {history.map(record => {
                const done = record.actual_demand_inr !== null
                const residual = record.error_inr
                const ape = done && record.actual_demand_inr > 0
                  ? ((Math.abs(residual) / record.actual_demand_inr) * 100).toFixed(1) : null

                return (
                  <tr key={record.id}>
                    <td><span className="badge badge-info mono-cell">#{record.id}</span></td>
                    <td className="text-muted text-sm">
                      {new Date(record.request_timestamp).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="mono-cell bold">{record.forecast_date}</td>
                    <td className="mono-cell bold">₹{record.predicted_demand_lakhs} L</td>
                    <td className="mono-cell">{record.recommended_cassettes}</td>
                    <td>
                      {done
                        ? <span className="mono-cell bold">₹{toLakhs(record.actual_demand_inr)} L</span>
                        : <span className="text-muted text-sm italic">Pending EOD</span>}
                    </td>
                    <td>
                      {done ? (
                        <span>
                          <span className={`mono-cell bold ${residual >= 0 ? 'text-danger' : 'text-success'}`}>
                            {residual >= 0 ? '+' : ''}{toLakhs(residual)} L
                          </span>
                          {' '}
                          <span className="text-muted text-sm">({ape}%)</span>
                        </span>
                      ) : (
                        <span className="badge badge-warning">Pending</span>
                      )}
                    </td>
                    <td>
                      {isAuditor ? (
                        <span className="text-muted text-sm italic">View only</span>
                      ) : (
                        <button className="btn btn-outline btn-sm"
                          onClick={() => openReconcile(record)}>
                          {done ? 'Update' : 'Reconcile'}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Reconciliation modal */}
      {reconcileRecord && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3 className="modal-title">Record End-of-Day Actuals</h3>
            <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
              Audit #{reconcileRecord.id} — Forecast date: {reconcileRecord.forecast_date}
            </p>

            <div className="reconcile-summary">
              <div><strong>Morning prediction:</strong> ₹{reconcileRecord.predicted_demand_lakhs} Lakhs</div>
              <div><strong>Cassettes dispatched:</strong> {reconcileRecord.recommended_cassettes} units</div>
            </div>

            {reconcileError && <div className="notice notice-danger">{reconcileError}</div>}

            <form onSubmit={submitReconcile}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Actual cash dispensed today (₹)</label>
                <input type="number" className="form-input mono" step="100" min="0"
                  value={actualInput} onChange={e => setActualInput(e.target.value)}
                  required placeholder="e.g. 15714000" />
                <span className="text-muted text-sm">= ₹{toLakhs(parseFloat(actualInput || 0))} Lakhs</span>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setReconcileRecord(null)}
                  disabled={isReconciling}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isReconciling}>
                  {isReconciling ? 'Saving...' : 'Save & Reconcile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
