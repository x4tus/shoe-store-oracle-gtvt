-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 06 : PHÂN QUYỀN BẢO MẬT CẤP DATABASE (RBAC & COLUMN-LEVEL VIEW SECURITY)
-- MỤC ĐÍCH: Minh họa kiến trúc bảo mật nhiều lớp khi thi bảo vệ Oracle:
--           + Tầng Web App: Bảng VAI_TRO & TAI_KHOAN (Spring Security / JWT)
--           + Tầng Oracle DB: Role ROLE_NV_BAN_HANG, ROLE_THU_KHO, ROLE_QUAN_LY
-- ============================================================================

SET DEFINE OFF

-- ============================================================================
-- PHẦN A: TẠO CÁC ROLE NGHIỆP VỤ (CHẠY BẰNG SYSTEM TRÊN FREEPDB1)
-- ============================================================================
/*
-- DROP ROLE role_nv_ban_hang;
-- DROP ROLE role_thu_kho;
-- DROP ROLE role_quan_ly;

CREATE ROLE role_nv_ban_hang;
CREATE ROLE role_thu_kho;
CREATE ROLE role_quan_ly;

-- Role Quản lý kế thừa quyền từ Nhân viên bán hàng và Thủ kho (chạy bởi SYSTEM)
GRANT role_nv_ban_hang TO role_quan_ly;
GRANT role_thu_kho     TO role_quan_ly;

-- (Tùy chọn) Tạo tài khoản DB riêng cho từng bộ phận:
CREATE USER db_banhang IDENTIFIED BY BanHang_2026 DEFAULT TABLESPACE ts_shoe_data;
GRANT CREATE SESSION, role_nv_ban_hang TO db_banhang;

CREATE USER db_thukho IDENTIFIED BY ThuKho_2026 DEFAULT TABLESPACE ts_shoe_data;
GRANT CREATE SESSION, role_thu_kho TO db_thukho;

CREATE USER db_quanly IDENTIFIED BY QuanLy_2026 DEFAULT TABLESPACE ts_shoe_data;
GRANT CREATE SESSION, role_quan_ly TO db_quanly;
*/

-- ============================================================================
-- PHẦN B: CẤP QUYỀN ĐỐI TƯỢNG CHO TỪNG ROLE (CHẠY BẰNG SHOE_USER)
-- ============================================================================
/*
-- View bảo mật cho nhân viên bán hàng (ẩn cột gia_nhap / giá vốn)
CREATE OR REPLACE VIEW v_bien_the_ban_hang AS
SELECT bt.ma_bt,
       bt.ma_sku,
       sp.ten_sp,
       th.ten_th,
       ms.ten_mau,
       kc.size_eu,
       bt.anh_url,
       bt.gia_ban,
       bt.so_luong_ton,
       bt.trang_thai
  FROM bien_the_sp bt
  JOIN san_pham sp    ON bt.ma_sp   = sp.ma_sp
  JOIN thuong_hieu th ON sp.ma_th   = th.ma_th
  JOIN mau_sac ms     ON bt.ma_mau  = ms.ma_mau
  JOIN kich_co kc     ON bt.ma_size = kc.ma_size;

-- 1. ROLE NHÂN VIÊN BÁN HÀNG (Ẩn lương nhân sự, giá nhập, lợi nhuận gộp; cấm DELETE hóa đơn)
GRANT SELECT ON thuong_hieu                   TO role_nv_ban_hang;
GRANT SELECT ON danh_muc                      TO role_nv_ban_hang;
GRANT SELECT ON mau_sac                       TO role_nv_ban_hang;
GRANT SELECT ON kich_co                       TO role_nv_ban_hang;
GRANT SELECT ON hinh_anh_sp                   TO role_nv_ban_hang;
GRANT SELECT ON v_san_pham_web                TO role_nv_ban_hang;
GRANT SELECT ON v_bien_the_ban_hang           TO role_nv_ban_hang;
GRANT SELECT ON khuyen_mai                    TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON khach_hang    TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON dia_chi_kh    TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE, DELETE ON gio_hang          TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE, DELETE ON chi_tiet_gio_hang TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON don_hang      TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON chi_tiet_dh   TO role_nv_ban_hang;
GRANT SELECT ON lich_su_don_hang              TO role_nv_ban_hang;
GRANT SELECT, INSERT, UPDATE ON thanh_toan    TO role_nv_ban_hang;
GRANT SELECT, UPDATE ON danh_gia_sp           TO role_nv_ban_hang;
GRANT SELECT ON v_gio_hang_chi_tiet           TO role_nv_ban_hang;
GRANT SELECT ON v_don_hang_tong_hop           TO role_nv_ban_hang;
GRANT EXECUTE ON pkg_ban_hang                 TO role_nv_ban_hang;
GRANT EXECUTE ON pkg_cau_hinh                 TO role_nv_ban_hang;

-- 2. ROLE THỦ KHO (Chỉ thao tác nhà cung cấp, phiếu nhập, tồn kho & lịch sử kho)
GRANT SELECT ON thuong_hieu                          TO role_thu_kho;
GRANT SELECT ON danh_muc                             TO role_thu_kho;
GRANT SELECT ON mau_sac                              TO role_thu_kho;
GRANT SELECT ON kich_co                              TO role_thu_kho;
GRANT SELECT ON san_pham                             TO role_thu_kho;
GRANT SELECT, UPDATE ON bien_the_sp                  TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON nha_cung_cap         TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON phieu_nhap           TO role_thu_kho;
GRANT SELECT, INSERT, UPDATE ON chi_tiet_phieu_nhap  TO role_thu_kho;
GRANT SELECT ON lich_su_kho                          TO role_thu_kho;
GRANT SELECT ON v_ton_kho_chi_tiet                   TO role_thu_kho;
GRANT EXECUTE ON pkg_ban_hang                        TO role_thu_kho;
GRANT EXECUTE ON pkg_cau_hinh                        TO role_thu_kho;

-- 3. ROLE QUẢN LÝ CỬA HÀNG (Kế thừa 2 role trên + toàn quyền báo cáo lãi lỗ & nhân sự)
GRANT SELECT, INSERT, UPDATE ON vai_tro          TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON tai_khoan        TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON thuong_hieu      TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON danh_muc         TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON mau_sac          TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON kich_co          TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON san_pham         TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON bien_the_sp      TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE, DELETE ON hinh_anh_sp TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON nhan_vien        TO role_quan_ly;
GRANT SELECT, INSERT, UPDATE ON khuyen_mai       TO role_quan_ly;
GRANT SELECT ON v_danh_sach_san_pham             TO role_quan_ly;
GRANT SELECT ON v_doanh_thu_loi_nhuan_thang      TO role_quan_ly;
GRANT SELECT ON v_top_san_pham_ban_chay          TO role_quan_ly;
GRANT SELECT ON v_thong_ke_khach_hang            TO role_quan_ly;
*/
