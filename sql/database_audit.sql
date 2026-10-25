-- ====================================================================
-- LifeDesk - Comprehensive Database Audit & Inspection Script
-- SAFE: Read-only inspection queries. Does not modify or drop data.
-- Run in Supabase SQL Editor to inspect complete schema metadata.
-- ====================================================================

-- 1. LIST ALL TABLES IN PUBLIC SCHEMA
SELECT 
  table_name,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = t.table_name) AS column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. DETAILED COLUMN DEFINITIONS (DATA TYPE, NULLABLE, DEFAULT)
SELECT 
  table_name,
  ordinal_position,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- 3. PRIMARY KEYS & UNIQUE CONSTRAINTS
SELECT
  tc.table_name, 
  tc.constraint_name, 
  tc.constraint_type, 
  kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_schema = 'public' AND tc.constraint_type IN ('PRIMARY KEY', 'UNIQUE')
ORDER BY tc.table_name, tc.constraint_type, kcu.ordinal_position;

-- 4. FOREIGN KEY RELATIONSHIPS
SELECT
  tc.table_name AS source_table,
  kcu.column_name AS foreign_key_column,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  rc.delete_rule,
  rc.update_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints rc 
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
ORDER BY tc.table_name;

-- 5. CHECK CONSTRAINTS
SELECT
  tc.table_name,
  tc.constraint_name,
  cc.check_clause
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc
  ON tc.constraint_name = cc.constraint_name
WHERE tc.table_schema = 'public' AND tc.constraint_type = 'CHECK'
ORDER BY tc.table_name;

-- 6. INDEXES
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 7. ROW LEVEL SECURITY (RLS) STATUS ON TABLES
SELECT
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 8. ACTIVE RLS POLICIES
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 9. TABLE PERMISSIONS & ROLE GRANTS
SELECT 
  table_name, 
  grantee, 
  privilege_type 
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'postgres', 'service_role')
ORDER BY table_name, grantee, privilege_type;

-- 10. DATABASE TRIGGERS
SELECT
  event_object_table AS table_name,
  trigger_name,
  event_manipulation AS event,
  action_statement,
  action_timing
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- 11. RECORD COUNTS ACROSS ALL PUBLIC TABLES
SELECT 
  'expenses' AS table_name, count(*) AS row_count FROM public.expenses
UNION ALL
SELECT 'assets', count(*) FROM public.assets
UNION ALL
SELECT 'documents', count(*) FROM public.documents
UNION ALL
SELECT 'bills', count(*) FROM public.bills
UNION ALL
SELECT 'reminders', count(*) FROM public.reminders
UNION ALL
SELECT 'maintenance', count(*) FROM public.maintenance
UNION ALL
SELECT 'profiles', count(*) FROM public.profiles;
