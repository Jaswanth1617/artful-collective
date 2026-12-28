# Deploying ARTful on Vercel (3 Separate Projects)

All three parts live cleanly in the same GitHub repository (`Jaswanth1617/artful-collective`) and can be imported into **three separate Vercel projects**:

---

## 1. Backend API Project (`backend/`)
- **Vercel Root Directory**: `backend`
- **Framework Preset**: Flask (auto-detected via `backend/app.py` and `backend/requirements.txt`; `backend/vercel.json` sets `maxDuration: 60`)
- **Environment Variables** (in Vercel Project Settings → Environment Variables):
  - `DATABASE_URL` *(Supabase PostgreSQL URI — use Transaction/Session Pooler URI with `?sslmode=require`)*
  - `SUPABASE_URL` (`https://xqdotbyvrahlxolrctpb.supabase.co`)
  - `SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` *(required for creating/updating/deleting admin accounts and direct Storage signing)*
  - `FLASK_SECRET_KEY` *(random strong string)*
  - `CORS_ORIGINS` (`https://<your-main-site>.vercel.app,https://<your-admin-site>.vercel.app`)
  - `MAIN_SITE_URL` (`https://<your-main-site>.vercel.app`)
  - `ADMIN_SITE_URL` (`https://<your-admin-site>.vercel.app`)
  - `ADMIN_NOTIFICATION_EMAIL` (`jaswanth16117@gmail.com`)
  - Optional SMTP variables (if using Gmail SMTP instead of Web3Forms): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`

Copy your deployed backend URL, e.g. `https://artful-api.vercel.app`.

---

## 2. Main Public Website Project
- **Vercel Root Directory**: `.` *(repo root)*
- **Framework Preset**: Vite
- **Build Command**: `npm run build:main`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_API_BASE_URL` = `https://artful-api.vercel.app` *(your Project 1 Backend URL, no trailing slash)*
  - `VITE_ADMIN_NOTIFICATION_EMAIL` = `jaswanth16117@gmail.com`

---

## 3. Standalone Admin Portal Project
- **Vercel Root Directory**: `.` *(repo root)*
- **Framework Preset**: Vite
- **Build Command**: `npm run build:admin`
- **Output Directory**: `dist-admin`
- **Environment Variables**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_API_BASE_URL` = `https://artful-api.vercel.app` *(your Project 1 Backend URL, no trailing slash)*
  - `VITE_PUBLIC_SITE_URL` = `https://artful-collective.vercel.app` *(your Project 2 Main Site URL, used for "View Public Site" links)*
