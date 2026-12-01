# LifeDesk — Your Personal Management System
### Integrated Semester Project: Full Stack Development (FSD-1), DBMS & EDA/Data Visualization

[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Frontend](https://img.shields.io/badge/Frontend-ES%20Modules%20%7C%20HTML5%20%7C%20CSS3-4F46E5)](#2-core-features--recent-uiux-upgrades)
[![Supabase](https://img.shields.io/badge/PostgreSQL%20%26%20Auth-Supabase%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Chart.js](https://img.shields.io/badge/Visualizations-Chart.js%204.4-FF6384?logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)
[![Python](https://img.shields.io/badge/EDA-Python%20%7C%20Pandas%20%7C%20Seaborn-3776AB?logo=python&logoColor=white)](https://pandas.pydata.org/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

---

## 1. Project Overview

**LifeDesk** is a modern personal management web application that consolidates everyday personal finance, asset tracking, document expiry monitoring, recurring bills, maintenance service logs, task reminders, exploratory data analysis, and team credits into a single, secure workspace.

The project satisfies all requirements for an **Integrated Engineering Semester Project**:
- **Full Stack Development (FSD-1):** Responsive Single-Page Application (SPA) built with **Vite**, **Vanilla JavaScript (ES Modules)**, **modular CSS3**, client-side routing, and **Supabase BaaS** integration.
- **Database Management Systems (DBMS):** PostgreSQL schema normalized to **Third Normal Form (3NF)** across 7 relational tables, enforcing foreign key integrity, check constraints, indexes, triggers, and **Row Level Security (RLS)**.
- **Exploratory Data Analysis (EDA) & Data Visualization:** Both an interactive in-app **EDA Lab** (`Chart.js`) and an offline **Python/Jupyter** analytics pipeline (`Pandas`, `NumPy`, `Matplotlib`, `Seaborn`) analyzing a 1,100-row, 40-column synthetic dataset.

---

## 2. Core Features & Recent UI/UX Upgrades

### Authentication & Landing Experience
- **Split-Screen SaaS Hero + Auth:** Two-column layout featuring an atmospheric dark-indigo/slate showcase panel with floating glassmorphic preview widgets (*Today's Focus*, *Monthly Cashflow*, *Vault & Warranties*) paired with a high-contrast Sign In / Create Account card.
- **Form Polish & Micro-Interactions:** Animated segmented pill tabs, leading input icons, show/hide password eye toggles, dismissible Supabase configuration toast, and one-click **Explore Demo Mode** (`src/js/modules/demoData.js`) with pre-populated example data.

### Dashboard Overview (Command Center)
- **Live Summary Pills & Quick Actions:** Top command bar displaying **Net Cashflow**, **Upcoming Dues**, and **Urgent / Overdue** item counts alongside a tactile Quick Actions toolbar (`+ Add Expense`, `+ Add Asset`, `+ Add Document`, `+ Add Bill`, `+ Add Reminder`).
- **5 Upgraded KPI Cards (`₹` INR / `tabular-nums`):** *This Month's Spending* (with expense-to-income progress bar & daily average), *Total Assets Value* (with top asset share), *Pending Bills* (with overdue breakdown), *Pending Reminders* (with priority split), and *Expiring Documents* (with Expired/Soon counts).
- **Enhanced Chart.js Visualizations:**
  - **Expense Category Breakdown (Doughnut):** Center total callout inside the donut hole, rounded segments, and percentage tooltips.
  - **Monthly Cashflow (Bar):** Income vs. Expenses comparison with compact INR Y-axis formatting (`₹50k`, `₹1L`) and Net Savings in tooltips.
- **Operational Action Lists:** 2-column grid for *Upcoming Bills Due Soon* and *Expiring Documents*, plus *Pending Reminders & Tasks* with status/priority pills and `View All` navigation.

### Personal & Financial Modules
- **Expenses & Income (`src/js/modules/expenses.js`):** Full CRUD, Expense/Income type, category & payment mode tagging (`UPI`, `Credit Card`, `Debit Card`, `Net Banking`, `Cash`), search, and category filters.
- **Assets (`src/js/modules/assets.js`):** Full CRUD, purchase price/date, and dynamic warranty expiry countdown badges.
- **Documents (`src/js/modules/documents.js`):** Full CRUD, issue/expiry tracking, JPG/PNG/WebP/PDF attachment uploads (Supabase Storage with Base64 fallback), thumbnail previews, and lightbox viewer.
- **Bills (`src/js/modules/bills.js`):** Full CRUD, one-click `Pending` ↔ `Paid` status toggle, and overdue/due-soon highlighting.
- **Reminders (`src/js/modules/reminders.js`):** Full CRUD, inline completion checkboxes, and `Low` / `Medium` / `High` priority badges.
- **Maintenance (`src/js/modules/maintenance.js`):** Full CRUD linked directly to `assets` via foreign key (`asset_id`) with total service cost tracking.
- **Analytics & Reports (`src/js/app.js`):** Lifetime KPIs (Total Expenses, Total Income, Net Balance) and 3 Chart.js charts.
- **User Profile & Settings (`#view-profile`):** Two-column Bento hub with gradient identity hero card, one-click **Copy Supabase Auth UID**, and a structured *Database & Security* trust card.

### Exploratory Data Analysis (EDA) Lab (`src/js/modules/edaLab.js`)
- **Studio Hero & Toolbar:** Gradient header with **Run Cleaning Audit**, **Download CSV**, and drag-and-drop **Upload Custom CSV** controls.
- **Color-Coded KPIs & Audit Scorecard:** Tracks 1,100 records, 40 columns, cumulative spend (`₹2,540,288.79`), and time horizon (`2025-10-01` to `2026-10-19`), plus a 4-pill *Audit Health Scorecard* (Missing Values, Duplicate Primary Keys, IQR Outliers, 3NF Integrity).
- **Parametric Descriptive Statistics:** Color-coded 7-column table (`Count`, `Mean`, `Median`, `Std Dev`, `Min`, `Max`) with skewness guidance.
- **4 Interactive Visualizations & 50/30/20 Breakdown:** *Monthly Expenditure Trend* (gradient line/area), *Spending by Category* (doughnut), *Payment Mode Share* (horizontal bar), and *Need Classification* (Essential vs. Non-Essential doughnut + 50/30/20 financial health panel), plus a searchable, paginated dataset browser.

### Dedicated Team & Contributions Page (`#view-team`)
- Accessible directly from the sidebar (`👥 Team & Contributions`), showcasing each contributor's monogram avatar, PRN/Roll Number, role badge, and technical contributions.

---

## 3. Team Members & Contributions

| Team Member | PRN / Roll Number | Role | Key Contributions |
| :--- | :--- | :--- | :--- |
| **Sihab Shaikh** | `SCFU425037` | Frontend & EDADV | Core frontend structure/modules and Exploratory Data Analysis & Visualization (EDADV) lab and analytics charts |
| **Sagar Chityal** | `SCFU425049` | Frontend Contribution | Redesigned landing/auth screen, Bento-grid Dashboard Overview, Profile page, Team page, EDA Lab UI polish, and Vercel frontend setup |
| **MD Razi Attar** | `SCFU425051` | Backend, DBMS & Frontend | PostgreSQL/Supabase 3NF database design, Row Level Security (RLS) policies, backend data flow, and supporting frontend work |

---

## 4. Database Architecture & Security

LifeDesk uses **PostgreSQL** hosted on **Supabase Cloud**, normalized to **Third Normal Form (3NF)** to eliminate insertion, update, and deletion anomalies:

```
                   +------------------------+
                   |   auth.users (Supabase)|
                   +------------------------+
                               | 1:1 (handle_new_user trigger)
                               v
                     +-------------------+
                     | public.profiles   |
                     +-------------------+
                               |
    +--------------+-----------+-----------+--------------+--------------+
    | 1:N          | 1:N                   | 1:N          | 1:N          | 1:N
    v              v                       v              v              v
[assets]      [documents]             [expenses]       [bills]     [reminders]
    | 1:N (ON DELETE SET NULL)
    v
[maintenance]
```

- **Row Level Security (RLS):** Enabled on all 7 tables (`profiles`, `assets`, `documents`, `expenses`, `bills`, `reminders`, `maintenance`). Every policy enforces strict user isolation:
  ```sql
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)
  ```
- **SQL Setup Files:** Use [`sql/database_schema.sql`](sql/database_schema.sql) for a fresh Supabase setup (matching the frontend `*_id` primary keys) or [`sql/database_migration_existing.sql`](sql/database_migration_existing.sql) and [`sql/database_verification.sql`](sql/database_verification.sql) for updating an existing database.

---

## 5. Project Directory Structure

```
LifeDesk_P_Fresh/
├── index.html                           # SPA shell (Auth, 10+ views, 7 modals)
├── package.json                         # Vite, @supabase/supabase-js, Chart.js
├── vite.config.js                       # Vite dev server config (port 5173)
├── vercel.json                          # Vercel Services config (app -> Vite)
├── .env.example                         # Environment variable template
├── public/data/lifedesk_dataset.csv     # 1,100-row dataset served to EDA Lab
├── sql/                                 # PostgreSQL 3NF schemas, RLS, migration & audit scripts
├── src/
│   ├── css/                             # main.css, layout.css, components.css, modules.css
│   └── js/
│       ├── config/supabase.js           # Supabase client & env validation
│       ├── auth/                        # authService.js, authUI.js
│       ├── charts/dashboardCharts.js    # Chart.js Donut, Bar & Pie charts
│       ├── modules/                     # dashboard, expenses, assets, documents, bills, reminders, maintenance, demoData, edaLab
│       ├── utils/                       # dom.js, formatters.js
│       ├── router.js                    # Client-side view router
│       └── app.js                       # Application bootstrap & state wiring
├── eda/
│   ├── requirements.txt                 # pandas, numpy, matplotlib, seaborn, jupyter
│   ├── export_data.py                   # SHA-256 PII anonymizer utility
│   ├── lifedesk_eda.ipynb               # Offline Jupyter EDA notebook
│   └── sample_data/                     # Raw & anonymized 1,100-row CSV datasets
└── project-documentation/               # Detailed technical report, architecture, DB, API & setup docs
```

---

## 6. Local Setup & Vercel Deployment

### Local Development
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Supabase project keys (**Project Settings → API**):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-anon-key-here
   ```
   *(Never commit `.env.local` or expose your `service_role` secret key in the frontend.)*
3. **Set up Supabase SQL:** Run [`sql/database_schema.sql`](sql/database_schema.sql) in your Supabase **SQL Editor**.
4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` (or click **Explore Demo Mode** to test without Supabase keys).

### Offline EDA Notebook (Optional)
```bash
py -m pip install -r eda/requirements.txt
py eda/export_data.py
jupyter notebook eda/lifedesk_eda.ipynb
```

### Deploying on Vercel
1. Connect the repository to **Vercel** (configured via [`vercel.json`](vercel.json) with `"framework": "vite"`).
2. In **Vercel Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. If deploying from a branch or pull request, authorize the pull request / branch deployment in Vercel if prompted, then trigger a production build (`vite build`).
