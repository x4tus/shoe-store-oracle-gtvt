-- ============================================================================
-- TIỆN ÍCH CHO NHÓM DEV WEB: XÓA SẠCH TOÀN BỘ OBJECT TRONG SHOE_USER ĐỂ CÀI LẠI
-- NGƯỜI CHẠY: SHOE_USER (KHÔNG CẦN quyền SYSTEM!) -> Nhấn F5 trong SQL Developer
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

BEGIN
    -- 1. Xóa toàn bộ Views
    FOR r IN (SELECT view_name FROM user_views) LOOP
        EXECUTE IMMEDIATE 'DROP VIEW "' || r.view_name || '"';
    END LOOP;

    -- 2. Xóa toàn bộ Packages, Procedures, Functions
    FOR r IN (
        SELECT object_name, object_type
          FROM user_objects
         WHERE object_type IN ('PACKAGE', 'PROCEDURE', 'FUNCTION')
    ) LOOP
        EXECUTE IMMEDIATE 'DROP ' || r.object_type || ' "' || r.object_name || '"';
    END LOOP;

    -- 3. Xóa toàn bộ Bảng kèm khóa ngoại (CASCADE CONSTRAINTS PURGE)
    FOR r IN (SELECT table_name FROM user_tables) LOOP
        EXECUTE IMMEDIATE 'DROP TABLE "' || r.table_name || '" CASCADE CONSTRAINTS PURGE';
    END LOOP;

    -- 4. Xóa toàn bộ Sequences độc lập còn lại (không phải sequence tự sinh của IDENTITY)
    FOR r IN (
        SELECT sequence_name
          FROM user_sequences
         WHERE sequence_name NOT LIKE 'ISEQ$$_%'
    ) LOOP
        EXECUTE IMMEDIATE 'DROP SEQUENCE "' || r.sequence_name || '"';
    END LOOP;

    DBMS_OUTPUT.PUT_LINE('[OK] Đã dọn sạch toàn bộ schema SHOE_USER. Hãy chạy tiếp file 02 -> 03 -> 04!');
END;
/
