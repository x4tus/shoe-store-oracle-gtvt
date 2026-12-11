-- ============================================================================
-- SCRIPT TỰ ĐỘNG KHỞI TẠO IDEMPOTENT CHO DOCKER (HỖ TRỢ CẢ -faststart + VOLUME)
-- Gắn vào /container-entrypoint-startdb.d/ để luôn tự động chạy lần đầu khi
-- SHOE_USER chưa tồn tại, và bỏ qua tức thì ở các lần khởi động sau.
-- ============================================================================

WHENEVER SQLERROR EXIT SQL.SQLCODE
SET ECHO OFF
SET VERIFY OFF
SET FEEDBACK ON
SET SERVEROUTPUT ON

ALTER SESSION SET CONTAINER = FREEPDB1;

COLUMN next_script NEW_VALUE next_script NOPRINT
SELECT CASE
           WHEN EXISTS (SELECT 1 FROM dba_users WHERE username = 'SHOE_USER')
           THEN '/opt/shoe_sql/docker/00_noop.sql'
           ELSE '/opt/shoe_sql/docker/01_run_init.sql'
       END AS next_script
  FROM dual;

@&next_script

EXIT;
