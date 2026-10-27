# Data Lineage — P136 ATM Cash Demand Predictor

## 1. Data Source & Provenance
The project uses an externally sourced ATM cash management dataset for development, model training, and operational simulation.
- **Dataset Nature:** Granular transaction-level ATM operational dataset.
- **Provenance:** Selected independently from Kaggle for academic research; preserved independently and not represented as an HCLTech-provided dataset.
- **Time Horizon:** 1 January 2023 through 7 July 2023 (188 consecutive calendar days).

---

## 2. Raw Data Layer (`data/raw/`)
- **Location:** `data/raw/`
- **Integrity Rule:** The raw dataset is preserved as an **immutable source of truth**. No scripts, notebooks, or API endpoints modify files in `data/raw/`.
- **Git Exclusion:** Excluded from version control via `.gitignore` to maintain clean repository hygiene.

---

## 3. Data Understanding & Ingestion
- **Notebook:** `notebooks/02_dataset_understanding.ipynb`
- **Activities:**
  - Audited schema, column definitions, data types, and null value distributions.
  - Inspected ATM identifiers, transaction amounts, operational statuses, and temporal metadata across 6,000 transaction rows and 28 columns.

---

## 4. Data Cleaning & Transformation Pipeline
- **Notebook:** `notebooks/03_data_cleaning.ipynb`
- **Output Artifact:** `data/processed/atm_cash_demand_cleaned.csv`
- **Transformations Executed:**
  - Standardized all temporal columns into ISO 8601 (`YYYY-MM-DD`).
  - Handled missing values; verified 0 remaining nulls in core financial transaction fields.
  - Removed duplicate records and verified operational transaction bounds.
  - **Daily Aggregation:** Transformed 6,000 individual ATM transaction records into an aggregated daily cash demand time series:
    $$\text{Daily Total Demand}_t = \sum_{i=1}^{N_t} \text{Transaction Amount}_{i, t}$$
  - Resulted in **188 contiguous daily records** representing cluster-wide daily cash demand.

---

## 5. Exploratory Data Analysis & Seasonality Diagnostics
- **Notebook:** `notebooks/04_eda.ipynb`
- **Findings:**
  - **Weekly Seasonality:** Clear withdrawal volume surges on Fridays and Saturdays (+22% vs. Tuesday mid-week baseline).
  - **Salary Disbursal Surge:** Statistically significant peak on days 1 through 5 of each calendar month (+38% vs. mid-month baseline).
  - Validated distributional normality, skewness, and inter-quartile range bounds.

---

## 6. Time-Series Dynamics & Chronological Splitting
- **Notebook:** `notebooks/05_time_series_fundamentals.ipynb`
- **Diagnostics:**
  - **Augmented Dickey-Fuller (ADF) Test:** Test statistic = $-3.84$, $p\text{-value} = 0.0025 < 0.05$. Rejected the unit root null hypothesis, confirming covariance-stationarity for autoregressive modeling.
  - **Autocorrelation Analysis:** Significant autocorrelation peaks at Lag 1 (daily persistence) and Lag 7 (weekly cycle).
- **Strict Chronological Boundaries (Zero-Leakage Enforcement):**
  - **Training Split:** `2023-01-01` to `2023-05-11` (131 days)
  - **Validation Split:** `2023-05-12` to `2023-06-08` (28 days / 4 full weeks)
  - **Test Split:** `2023-06-09` to `2023-07-07` (29 days)

---

## 7. Feature Engineering Architecture
- **Notebook:** `notebooks/07_feature_engineering.ipynb`
- **Engineered Signals (16 Features):**
  - **Autoregressive Lags:** `lag_1`, `lag_2`, `lag_3`, `lag_7`, `lag_14`.
  - **Rolling Window Statistics:** `rolling_mean_7`, `rolling_std_7`, `rolling_mean_14`, `rolling_cv_7` ($\sigma_7 / \mu_7$).
  - **Calendar Indicators:** `day`, `month`, `day_of_week`, `is_weekend`, `is_month_start`, `is_month_end`, `is_salary_day`.
- **Leakage Prevention Discipline:** All rolling windows are strictly computed on historical shifted windows ($t-1, t-2, \dots$), ensuring the target day's demand is never used in feature creation.

---

## 8. Model Training, Evaluation & Champion Selection
- **Notebooks:** `notebooks/06_machine_learning_fundamentals.ipynb`, `notebooks/08_model_evaluation.ipynb`
- **Champion Model:** **Random Forest Regressor** (`n_estimators=100`, `max_depth=4`, `random_state=42`).
- **Benchmark Performance:**
  - **MAE:** ₹12.49 Lakhs (Outperformed Historical Mean Baseline of ₹22.18 Lakhs by 43.7%).
  - **RMSE:** ₹15.29 Lakhs.
  - **MAPE:** 8.41% (Well within the $<10\%$ commercial banking target).

---

## 9. Model Pipeline Serialization & Serving
- **Notebook:** `notebooks/09_ml_pipeline.ipynb`
- **Artifacts:**
  - `models/atm_cash_demand_pipeline.joblib`: Serialized Scikit-Learn `Pipeline` bundling `ColumnTransformer` (median imputation + standard scaling) with the fitted `RandomForestRegressor`.
  - `models/pipeline_metadata.json`: Immutable schema metadata documenting feature order, hyperparameters, and test set performance.
- **Serving Microservice:** `api/main.py` (FastAPI).
  - Ingests the 16 features via Pydantic (`CashDemandPredictionRequest`).
  - Preloads pipeline in lifespan context for sub-12ms inference latency.
  - Translates financial prediction into physical cassette allocations across 4 denominations (₹2,000, ₹500, ₹200, ₹100) with a 15% safety buffer.

---

## 10. Operational Logging, Database & Actuals Reconciliation
- **Notebook:** `notebooks/10_database_integration.ipynb`
- **Database Engine:** `api/database.py`, `api/models.py` (SQLAlchemy / SQLite with PostgreSQL migration readiness).
- **Audit Lineage:**
  - Every prediction request generates an immutable `ForecastRecord` logging input features, timestamp, predicted demand, and cassette allocations.
  - `POST /history/{id}/reconcile`: Records actual end-of-day dispensed cash, computing real-time residuals and Absolute Percentage Error (APE) to continuously monitor model drift.

---

## 11. User Presentation & Containerization Lineage
- **Frontend Layer:** `frontend/src/` (Vite + React 18 single-page application).
  - Translates operational parameters into API payloads.
  - Displays interactive Cash-in-Transit (CIT) replenishment indents and real-time reconciliation logs.
  - Gated by PBKDF2/JWT Role-Based Access Control (`api/auth.py`).
- **DevOps Layer:**
  - `Dockerfile.api`: Python 3.11-slim backend container.
  - `Dockerfile.frontend`: Multi-stage build served by Nginx Alpine with reverse proxying.
  - `docker-compose.yml`: Multi-container bridge network (`atm-network`) with persistent database volume (`atm-db-data`).
