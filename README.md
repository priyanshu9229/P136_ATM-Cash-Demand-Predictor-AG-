# P136 - ATM Cash Demand Predictor

An industry-oriented machine learning and time-series forecasting project for predicting ATM cash demand.

## Objective

Predict future ATM cash demand using historical ATM transaction, calendar, operational, environmental, and time-related information.

The project follows an end-to-end data science and machine learning workflow, from data understanding and cleaning to model development, deployment, and documentation.

## Technology

* Python
* Pandas
* NumPy
* Matplotlib
* Seaborn
* Scikit-learn
* Statsmodels
* FastAPI
* PostgreSQL
* React
* Docker
* AWS

## Project Pipeline

```
Business Problem
       ↓
Data Collection
       ↓
Data Understanding
       ↓
Data Cleaning
       ↓
Exploratory Data Analysis (EDA)
       ↓
Feature Engineering
       ↓
Train / Validation / Test Strategy
       ↓
Baseline Model
       ↓
Machine Learning / Time-Series Models
       ↓
Model Evaluation
       ↓
Error Analysis
       ↓
Model Improvement
       ↓
Final Model
       ↓
Model Saving
       ↓
FastAPI Backend
       ↓
Database
       ↓
React Dashboard
       ↓
Authentication
       ↓
Docker
       ↓
AWS Deployment
       ↓
Documentation & Presentation
```

## Current Status

### Completed

* Phase 0 — Project Understanding
* Phase 1 — Environment & Tools
* Phase 2 — Python for Data Science
* Phase 3 — Statistics & Data Analysis (Stages 3.1–3.4)
* Phase 4 — Time-Series Fundamentals (Stages 4.1–4.6)
  * Stage 4.1 — Time Series
  * Stage 4.2 — Trend
  * Stage 4.3 — Seasonality
  * Stage 4.4 — Lag
  * Stage 4.5 — Rolling Features
  * Stage 4.6 — Time-Based Validation
* Phase 5 — Machine Learning (Stages 5.1–5.5)
  * Stage 5.1 — Supervised Learning
  * Stage 5.2 — Regression
  * Stage 5.3 — Train/Test
  * Stage 5.4 — Models
  * Stage 5.5 — Model Selection
* Phase 6 — Feature Engineering (Stages 6.1–6.5)
  * Stage 6.1 — Calendar Features
  * Stage 6.2 — Lag Features
  * Stage 6.3 — Rolling Features
  * Stage 6.4 — ATM-Specific Features
  * Stage 6.5 — Leakage Prevention
* Phase 7 — Model Evaluation (Stages 7.1–7.5)
  * Stage 7.1 — MAE
  * Stage 7.2 — RMSE
  * Stage 7.3 — MAPE
  * Stage 7.4 — Actual vs Predicted
  * Stage 7.5 — Error Analysis

* Phase 8 — ML Pipeline (Stages 8.1–8.4)
  * Stage 8.1 — Preprocessing Pipeline
  * Stage 8.2 — Train Final Model
  * Stage 8.3 — Save Model
  * Stage 8.4 — Reproducibility

* Phase 9 — FastAPI (Stages 9.1–9.4)
  * Stage 9.1 — REST API
  * Stage 9.2 — Prediction Endpoint
  * Stage 9.3 — Pydantic
  * Stage 9.4 — API Testing

* Phase 10 — PostgreSQL (Stages 10.1–10.4)
  * Stage 10.1 — SQL
  * Stage 10.2 — Database Design
  * Stage 10.3 — SQLAlchemy
  * Stage 10.4 — Connect API + Database

* Phase 11 — React Dashboard (Stages 11.1–11.5)
  * Stage 11.1 — Frontend Setup & CORS
  * Stage 11.2 — Prediction Form Component
  * Stage 11.3 — Cash & Cassette Visualizer Component
  * Stage 11.4 — Audit History & Reconciliation Component
  * Stage 11.5 — End-to-End Verification & Dashboard Wrap-up

* Phase 12 — Authentication & Authorization (Stages 12.1–12.5)
  * Stage 12.1 — User Database Model & Password Hashing
  * Stage 12.2 — JWT Generation & Login Endpoint
  * Stage 12.3 — Route Protection & Role-Based Dependencies
  * Stage 12.4 — React Frontend Authentication & Login Modal
  * Stage 12.5 — End-to-End Security Verification & Wrap-up

* Phase 13 — Deployment & Containerization (Stages 13.1–13.4)
  * Stage 13.1 — Docker Containerization (Dockerfile.api, Dockerfile.frontend, docker-compose)
  * Stage 13.2 — Production Environment Management (.env.example & secrets isolation)
  * Stage 13.3 — AWS Cloud Architecture (ECS Fargate / App Runner & RDS PostgreSQL)
  * Stage 13.4 — Multi-Container Verification & Persistent Storage

* Phase 14 — Professionalization & Submission (Stages 14.1–14.6)
  * Stage 14.1 — Automated Test Suite & Coverage (24 verified tests)
  * Stage 14.2 — System Architecture & Data Lineage Documentation
  * Stage 14.3 — Production Repository Polish & Dockerization
  * Stage 14.4 — Comprehensive College Project Report
  * Stage 14.5 — Final Presentation Slide Deck (PPT & Script)
  * Stage 14.6 — Viva Examination & Technical Defense Guide

### Current Stage

* **All Phases (0 to 14) Complete & Verified** — Project submission-ready for October 31, 2026.

## Dataset

The project uses an externally sourced ATM cash management dataset for development and analysis.

The dataset contains:

* 6,000 records
* 28 columns
* ATM identification and location information
* Transaction information
* ATM operational information
* Calendar and event information
* Environmental information
* UPI-related information

The dataset is used as the working data source for the P136 project and is not represented as an HCLTech-provided dataset.

## Data Pipeline and Lineage

The project maintains a clear separation between the original dataset and processed data.

```
External Dataset
      │
      ▼
data/raw/
      │
      │
      ▼
notebooks/02_dataset_understanding.ipynb
      │
      ▼
notebooks/03_data_cleaning.ipynb
      │
      ▼
data/processed/
      │
      ▼
notebooks/04_eda.ipynb
      │
      ▼
notebooks/05_time_series_fundamentals.ipynb
      │
      ▼
Feature Engineering
      │
      ▼
Model Development
```

### Data Handling

* The original dataset is preserved in `data/raw/`.
* Data cleaning is performed through `notebooks/03_data_cleaning.ipynb`.
* The cleaned dataset is generated in `data/processed/`.
* Raw and processed datasets are excluded from Git version control.
* Data validation is performed after cleaning before the dataset is used for EDA and subsequent modeling stages.

## Data Cleaning Summary

The data-cleaning stage included:

* Missing-value identification and handling
* Duplicate-record verification
* Date parsing and standardization
* Categorical-value standardization
* Invalid-value and anomaly investigation
* Numerical data validation
* Operational-value validation
* Final dataset integrity checks

The cleaned dataset was validated for:

* 6,000 rows
* 28 columns
* No remaining missing values
* No duplicate records
* Expected column structure
* Validated date range
* Standardized categorical values

The detailed implementation is documented in:

```
notebooks/03_data_cleaning.ipynb

```

## Repository Structure

```text
P136_ATM_Cash_Demand_Predictor/
│
├── api/
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   └── schemas.py
│
├── data/
│   ├── external
│   └── raw/
│   │   └── original dataset
│   │
│   └── processed/
│       └── cleaned dataset
│
├── docs/
│   ├── data_lineage.md
│   └── deployment_architecture.md
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CassetteVisualizer.jsx
│   │   │   ├── HistoryTable.jsx
│   │   │   ├── LoginModal.jsx
│   │   │   └── PredictionForm.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── models/
│   ├── atm_cash_demand_pipeline.joblib
│   └── pipeline_metadata.json
│
├── notebooks/
│   ├── 01_environment_test.ipynb
│   ├── 02_dataset_understanding.ipynb
│   ├── 03_data_cleaning.ipynb
│   ├── 04_eda.ipynb
│   ├── 05_time_series_fundamentals.ipynb
│   ├── 06_machine_learning_fundamentals.ipynb
│   ├── 07_feature_engineering.ipynb
│   ├── 08_model_evaluation.ipynb
│   ├── 09_ml_pipeline.ipynb
│   └── 10_database_integration.ipynb
│
├── python_for_data_science/
│   └── learning notebooks
│
├── tests/
│   └── test_api_endpoints.py
│
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile.api
├── Dockerfile.frontend
├── docker-compose.yml
├── README.md
└── requirements.txt
```

## Running the Application

### Option A: One-Command Docker Multi-Container Launch (Recommended)
```bash
# Build and spin up FastAPI backend and React frontend
docker compose up --build -d

# Check running service status
docker compose ps
```
- **React Banking Dashboard:** `http://localhost:3000`
- **FastAPI Backend Documentation:** `http://localhost:8000/docs`
- **Container Health Probe:** `http://localhost:8000/health`

### Option B: Local Development Execution

#### 1. Start FastAPI Backend Service
```powershell
# Set Python path and start ASGI production server
$env:PYTHONPATH="."
.\.venv\Scripts\uvicorn api.main:app --reload --port 8000
```
- Interactive OpenAPI / Swagger Documentation: `http://localhost:8000/docs`
- Health Probe Endpoint: `http://localhost:8000/health`
- Forecast Prediction Endpoint: `POST http://localhost:8000/predict`
- Historical Audit Log Endpoint: `GET http://localhost:8000/history`

#### 2. Start React Treasury Dashboard
```powershell
# Launch frontend development server
npm --prefix frontend run dev
```
- Interactive Dashboard UI: `http://localhost:5173`
- Features: One-click demo presets, daily cash forecasting, physical cassette visualizer, and post-day reconciliation.

### 3. Demo Login Accounts (Role-Based Access)

| Username | Password | Role | Permissions |
| :--- | :--- | :--- | :--- |
| **`treasury`** | `Treasury@123` | `treasury_officer` | Full forecasting, cassette replenishment planning, and post-day actuals reconciliation |
| **`auditor`** | `Auditor@123` | `auditor` | Read-only access to historical predictions, residual analysis, and APE drift metrics |
| **`admin`** | `Admin@123` | `admin` | Full system administration and model execution privileges |

## Version Control

The project uses Git and GitHub for source-code and notebook version control.

Raw and generated processed datasets are excluded from the repository through `.gitignore`.

The project maintains reproducible data-processing workflows through documented notebooks and a defined data lineage.
