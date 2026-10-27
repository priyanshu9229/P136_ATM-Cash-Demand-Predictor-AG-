import React, { useState } from 'react'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// Scenarios modeled after real operational conditions observed in the test dataset
const SCENARIOS = {
  standard_weekday: {
    label: 'Normal Weekday',
    icon: '📋',
    desc: 'Typical mid-month Wednesday — moderate footfall, no special events',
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
    label: 'Salary Day Peak',
    icon: '💰',
    desc: '1st of month — corporate payrolls credited, heavy withdrawal surge expected',
    values: {
      day: 1, month: 7, day_of_week: 5, is_weekend: 1,
      is_month_start: 1, is_month_end: 0, is_salary_day: 1,
      lag_1: 18500000, lag_2: 17200000, lag_3: 16800000,
      lag_7: 21400000, lag_14: 19500000,
      rolling_mean_7: 18200000, rolling_std_7: 3100000,
      rolling_mean_14: 17400000, rolling_cv_7: 0.170
    }
  },
  weekend_rush: {
    label: 'Weekend Surge',
    icon: '🛒',
    desc: 'Saturday — retail shopping and entertainment zones drive higher demand',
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

// Format raw INR to readable lakhs
function toLakhs(val) {
  return (val / 1e5).toFixed(2)
}

export default function PredictionForm({ onSubmit, isSubmitting, userRole }) {
  const [formData, setFormData] = useState(SCENARIOS.weekend_rush.values)
  const [activeScenario, setActiveScenario] = useState('weekend_rush')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const applyScenario = (key) => {
    setActiveScenario(key)
    setFormData(SCENARIOS[key].values)
  }

  const handleChange = (e) => {
    const { name, value, type } = e.target
    const v = type === 'number' ? parseFloat(value) || 0 : parseInt(value)
    const updated = { ...formData, [name]: v }

    if (name === 'day') {
      const d = parseInt(v) || 1
      updated.is_month_start = d <= 5 ? 1 : 0
      updated.is_month_end = d >= 28 ? 1 : 0
      updated.is_salary_day = d <= 5 ? 1 : 0
    } else if (name === 'day_of_week') {
      updated.is_weekend = parseInt(v) >= 5 ? 1 : 0
    }

    setFormData(updated)
    setActiveScenario('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSubmit) onSubmit(formData)
  }

  const isAuditor = userRole === 'auditor'

  return (
    <div className="card">
      <h2 className="card-title">Cash Indent Planner</h2>
      <p className="card-desc">
        Select the operating scenario for tomorrow's replenishment planning, or adjust parameters manually.
      </p>

      {/* Scenario selector */}
      <div className="scenario-strip">
        {Object.entries(SCENARIOS).map(([key, s]) => (
          <button
            key={key}
            type="button"
            className={`scenario-card ${activeScenario === key ? 'active' : ''}`}
            onClick={() => applyScenario(key)}
          >
            <span className="scenario-icon">{s.icon}</span>
            <span className="scenario-label">{s.label}</span>
            <span className="scenario-desc">{s.desc}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {/* Calendar parameters */}
        <div className="section-header">Target Day Configuration</div>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Day of Month</label>
            <input type="number" className="form-input" name="day"
              min="1" max="31" value={formData.day} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">Month</label>
            <select className="form-select" name="month" value={formData.month} onChange={handleChange}>
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Day of Week</label>
            <select className="form-select" name="day_of_week" value={formData.day_of_week} onChange={handleChange}>
              {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Salary Disbursal Day?</label>
            <select className="form-select" name="is_salary_day" value={formData.is_salary_day} onChange={handleChange}>
              <option value="0">No</option>
              <option value="1">Yes — Expect peak demand</option>
            </select>
          </div>
        </div>

        {/* Recent operating history — displayed in human terms */}
        <div className="section-header" style={{ marginTop: 20 }}>Recent Operating History</div>
        <div className="history-summary">
          <div className="history-row">
            <span className="history-label">Yesterday's dispensed cash</span>
            <span className="history-value">₹{toLakhs(formData.lag_1)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">2 days ago</span>
            <span className="history-value">₹{toLakhs(formData.lag_2)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">3 days ago</span>
            <span className="history-value">₹{toLakhs(formData.lag_3)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">Same day last week</span>
            <span className="history-value bold">₹{toLakhs(formData.lag_7)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">Same day 2 weeks ago</span>
            <span className="history-value">₹{toLakhs(formData.lag_14)} L</span>
          </div>
          <div className="history-divider" />
          <div className="history-row">
            <span className="history-label">7-day average demand</span>
            <span className="history-value">₹{toLakhs(formData.rolling_mean_7)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">7-day volatility (std dev)</span>
            <span className="history-value">₹{toLakhs(formData.rolling_std_7)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">14-day average demand</span>
            <span className="history-value">₹{toLakhs(formData.rolling_mean_14)} L</span>
          </div>
          <div className="history-row">
            <span className="history-label">Demand variability (CV)</span>
            <span className="history-value">{(formData.rolling_cv_7 * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Collapsible advanced editor for viva examiners */}
        <button
          type="button"
          className="toggle-advanced"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? '▾ Hide' : '▸ Show'} Pipeline Feature Editor (for technical review)
        </button>

        {showAdvanced && (
          <div className="advanced-panel">
            <p className="advanced-note">
              These are the 16 features sent to the Random Forest pipeline. The values above are auto-mapped here.
              Adjust directly only if you need to test specific edge cases.
            </p>
            <div className="form-grid">
              {Object.entries(formData).map(([key, val]) => (
                <div className="form-group" key={key}>
                  <label className="form-label mono">{key}</label>
                  <input type="number" className="form-input mono"
                    name={key} step={key.includes('cv') ? 0.001 : 1}
                    value={val} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Auditor restriction notice */}
        {isAuditor && (
          <div className="notice notice-warning" style={{ marginTop: 16 }}>
            <strong>Read-Only Access:</strong> Your auditor role can view history but cannot execute forecasts. Switch to a Treasury Officer account.
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: 20 }}
          disabled={isSubmitting || isAuditor}>
          {isSubmitting ? 'Computing forecast...' : isAuditor ? 'Forecasting restricted' : 'Generate Cash Indent'}
        </button>
      </form>
    </div>
  )
}
