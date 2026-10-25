import React from 'react'

export default function CassetteVisualizer({ prediction }) {
  if (!prediction) {
    return (
      <div className="card">
        <h2 className="card-title">Forecast Output & Cassette Plan</h2>
        <p className="card-desc">
          Machine learning prediction results and physical replenishment recommendations.
        </p>
        <div style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)' }}>
          <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
            Awaiting Input Parameters
          </p>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '8px' }}>
            Select a preset scenario on the left or customize values, then click "Generate Cash Demand Forecast".
          </p>
        </div>
      </div>
    )
  }

  const {
    predicted_cash_demand_inr,
    predicted_cash_demand_lakhs,
    recommended_cassettes,
    cassette_capacity_inr,
    prediction_id,
    timestamp
  } = prediction

  // Calculations for treasury operational planning
  const capacityPerCassette = cassette_capacity_inr || 1250000.0
  const totalLoadedInr = recommended_cassettes * capacityPerCassette
  const totalLoadedLakhs = (totalLoadedInr / 1e5).toFixed(2)
  const safetyBufferInr = totalLoadedInr - predicted_cash_demand_inr
  const safetyBufferLakhs = (safetyBufferInr / 1e5).toFixed(2)
  const utilizationPct = Math.min(100, Math.round((predicted_cash_demand_inr / totalLoadedInr) * 100))

  // Determine operational risk tier
  const isHighUtilization = utilizationPct > 95

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h2 className="card-title">Cash Replenishment Recommendation</h2>
        {prediction_id && (
          <span className="badge badge-info mono-cell">
            Audit ID #{prediction_id}
          </span>
        )}
      </div>
      <p className="card-desc">
        Random Forest ML model forecast and automated physical cassette allocation.
      </p>

      {/* Main KPI Card */}
      <div className="metric-highlight">
        <div className="metric-highlight-label">Forecasted Cash Demand</div>
        <div className="metric-highlight-value">
          ₹{predicted_cash_demand_lakhs} Lakhs
        </div>
        <div className="metric-highlight-sub">
          Exact Projected Demand: ₹{predicted_cash_demand_inr.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Operational Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Cassettes To Load
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)', marginTop: '2px' }}>
            {recommended_cassettes} units
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>
            @ ₹12.50L / cassette
          </div>
        </div>

        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Total Vault Load
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-main)', marginTop: '2px' }}>
            ₹{totalLoadedLakhs} L
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>
            Physical cash dispatched
          </div>
        </div>

        <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Safety Headroom
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--success)', marginTop: '2px' }}>
            +₹{safetyBufferLakhs} L
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>
            Prevents stockouts
          </div>
        </div>
      </div>

      {/* Capacity Utilization Progress Bar */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)' }}>
            Cassette Capacity Utilization: {utilizationPct}%
          </span>
          <span className={`badge ${isHighUtilization ? 'badge-warning' : 'badge-success'}`}>
            {isHighUtilization ? 'Tight Headroom' : 'Low Stockout Risk'}
          </span>
        </div>
        <div style={{ width: '100%', height: '8px', background: 'var(--border)', borderRadius: '9999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${utilizationPct}%`,
              height: '100%',
              background: isHighUtilization ? 'var(--warning)' : 'var(--success)',
              borderRadius: '9999px',
              transition: 'width 0.4s ease'
            }}
          />
        </div>
      </div>

      {/* Physical Cassette Grid Visualizer */}
      <div style={{ marginBottom: '20px' }}>
        <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>
          Physical Vault Cassette Configuration ({recommended_cassettes} Loaded / Active):
        </label>
        <div className="cassette-grid">
          {Array.from({ length: recommended_cassettes }).map((_, idx) => (
            <div key={idx} className="cassette-box active" title={`Cassette Slot #${idx + 1}: ₹12,50,000 capacity`}>
              <div className="cassette-box-icon">💵</div>
              <div className="cassette-box-num">Slot #{idx + 1}</div>
              <div style={{ fontSize: '0.65rem', opacity: 0.8 }}>₹12.5L</div>
            </div>
          ))}
        </div>
      </div>

      {/* Cash-In-Transit Dispatch Note */}
      <div style={{
        padding: '12px 16px',
        background: 'var(--bg-subtle)',
        borderLeft: '4px solid var(--primary)',
        borderRadius: 'var(--radius-sm)',
        fontSize: '0.82rem',
        color: 'var(--text-muted)'
      }}>
        <strong style={{ color: 'var(--text-main)' }}>CIT Logistics Instruction:</strong> Dispatch {recommended_cassettes} standard ₹12.50L currency cassettes totaling ₹{totalLoadedLakhs} Lakhs to the armored carrier. Predicted timestamp: {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
      </div>
    </div>
  )
}
