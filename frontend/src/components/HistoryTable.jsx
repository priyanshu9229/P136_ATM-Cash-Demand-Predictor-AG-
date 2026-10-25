import React, { useState, useEffect } from 'react'

const API_BASE_URL = 'http://localhost:8000'

export default function HistoryTable({ token, userRole }) {
  const [history, setHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // Reconciliation modal state
  const [reconcileModalRecord, setReconcileModalRecord] = useState(null)
  const [actualInput, setActualInput] = useState('')
  const [isReconciling, setIsReconciling] = useState(false)
  const [reconcileError, setReconcileError] = useState(null)

  // Fetch forecast records from GET /history
  const fetchHistory = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {}
      const res = await fetch(`${API_BASE_URL}/history?limit=50&skip=0`, { headers })
      if (!res.ok) {
        throw new Error(`Failed to load history (HTTP ${res.status})`)
      }
      const data = await res.json()
      setHistory(data)
    } catch (err) {
      setError(err.message || 'Unable to connect to database history service.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  // Open reconciliation modal for a specific record
  const handleOpenReconcile = (record) => {
    setReconcileModalRecord(record)
    // Pre-fill with predicted demand as convenient starting point
    setActualInput(record.predicted_demand_inr.toString())
    setReconcileError(null)
  }

  // Submit actual evening withdrawals to POST /history/{id}/reconcile
  const handleReconcileSubmit = async (e) => {
    e.preventDefault()
    if (!reconcileModalRecord) return

    const actualAmount = parseFloat(actualInput)
    if (isNaN(actualAmount) || actualAmount < 0) {
      setReconcileError('Please enter a valid non-negative actual cash amount.')
      return
    }

    setIsReconciling(true)
    setReconcileError(null)

    try {
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`

      const res = await fetch(`${API_BASE_URL}/history/${reconcileModalRecord.id}/reconcile`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ actual_demand_inr: actualAmount })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Reconciliation failed (HTTP ${res.status})`)
      }

      const reconciledData = await res.json()

      // Update local record in history table immediately
      setHistory((prev) =>
        prev.map((item) =>
          item.id === reconciledData.id
            ? {
                ...item,
                actual_demand_inr: reconciledData.actual_demand_inr,
                error_inr: reconciledData.error_inr
              }
            : item
        )
      )

      setReconcileModalRecord(null)
    } catch (err) {
      setReconcileError(err.message || 'Error saving reconciliation.')
    } finally {
      setIsReconciling(false)
    }
  }

  // Aggregate audit summary statistics
  const reconciledRecords = history.filter((r) => r.actual_demand_inr !== null)
  const totalForecastedInr = history.reduce((acc, r) => acc + (r.predicted_demand_inr || 0), 0)
  const avgApe =
    reconciledRecords.length > 0
      ? (
          reconciledRecords.reduce((acc, r) => {
            const ape = (Math.abs(r.error_inr || 0) / r.actual_demand_inr) * 100
            return acc + ape
          }, 0) / reconciledRecords.length
        ).toFixed(2)
      : null

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <div>
          <h2 className="card-title">Prediction Audit Log & Reconciliation</h2>
          <p className="card-desc">
            Historical forecasts saved in the relational database, tracking cassette allocation accuracy and real-world drift.
          </p>
        </div>
        <button
          className="btn btn-outline"
          onClick={fetchHistory}
          disabled={isLoading}
          style={{ fontSize: '0.8rem', padding: '6px 12px' }}
        >
          {isLoading ? 'Refreshing...' : '🔄 Refresh Log'}
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Predictions</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{history.length}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>Logged in database</div>
        </div>

        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Reconciled Days</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
            {reconciledRecords.length} / {history.length}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>With verified actuals</div>
        </div>

        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Average Live APE</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: avgApe && avgApe < 10 ? 'var(--success)' : 'var(--warning)' }}>
            {avgApe ? `${avgApe}%` : 'N/A'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>Absolute % error</div>
        </div>

        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Volume</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            ₹{(totalForecastedInr / 1e7).toFixed(2)} Cr
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>Cumulative predicted</div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Audit Log Table */}
      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading historical database records...
        </div>
      ) : history.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
          No historical predictions recorded yet. Run a forecast in the "Daily Demand Forecast" tab to populate this log.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Request Time</th>
                <th>Target Date</th>
                <th>Predicted</th>
                <th>Cassettes</th>
                <th>Actual Withdrawn</th>
                <th>Error / Drift</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {history.map((record) => {
                const isReconciled = record.actual_demand_inr !== null
                const residualInr = record.error_inr
                const ape = isReconciled && record.actual_demand_inr > 0
                  ? ((Math.abs(residualInr) / record.actual_demand_inr) * 100).toFixed(2)
                  : null

                return (
                  <tr key={record.id}>
                    <td>
                      <span className="badge badge-info mono-cell">#{record.id}</span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(record.request_timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="mono-cell" style={{ fontWeight: 600 }}>
                      {record.forecast_date}
                    </td>
                    <td className="mono-cell" style={{ fontWeight: 600 }}>
                      ₹{record.predicted_demand_lakhs} L
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                        {record.recommended_cassettes}
                      </span>{' '}
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>units</span>
                    </td>
                    <td>
                      {isReconciled ? (
                        <span className="mono-cell" style={{ fontWeight: 600 }}>
                          ₹{(record.actual_demand_inr / 1e5).toFixed(2)} L
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                          Pending EOD
                        </span>
                      )}
                    </td>
                    <td>
                      {isReconciled ? (
                        <div>
                          <span
                            className="mono-cell"
                            style={{
                              fontWeight: 600,
                              color: residualInr >= 0 ? 'var(--danger)' : 'var(--success)'
                            }}
                          >
                            {residualInr >= 0 ? '+' : ''}
                            {(residualInr / 1e5).toFixed(2)} L
                          </span>{' '}
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            ({ape}% APE)
                          </span>
                        </div>
                      ) : (
                        <span className="badge badge-warning">Unreconciled</span>
                      )}
                    </td>
                    <td>
                      {userRole === 'auditor' ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                          Read Only
                        </span>
                      ) : (
                        <button
                          className="btn btn-outline"
                          style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                          onClick={() => handleOpenReconcile(record)}
                        >
                          {isReconciled ? 'Edit Actuals' : 'Reconcile'}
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

      {/* Reconciliation Dialog Modal */}
      {reconcileModalRecord && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            maxWidth: '480px',
            width: '100%',
            padding: '24px',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px' }}>
              Reconcile End-of-Day Actuals
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Record actual evening cash withdrawals for Audit Record #{reconcileModalRecord.id} (Date: {reconcileModalRecord.forecast_date}).
            </p>

            <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
              <div><strong>Morning Prediction:</strong> ₹{reconcileModalRecord.predicted_demand_lakhs} Lakhs (₹{reconcileModalRecord.predicted_demand_inr.toLocaleString('en-IN')})</div>
              <div style={{ marginTop: '4px' }}><strong>Cassettes Dispatched:</strong> {reconcileModalRecord.recommended_cassettes} units (₹{((reconcileModalRecord.recommended_cassettes * 1250000.0) / 1e5).toFixed(2)} Lakhs)</div>
            </div>

            {reconcileError && (
              <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '10px', borderRadius: 'var(--radius-sm)', marginBottom: '14px', fontSize: '0.85rem' }}>
                {reconcileError}
              </div>
            )}

            <form onSubmit={handleReconcileSubmit}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label className="form-label">Actual Total Cash Dispensed (₹ INR):</label>
                <input
                  type="number"
                  className="form-input mono"
                  step="100"
                  min="0"
                  value={actualInput}
                  onChange={(e) => setActualInput(e.target.value)}
                  required
                  placeholder="e.g. 15714000"
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-light)', marginTop: '4px' }}>
                  Equivalent to: ₹{(parseFloat(actualInput || 0) / 1e5).toFixed(2)} Lakhs
                </span>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReconcileModalRecord(null)}
                  disabled={isReconciling}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isReconciling}
                >
                  {isReconciling ? 'Saving...' : '💾 Save & Reconcile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
