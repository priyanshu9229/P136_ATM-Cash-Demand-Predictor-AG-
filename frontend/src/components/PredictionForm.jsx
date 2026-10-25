import React, { useState } from 'react'

// Preset test scenarios derived from test set observations for rapid viva demonstration
const PRESETS = {
  standard_weekday: {
    label: 'Standard Weekday',
    desc: 'Typical mid-month Wednesday with moderate withdrawal velocity',
    values: {
      day: 14,
      month: 6,
      day_of_week: 2,
      is_weekend: 0,
      is_month_start: 0,
      is_month_end: 0,
      is_salary_day: 0,
      lag_1: 14750000.0,
      lag_2: 14200000.0,
      lag_3: 13900000.0,
      lag_7: 15100000.0,
      lag_14: 14800000.0,
      rolling_mean_7: 14600000.0,
      rolling_std_7: 1850000.0,
      rolling_mean_14: 14450000.0,
      rolling_cv_7: 0.127
    }
  },
  salary_surge: {
    label: 'Salary Day Peak',
    desc: '1st of the month with high corporate salary withdrawal spike',
    values: {
      day: 1,
      month: 7,
      day_of_week: 5,
      is_weekend: 1,
      is_month_start: 1,
      is_month_end: 0,
      is_salary_day: 1,
      lag_1: 18500000.0,
      lag_2: 17200000.0,
      lag_3: 16800000.0,
      lag_7: 21400000.0,
      lag_14: 19500000.0,
      rolling_mean_7: 18200000.0,
      rolling_std_7: 3100000.0,
      rolling_mean_14: 17400000.0,
      rolling_cv_7: 0.170
    }
  },
  weekend_rush: {
    label: 'Weekend Surge',
    desc: 'Saturday retail and entertainment shopping peak',
    values: {
      day: 10,
      month: 6,
      day_of_week: 5,
      is_weekend: 1,
      is_month_start: 0,
      is_month_end: 0,
      is_salary_day: 0,
      lag_1: 16469090.08,
      lag_2: 14777150.0,
      lag_3: 14521200.0,
      lag_7: 19412000.0,
      lag_14: 15890000.0,
      rolling_mean_7: 16420100.0,
      rolling_std_7: 2250400.0,
      rolling_mean_14: 16010000.0,
      rolling_cv_7: 0.137
    }
  }
}

export default function PredictionForm({ onSubmit, isSubmitting, userRole }) {
  const [formData, setFormData] = useState(PRESETS.weekend_rush.values)
  const [selectedPreset, setSelectedPreset] = useState('weekend_rush')

  // Handle preset application
  const applyPreset = (key) => {
    setSelectedPreset(key)
    setFormData(PRESETS[key].values)
  }

  // Handle individual input changes with type coercion
  const handleChange = (e) => {
    const { name, value, type } = e.target
    const numericValue = type === 'number' ? parseFloat(value) || 0 : value

    const updated = {
      ...formData,
      [name]: numericValue
    }

    // Auto-update calendar flags if day or day_of_week changes
    if (name === 'day') {
      const d = parseInt(numericValue) || 1
      updated.is_month_start = d <= 5 ? 1 : 0
      updated.is_month_end = d >= 28 ? 1 : 0
    } else if (name === 'day_of_week') {
      const dow = parseInt(numericValue) || 0
      updated.is_weekend = dow >= 5 ? 1 : 0
    }

    setFormData(updated)
    setSelectedPreset('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSubmit) {
      onSubmit(formData)
    }
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h2 className="card-title">Forecast Parameters</h2>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>16 Pipeline Features</span>
      </div>
      <p className="card-desc">
        Select a real-world scenario preset or customize individual calendar and lag parameters.
      </p>

      {/* Preset Scenario Selector */}
      <div style={{ marginBottom: '16px' }}>
        <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>Demo Presets:</label>
        <div className="preset-pills">
          {Object.entries(PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={`preset-pill ${selectedPreset === key ? 'active' : ''}`}
              style={selectedPreset === key ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' } : {}}
              onClick={() => applyPreset(key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Section 1: Calendar & Event Factors */}
        <h3 style={{ fontSize: '0.9rem', color: 'var(--primary)', borderBottom: '1px solid var(--border)', paddingBottom: '6px', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          1. Calendar & Temporal Features
        </h3>

        <div className="form-grid" style={{ marginBottom: '20px' }}>
          <div className="form-group">
            <label className="form-label">Day of Month (1–31)</label>
            <input
              type="number"
              className="form-input mono"
              name="day"
              min="1"
              max="31"
              value={formData.day}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Month (1–12)</label>
            <select
              className="form-select"
              name="month"
              value={formData.month}
              onChange={handleChange}
            >
              <option value="1">1 - January</option>
              <option value="2">2 - February</option>
              <option value="3">3 - March</option>
              <option value="4">4 - April</option>
              <option value="5">5 - May</option>
              <option value="6">6 - June</option>
              <option value="7">7 - July</option>
              <option value="8">8 - August</option>
              <option value="9">9 - September</option>
              <option value="10">10 - October</option>
              <option value="11">11 - November</option>
              <option value="12">12 - December</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Day of Week</label>
            <select
              className="form-select"
              name="day_of_week"
              value={formData.day_of_week}
              onChange={handleChange}
            >
              <option value="0">Monday</option>
              <option value="1">Tuesday</option>
              <option value="2">Wednesday</option>
              <option value="3">Thursday</option>
              <option value="4">Friday</option>
              <option value="5">Saturday</option>
              <option value="6">Sunday</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Salary Day Spike</label>
            <select
              className="form-select"
              name="is_salary_day"
              value={formData.is_salary_day}
              onChange={handleChange}
            >
              <option value="0">No (Standard Day)</option>
              <option value="1">Yes (Salary Disbursal)</option>
            </select>
          </div>
        </div>

        {/* Section 2: Autoregressive Historical Lags */}
        <h3 style={{ fontSize: '0.9rem', color: 'var(--primary)', borderBottom: '1px solid var(--border)', paddingBottom: '6px', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          2. Autoregressive Lags (₹ INR)
        </h3>

        <div className="form-grid" style={{ marginBottom: '20px' }}>
          <div className="form-group">
            <label className="form-label">Lag 1 (Yesterday's Demand)</label>
            <input
              type="number"
              className="form-input mono"
              name="lag_1"
              step="100"
              value={formData.lag_1}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Lag 2 (2 Days Ago)</label>
            <input
              type="number"
              className="form-input mono"
              name="lag_2"
              step="100"
              value={formData.lag_2}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Lag 3 (3 Days Ago)</label>
            <input
              type="number"
              className="form-input mono"
              name="lag_3"
              step="100"
              value={formData.lag_3}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Lag 7 (Same Day Last Week)</label>
            <input
              type="number"
              className="form-input mono"
              name="lag_7"
              step="100"
              value={formData.lag_7}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Lag 14 (Same Day 2 Wks Ago)</label>
            <input
              type="number"
              className="form-input mono"
              name="lag_14"
              step="100"
              value={formData.lag_14}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        {/* Section 3: Rolling Window Statistics */}
        <h3 style={{ fontSize: '0.9rem', color: 'var(--primary)', borderBottom: '1px solid var(--border)', paddingBottom: '6px', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          3. Rolling Trend & Volatility
        </h3>

        <div className="form-grid" style={{ marginBottom: '24px' }}>
          <div className="form-group">
            <label className="form-label">7-Day Rolling Mean (₹)</label>
            <input
              type="number"
              className="form-input mono"
              name="rolling_mean_7"
              step="100"
              value={formData.rolling_mean_7}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">7-Day Rolling Std (₹)</label>
            <input
              type="number"
              className="form-input mono"
              name="rolling_std_7"
              step="100"
              value={formData.rolling_std_7}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">14-Day Rolling Mean (₹)</label>
            <input
              type="number"
              className="form-input mono"
              name="rolling_mean_14"
              step="100"
              value={formData.rolling_mean_14}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">7-Day Coeff of Variation</label>
            <input
              type="number"
              className="form-input mono"
              name="rolling_cv_7"
              step="0.001"
              value={formData.rolling_cv_7}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        {/* Auditor Role Alert */}
        {userRole === 'auditor' && (
          <div style={{
            background: 'var(--warning-bg)',
            color: 'var(--warning)',
            border: '1px solid var(--warning-border)',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '16px',
            fontSize: '0.82rem'
          }}>
            🔒 <strong>Auditor Role (Read-Only):</strong> Forecasting is restricted to Treasury Officers. Switch to a Treasury account to execute predictions.
          </div>
        )}

        {/* Form Action */}
        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
          disabled={isSubmitting || userRole === 'auditor'}
        >
          {isSubmitting
            ? 'Calculating ML Forecast...'
            : userRole === 'auditor'
            ? '🔒 Forecasting Restricted (Auditor)'
            : '⚡ Generate Cash Demand Forecast'}
        </button>
      </form>
    </div>
  )
}
