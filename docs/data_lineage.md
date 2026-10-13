# Data Lineage - P136 ATM Cash Demand Predictor

## 1. Data Source

The project uses an externally sourced ATM cash management
dataset for development and analysis.

The dataset is not represented as an HCLTech-provided dataset.

## 2. Raw Data

Location:

data/raw/

The raw dataset is preserved separately and is not modified
during the cleaning workflow.

## 3. Data Understanding

Notebook:

notebooks/02_dataset_understanding.ipynb

Purpose:

- Inspect dataset structure
- Identify columns and data types
- Analyze missing values
- Inspect categorical variables
- Identify potential anomalies
- Understand the dataset before cleaning

## 4. Data Cleaning

Notebook:

notebooks/03_data_cleaning.ipynb

Cleaning activities included:

- Missing-value handling
- Date standardization
- Categorical-value standardization
- Duplicate checking
- Invalid-value investigation
- Anomaly investigation
- Numerical validation
- Final integrity validation

## 5. Processed Data

Location:

data/processed/

Output:

atm_cash_demand_cleaned.csv

Validation:

- Rows: 6000
- Columns: 28
- Missing values: 0
- Duplicate records: 0

## 6. Downstream Usage

The cleaned dataset is used as the input for:

- `notebooks/04_eda.ipynb` (Phase 3 — Exploratory Data Analysis)
- `notebooks/05_time_series_fundamentals.ipynb` (Phase 4 — Time-Series Fundamentals, daily network aggregation `188` rows, lag/rolling mechanics, and chronological validation design)

## 7. Chronological Validation Boundaries (Established in Stage 4.6)

- **Training Period:** `2023-01-01` to `2023-05-11` (`131` days; `4,192` ATM-date records)
- **Validation Period:** `2023-05-12` to `2023-06-08` (`28` days / `4` full weeks; `896` ATM-date records)
- **Test Period:**
  - Complete 32-ATM window: `2023-06-09` to `2023-07-06` (`28` days / `4` full weeks; `896` ATM-date records)
  - Full window (including partial 16-ATM final date `2023-07-07`): `2023-06-09` to `2023-07-07` (`29` days; `912` ATM-date records)

Future stages will use the validated data and chronological split boundaries for:

- Feature Engineering
- Model Development
- Model Evaluation
- Deployment