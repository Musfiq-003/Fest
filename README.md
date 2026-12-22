# Dr. M I Patwari National Fest - 2027

Full-stack web application built with **React (Vite + React Router)** for the frontend and **Django** (SQLite + JSON REST APIs) for the backend.

## Directory Structure

- `frontend/` — React 19 + Vite SPA (`src/`, `index.html`, `package.json`, `vite.config.js`)
- `backend/` — Django 6.1 project (`config/`, `fest/`, `manage.py`, `fest2027.db`, `static/`, `requirements.txt`)

## Running Locally

### One-Click Launcher (Windows)

Double-click [`run_project.bat`](run_project.bat) in the project root to start both the Django backend (`http://127.0.0.1:8000/`) and the React frontend (`http://127.0.0.1:5173/`) and open the site in your browser.

### 1. Backend (Django)

```powershell
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (React + Vite Dev Server)

```powershell
cd frontend
npm install
npm run dev
```

Visit `http://127.0.0.1:5173/`. Vite proxies `/api` and `/static` requests directly to `http://127.0.0.1:8000`.

### Production Build (Single-Server Mode)

Build the React bundle into `frontend/dist/`, then run Django — Django serves both `/api/` endpoints, `/static/` assets, and the built React SPA:

```powershell
cd frontend
npm run build
cd ../backend
python manage.py runserver 127.0.0.1:8000
```
