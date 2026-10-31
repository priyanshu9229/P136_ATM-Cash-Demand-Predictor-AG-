import React, { useState } from 'react'
import { Building2, TrendingUp, Sparkles, AlertCircle, ArrowUpRight, ArrowDownRight, RotateCcw } from 'lucide-react'

const SCENARIOS = {
  standard_weekday: {
    id: 'standard_weekday',
    name: 'Normal Weekday',
    desc: 'Moderate mid-week business velocity, standard branch footfall',
    baseDemandLakhs: 147.50,
    values: {
      day: 14, month: 6, day_of_week: 2, is_weekend: 0,
      is_month_start: 0, is_month_end: 0, is_salary_day: 0,
      lag_1: 14750000, lag_2: 14200000, lag_3: 13900000,
      lag_7: 15100000, lag_14: 14800000,
      rolling_mean_7: 14600000, rolling_std_7: 1850000,
      rolling_mean_14: 14450000, rolling_cv_7: 0.127
    }
  },
  salary_surge: {
    id: 'salary_surge',
    name: 'Corporate Payday Surge',
    desc: 'Days 1-5 monthly payroll credits, heavy withdrawal demand',
    baseDemandLakhs: 185.00,
    values: {
      day: 1, month: 7, day_of_week: 4, is_weekend: 0,
      is_month_start: 1, is_month_end: 0, is_salary_day: 1,
      lag_1: 18500000, lag_2: 17200000, lag_3: 16800000,
      lag_7: 21400000, lag_14: 19500000,
      rolling_mean_7: 18200000, rolling_std_7: 3100000,
      rolling_mean_14: 17400000, rolling_cv_7: 0.170
    }
  },
  weekend_rush: {
    id: 'weekend_rush',
    name: 'Weekend Shopping Surge',
    desc: 'Saturday / Sunday retail, dining, and commercial hub traffic',
    baseDemandLakhs: 164.69,
    values: {
      day: 10, month: 6, day_of_week: 5, is_weekend: 1,
      is_month_start: 0, is_month_end: 0, is_salary_day: 0,
      lag_1: 16469090.08, lag_2: 14777150, lag_3: 14521200,
      lag_7: 19412000, lag_14: 15890000,
      rolling_mean_7: 16420100, rolling_std_7: 2250400,
      rolling_mean_14: 16010000, rolling_cv_7: 0.137
    }
  }
}

// Deterministic historical cash simulation based on calendar date
function calculateDynamicPastFeatures(day, month, dayOfWeek) {
  // 1. Payday multiplier (sharp surge on days 1-5, month-end preparation, mid-month baseline)
  let paydayFactor = 1.0
  if (day <= 3) paydayFactor = 1.28
  else if (day <= 5) paydayFactor = 1.18
  else if (day >= 28) paydayFactor = 1.07
  else if (day >= 12 && day <= 18) paydayFactor = 0.94

  // 2. Day-of-week factor: 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun
  const dowFactors = [0.93, 0.96, 0.98, 1.02, 1.12, 1.18, 1.08]
  const dowFactor = dowFactors[dayOfWeek] || 1.0

  // 3. Month seasonality (Festival/Summer cycles)
  const monthFactors = [1.02, 0.98, 1.05, 0.97, 1.01, 1.04, 1.02, 1.01, 1.04, 1.12, 1.15, 1.09]
  const monthFactor = monthFactors[(month - 1) % 12] || 1.0

  const baseInr = 14500000 // 145 Lakhs baseline

  // Yesterday's previous day-of-week
  const prevDow = (dayOfWeek + 6) % 7
  const prevDowFactor = dowFactors[prevDow] || 1.0
  const yesterdayInr = Math.round(baseInr * paydayFactor * prevDowFactor * monthFactor + ((day * 739) % 250000))

  // 7-day average demand
  const mean7Inr = Math.round(baseInr * paydayFactor * monthFactor * 1.02 + ((month * 1111) % 150000))

  // 7-day volatility (higher during salary days)
  const volatilityInr = Math.round(mean7Inr * (day <= 5 ? 0.168 : 0.118) + ((day * 313) % 80000))

  // Same day previous week (lag 7)
  const lag7Inr = Math.round(baseInr * dowFactor * (day > 7 ? paydayFactor : 1.0) * monthFactor + ((day * 491) % 300000))

  const lag2Inr = Math.round(yesterdayInr * 0.97)
  const lag3Inr = Math.round(yesterdayInr * 0.95)
  const lag14Inr = Math.round(lag7Inr * 0.98)
  const mean14Inr = Math.round(mean7Inr * 0.99)
  const cv7 = parseFloat((volatilityInr / mean7Inr).toFixed(3))

  return {
    lag_1: yesterdayInr,
    lag_2: lag2Inr,
    lag_3: lag3Inr,
    lag_7: lag7Inr,
    lag_14: lag14Inr,
    rolling_mean_7: mean7Inr,
    rolling_std_7: volatilityInr,
    rolling_mean_14: mean14Inr,
    rolling_cv_7: cv7
  }
}

function toLakhs(val) {
  return (val / 1e5).toFixed(2)
}

export default function PredictionForm({ onSubmit, isSubmitting, userRole }) {
  const [activeScenario, setActiveScenario] = useState('salary_surge')
  const [selectedCluster, setSelectedCluster] = useState('IND-DEL-104')
  
  // Default target date: 2026-11-01 (Payday, Sunday)
  const [dateInput, setDateInput] = useState('2026-11-01')

  // Initialize form data dynamically from default date
  const [formData, setFormData] = useState(() => {
    const d = new Date('2026-11-01')
    const day = d.getDate()
    const month = d.getMonth() + 1
    const dayOfWeek = (d.getDay() + 6) % 7
    const past = calculateDynamicPastFeatures(day, month, dayOfWeek)
    return {
      day,
      month,
      day_of_week: dayOfWeek,
      is_weekend: dayOfWeek >= 5 ? 1 : 0,
      is_salary_day: day <= 5 ? 1 : 0,
      is_month_start: day <= 5 ? 1 : 0,
      is_month_end: day >= 28 ? 1 : 0,
      ...past
    }
  })

  // Dynamic date change: automatically recalculates yesterday's cash, 7-day avg, volatility & lag-7
  const handleDateChange = (e) => {
    const val = e.target.value
    setDateInput(val)
    if (!val) return

    const d = new Date(val)
    const day = d.getDate()
    const month = d.getMonth() + 1
    const dayOfWeek = (d.getDay() + 6) % 7 // Convert Sun=0..Sat=6 to Mon=0..Sun=6
    const isWeekend = dayOfWeek >= 5 ? 1 : 0
    const isSalary = day <= 5 ? 1 : 0
    const isMonthStart = day <= 5 ? 1 : 0
    const isMonthEnd = day >= 28 ? 1 : 0

    // Automatically recalculate realistic past operating features for this exact calendar date!
    const dynamicPast = calculateDynamicPastFeatures(day, month, dayOfWeek)

    const updated = {
      ...formData,
      day,
      month,
      day_of_week: dayOfWeek,
      is_weekend: isWeekend,
      is_salary_day: isSalary,
      is_month_start: isMonthStart,
      is_month_end: isMonthEnd,
      ...dynamicPast
    }

    setFormData(updated)

    // Synchronize active scenario pill based on the date picked
    if (isSalary) {
      setActiveScenario('salary_surge')
    } else if (isWeekend) {
      setActiveScenario('weekend_rush')
    } else {
      setActiveScenario('standard_weekday')
    }
  }

  // When scenario is clicked, set date and dynamic features
  const applyScenario = (key) => {
    setActiveScenario(key)
    let targetDateStr = '2026-11-01'
    if (key === 'salary_surge') targetDateStr = '2026-11-01' // 1st of month
    else if (key === 'weekend_rush') targetDateStr = '2026-11-07' // Saturday
    else targetDateStr = '2026-11-11' // Wednesday

    setDateInput(targetDateStr)
    const d = new Date(targetDateStr)
    const day = d.getDate()
    const month = d.getMonth() + 1
    const dayOfWeek = (d.getDay() + 6) % 7
    const dynamicPast = calculateDynamicPastFeatures(day, month, dayOfWeek)

    setFormData({
      day,
      month,
      day_of_week: dayOfWeek,
      is_weekend: dayOfWeek >= 5 ? 1 : 0,
      is_salary_day: day <= 5 ? 1 : 0,
      is_month_start: day <= 5 ? 1 : 0,
      is_month_end: day >= 28 ? 1 : 0,
      ...dynamicPast
    })
  }

  const adjustYesterdayCash = (deltaLakhs) => {
    const currentInr = formData.lag_1
    const newInr = Math.max(1000000, currentInr + deltaLakhs * 100000)
    const ratio = newInr / currentInr

    const updated = {
      ...formData,
      lag_1: newInr,
      lag_2: Math.round(formData.lag_2 * ratio),
      lag_3: Math.round(formData.lag_3 * ratio),
      rolling_mean_7: Math.round(formData.rolling_mean_7 * ratio),
      rolling_std_7: Math.round(formData.rolling_std_7 * Math.sqrt(ratio))
    }
    setFormData(updated)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSubmit) onSubmit(formData)
  }

  const isAuditor = userRole === 'auditor'

  return (
    <div className="card enterprise-form-card">
      <div className="form-card-header">
        <div>
          <h2 className="card-title">Replenishment Indent Configuration</h2>
          <p className="card-desc">Configure cash parameters for tomorrow's armored carrier dispatch</p>
        </div>
        <span className="badge badge-neutral font-mono">{selectedCluster}</span>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Section 1: Location & Target Date */}
        <div className="form-section">
          <div className="form-section-title">
            <Building2 size={16} />
            <span>Target Location & Date</span>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">ATM Cluster / Hub</label>
              <select
                className="form-select"
                value={selectedCluster}
                onChange={(e) => setSelectedCluster(e.target.value)}
              >
                <option value="IND-DEL-104">Cluster IND-DEL-104 (Connaught Place Hub)</option>
                <option value="IND-GUR-208">Cluster IND-GUR-208 (Cyber City Hub)</option>
                <option value="IND-NOI-315">Cluster IND-NOI-315 (Sector 18 Hub)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Replenishment Date</label>
              <input
                type="date"
                className="form-input font-mono"
                value={dateInput}
                onChange={handleDateChange}
                required
              />
            </div>
          </div>

          {/* Dynamic contextual calendar tags */}
          <div className="calendar-status-strip">
            {formData.is_salary_day === 1 ? (
              <span className="tag tag-emerald">
                <span className="tag-dot" /> Payday Cycle Surge Active (Days 1–5)
              </span>
            ) : formData.is_weekend === 1 ? (
              <span className="tag tag-blue">
                <span className="tag-dot" /> Weekend Footfall Spike Expected
              </span>
            ) : (
              <span className="tag tag-slate">
                <span className="tag-dot" /> Standard Midweek Operating Velocity
              </span>
            )}
            <span className="text-xs text-muted font-mono">
              Month: {formData.month} | Day: {formData.day} | Dow: {formData.day_of_week}
            </span>
          </div>
        </div>

        {/* Section 2: Operating Demand Velocity Presets */}
        <div className="form-section">
          <div className="form-section-title">
            <TrendingUp size={16} />
            <span>Demand Velocity Preset</span>
          </div>

          <div className="scenario-selector-grid">
            {Object.entries(SCENARIOS).map(([key, s]) => {
              const active = activeScenario === key
              return (
                <div
                  key={key}
                  className={`scenario-tile ${active ? 'active' : ''}`}
                  onClick={() => applyScenario(key)}
                >
                  <div className="scenario-tile-top">
                    <span className="scenario-tile-name">{s.name}</span>
                    <span className="scenario-tile-val font-mono">₹{s.baseDemandLakhs} L</span>
                  </div>
                  <p className="scenario-tile-desc">{s.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Section 3: Recent Operating Velocity (Yesterday's Demand) */}
        <div className="form-section">
          <div className="form-section-title">
            <Sparkles size={16} />
            <span>Recent Operating Velocity (Yesterday's Demand)</span>
          </div>

          <div className="cash-velocity-box">
            <div className="velocity-input-row">
              <div>
                <div className="velocity-label">Yesterday's Dispensed Amount</div>
                <div className="velocity-main-val font-mono">
                  ₹{toLakhs(formData.lag_1)} <span className="text-sm font-sans font-normal text-muted">Lakhs</span>
                </div>
                <div className="text-xs text-muted font-mono">₹{formData.lag_1.toLocaleString('en-IN')}</div>
              </div>

              <div className="velocity-adjust-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => adjustYesterdayCash(-10)}
                  title="Decrease baseline by 10 Lakhs"
                >
                  <ArrowDownRight size={13} /> -10L
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => adjustYesterdayCash(10)}
                  title="Increase baseline by 10 Lakhs"
                >
                  <ArrowUpRight size={13} /> +10L
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => applyScenario(activeScenario)}
                  title="Reset to scenario default"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              </div>
            </div>

            {/* Derived indicators */}
            <div className="derived-metrics-grid">
              <div className="derived-item">
                <span className="derived-label">7-Day Moving Avg</span>
                <span className="derived-val font-mono">₹{toLakhs(formData.rolling_mean_7)} L</span>
              </div>
              <div className="derived-item">
                <span className="derived-label">7-Day Volatility</span>
                <span className="derived-val font-mono">₹{toLakhs(formData.rolling_std_7)} L</span>
              </div>
              <div className="derived-item">
                <span className="derived-label">Variability (CV)</span>
                <span className="derived-val font-mono">{(formData.rolling_cv_7 * 100).toFixed(1)}%</span>
              </div>
              <div className="derived-item">
                <span className="derived-label">Previous Week (Lag-7)</span>
                <span className="derived-val font-mono">₹{toLakhs(formData.lag_7)} L</span>
              </div>
            </div>
          </div>
        </div>

        {/* Auditor restriction banner */}
        {isAuditor && (
          <div className="notice-banner warning" style={{ marginBottom: 16 }}>
            <AlertCircle size={16} />
            <span><strong>Read-Only Mode:</strong> Auditor accounts are restricted from dispatching replenishment indents. Sign in as a Treasury Officer.</span>
          </div>
        )}

        {/* Primary Action Button */}
        <button
          type="submit"
          className="btn btn-primary btn-full submit-btn-large"
          disabled={isSubmitting || isAuditor}
        >
          {isSubmitting ? (
            <span>Calculating Indent & Cassette Allocation...</span>
          ) : (
            <>
              <TrendingUp size={18} />
              <span>Generate Replenishment Indent</span>
            </>
          )}
        </button>
      </form>
    </div>
  )
}
