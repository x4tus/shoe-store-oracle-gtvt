-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 01 : KHỞI TẠO TABLESPACE (TỰ DÒ ĐƯỜNG DẪN MỌI MÁY) VÀ USER SCHEMA
-- NGƯỜI CHẠY: Đăng nhập bằng SYSTEM (hoặc SYS AS SYSDBA) trên PDB FREEPDB1
--             (hoặc XEPDB1 nếu dùng Oracle XE) -> Nhấn F5 (Run Script)
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- Kiểm tra Pluggable Database hiện tại (phải là FREEPDB1 hoặc XEPDB1, không phải CDB$ROOT)
SHOW CON_NAME;

-- ----------------------------------------------------------------------------
-- [TÙY CHỌN] RESET SẠCH NẾU MUỐN CHẠY LẠI TỪ ĐẦU (bỏ dấu -- ở khối dưới)
-- ----------------------------------------------------------------------------
/*
BEGIN
    FOR s IN (SELECT sid, serial# FROM v$session WHERE username = 'SHOE_USER') LOOP
        EXECUTE IMMEDIATE 'ALTER SYSTEM KILL SESSION ''' || s.sid || ',' || s.serial# || ''' IMMEDIATE';
    END LOOP;
EXCEPTION WHEN OTHERS THEN NULL;
END;
/
DROP USER shoe_user CASCADE;
DROP TABLESPACE ts_shoe_data INCLUDING CONTENTS AND DATAFILES;
*/

-- ----------------------------------------------------------------------------
-- BƯỚC 1: TẠO TABLESPACE RIÊNG TS_SHOE_DATA
-- (Tự động dò thư mục datafile thực tế trên Windows / Linux / macOS Docker
--  để cả nhóm chạy trên máy nào cũng KHÔNG bị lỗi đường dẫn ORA-01119)
-- ----------------------------------------------------------------------------
DECLARE
    v_dir       VARCHAR2(512);
    v_file_path VARCHAR2(600);
    v_exists    NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_exists
      FROM dba_tablespaces
     WHERE tablespace_name = 'TS_SHOE_DATA';

    IF v_exists = 0 THEN
        SELECT REGEXP_SUBSTR(file_name, '^.*[/\\]')
          INTO v_dir
          FROM dba_data_files
         ORDER BY CASE WHEN tablespace_name = 'USERS' THEN 0 ELSE 1 END,
                  file_id
         FETCH FIRST 1 ROW ONLY;

        v_file_path := v_dir || 'ts_shoe_data01.dbf';

        EXECUTE IMMEDIATE
            'CREATE TABLESPACE ts_shoe_data ' ||
            'DATAFILE ''' || v_file_path || ''' ' ||
            'SIZE 100M AUTOEXTEND ON NEXT 20M MAXSIZE 2G ' ||
            'EXTENT MANAGEMENT LOCAL SEGMENT SPACE MANAGEMENT AUTO';

        DBMS_OUTPUT.PUT_LINE('[OK] Đã tạo tablespace TS_SHOE_DATA tại: ' || v_file_path);
    ELSE
        DBMS_OUTPUT.PUT_LINE('[SKIP] Tablespace TS_SHOE_DATA đã tồn tại.');
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- BƯỚC 2: TẠO USER SCHEMA SHOE_USER GÁN VÀO TS_SHOE_DATA
--   Username     : shoe_user
--   Password     : ShoeUser_2026
--   Port / PDB   : 1521 / FREEPDB1
-- ----------------------------------------------------------------------------
DECLARE
    v_exists NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_exists
      FROM dba_users
     WHERE username = 'SHOE_USER';

    IF v_exists = 0 THEN
        EXECUTE IMMEDIATE
            'CREATE USER shoe_user IDENTIFIED BY ShoeUser_2026 ' ||
            'DEFAULT TABLESPACE ts_shoe_data ' ||
            'TEMPORARY TABLESPACE temp ' ||
            'QUOTA UNLIMITED ON ts_shoe_data ' ||
            'ACCOUNT UNLOCK';
        DBMS_OUTPUT.PUT_LINE('[OK] Đã tạo user SHOE_USER thành công.');
    ELSE
        EXECUTE IMMEDIATE
            'ALTER USER shoe_user IDENTIFIED BY ShoeUser_2026 ' ||
            'DEFAULT TABLESPACE ts_shoe_data ' ||
            'QUOTA UNLIMITED ON ts_shoe_data ' ||
            'ACCOUNT UNLOCK';
        DBMS_OUTPUT.PUT_LINE('[OK] User SHOE_USER đã tồn tại -> Đã đồng bộ mật khẩu và quota.');
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- BƯỚC 3: CẤP QUYỀN THEO NGUYÊN TẮC LEAST PRIVILEGE (QUYỀN TỐI THIỂU)
-- ----------------------------------------------------------------------------
GRANT CREATE SESSION   TO shoe_user;
GRANT CREATE TABLE     TO shoe_user;
GRANT CREATE VIEW      TO shoe_user;
GRANT CREATE SEQUENCE  TO shoe_user;
GRANT CREATE PROCEDURE TO shoe_user;
GRANT CREATE TRIGGER   TO shoe_user;
GRANT CREATE TYPE      TO shoe_user;

-- ----------------------------------------------------------------------------
-- BƯỚC 4: XÁC NHẬN KẾT QUẢ KHỞI TẠO
-- ----------------------------------------------------------------------------
SELECT tablespace_name, status, extent_management, segment_space_management
  FROM dba_tablespaces
 WHERE tablespace_name = 'TS_SHOE_DATA';

SELECT file_name, ROUND(bytes / 1024 / 1024, 2) AS size_mb, autoextensible
  FROM dba_data_files
 WHERE tablespace_name = 'TS_SHOE_DATA';

SELECT username, default_tablespace, temporary_tablespace, account_status
  FROM dba_users
 WHERE username = 'SHOE_USER';
