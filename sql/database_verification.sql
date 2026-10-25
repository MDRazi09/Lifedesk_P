-- ====================================================================
-- LifeDesk - Database Post-Migration Verification Script
-- Run this in Supabase SQL Editor after running the migration.
-- ====================================================================

-- 1. VERIFY ALL REQUIRED COLUMNS EXIST
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND (
    (table_name = 'assets' AND column_name IN ('asset_id', 'user_id', 'asset_name', 'category', 'purchase_date', 'purchase_price', 'warranty_end_date', 'notes'))
    OR (table_name = 'expenses' AND column_name IN ('expense_id', 'user_id', 'amount', 'type', 'category', 'expense_date', 'payment_mode', 'note'))
    OR (table_name = 'documents' AND column_name IN ('document_id', 'user_id', 'document_name', 'category', 'issue_date', 'expiry_date', 'notes'))
    OR (table_name = 'bills' AND column_name IN ('bill_id', 'user_id', 'bill_name', 'amount', 'due_date', 'status', 'category', 'notes'))
    OR (table_name = 'reminders' AND column_name IN ('reminder_id', 'user_id', 'title', 'due_date', 'priority', 'status', 'notes'))
    OR (table_name = 'maintenance' AND column_name IN ('maintenance_id', 'user_id', 'asset_id', 'service_date', 'description', 'cost'))
    OR (table_name = 'profiles' AND column_name IN ('id', 'full_name', 'created_at', 'updated_at'))
  )
ORDER BY table_name, column_name;

-- 2. VERIFY RLS IS ACTIVE ON ALL 7 TABLES
SELECT 
  tablename, 
  rowsecurity AS rls_enabled 
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- 3. VERIFY ALL 7 USER ISOLATION POLICIES ARE ATTACHED
SELECT 
  tablename, 
  policyname, 
  cmd, 
  roles 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename;

-- 4. VERIFY TABLE GRANTS FOR AUTHENTICATED USERS
SELECT 
  table_name, 
  grantee, 
  string_agg(privilege_type, ', ') AS privileges
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' AND grantee = 'authenticated'
GROUP BY table_name, grantee
ORDER BY table_name;
