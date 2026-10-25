# LifeDesk — Database Setup & Migration Guide

This guide explains how to configure your Supabase PostgreSQL database for LifeDesk.

---

## 📁 SQL Files Overview

| File | Purpose | When to Use |
| :--- | :--- | :--- |
| **`sql/database_migration_existing.sql`** | **Recommended for your current database**: Adds missing columns (`notes`, `payment_mode`, `type`, `category`), grants table permissions, and activates RLS. | **Run this now** on your existing Supabase project. It preserves all existing tables and data! |
| **`sql/database_verification.sql`** | Runs quick verification queries to confirm all columns, RLS policies, and grants are active. | Run **after** applying the migration. |
| **`sql/database_schema.sql`** | Full schema definition for a brand-new database from scratch. | Use only if setting up a fresh Supabase project in the future. |
| **`sql/database_audit.sql`** | Read-only inspection script. | Use to inspect constraints, triggers, and table structures. |
| **`sql/database_rls_policies.sql`** | Isolated RLS grants and policies. | Included in the migration file; provided here as standalone reference. |

---

## 🚀 Step-by-Step Instructions

### Step 1: Open Your Supabase Project
1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Click on your project (**`tnulltecmwvslxqnzxxg`**).
3. In the left-hand navigation sidebar, click on the **SQL Editor** icon (represented by `>_`).

### Step 2: Run the Non-Destructive Migration
1. In the SQL Editor, click **+ New Query**.
2. Open [`sql/database_migration_existing.sql`](database_migration_existing.sql) in your project folder.
3. Copy the entire contents of `database_migration_existing.sql` and paste them into the SQL Editor.
4. Click the green **Run** button (or press `Ctrl + Enter`).
5. You should see: `Success. No rows returned`.

### Step 3: Verify the Changes
1. In the SQL Editor, open another query tab.
2. Copy the contents of [`sql/database_verification.sql`](database_verification.sql) and paste them into the editor.
3. Click **Run**.
4. Review the results:
   - All columns (`notes`, `payment_mode`, `type`, etc.) will show under their respective tables.
   - All 7 tables will have `rls_enabled: true`.
   - All 7 user policies will be active.
   - `authenticated` role will show privileges: `INSERT, SELECT, UPDATE, DELETE, ...`.

---

## 🔒 Security & Data Integrity Guarantees
- **No Data Loss**: The migration only uses `ADD COLUMN IF NOT EXISTS`. No tables or existing rows are dropped.
- **Strict User Isolation**: All tables have Row Level Security (RLS) active with `auth.uid() = user_id`.
- **Zero Secret Key Exposure**: The web frontend only uses your public publishable key; the database enforces all security at the PostgreSQL level.
