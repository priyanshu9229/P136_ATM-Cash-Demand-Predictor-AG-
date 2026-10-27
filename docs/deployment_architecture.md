# P136 ATM Cash Demand Predictor — Deployment & Cloud Architecture

## 1. Executive Summary & Production Target

The P136 ATM Cash Demand Predictor is containerized as a decoupled, multi-tier cloud-native application. It comprises:
1. **Machine Learning REST API (`api`)**: FastAPI backend serving real-time inferences from a preloaded Scikit-Learn Random Forest pipeline, logging forecasts, and tracking actuals reconciliation.
2. **Web Dashboard (`frontend`)**: React Single Page Application (SPA) compiled to optimized static assets and served by an Nginx reverse proxy.
3. **Database Layer**: SQLite (development/container local) with zero-code migration path to Amazon RDS PostgreSQL (enterprise production).

---

## 2. Containerization Architecture (Docker)

```
[ Client Browser / Branch Officer ]
                │
                ▼ (Port 3000 / 80)
   ┌───────────────────────────────────────────────┐
   │          Frontend Container (Nginx)           │
   │  - Serves compiled React assets (HTML/JS/CSS) │
   │  - Gzip compression & Security Headers        │
   │  - Reverse proxies /api/* ────────────────┐   │
   └───────────────────────────────────────────┼───┘
                                               │ (Internal Docker Bridge: atm-network)
                                               ▼ (Port 8000)
   ┌───────────────────────────────────────────────┐
   │           API Container (FastAPI)             │
   │  - Uvicorn ASGI Server (Python 3.11-slim)     │
   │  - Preloaded Random Forest Pipeline (models/) │
   │  - PBKDF2 + JWT Authentication Engine         │
   │  - SQLite / PostgreSQL Engine (SQLAlchemy)    │
   └───────────────────────┬───────────────────────┘
                           │
                           ▼ (Persistent Volume: /app/data)
   ┌───────────────────────────────────────────────┐
   │        Local Volume (atm-db-data)             │
   │  - atm_predictor.db (Predictions & Audits)    │
   └───────────────────────────────────────────────┘
```

### Key Container Design Specifications:
- **`Dockerfile.api`**:
  - Base Image: `python:3.11-slim` for minimal vulnerability footprint and fast build times (~150MB).
  - Least-Privilege Execution: Runs as unprivileged `appuser` (UID 1000).
  - Healthcheck: Native Python standard library probe to `/health`.
- **`Dockerfile.frontend`**:
  - Multi-stage build: Node.js 20 Alpine compiles Vite assets; production runtime is alpine-based Nginx (~25MB).
  - `nginx.conf`: Routes `/api/*` requests internally to `http://api:8000/`, avoiding cross-origin (CORS) preflights in production.
- **`docker-compose.yml`**:
  - Single-command orchestration (`docker compose up --build`).
  - Isolated network bridge (`atm-network`) and named persistent storage (`atm-db-data`).

---

## 3. AWS Cloud Deployment Architecture (Stage 13.3)

For an enterprise bank or treasury department, we evaluate two practical AWS hosting models:

### Option A: AWS App Runner / Amazon ECS Fargate (Recommended Serverless Model)

```
                  ┌──────────────────────┐
                  │    Amazon Route 53   │ (DNS)
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │   AWS CloudFront     │ (CDN & TLS Termination)
                  └──────────┬───────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
   ┌──────────────────┐             ┌──────────────────┐
   │ Amazon S3 Bucket │             │  AWS App Runner  │
   │ (Frontend SPA)   │             │   or ECS Task    │
   │ (Static Assets)  │             │ (FastAPI Backend)│
   └──────────────────┘             └─────────┬────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │  Amazon RDS      │
                                    │  (PostgreSQL)    │
                                    └──────────────────┘
```

1. **API Backend**: Deployed on **AWS App Runner** or **AWS ECS Fargate**.
   - Fully managed container execution without maintaining EC2 virtual machines.
   - Automatic TLS certificate provisioning and health monitoring.
   - Auto-scaling based on incoming request volume or CPU utilization.
2. **Frontend Dashboard**: Uploaded to **Amazon S3** static website hosting and distributed globally via **AWS CloudFront** edge caches.
3. **Database**: **Amazon RDS for PostgreSQL** (`db.t4g.micro` for dev/test; multi-AZ for production).
4. **Secrets Management**: Sensitive credentials (e.g., `JWT_SECRET_KEY`) stored in **AWS Systems Manager (SSM) Parameter Store** or **AWS Secrets Manager**.

### Option B: Amazon EC2 with Docker Compose (Cost-Effective Single-Node Model)

- **Compute**: Single `t3.small` or `t4g.small` instance in an AWS Virtual Private Cloud (VPC).
- **Orchestration**: Runs `docker-compose.yml` directly on the host using Docker Engine.
- **Reverse Proxy**: Let's Encrypt / Certbot paired with Nginx for automatic HTTPS.
- **Best suited for**: College demonstration, testing environments, or low-cost pilot deployments.

---

## 4. Cost Control & Security Governance (Stage 13.3.3)

1. **AWS Free Tier Optimization**:
   - Utilize 750 monthly hours of `t4g.small` / `t3.micro` EC2 instances.
   - S3 storage $< 5$ GB and CloudFront $< 1$ TB monthly outbound data transfer.
2. **AWS Billing Alerts**:
   - Configure **AWS Budgets** with an automated alert threshold at \$5.00/month to prevent runaway charges.
3. **IAM Least-Privilege**:
   - Distinct IAM roles for ECS task execution, restricting access strictly to ECR repository pull and CloudWatch logging.

---

## 5. Local & Production Verification Commands (Stage 13.4)

### Local Docker Compose Verification:
```bash
# 1. Build and start containers in the background
docker compose up -d --build

# 2. Check running container status and health
docker compose ps

# 3. View real-time container logs
docker compose logs -f api

# 4. Verify backend health endpoint
curl http://localhost:8000/health

# 5. Access React Dashboard
# Open browser at: http://localhost:3000
```

### Stopping and Cleaning Up:
```bash
docker compose down
```
