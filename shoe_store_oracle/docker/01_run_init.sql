-- ============================================================================
-- CHẠY LẦN ĐẦU TIÊN: ĐẶT MẬT KHẨU SYSTEM + DỰNG TABLESPACE, USER, 24 BẢNG & SEED
-- ============================================================================

WHENEVER SQLERROR EXIT SQL.SQLCODE
SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- Đồng bộ mật khẩu SYSTEM & SYS (tránh trường hợp -faststart bỏ qua ORACLE_PASSWORD)
ALTER SESSION SET CONTAINER = CDB$ROOT;
ALTER USER system IDENTIFIED BY "SystemPassword_2026";

-- 1. Chuyển vào FREEPDB1 tạo Tablespace TS_SHOE_DATA & User SHOE_USER
ALTER SESSION SET CONTAINER = FREEPDB1;
@/opt/shoe_sql/01_setup_tablespace_user.sql

-- 2. Đăng nhập bằng SHOE_USER để dựng 24 bảng, Triggers, Package, Views & Seed Data
CONNECT shoe_user/ShoeUser_2026@//localhost:1521/FREEPDB1
SET DEFINE OFF
SET SERVEROUTPUT ON

@/opt/shoe_sql/02_schema_tables_indexes.sql
@/opt/shoe_sql/03_logic_triggers_packages_views.sql
@/opt/shoe_sql/04_seed_data_and_demo.sql
