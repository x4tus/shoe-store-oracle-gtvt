-- ============================================================================
-- HỌC PHẦN: CÔNG NGHỆ ORACLE - ĐH GIAO THÔNG VẬN TẢI (KHOA CNTT)
-- ĐỀ SỐ 3 : HỆ THỐNG QUẢN LÝ BÁN HÀNG GIÀY THỂ THAO
-- FILE 08 : QUẢN LÝ TABLESPACE, DATAFILE & KHÔI PHỤC DATAFILE BỊ MẤT (RMAN)
--           (MỤC 4.2 TRONG THANG ĐIỂM 5Đ QUẢN TRỊ CSDL ORACLE)
--
-- THIẾT KẾ AN TOÀN TUYỆT ĐỐI CHO NHÓM:
--   + Sử dụng một tablespace thực hành riêng `TS_SHOE_LAB` để demo Thêm / Sửa /
--     Bật tắt Autoextend / Di chuyển Datafile / Xóa mất file & Khôi phục RMAN.
--   + KHÔNG ảnh hưởng tới `TS_SHOE_DATA` đang chạy Web Bán Hàng của nhóm!
--
-- NGƯỜI CHẠY: Đăng nhập `SYS AS SYSDBA` (hoặc `SYSTEM`) trên PDB `FREEPDB1`
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- Đảm bảo đang đứng trong FREEPDB1 (nếu chạy bằng SYS từ SQL*Plus)
-- ALTER SESSION SET CONTAINER = FREEPDB1;
SHOW CON_NAME;

-- ============================================================================
-- 1. TRUY VẤN THÔNG TIN TABLESPACE & DATAFILE (DUNG LƯỢNG ĐÃ DÙNG / CÒN TRỐNG)
-- ============================================================================

-- 1.1. Danh sách các Tablespace trong PDB hiện tại
SELECT tablespace_name,
       status,
       contents,
       extent_management,
       segment_space_management,
       bigfile
  FROM dba_tablespaces
 ORDER BY tablespace_name;

-- 1.2. Chi tiết các Datafiles và chế độ tự động mở rộng (AUTOEXTENSIBLE)
SELECT tablespace_name,
       file_id,
       file_name,
       ROUND(bytes / 1024 / 1024, 2)     AS size_mb,
       autoextensible,
       ROUND(increment_by * (SELECT value FROM v$parameter WHERE name = 'db_block_size') / 1024 / 1024, 2) AS next_mb,
       ROUND(maxbytes / 1024 / 1024, 2)  AS max_size_mb,
       online_status
  FROM dba_data_files
 ORDER BY tablespace_name, file_id;

-- 1.3. Thống kê dung lượng Tổng - Đã sử dụng - Còn trống - % Sử dụng của từng Tablespace
WITH df AS (
    SELECT tablespace_name,
           SUM(bytes) AS total_bytes
      FROM dba_data_files
     GROUP BY tablespace_name
),
fs AS (
    SELECT tablespace_name,
           SUM(bytes) AS free_bytes
      FROM dba_free_space
     GROUP BY tablespace_name
)
SELECT df.tablespace_name,
       ROUND(df.total_bytes / 1024 / 1024, 2)                           AS tong_dung_luong_mb,
       ROUND((df.total_bytes - NVL(fs.free_bytes, 0)) / 1024 / 1024, 2) AS da_su_dung_mb,
       ROUND(NVL(fs.free_bytes, 0) / 1024 / 1024, 2)                    AS con_trong_mb,
       ROUND((df.total_bytes - NVL(fs.free_bytes, 0)) * 100 / df.total_bytes, 2) AS ty_le_su_dung_pct
  FROM df
  LEFT JOIN fs ON df.tablespace_name = fs.tablespace_name
 ORDER BY ty_le_su_dung_pct DESC;

-- ============================================================================
-- 2. THÊM, SỬA TABLESPACE & THÊM DATAFILE MỚI (TRÊN TS_SHOE_LAB)
-- ============================================================================
DECLARE
    v_dir VARCHAR2(512);
BEGIN
    SELECT REGEXP_SUBSTR(file_name, '^.*[/\\]')
      INTO v_dir
      FROM dba_data_files
     WHERE tablespace_name = 'TS_SHOE_DATA'
       AND ROWNUM = 1;

    -- Tạo mới tablespace TS_SHOE_LAB với datafile đầu tiên 20MB
    EXECUTE IMMEDIATE
        'CREATE TABLESPACE ts_shoe_lab ' ||
        'DATAFILE ''' || v_dir || 'ts_shoe_lab01.dbf'' SIZE 20M ' ||
        'AUTOEXTEND ON NEXT 5M MAXSIZE 200M';

    -- Sửa tablespace: Thêm datafile thứ 2 vào TS_SHOE_LAB
    EXECUTE IMMEDIATE
        'ALTER TABLESPACE ts_shoe_lab ' ||
        'ADD DATAFILE ''' || v_dir || 'ts_shoe_lab02.dbf'' SIZE 20M ' ||
        'AUTOEXTEND ON NEXT 5M MAXSIZE 200M';

    -- Thay đổi kích thước (RESIZE) của datafile thứ nhất lên 30MB
    EXECUTE IMMEDIATE
        'ALTER DATABASE DATAFILE ''' || v_dir || 'ts_shoe_lab01.dbf'' RESIZE 30M';

    DBMS_OUTPUT.PUT_LINE('[OK] Đã tạo TS_SHOE_LAB gồm 2 datafiles tại: ' || v_dir);
END;
/

-- Tạo 1 bảng dữ liệu mẫu lưu trên TS_SHOE_LAB để lát nữa kiểm chứng Move & Recovery
CREATE TABLE shoe_user.bang_test_datafile (
    id      NUMBER PRIMARY KEY,
    ghi_chu VARCHAR2(100 CHAR)
) TABLESPACE ts_shoe_lab;

INSERT INTO shoe_user.bang_test_datafile VALUES (1, 'Dữ liệu kiểm chứng trước khi Move & Khôi phục Datafile');
INSERT INTO shoe_user.bang_test_datafile VALUES (2, 'Đề số 3 - Quản lý bán hàng giày thể thao ĐH GTVT');
COMMIT;

-- ============================================================================
-- 3. BẬT / TẮT TỰ ĐỘNG MỞ RỘNG (AUTOEXTEND) CỦA 1 DATAFILE
-- ============================================================================

-- 3.1. TẮT tự động mở rộng (AUTOEXTEND OFF) trên datafile ts_shoe_lab01.dbf
DECLARE
    v_f1 VARCHAR2(600);
BEGIN
    SELECT file_name INTO v_f1
      FROM dba_data_files
     WHERE tablespace_name = 'TS_SHOE_LAB'
       AND file_name LIKE '%ts_shoe_lab01.dbf';

    EXECUTE IMMEDIATE 'ALTER DATABASE DATAFILE ''' || v_f1 || ''' AUTOEXTEND OFF';
    DBMS_OUTPUT.PUT_LINE('[OK] Đã TẮT AUTOEXTEND cho: ' || v_f1);
END;
/

-- Kiểm tra cột AUTOEXTENSIBLE đã chuyển thành 'NO'
SELECT file_name, ROUND(bytes/1024/1024, 2) AS size_mb, autoextensible
  FROM dba_data_files
 WHERE tablespace_name = 'TS_SHOE_LAB';

-- 3.2. BẬT LẠI tự động mở rộng (AUTOEXTEND ON)
DECLARE
    v_f1 VARCHAR2(600);
BEGIN
    SELECT file_name INTO v_f1
      FROM dba_data_files
     WHERE tablespace_name = 'TS_SHOE_LAB'
       AND file_name LIKE '%ts_shoe_lab01.dbf';

    EXECUTE IMMEDIATE 'ALTER DATABASE DATAFILE ''' || v_f1 || ''' AUTOEXTEND ON NEXT 10M MAXSIZE 300M';
    DBMS_OUTPUT.PUT_LINE('[OK] Đã BẬT LẠI AUTOEXTEND (NEXT 10M, MAX 300M) cho: ' || v_f1);
END;
/

SELECT file_name, autoextensible, ROUND(maxbytes/1024/1024, 2) AS max_mb
  FROM dba_data_files
 WHERE tablespace_name = 'TS_SHOE_LAB';

-- ============================================================================
-- 4. DI CHUYỂN VỊ TRÍ / ĐỔI TÊN DATAFILE (ONLINE DATAFILE MOVE - ORACLE 12c+)
--    Ưu điểm vượt trội: Di chuyển/đổi tên datafile NGAY KHI DATABASE ĐANG OPEN
--    mà không làm gián đoạn truy cập của người dùng Web!
-- ============================================================================
DECLARE
    v_dir     VARCHAR2(512);
    v_old_f2  VARCHAR2(600);
    v_new_f2  VARCHAR2(600);
BEGIN
    SELECT file_name, REGEXP_SUBSTR(file_name, '^.*[/\\]')
      INTO v_old_f2, v_dir
      FROM dba_data_files
     WHERE tablespace_name = 'TS_SHOE_LAB'
       AND file_name LIKE '%ts_shoe_lab02.dbf';

    -- Có thể trỏ sang ổ đĩa/thư mục khác (VD 'D:\oradata_new\ts_shoe_lab02.dbf')
    -- Ở đây đổi sang vị trí file mới trong cùng thư mục để chạy thành công trên mọi máy:
    v_new_f2 := v_dir || 'ts_shoe_lab02_moved.dbf';

    EXECUTE IMMEDIATE
        'ALTER DATABASE MOVE DATAFILE ''' || v_old_f2 || ''' TO ''' || v_new_f2 || '''';

    DBMS_OUTPUT.PUT_LINE('[OK] Đã di chuyển Online Datafile từ: ' || v_old_f2);
    DBMS_OUTPUT.PUT_LINE('     -> Sang vị trí mới             : ' || v_new_f2);
END;
/

-- Kiểm tra đường dẫn mới của datafile và dữ liệu bảng vẫn đọc bình thường
SELECT file_id, file_name, online_status
  FROM dba_data_files
 WHERE tablespace_name = 'TS_SHOE_LAB';

SELECT * FROM shoe_user.bang_test_datafile;

-- ============================================================================
-- 5. KỊCH BẢN KHÔI PHỤC DATAFILE BỊ MẤT BẰNG RMAN (RECOVERY MANAGER)
--    (Thực hiện từng bước trên Terminal / Command Prompt để chụp ảnh báo cáo)
-- ============================================================================
/*
-------------------------------------------------------------------------------
BƯỚC 5.1: BẬT CHẾ ĐỘ ARCHIVELOG CHO DATABASE (Chỉ cần làm 1 lần nếu DB đang NOARCHIVELOG)
Mở terminal gõ:  sqlplus / as sysdba
-------------------------------------------------------------------------------
ARCHIVE LOG LIST;
-- Nếu Database log mode là "No Archive Mode", chạy 4 lệnh sau để bật ARCHIVELOG:
SHUTDOWN IMMEDIATE;
STARTUP MOUNT;
ALTER DATABASE ARCHIVELOG;
ALTER DATABASE OPEN;
ALTER PLUGGABLE DATABASE freepdb1 OPEN;
ARCHIVE LOG LIST;   -- Xác nhận: Database log mode = Archive Mode

-------------------------------------------------------------------------------
BƯỚC 5.2: SAO LƯU (BACKUP) TABLESPACE BẰNG CÔNG CỤ RMAN
Mở terminal gõ:  rman target /
-------------------------------------------------------------------------------
BACKUP TABLESPACE freepdb1:ts_shoe_lab;
LIST BACKUP OF TABLESPACE freepdb1:ts_shoe_lab;

-------------------------------------------------------------------------------
BƯỚC 5.3: GIẢ LẬP SỰ CỐ MẤT DATAFILE TRÊN HỆ ĐIỀU HÀNH
-------------------------------------------------------------------------------
1. Trong SQL*Plus (`ALTER SESSION SET CONTAINER = FREEPDB1;`), đưa tablespace về OFFLINE
   (hoặc xóa trực tiếp file `ts_shoe_lab01.dbf` trên ổ đĩa khi Linux/Docker, trên Windows file đang mở sẽ bị OS lock nên ta OFFLINE IMMEDIATE rồi xóa file trên Windows Explorer / PowerShell):
     ALTER TABLESPACE ts_shoe_lab OFFLINE IMMEDIATE;
2. Ra ngoài Windows Explorer / Terminal xóa hẳn file `ts_shoe_lab01.dbf`!
3. Quay lại SQL*Plus thử bật ONLINE:
     ALTER TABLESPACE ts_shoe_lab ONLINE;
   -> Oracle sẽ báo lỗi mất datafile:
      ORA-01157: cannot identify/lock data file ... - see DBWR trace file
      ORA-01110: data file ...: '...ts_shoe_lab01.dbf'

-------------------------------------------------------------------------------
BƯỚC 5.4: KHÔI PHỤC (RESTORE & RECOVER) DATAFILE BỊ MẤT BẰNG RMAN
Mở terminal gõ:  rman target /
-------------------------------------------------------------------------------
RUN {
    RESTORE TABLESPACE freepdb1:ts_shoe_lab;
    RECOVER TABLESPACE freepdb1:ts_shoe_lab;
    SQL 'ALTER PLUGGABLE DATABASE freepdb1 TABLESPACE ts_shoe_lab ONLINE';
}

-------------------------------------------------------------------------------
BƯỚC 5.5: KIỂM CHỨNG DỮ LIỆU ĐÃ PHỤC HỒI 100% KHÔNG MẤT BẢN GHI NÀO
Trong SQL*Plus / SQL Developer (trên FREEPDB1):
-------------------------------------------------------------------------------
SELECT tablespace_name, status FROM dba_tablespaces WHERE tablespace_name = 'TS_SHOE_LAB';
SELECT * FROM shoe_user.bang_test_datafile;
*/

-- ============================================================================
-- 6. XÓA TABLESPACE (SAU KHI ĐÃ DEMO & CHỤP ẢNH XONG)
--    (Bỏ comment 2 dòng dưới khi muốn xóa sạch tablespace thực hành TS_SHOE_LAB)
-- ============================================================================
-- DROP TABLE shoe_user.bang_test_datafile PURGE;
-- DROP TABLESPACE ts_shoe_lab INCLUDING CONTENTS AND DATAFILES;
