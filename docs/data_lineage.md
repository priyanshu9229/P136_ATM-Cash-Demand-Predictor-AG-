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

notebooks/04_eda.ipynb

Future stages will use the validated data for:

- Feature Engineering
- Model Development
- Model Evaluation
- Deployment