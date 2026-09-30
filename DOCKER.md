# 🐳 Voltix EV Platform — Docker Deployment Guide

Voltix is fully containerized and production-ready. You can run the entire platform using either **Docker Compose (multi-service)** or a **Single Unified Docker Container**.

---

## ⚡ Option 1: Docker Compose (Recommended)

Orchestrates two dedicated containers:
1. **Frontend**: React Vite + Tailwind served by high-performance **Nginx (Alpine)** with SPA routing and automatic reverse proxying for `/api/`.
2. **Backend**: Express + Prisma + SQLite served by **Node 20 (Alpine)** with healthcheck monitoring and automated database sync & seeding.

### Run in Foreground:
```bash
docker compose up --build
```

### Run in Background (Detached):
```bash
docker compose up --build -d
```

### Accessing the Platform:
- 🌐 **Web Application**: [http://localhost](http://localhost) (Port 80)
- 🔌 **Backend REST API**: [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- 🩺 **API Healthcheck**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

### Stop Containers:
```bash
docker compose down
```

---

## 🚀 Option 2: Single All-in-One Container

Build and run the entire full-stack app (React SPA + Express API + SQLite database) in a single unified container:

### Build Image:
```bash
docker build -t voltix-app .
```

### Run Container:
```bash
docker run -p 5000:5000 -v voltix-data:/app/prisma voltix-app
```

### Accessing the Platform:
- 🌐 **Full Application & API**: [http://localhost:5000](http://localhost:5000)

---

## 💾 Database Persistence & Automated Seeding

- **Automatic Initialization**: On first container boot, the entrypoint script automatically synchronizes the Prisma schema (`prisma db push`) and seeds the database with realistic Saudi Arabia and UAE charging stations, connectors, and test accounts.
- **Volume Mount**: The database is stored at `/app/prisma/dev.db` and is persisted in the Docker volume named `voltix-data`. Your data remains safe even when containers are stopped or rebuilt.
- **Reset Database**:
  ```bash
  docker compose down -v
  ```

---

## 🔑 Pre-Seeded Test Credentials

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **👑 Super Admin** | `superadmin@voltix.io` | `password123` | Platform-wide master governance (No vehicle) |
| **🛠️ Station Admin** | `admin.riyadh@voltix.io` | `password123` | Station manager & reviewer (No vehicle) |
| **🛠️ Station Admin** | `admin.dubai@voltix.io` | `password123` | Dubai hub manager (No vehicle) |
| **🚗 Car Owner** | `fahad@tesla.io` | `password123` | Tesla Model 3 Long Range with active telemetry |
| **🚗 Car Owner** | `sarah@porsche.io` | `password123` | Hyundai Ioniq 5 AWD with charging history |

---

## ⚙️ Environment Variables

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Node environment |
| `PORT` | `5000` | Server listening port |
| `DATABASE_URL` | `file:/app/prisma/dev.db` | SQLite database URI |
| `JWT_SECRET` | *Preconfigured secure string* | Secret key for signing auth tokens |
| `JWT_EXPIRES_IN`| `7d` | Auth token validity duration |
| `CLIENT_URL` | `http://localhost` | Allowed CORS origin |
