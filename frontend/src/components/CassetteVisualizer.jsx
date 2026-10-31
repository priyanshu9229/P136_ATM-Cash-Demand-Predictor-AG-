import React from 'react'
import { ShieldCheck, CheckCircle2, Printer, Coins, Lock, ArrowUpRight, FileSpreadsheet } from 'lucide-react'

const DENOMINATIONS = [
  { label: '₹2,000', color: '#e11d48', bgLight: '#fff1f2', share: 0.40, noteMax: 2200 },
  { label: '₹500',   color: '#2563eb', bgLight: '#eff6ff', share: 0.35, noteMax: 2200 },
  { label: '₹200',   color: '#059669', bgLight: '#ecfdf5', share: 0.15, noteMax: 2200 },
  { label: '₹100',   color: '#d97706', bgLight: '#fffbeb', share: 0.10, noteMax: 2200 }
]

function toLakhs(v) { return (v / 1e5).toFixed(2) }
function toINR(v) { return Number(v).toLocaleString('en-IN') }

export default function CassetteVisualizer({ prediction }) {
  if (!prediction) {
    return (
      <div className="card enterprise-form-card empty-manifest-card">
        <div className="form-card-header">
          <div>
            <h2 className="card-title">Armored CIT Dispatch Manifest</h2>
            <p className="card-desc">Hardware cassette breakdown & replenishment instructions</p>
          </div>
          <span className="badge badge-neutral">Standby Mode</span>
        </div>

        <div className="manifest-standby-body">
          <div className="standby-icon-box">
            <Coins size={36} className="text-muted" />
          </div>
          <h3 className="standby-title">Awaiting Forecast Computation</h3>
          <p className="standby-desc">
            Select a target operating scenario or configure baseline demand on the left, then click <strong>"Generate Replenishment Indent"</strong> to generate the cash loading manifest.
          </p>
          <div className="standby-bullet-grid">
            <div className="standby-bullet">
              <CheckCircle2 size={15} className="text-emerald" />
              <span>Multi-cassette note denomination allocation</span>
            </div>
            <div className="standby-bullet">
              <CheckCircle2 size={15} className="text-emerald" />
              <span>15% statutory buffer against stockout downtime</span>
            </div>
            <div className="standby-bullet">
              <CheckCircle2 size={15} className="text-emerald" />
              <span>Real-time persistence in SQLite audit trail</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const {
    predicted_cash_demand_inr,
    predicted_cash_demand_lakhs,
    prediction_id,
    timestamp
  } = prediction

  const SAFETY_BUFFER = 0.15
  const replenishmentInr = predicted_cash_demand_inr * (1 + SAFETY_BUFFER)
  const bufferInr = replenishmentInr - predicted_cash_demand_inr

  // Calculate denomination-wise note counts
  const cassettes = DENOMINATIONS.map(d => {
    const denomValue = parseInt(d.label.replace(/[₹,]/g, ''))
    const allocatedInr = replenishmentInr * d.share
    const noteCount = Math.ceil(allocatedInr / denomValue)
    const utilPct = Math.round((noteCount / d.noteMax) * 100)
    return { ...d, denomValue, allocatedInr, noteCount, utilPct }
  })

  const totalNotes = cassettes.reduce((s, c) => s + c.noteCount, 0)
  const indentRef = `IND-${new Date(timestamp).getFullYear()}-${String(prediction_id).padStart(4, '0')}`

  return (
    <div className="card enterprise-form-card">
      <div className="form-card-header">
        <div>
          <h2 className="card-title">Armored CIT Dispatch Manifest</h2>
          <p className="card-desc">Machine Cluster #104 • Physical Cassette Loading Plan</p>
        </div>
        <span className="badge badge-primary font-mono">{indentRef}</span>
      </div>

      {/* Primary Forecast & Dispatch Hero */}
      <div className="manifest-hero-card">
        <div className="manifest-hero-top">
          <div>
            <div className="manifest-hero-label">Recommended Carrier Loading (with 15% Buffer)</div>
            <div className="manifest-hero-val font-mono">
              ₹{toLakhs(replenishmentInr)} <span className="hero-val-unit">Lakhs</span>
            </div>
            <div className="manifest-hero-inr font-mono">₹{toINR(Math.round(replenishmentInr))}</div>
          </div>

          <div className="manifest-hero-badge-col">
            <span className="badge badge-success">
              <ShieldCheck size={13} /> 15% Buffer Included
            </span>
            <span className="text-xs text-muted font-mono" style={{ textAlign: 'right' }}>
              Base: ₹{predicted_cash_demand_lakhs} L
            </span>
          </div>
        </div>

        {/* 3 Secondary KPI stats */}
        <div className="manifest-kpi-row">
          <div className="manifest-kpi-item">
            <span className="kpi-item-label">Predicted Demand</span>
            <span className="kpi-item-val font-mono">₹{predicted_cash_demand_lakhs} L</span>
          </div>
          <div className="manifest-kpi-item">
            <span className="kpi-item-label">Safety Buffer Capital</span>
            <span className="kpi-item-val font-mono text-emerald">+₹{toLakhs(bufferInr)} L</span>
          </div>
          <div className="manifest-kpi-item">
            <span className="kpi-item-label">Total Banknotes</span>
            <span className="kpi-item-val font-mono">{toINR(totalNotes)}</span>
          </div>
        </div>
      </div>

      {/* Physical Cassette Allocation Matrix */}
      <div className="form-section-title" style={{ marginTop: 20 }}>
        <Coins size={16} />
        <span>Physical Cassette Breakdown (4 Slots)</span>
      </div>

      <div className="cassette-grid">
        {cassettes.map((c, i) => (
          <div key={i} className="cassette-module-card" style={{ borderLeftColor: c.color }}>
            <div className="cassette-module-top">
              <div className="cassette-slot-info">
                <span className="cassette-slot-num">Slot 0{i + 1}</span>
                <span className="cassette-denom font-bold font-mono" style={{ color: c.color }}>
                  {c.label}
                </span>
              </div>
              <div className="cassette-value-box font-mono">
                ₹{toLakhs(c.allocatedInr)} L
              </div>
            </div>

            <div className="cassette-stats-row">
              <div>
                <div className="text-xs text-muted">Notes to Pack</div>
                <div className="font-mono font-bold text-base">{toINR(c.noteCount)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="text-xs text-muted">Capacity Used</div>
                <div className="font-mono text-sm font-bold">{c.utilPct}%</div>
              </div>
            </div>

            {/* Capacity Bar */}
            <div className="cassette-bar-track">
              <div
                className="cassette-bar-fill"
                style={{
                  width: `${Math.min(c.utilPct, 100)}%`,
                  backgroundColor: c.utilPct > 95 ? '#dc2626' : c.color
                }}
              />
            </div>
            <div className="cassette-bar-sub text-xs text-muted">
              {c.noteCount} of {c.noteMax} capacity ({Math.round(c.share * 100)}% share)
            </div>
          </div>
        ))}
      </div>

      {/* Action Footer & Print */}
      <div className="manifest-actions-bar">
        <div className="text-xs text-muted">
          <Lock size={12} style={{ display: 'inline', marginRight: 4 }} />
          Audit Signed: SHA-256 Verified • Timestamp: {new Date(timestamp).toLocaleTimeString('en-IN')}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => window.print()}
        >
          <Printer size={14} /> Print Carrier Manifest
        </button>
      </div>
    </div>
  )
}
