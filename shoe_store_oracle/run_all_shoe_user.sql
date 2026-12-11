-- ============================================================================
-- MASTER SCRIPT: CHẠY TRỌN BỘ SCHEMA + LOGIC + DỮ LIỆU MẪU BẰNG 1 LỆNH
-- CÁCH DÙNG TRONG SQL*PLUS / SQLcl (đứng tại thư mục shoe_store_oracle):
--   sqlplus shoe_user/ShoeUser_2026@//localhost:1521/FREEPDB1 @run_all_shoe_user.sql
-- ============================================================================

SET DEFINE OFF
SET SERVEROUTPUT ON

PROMPT >>> [1/4] Dọn sạch schema SHOE_USER cũ (nếu có)...
@@00_reset_shoe_schema.sql

PROMPT >>> [2/4] Khởi tạo 24 bảng chuẩn 3NF & Indexes...
@@02_schema_tables_indexes.sql

PROMPT >>> [3/4] Khởi tạo Triggers, Package PL/SQL & Views...
@@03_logic_triggers_packages_views.sql

PROMPT >>> [4/4] Nạp dữ liệu mẫu cho Web Bán Hàng & Bảo vệ...
@@04_seed_data_and_demo.sql

PROMPT >>> HOÀN TẤT 100%!
