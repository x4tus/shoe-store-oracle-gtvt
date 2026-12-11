-- ============================================================================
-- HỌC PHẦN: CÔNG NGHỆ ORACLE - ĐH GIAO THÔNG VẬN TẢI (KHOA CNTT)
-- ĐỀ SỐ 3 : HỆ THỐNG QUẢN LÝ BÁN HÀNG GIÀY THỂ THAO
-- FILE 07 : QUẢN TRỊ INSTANCE ORACLE (MỤC 4.1 TRONG THANG ĐIỂM 5Đ QUẢN TRỊ)
--
-- LƯU Ý CÁCH CHẠY ĐỂ CHỤP ẢNH BÁO CÁO & DEMO BẢO VỆ:
--   Các lệnh STARTUP / SHUTDOWN Instance yêu cầu chạy trên terminal SQL*Plus
--   bằng quyền tối cao SYSDBA (không chạy toàn file bằng F5 trong SQL Developer):
--     sqlplus / as sysdba
-- ============================================================================

-- ============================================================================
-- 1. KIỂM TRA TRẠNG THÁI INSTANCE, CDB VÀ PLUGGABLE DATABASE (FREEPDB1)
-- ============================================================================
SELECT instance_name, host_name, version, status, logins, database_status
  FROM v$instance;

SELECT name, open_mode, log_mode, cdb
  FROM v$database;

SHOW PDBS;

-- ============================================================================
-- 2. MINH HỌA CÁC CHẾ ĐỘ SHUTDOWN & STARTUP DATABASE (TRÊN CDB$ROOT)
--    Chạy từng lệnh trong `sqlplus / as sysdba` và chụp màn hình từng bước:
-- ============================================================================

/*
-- [A] 4 chế độ tắt Instance (từ an toàn nhất đến khẩn cấp nhất):
--   1. SHUTDOWN NORMAL        : Chờ tất cả user tự ngắt kết nối (ít dùng thực tế).
--   2. SHUTDOWN TRANSACTIONAL : Chờ các giao dịch đang dở COMMIT/ROLLBACK xong rồi ngắt.
--   3. SHUTDOWN IMMEDIATE     : Hủy giao dịch chưa commit (rollback), ngắt session, đóng DB sạch (CHUẨN DÙNG THỰC TẾ).
--   4. SHUTDOWN ABORT         : Tắt cưỡng bức ngay lập tức (lần bật sau Oracle tự chạy Instance Recovery).

SHUTDOWN IMMEDIATE;

-- [B] 3 giai đoạn khởi động Instance tuần tự (NOMOUNT -> MOUNT -> OPEN):

-- Giai đoạn 1: NOMOUNT (Chỉ đọc spfile/pfile, cấp phát vùng nhớ SGA & bật Background Processes)
STARTUP NOMOUNT;
SELECT instance_name, status FROM v$instance;   -- Kết quả: STARTED

-- Giai đoạn 2: MOUNT (Đọc Control Files, xác định vị trí Datafiles & Redo Log Files nhưng chưa mở cho user)
ALTER DATABASE MOUNT;
SELECT instance_name, status FROM v$instance;   -- Kết quả: MOUNTED

-- Giai đoạn 3: OPEN (Mở toàn bộ Datafiles & Online Redo Logs, sẵn sàng cho người dùng kết nối)
ALTER DATABASE OPEN;
SELECT instance_name, status FROM v$instance;   -- Kết quả: OPEN

-- Mở luôn Pluggable Database FREEPDB1 (nếu chưa tự động mở):
ALTER PLUGGABLE DATABASE freepdb1 OPEN;
ALTER PLUGGABLE DATABASE freepdb1 SAVE STATE;   -- Lưu trạng thái tự động OPEN cùng CDB ở các lần sau
SHOW PDBS;
*/

-- ============================================================================
-- 3. MINH HỌA CHẾ ĐỘ READ ONLY (CHỈ ĐỌC - CHẶN MỌI THAO TÁC GHI DỮ LIỆU)
--    (Thực hiện trên Pluggable Database FREEPDB1 cực nhanh & an toàn)
-- ============================================================================

/*
-- Bước 3.1: Đóng FREEPDB1 và mở lại ở chế độ READ ONLY
ALTER PLUGGABLE DATABASE freepdb1 CLOSE IMMEDIATE;
ALTER PLUGGABLE DATABASE freepdb1 OPEN READ ONLY;
SHOW PDBS;   -- Cột OPEN_MODE hiển thị: READ ONLY

-- Bước 3.2: Kiểm chứng chặn ghi dữ liệu (chuyển vào FREEPDB1 thử cập nhật -> Báo lỗi ORA-16000)
ALTER SESSION SET CONTAINER = FREEPDB1;
UPDATE shoe_user.thuong_hieu SET mo_ta = 'Test Read Only' WHERE ma_th = 1;
-- Oracle sẽ báo lỗi: ORA-16000: database or pluggable database open for read-only access

-- Bước 3.3: Đưa FREEPDB1 trở lại chế độ hoạt động bình thường (READ WRITE)
ALTER SESSION SET CONTAINER = CDB$ROOT;
ALTER PLUGGABLE DATABASE freepdb1 CLOSE IMMEDIATE;
ALTER PLUGGABLE DATABASE freepdb1 OPEN READ WRITE;
SHOW PDBS;   -- Cột OPEN_MODE hiển thị: READ WRITE
*/

-- ============================================================================
-- 4. MINH HỌA CHẾ ĐỘ RESTRICTED SESSION (CHẾ ĐỘ BẢO TRÌ - CHẶN USER THƯỜNG)
--    Chỉ những tài khoản có quyền RESTRICTED SESSION (DBA) mới đăng nhập được!
-- ============================================================================

/*
-- Bước 4.1: Chuyển vào FREEPDB1 và bật chế độ Restricted Session
ALTER SESSION SET CONTAINER = FREEPDB1;
ALTER SYSTEM ENABLE RESTRICTED SESSION;

SELECT instance_name, logins FROM v$instance;   -- Cột LOGINS hiển thị: RESTRICTED

-- Bước 4.2: Lúc này mở cửa sổ khác đăng nhập `shoe_user/ShoeUser_2026@//localhost:1521/FREEPDB1`
-- -> Sẽ bị chặn ngay với lỗi: ORA-01035: ORACLE only available to users with RESTRICTED SESSION privilege

-- (Tùy chọn) Nếu muốn tạm cấp quyền đăng nhập trong lúc bảo trì cho shoe_user:
-- GRANT RESTRICTED SESSION TO shoe_user;
-- REVOKE RESTRICTED SESSION FROM shoe_user;

-- Bước 4.3: Tắt chế độ bảo trì, cho phép mọi user kết nối lại bình thường
ALTER SYSTEM DISABLE RESTRICTED SESSION;
SELECT instance_name, logins FROM v$instance;   -- Cột LOGINS hiển thị: ALLOWED
*/
