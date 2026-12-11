-- ============================================================================
-- HỌC PHẦN: CÔNG NGHỆ ORACLE - ĐH GIAO THÔNG VẬN TẢI (KHOA CNTT)
-- ĐỀ SỐ 3 : HỆ THỐNG QUẢN LÝ BÁN HÀNG GIÀY THỂ THAO
-- FILE 09 : QUẢN TRỊ USER, PROFILE, CHỨC DANH (ROLE) & EXPORT/IMPORT DATA PUMP
--           (MỤC 4.3 & 4.4 TRONG THANG ĐIỂM 5Đ QUẢN TRỊ CSDL ORACLE)
--
-- NGƯỜI CHẠY: Đăng nhập `SYSTEM` (hoặc `SYS AS SYSDBA`) trên PDB `FREEPDB1`
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

SHOW CON_NAME;

-- ============================================================================
-- PHẦN 1: QUẢN TRỊ PROFILE BẢO MẬT, NGƯỜI DÙNG, PHÂN QUYỀN & CHỨC DANH (ROLE)
-- ============================================================================

-- 1.1. Dọn dẹp các đối tượng demo cũ (nếu chạy lại)
BEGIN
    FOR u IN (SELECT username FROM dba_users WHERE username IN ('NV_BANHANG01', 'NV_THUKHO01', 'NV_QUANLY01', 'SHOE_USER_BACKUP')) LOOP
        EXECUTE IMMEDIATE 'DROP USER ' || u.username || ' CASCADE';
    END LOOP;
    FOR r IN (SELECT role FROM dba_roles WHERE role IN ('ROLE_NV_BAN_HANG', 'ROLE_THU_KHO', 'ROLE_QUAN_LY')) LOOP
        EXECUTE IMMEDIATE 'DROP ROLE ' || r.role;
    END LOOP;
    FOR p IN (SELECT DISTINCT profile FROM dba_profiles WHERE profile = 'PRF_NHAN_VIEN_SHOE') LOOP
        EXECUTE IMMEDIATE 'DROP PROFILE ' || p.profile || ' CASCADE';
    END LOOP;
END;
/

-- 1.2. Tạo PROFILE chính sách bảo mật mật khẩu & giới hạn tài nguyên phiên làm việc
CREATE PROFILE prf_nhan_vien_shoe LIMIT
    SESSIONS_PER_USER          5      -- Tối đa 5 kết nối đồng thời / 1 nhân viên
    IDLE_TIME                  30     -- Tự ngắt kết nối nếu treo máy quá 30 phút
    FAILED_LOGIN_ATTEMPTS      3      -- Nhập sai mật khẩu 3 lần liên tiếp -> Khóa tài khoản
    PASSWORD_LOCK_TIME         1/24   -- Thời gian khóa tạm: 1 giờ (1/24 ngày)
    PASSWORD_LIFE_TIME         90     -- Mật khẩu hết hạn sau 90 ngày
    PASSWORD_GRACE_TIME        7;     -- Cảnh báo đổi mật khẩu trước 7 ngày

-- Kiểm tra thông số Profile vừa tạo
SELECT profile, resource_name, resource_type, limit
  FROM dba_profiles
 WHERE profile = 'PRF_NHAN_VIEN_SHOE'
 ORDER BY resource_type, resource_name;

-- 1.3. Tạo các CHỨC DANH (ROLES) theo đúng nghiệp vụ cửa hàng giày
CREATE ROLE role_nv_ban_hang;
CREATE ROLE role_thu_kho;
CREATE ROLE role_quan_ly;

-- Chức danh Quản lý kế thừa quyền của cả Nhân viên bán hàng và Thủ kho
GRANT role_nv_ban_hang TO role_quan_ly;
GRANT role_thu_kho     TO role_quan_ly;

-- 1.4. Cấp quyền đối tượng (Object Privileges) của schema SHOE_USER cho từng chức danh
-- (a) Chức danh Nhân viên bán hàng: Xem sản phẩm, tạo/xử lý đơn hàng, thanh toán (cấm DELETE đơn, cấm xem lương/giá vốn)
GRANT SELECT ON shoe_user.thuong_hieu                  TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.danh_muc                     TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.mau_sac                      TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.kich_co                      TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.v_san_pham_web               TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.khuyen_mai                   TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON shoe_user.khach_hang   TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON shoe_user.dia_chi_kh   TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON shoe_user.don_hang     TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON shoe_user.chi_tiet_dh  TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON shoe_user.thanh_toan   TO role_nv_ban_hang;
GRANT SELECT ON shoe_user.v_don_hang_tong_hop          TO role_nv_ban_hang;
GRANT EXECUTE ON shoe_user.pkg_ban_hang                TO role_nv_ban_hang;

-- (b) Chức danh Thủ kho: Quản lý nhà cung cấp, phiếu nhập kho, tồn kho & nhật ký kho
GRANT SELECT ON shoe_user.san_pham                            TO role_thu_kho;
GRANT SELECT, UPDATE ON shoe_user.bien_the_sp                 TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON shoe_user.nha_cung_cap        TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON shoe_user.phieu_nhap          TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON shoe_user.chi_tiet_phieu_nhap TO role_thu_kho;
GRANT SELECT ON shoe_user.lich_su_kho                         TO role_thu_kho;
GRANT SELECT ON shoe_user.v_ton_kho_chi_tiet                  TO role_thu_kho;
GRANT EXECUTE ON shoe_user.pkg_ban_hang                       TO role_thu_kho;

-- (c) Chức danh Quản lý: Bổ sung quyền quản trị nhân sự, sản phẩm và xem báo cáo lợi nhuận gộp
GRANT SELECT, INSERT, UPDATE ON shoe_user.san_pham            TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON shoe_user.bien_the_sp         TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE, DELETE ON shoe_user.hinh_anh_sp TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON shoe_user.nhan_vien           TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON shoe_user.khuyen_mai          TO role_quan_ly;
GRANT SELECT ON shoe_user.v_doanh_thu_loi_nhuan_thang         TO role_quan_ly;
GRANT SELECT ON shoe_user.v_top_san_pham_ban_chay             TO role_quan_ly;
GRANT SELECT ON shoe_user.v_thong_ke_khach_hang               TO role_quan_ly;

-- 1.5. Tạo Người dùng (Users) gắn với Tablespace TS_SHOE_DATA, Profile và Chức danh
CREATE USER nv_banhang01 IDENTIFIED BY BanHang_2026
    DEFAULT TABLESPACE ts_shoe_data
    TEMPORARY TABLESPACE temp
    QUOTA 20M ON ts_shoe_data
    PROFILE prf_nhan_vien_shoe;

CREATE USER nv_thukho01 IDENTIFIED BY ThuKho_2026
    DEFAULT TABLESPACE ts_shoe_data
    TEMPORARY TABLESPACE temp
    QUOTA 20M ON ts_shoe_data
    PROFILE prf_nhan_vien_shoe;

CREATE USER nv_quanly01 IDENTIFIED BY QuanLy_2026
    DEFAULT TABLESPACE ts_shoe_data
    TEMPORARY TABLESPACE temp
    QUOTA 50M ON ts_shoe_data
    PROFILE prf_nhan_vien_shoe;

GRANT CREATE SESSION, role_nv_ban_hang TO nv_banhang01;
GRANT CREATE SESSION, role_thu_kho     TO nv_thukho01;
GRANT CREATE SESSION, role_quan_ly     TO nv_quanly01;

-- 1.6. Minh họa thao tác quản trị tài khoản: Đổi mật khẩu, Khóa / Mở khóa & Thu hồi quyền (REVOKE)
ALTER USER nv_banhang01 ACCOUNT LOCK;     -- Khóa tạm thời khi nhân viên nghỉ phép
SELECT username, account_status, profile FROM dba_users WHERE username = 'NV_BANHANG01';

ALTER USER nv_banhang01 ACCOUNT UNLOCK;   -- Mở khóa lại cho nhân viên
SELECT username, account_status, profile FROM dba_users WHERE username = 'NV_BANHANG01';

-- Minh họa cấp thêm quyền rồi thu hồi quyền (REVOKE)
GRANT CREATE VIEW TO nv_quanly01;
REVOKE CREATE VIEW FROM nv_quanly01;

-- 1.7. Các câu truy vấn kiểm tra User, Role và Phân quyền để chụp ảnh báo cáo
SELECT username, account_status, default_tablespace, profile, created
  FROM dba_users
 WHERE username IN ('SHOE_USER', 'NV_BANHANG01', 'NV_THUKHO01', 'NV_QUANLY01')
 ORDER BY username;

SELECT grantee, granted_role, admin_option, default_role
  FROM dba_role_privs
 WHERE grantee IN ('NV_BANHANG01', 'NV_THUKHO01', 'NV_QUANLY01', 'ROLE_QUAN_LY')
 ORDER BY grantee, granted_role;

SELECT grantee, table_name, privilege
  FROM dba_tab_privs
 WHERE grantee IN ('ROLE_NV_BAN_HANG', 'ROLE_THU_KHO', 'ROLE_QUAN_LY')
 ORDER BY grantee, table_name, privilege;

-- ============================================================================
-- PHẦN 2: MINH HỌA EXPORT & IMPORT 1 SCHEMA BẰNG ORACLE DATA PUMP (expdp/impdp)
-- ============================================================================

-- Bước 2.1: Tạo đối tượng DIRECTORY trong Oracle trỏ tới thư mục lưu file dump (.dmp)
-- (Tự động đặt cùng thư mục chứa datafile để hoạt động trên cả Windows, Linux & Docker!)
DECLARE
    v_dump_dir VARCHAR2(512);
BEGIN
    SELECT REGEXP_SUBSTR(file_name, '^.*[/\\]')
      INTO v_dump_dir
      FROM dba_data_files
     WHERE tablespace_name = 'TS_SHOE_DATA'
       AND ROWNUM = 1;

    EXECUTE IMMEDIATE 'CREATE OR REPLACE DIRECTORY dpump_shoe_dir AS ''' || v_dump_dir || '''';
    DBMS_OUTPUT.PUT_LINE('[OK] Đã tạo DIRECTORY DPUMP_SHOE_DIR trỏ tới: ' || v_dump_dir);
END;
/

GRANT READ, WRITE ON DIRECTORY dpump_shoe_dir TO shoe_user;
GRANT READ, WRITE ON DIRECTORY dpump_shoe_dir TO system;

SELECT directory_name, directory_path
  FROM dba_directories
 WHERE directory_name = 'DPUMP_SHOE_DIR';

/*
===============================================================================
BƯỚC 2.2: CHẠY LỆNH EXPORT SCHEMA `SHOE_USER` TRÊN TERMINAL / COMMAND PROMPT
(Lưu ý: `expdp` và `impdp` là tiện ích dòng lệnh của hệ điều hành, gõ ngoài CMD/PowerShell,
 hoặc nếu dùng Docker thì gõ: `docker exec -it shoe-store-oracle bash` rồi chạy lệnh dưới!)
===============================================================================

1) Lệnh EXPORT toàn bộ Schema SHOE_USER (24 bảng + dữ liệu + triggers + package + views):

   expdp shoe_user/ShoeUser_2026@//localhost:1521/FREEPDB1 ^
         schemas=SHOE_USER ^
         directory=DPUMP_SHOE_DIR ^
         dumpfile=shoe_user_backup.dmp ^
         logfile=exp_shoe_user.log ^
         reuse_dumpfiles=YES

   (Trên Linux / Docker thay dấu `^` xuống dòng bằng viết liền 1 dòng:
    expdp shoe_user/ShoeUser_2026@//localhost:1521/FREEPDB1 schemas=SHOE_USER directory=DPUMP_SHOE_DIR dumpfile=shoe_user_backup.dmp logfile=exp_shoe_user.log reuse_dumpfiles=YES)

2) Lệnh IMPORT kiểm chứng sang một Schema mới `SHOE_USER_BACKUP` bằng `REMAP_SCHEMA`
   (Cách này cực kỳ chuyên nghiệp khi thi bảo vệ: vừa chứng minh Import thành công đủ 24 bảng,
    vừa KHÔNG đè hỏng schema `SHOE_USER` đang chạy ứng dụng Web!):

   impdp system/MAT_KHAU_SYSTEM@//localhost:1521/FREEPDB1 ^
         directory=DPUMP_SHOE_DIR ^
         dumpfile=shoe_user_backup.dmp ^
         logfile=imp_shoe_user_backup.log ^
         remap_schema=SHOE_USER:SHOE_USER_BACKUP

   *(Nếu dùng Docker container `shoe-store-oracle` của nhóm, mật khẩu SYSTEM là `SystemPassword_2026`)*

3) Sau khi chạy `impdp` xong, kiểm tra trong SQL Developer / SQL*Plus:
   SELECT owner, COUNT(*) AS so_bang
     FROM dba_tables
    WHERE owner IN ('SHOE_USER', 'SHOE_USER_BACKUP')
    GROUP BY owner;
   -- Kết quả cả 2 schema đều có đủ 24 bảng!
===============================================================================
*/
