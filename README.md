# LifeDesk — Your Personal Management System
### Integrated Semester Project: Full Stack Development (FSD-1), DBMS & EDA/Data Visualization

[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Database-PostgreSQL%20(Supabase)-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Chart.js](https://img.shields.io/badge/Visualizations-Chart.js-FF6384?logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)
[![Python](https://img.shields.io/badge/EDA-Python%20%7C%20Pandas%20%7C%20Seaborn-3776AB?logo=python&logoColor=white)](https://pandas.pydata.org/)

---

## 1. Project Overview

**LifeDesk** is a personal management web application that consolidates everyday records—expenses, assets, critical documents, recurring bills, maintenance logs, and tasks—into a single, secure dashboard. 

The project satisfies all requirements for an **Integrated Semester Project**:
- **Database Management Systems (DBMS)**: Normalized to Third Normal Form (3NF) in PostgreSQL, enforcing relational integrity, check constraints, foreign keys, and Row Level Security (RLS).
- **Full Stack Development (FSD-1)**: Modern, responsive frontend built with Vite, vanilla JavaScript (ES Modules), CSS custom properties, and client-side routing.
- **Exploratory Data Analysis (EDA) & Data Visualization**: Interactive frontend charts with Chart.js, plus a Python-powered EDA suite with Pandas, Matplotlib, and Seaborn in a Jupyter Notebook.

---

## 2. System Architecture & Relational Design

The relational database is designed to eliminate update, insertion, and deletion anomalies through **3NF normalization**.

```
                   +------------------------+
                   |   auth.users (Supabase)|
                   +------------------------+
                               |
                               | 1:1
                               v
                     +-------------------+
                     | public.profiles   |
                     | id (PK, UUID)     |
                     | full_name, email  |
                     +-------------------+
                               |
        +----------------------+----------------------+----------------------+----------------------+
        | 1:N                  | 1:N                  | 1:N                  | 1:N                  | 1:N
        v                      v                      v                      v                      v
+----------------+     +----------------+     +----------------+     +----------------+     +----------------+
| public.assets  |     |public.documents|     |public.expenses |     |  public.bills  |     |public.reminders|
| id (PK, UUID)  |     | id (PK, UUID)  |     | id (PK, UUID)  |     | id (PK, UUID)  |     | id (PK, UUID)  |
| user_id (FK)   |     | user_id (FK)   |     | user_id (FK)   |     | user_id (FK)   |     | user_id (FK)   |
| asset_name     |     | document_name  |     | amount (>0)    |     | bill_name      |     | title          |
| category       |     | category       |     | type (Exp/Inc) |     | amount (>0)    |     | due_date       |
| purchase_price |     | issue_date     |     | category       |     | due_date       |     | priority       |
| warranty_end   |     | expiry_date    |     | expense_date   |     | status         |     | status         |
+----------------+     +----------------+     +----------------+     +----------------+     +----------------+
        | 1:N
        v
+--------------------+
|public.maintenance  |
| id (PK, UUID)      |
| user_id (FK)       |
| asset_id (FK)      |
| service_date, cost |
+--------------------+
```

### Relational Tables Summary
1. **`profiles`**: Stores profile information synchronized with `auth.users` via a PostgreSQL trigger (`handle_new_user`).
2. **`assets`**: Catalogs personal belongings (laptops, vehicles, appliances), purchase costs, and warranty expiration dates.
3. **`documents`**: Tracks essential papers (passports, driving licenses, insurance) with issue dates and expiry countdowns.
4. **`expenses`**: Tracks income and expenditures with category tagging, payment modes, and amounts.
5. **`bills`**: Manages recurring obligations (rent, electricity, subscriptions) and payment status (`Pending` vs `Paid`).
6. **`reminders`**: Daily tasks and deadlines with priority levels (`Low`, `Medium`, `High`) and completion toggles.
7. **`maintenance`**: Service logs and repair costs linked directly to an asset (`assets.id`).

### Row Level Security (RLS)
Every table has **RLS enabled** by default. Policies enforce:
```sql
CREATE POLICY "Users can manage their own data"
  ON <table> FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```
No user can query, insert, edit, or delete another user's private records.

---

## 3. Project Directory Structure

```
Project-1/
├── index.html                       # Single-page web application shell
├── package.json                     # Dependencies: Vite, @supabase/supabase-js, Chart.js
├── vite.config.js                   # Vite configuration (port 5173, dev server)
├── .gitignore                       # Protects .env.local, node_modules, and cache
├── .env.example                     # Safe template for environment variables
├── .env.local                       # Local Supabase credentials (never committed)
├── README.md                        # Project documentation & viva guide
├── sql/
│   └── schema.sql                   # Complete 3NF DDL schema, triggers, and RLS policies
├── src/
│   ├── css/
│   │   ├── main.css                 # CSS variables, typography, reset, utilities
│   │   ├── layout.css               # Sidebar, topbar, mobile drawer, responsive grid
│   │   ├── components.css           # Buttons, cards, tables, modals, badges, toasts
│   │   └── modules.css              # Module search bars, charts container, auth hero
│   └── js/
│       ├── config/
│       │   └── supabase.js          # Supabase client setup with safe env loading
│       ├── utils/
│       │   ├── dom.js               # Modal, toast notifications, loading spinners
│       │   └── formatters.js       # Currency (₹ INR), date formatting, badges
│       ├── auth/
│       │   ├── authService.js       # Supabase Auth: signUp, signIn, signOut, restore
│       │   └── authUI.js            # Auth forms, validation, and feedback banners
│       ├── modules/
│       │   ├── dashboard.js         # Dynamic KPIs, urgent alert cards, quick actions
│       │   ├── expenses.js          # Expenses & Income CRUD, category filters, totals
│       │   ├── assets.js            # Assets CRUD, warranty countdown, category filters
│       │   ├── documents.js         # Documents CRUD, expiry badges, search
│       │   ├── bills.js             # Bills CRUD, toggle status, overdue highlight
│       │   ├── reminders.js         # Reminders CRUD, checkbox done toggle, priorities
│       │   └── maintenance.js       # Maintenance CRUD linked to assets
│       ├── charts/
│       │   └── dashboardCharts.js   # Chart.js instances (doughnut, bars, pie)
│       ├── router.js                # Single-page view navigation & mobile toggle
│       └── app.js                   # Main application bootstrap orchestrator
└── eda/
    ├── requirements.txt             # pandas, matplotlib, seaborn, jupyter
    ├── export_data.py               # Documented script to anonymize and export data
    ├── lifedesk_eda.ipynb           # Complete Jupyter Notebook (cleaning, stats, plots, findings)
    └── sample_data/
        ├── lifedesk_dataset.csv     # Raw dataset
        └── anonymized_lifedesk_export.csv # Anonymized dataset for research & viva
```

---

## 4. Getting Started & Installation

### Step 1: Install Dependencies
Ensure you have **Node.js (v18+)** and **Python (v3.10+)** installed.
```bash
# In the project root:
npm install
```

### Step 2: Set Up Supabase Database
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard) and open your project.
2. Navigate to the **SQL Editor**.
3. Copy the entire contents of [`sql/schema.sql`](sql/schema.sql) and paste it into the editor.
4. Click **Run**. This will create the 7 tables, enable RLS, apply the security policies, and attach the user profile trigger.

### Step 3: Configure Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Open `.env.local` and add your project details from Supabase (`Project Settings > API`):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
   ```

### Step 4: Run the Web Application
```bash
npm run dev
```
Open your browser to `http://localhost:5173`.

### Step 5: Run the EDA Notebook (Optional / Assessment)
```bash
# Install Python packages
py -m pip install -r eda/requirements.txt

# Run the anonymizer script
py eda/export_data.py

# Launch Jupyter Notebook
jupyter notebook eda/lifedesk_eda.ipynb
```

---

## 5. Academic Viva & Presentation Cheat Sheet

| Question | Answer for Evaluators |
| :--- | :--- |
| **What is LifeDesk?** | A centralized personal management system designed to track documents, warranties, expenses, bills, and tasks in one place. |
| **Where is DBMS demonstrated?** | PostgreSQL on Supabase with 7 normalized tables (3NF), foreign key cascades, check constraints (`amount > 0`), and Row Level Security (RLS). |
| **How is FSD-1 demonstrated?** | Modern responsive single-page web app built with Vite, vanilla JavaScript ES modules, CSS custom properties, asynchronous Supabase API integration, and Chart.js visualizations. |
| **How is EDA demonstrated?** | A Jupyter Notebook inspecting 1,100 records for duplicates and nulls, generating descriptive statistics, and plotting distributions using Seaborn/Matplotlib. |
| **How are user records protected?** | Sensitive passwords are never stored in custom tables (handled by Supabase Auth). RLS policies ensure queries are restricted to `auth.uid() = user_id`. |
| **Why use Chart.js on the frontend?** | Chart.js provides hardware-accelerated HTML5 Canvas charts that dynamically re-render based on real database records. |
