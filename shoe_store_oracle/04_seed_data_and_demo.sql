-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 04 : DỮ LIỆU MẪU THỰC TẾ ĐẦY ĐỦ 24 BẢNG CHO WEB BÁN HÀNG & BẢO VỆ
-- NGƯỜI CHẠY: SHOE_USER (localhost:1521/FREEPDB1) -> Nhấn F5 (Run Script)
--
-- QUY MÔ BỘ DỮ LIỆU DEMO CHUẨN CHỈNH:
--   + 5 Vai trò | 26 Tài khoản (mật khẩu chung: 123456)
--   + 9 Thương hiệu (Asics = 0 SP để test LEFT JOIN) | 10 Danh mục (2 tầng)
--   + 10 Màu sắc (khớp 1-1 với 10 ảnh giày studio local) | 12 Kích cỡ EU 36-45
--   + 22 Mẫu giày | 66 Biến thể SKU (đủ An toàn / Sắp hết / Bán hết 100%)
--   + 60 Bản ghi ảnh local (/images/shoes/*.jpg — tải 0ms, chạy tốt khi offline)
--   + 8 Nhà cung cấp | 10 Nhân viên (cây quản lý 3 tầng cho CONNECT BY)
--   + 18 Khách hàng (đủ 4 hạng: KIM_CUONG, VANG, BAC, THANH_VIEN) | 24 Địa chỉ
--   + 9 Khuyến mãi / Voucher (7 đang mở, 2 hết hạn/tạm khóa)
--   + 14 Phiếu nhập kho (11 DA_NHAP, 2 NHAP_TAM chờ duyệt, 1 DA_HUY) + 2 KIEM_KE
--   + 8 Giỏ hàng mẫu (16 dòng SP) | 42 Đơn hàng trải đều 6 tháng (07-12/2026)
--   + 24 Đánh giá Verified Purchase (19 đã phản hồi, 5 chờ shop phản hồi)
--
-- THÔNG TIN ĐĂNG NHẬP WEB TEST CHO CẢ NHÓM (MẬT KHẨU CHUNG: 123456):
--   + Admin hệ thống : admin@shoestore.vn
--   + Quản lý shop   : minh.tq@shoestore.vn
--   + Thủ kho        : tuan.dm@shoestore.vn
--   + NV Bán hàng    : lan.dt@shoestore.vn  | mai.nt@shoestore.vn (Thu ngân POS)
--   + Khách hàng VIP : an.nguyen@gmail.com  (Hạng KIM_CUONG, có sẵn giỏ hàng 4 đôi)
--   + Khách hàng     : binh.tran@gmail.com  (Hạng VANG) | cuong.le@gmail.com (BAC)
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- ----------------------------------------------------------------------------
-- 1. VAI TRÒ (5) & TÀI KHOẢN ĐĂNG NHẬP WEB (26 TK — Mật khẩu chung: 123456)
-- ----------------------------------------------------------------------------
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (1, 'ADMIN',      'Quản trị hệ thống',       'Toàn quyền cấu hình hệ thống và tài khoản');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (2, 'QUAN_LY',    'Quản lý cửa hàng',        'Quản lý sản phẩm, khuyến mãi, nhân sự và báo cáo lãi lỗ');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (3, 'BAN_HANG',   'Nhân viên bán hàng/POS',  'Tư vấn, duyệt đơn Online và thanh toán POS tại quầy');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (4, 'THU_KHO',    'Nhân viên kho',           'Quản lý nhà cung cấp, nhập kho, xuất kho và kiểm kê tồn kho');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (5, 'KHACH_HANG', 'Khách hàng thành viên',   'Mua sắm trên Web, lưu sổ địa chỉ, tích điểm và đánh giá');

-- BCrypt chuẩn của chuỗi "123456": $2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O
-- Nhóm 1-7: Admin + 6 nhân viên nòng cốt (giữ nguyên ID gốc)
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (1,  'admin@shoestore.vn',    '0981000000', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 1, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (2,  'minh.tq@shoestore.vn',  '0981000001', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 2, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (3,  'huy.vq@shoestore.vn',   '0981000002', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 2, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (4,  'tuan.dm@shoestore.vn',  '0981000003', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 4, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (5,  'lan.dt@shoestore.vn',   '0981000004', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (6,  'khoa.ba@shoestore.vn',  '0981000005', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (7,  'mai.nt@shoestore.vn',   '0981000006', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);

-- Nhóm 8-12: 5 khách hàng gốc (giữ nguyên ID)
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (8,  'an.nguyen@gmail.com',   '0901112233', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (9,  'binh.tran@gmail.com',   '0902223344', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (10, 'cuong.le@gmail.com',    '0903334455', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (11, 'dung.pham@gmail.com',   '0904445566', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (12, 'giang.vu@gmail.com',    '0906667788', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);

-- Nhóm 13-16: 4 nhân viên mở rộng (tổ chức 3 tầng chuẩn thực tế)
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (13, 'trang.lt@shoestore.vn', '0981000007', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 2, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (14, 'hung.nv@shoestore.vn',  '0981000008', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 4, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (15, 'linh.pt@shoestore.vn',  '0981000009', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (16, 'nam.dh@shoestore.vn',   '0981000010', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);

-- Nhóm 17-26: 10 khách hàng web mở rộng
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (17, 'hai.hoang@gmail.com',   '0908881122', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (18, 'huong.nguyen@gmail.com','0908882233', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (19, 'khanh.tran@gmail.com',  '0908883344', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (20, 'lam.vu@gmail.com',      '0908884455', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (21, 'my.le@gmail.com',       '0908885566', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (22, 'phong.do@gmail.com',    '0908886677', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (23, 'quynh.pham@gmail.com',  '0908887788', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (24, 'son.bui@gmail.com',     '0908889900', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (25, 'thao.dang@gmail.com',   '0912345601', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (26, 'vy.ngo@gmail.com',      '0912345602', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);

-- Đặt tuổi tài khoản cho 15 khách hàng thành viên lâu năm (45 ngày) để phân biệt với tài khoản vừa đăng ký OTP mới (dùng cho mã Khách Mới <= 7 ngày)
UPDATE tai_khoan
   SET ngay_tao = SYSTIMESTAMP - INTERVAL '45' DAY
 WHERE ma_tk IN (8, 9, 10, 11, 12, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26);

-- ----------------------------------------------------------------------------
-- 2. THƯƠNG HIỆU (9 bản ghi — Logo SVG local 100% offline; Asics = 0 SP test LEFT JOIN)
-- ----------------------------------------------------------------------------
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (1, 'Nike',        'nike',        'Mỹ',       '/images/brands/nike.svg',        'Thương hiệu giày thể thao hàng đầu thế giới với công nghệ Air & ZoomX');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (2, 'Adidas',      'adidas',      'Đức',      '/images/brands/adidas.svg',      'Nổi bật với công nghệ đệm Boost, Lightstrike và giày bóng đá');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (3, 'Puma',        'puma',        'Đức',      '/images/brands/puma.svg',        'Phong cách thể thao năng động, đệm Nitro và bóng rổ trẻ trung');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (4, 'Converse',    'converse',    'Mỹ',       '/images/brands/converse.svg',    'Giày canvas cổ điển biểu tượng vượt thời gian');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (5, 'Vans',        'vans',        'Mỹ',       '/images/brands/vans.svg',        'Giày trượt ván đế Waffle và thời trang đường phố');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (6, 'New Balance', 'new-balance', 'Mỹ',       '/images/brands/new-balance.svg', 'Giày chạy bộ và lifestyle retro êm ái hàng đầu');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (7, 'Asics',       'asics',       'Nhật Bản', '/images/brands/asics.svg',       'Chuyên giày chạy bộ kỹ thuật cao (sắp mở bán quý tới)');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (8, 'Jordan',      'jordan',      'Mỹ',       '/images/brands/jordan.svg',      'Dòng giày bóng rổ & streetwear huyền thoại nhà Jumpman');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (9, 'Hoka',        'hoka',        'Pháp',     '/images/brands/hoka.svg',        'Giày chạy bộ đế dày siêu nhẹ chuyên marathon và trail');

-- ----------------------------------------------------------------------------
-- 3. DANH MỤC (10 bản ghi — phân cấp cha con 2 tầng cho CONNECT BY & menu Web)
-- ----------------------------------------------------------------------------
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (1,  'Giày thể thao chuyên dụng', 'giay-the-thao-chuyen-dung', NULL, 1, 'Nhóm giày tối ưu hiệu năng luyện tập và thi đấu');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (2,  'Giày thời trang Lifestyle',  'giay-thoi-trang-lifestyle', NULL, 2, 'Nhóm giày mang hằng ngày và phong cách đường phố');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (3,  'Chạy bộ',                   'giay-chay-bo',              1,    1, 'Giày chạy đường dài, đệm êm hoàn trả lực tốt');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (4,  'Bóng đá',                   'giay-bong-da',              1,    2, 'Giày đá bóng sân cỏ tự nhiên và nhân tạo');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (5,  'Bóng rổ',                   'giay-bong-ro',              1,    3, 'Giày hỗ trợ bật nhảy và bảo vệ cổ chân');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (6,  'Tập gym',                   'giay-tap-gym',              1,    4, 'Giày đế phẳng ổn định cho tập tạ và cross-training');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (7,  'Sneaker thường ngày',       'sneaker-thuong-ngay',       2,    1, 'Giày đi học, đi làm, dạo phố dễ phối đồ');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (8,  'Trượt ván Skate',           'giay-truot-van-skate',      2,    2, 'Giày đế waffle bám ván chống mài mòn');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (9,  'Pickleball & Tennis',       'giay-pickleball-tennis',    1,    5, 'Giày di chuyển ngang bám sân cứng cực tốt');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (10, 'Chạy địa hình Trail',       'giay-chay-dia-hinh-trail',  1,    6, 'Đế gai Vibram bám đá bùn chuyên chạy núi');

-- ----------------------------------------------------------------------------
-- 4. MÀU SẮC (10 màu khớp 1-1 với 10 ảnh giày studio) & KÍCH CỠ (12 size EU 36-45)
-- ----------------------------------------------------------------------------
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (1,  'Đen',         '#111111');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (2,  'Trắng',       '#FFFFFF');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (3,  'Đỏ',          '#D92D20');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (4,  'Xanh Navy',   '#1D3557');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (5,  'Xám',         '#6B7280');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (6,  'Kem',         '#F5F0E6');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (7,  'Xanh Lá',     '#16A34A');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (8,  'Cam',         '#EA580C');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (9,  'Xanh Dương',  '#2563EB');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (10, 'Hồng Pastel', '#F472B6');

INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (1,  37.0,  5.0, 23.5);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (2,  38.0,  6.0, 24.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (3,  39.0,  6.5, 24.5);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (4,  40.0,  7.0, 25.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (5,  40.5,  7.5, 25.5);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (6,  41.0,  8.0, 26.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (7,  42.0,  8.5, 26.5);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (8,  42.5,  9.0, 27.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (9,  43.0,  9.5, 27.5);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (10, 44.0, 10.0, 28.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (11, 36.0,  4.5, 23.0);
INSERT INTO kich_co (ma_size, size_eu, size_us, chieu_dai_cm) VALUES (12, 45.0, 11.0, 29.0);

-- ----------------------------------------------------------------------------
-- 5. SẢN PHẨM (22 mẫu giày thật phủ đều 8 thương hiệu & 8 danh mục con)
--    (anh_dai_dien & anh_url được Trigger tự động đồng bộ từ HINH_ANH_SP ở bước 6)
-- ----------------------------------------------------------------------------
INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (101, 'NK-PEG40', 'Nike Air Zoom Pegasus 40', 'nike-air-zoom-pegasus-40', 1, 3, 'UNISEX', 'Vải Mesh kỹ thuật thoáng khí', 2890000, 1, 1240, 'Giày chạy bộ đệm React kết hợp 2 túi Zoom Air êm ái, cân bằng hoàn hảo cho chạy hằng ngày và half-marathon.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (102, 'NK-AJ1L', 'Nike Air Jordan 1 Low', 'nike-air-jordan-1-low', 1, 5, 'UNISEX', 'Da tổng hợp cao cấp', 3290000, 1, 1520, 'Thiết kế biểu tượng dòng Jordan cổ thấp với đệm Air-Sole êm chân, dễ phối mọi outfit từ thể thao đến streetwear.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (103, 'AD-UB22', 'Adidas Ultraboost 22', 'adidas-ultraboost-22', 2, 3, 'NAM', 'Vải dệt Primeknit+ co giãn', 3990000, 1, 1180, 'Giày chạy bộ cao cấp đế Boost hoàn trả năng lượng vượt trội kèm đế ngoài cao su Continental bám đường khô và ướt.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (104, 'AD-PRED3', 'Adidas Predator Edge.3', 'adidas-predator-edge-3', 2, 4, 'NAM', 'Da tổng hợp Control Zone', 2990000, 0, 640, 'Giày bóng đá chuyên dụng với vân nổi Control Zone kiểm soát bóng xoáy chính xác trên sân cỏ nhân tạo & tự nhiên.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (105, 'PM-RSX', 'Puma RS-X Sneaker', 'puma-rs-x-sneaker', 3, 7, 'UNISEX', 'Mesh phối da lộn mềm', 2490000, 1, 875, 'Giày sneaker chunky phong cách retro tương lai với bộ đệm Running System siêu nhẹ, tôn dáng cực đỉnh.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (106, 'VN-OLDSK', 'Vans Old Skool Classic', 'vans-old-skool-classic', 5, 8, 'UNISEX', 'Vải Canvas phối da lộn', 1690000, 0, 910, 'Giày trượt ván sọc Jazz kinh điển với mũi giày gia cố chống rách và đế cao su Waffle bám ván bền bỉ.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (107, 'CV-CT70', 'Converse Chuck 70 Low', 'converse-chuck-70-low', 4, 7, 'UNISEX', 'Canvas 12oz cao cấp', 1890000, 0, 790, 'Phiên bản nâng cấp dòng Chuck Taylor với viền đế ngà bóng cổ điển, đường chỉ kép chắc chắn và lót OrthoLite êm chân.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (108, 'NB-574C', 'New Balance 574 Core', 'new-balance-574-core', 6, 7, 'NU', 'Da lộn và lưới Mesh thoáng', 2390000, 1, 960, 'Mẫu giày lifestyle biểu tượng của New Balance với công nghệ đệm đế giữa ENCAP ổn định, mang cả ngày không mỏi.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (109, 'NK-AF107', 'Nike Air Force 1 ''07 Classic', 'nike-air-force-1-07-classic', 1, 7, 'UNISEX', 'Da thật phủ mịn chống nhăn', 2929000, 1, 1430, 'Huyền thoại Air Force 1 đế Air đúc nguyên khối, đường khâu tỉ mỉ sắc nét, đôi sneaker quốc dân không thể thiếu trong tủ giày.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (110, 'NK-MET9', 'Nike Metcon 9 AMP Training', 'nike-metcon-9-amp-training', 1, 6, 'NAM', 'Lưới dệt siêu bền & khung TPU', 3690000, 0, 515, 'Giày tập gym & CrossFit chuyên nghiệp với tấm gót Hyperlift siêu vững khi Squat, Deadlift và leo dây.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (111, 'NK-VPF3', 'Nike Vaporfly 3 Road Racing', 'nike-vaporfly-3-road-racing', 1, 3, 'UNISEX', 'Vải Flyknit siêu nhẹ + Carbon', 5490000, 1, 890, 'Siêu giày thi đấu marathon gắn tấm Carbon toàn bàn chân kết hợp bọt ZoomX hoàn trả năng lượng đỉnh cao.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (112, 'AD-SMBA', 'Adidas Samba OG Classic', 'adidas-samba-og-classic', 2, 7, 'UNISEX', 'Da bò mềm phối mũi da lộn', 2750000, 1, 1360, 'Mẫu sneaker terrace hot nhất mọi nền tảng với form thon gọn, đế thấp cổ điển và độ hoàn thiện cực sắc nét.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (113, 'AD-BRC13', 'Adidas Barricade 13 Pickleball', 'adidas-barricade-13-pickleball', 2, 9, 'NAM', 'Mesh thoáng khí & khung Torsion', 3590000, 1, 720, 'Giày thi đấu Pickleball & Tennis chống lật cổ chân, đệm Repetitor hai mật độ và đế Adiwear chịu mài mòn sân cứng.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (114, 'PM-VN3', 'Puma Velocity Nitro 3', 'puma-velocity-nitro-3', 3, 3, 'UNISEX', 'Lưới kỹ thuật & đệm NITRO', 3190000, 0, 480, 'Giày chạy bộ hằng ngày trang bị bọt NITRO bơm nitơ siêu êm cùng mặt đế PUMAGRIP bám mọi địa hình đường nhựa.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (115, 'PM-MB03', 'Puma MB.03 LaMelo Ball', 'puma-mb-03-lamelo-ball', 3, 5, 'NAM', 'Monomesh chịu lực & đệm NITRO', 3890000, 1, 685, 'Giày bóng rổ signature của ngôi sao LaMelo Ball với bộ đệm phản hồi tức thì và vân đế chống trượt đa hướng.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (116, 'CV-RSHP', 'Converse Run Star Hike Platform', 'converse-run-star-hike-platform', 4, 7, 'NU', 'Canvas hữu cơ & đế răng cưa', 2450000, 1, 845, 'Thiết kế đế độn răng cưa thời thượng hack chiều cao 5cm mà vẫn cực nhẹ và êm nhờ lót đệm SmartFOAM.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (117, 'VN-KNUSK', 'Vans Knu Skool Suede', 'vans-knu-skool-suede', 5, 8, 'UNISEX', 'Da lộn dày & lưỡi gà phồng 90s', 2190000, 0, 710, 'Tái hiện phong cách trượt ván thập niên 90 với lưỡi gà đệm dày, dây bản to cá tính và độ bền đặc trưng của Vans.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (118, 'NB-530R', 'New Balance 530 Retro Runner', 'new-balance-530-retro-runner', 6, 7, 'UNISEX', 'Lưới thoáng & ốp da tổng hợp', 2690000, 1, 1190, 'Đôi giày chạy cổ điển Y2K nhẹ tênh với công nghệ giảm chấn ABZORB, cực kỳ được ưa chuộng để đi làm và du lịch.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (119, 'JD-AJ4BR', 'Air Jordan 4 Retro Bred', 'air-jordan-4-retro-bred', 8, 5, 'NAM', 'Da hạt cao cấp & lưới thoáng', 5290000, 1, 1310, 'Phiên bản Retro mang tính biểu tượng với khung cánh TPU, cửa sổ Air lộ gót và phối màu kinh điển giới sưu tầm săn đón.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (120, 'JD-LUKA2', 'Jordan Luka 2 PF Limited', 'jordan-luka-2-pf-limited', 8, 5, 'NAM', 'Da tổng hợp & khung IsoPlate', 3490000, 0, 940, 'Giày bóng rổ phiên bản giới hạn của Luka Doncic tích hợp bọt Formula 23 và khung IsoPlate hỗ trợ bước step-back. (Đợt 1 đã bán hết)');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (121, 'HK-CLF9', 'Hoka Clifton 9 Road Running', 'hoka-clifton-9-road-running', 9, 3, 'UNISEX', 'Vải dệt kỹ thuật & đế EVA nén', 3890000, 1, 980, 'Mẫu giày chạy bộ best-seller của Hoka với đế dày êm ái như đi trên mây, trọng lượng siêu nhẹ giảm áp lực khớp gối.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (122, 'HK-SPG5', 'Hoka Speedgoat 5 Trail', 'hoka-speedgoat-5-trail', 9, 10, 'UNISEX', 'Jacquard Mesh & đế Vibram Megagrip', 4190000, 0, 560, 'Vua đường chạy địa hình với bộ gai Vibram Megagrip 5mm bám đá ướt, dốc bùn cực chắc chắn cho các giải ultra trail.');

-- ----------------------------------------------------------------------------
-- 5B. BIẾN THỂ SKU (66 biến thể trải đều 22 sản phẩm — 1001..1016 giữ nguyên gốc!)
-- ----------------------------------------------------------------------------
-- 16 biến thể gốc (giữ nguyên ID & ma_sp/ma_mau/ma_size để tương thích mọi test bảo vệ)
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1001, 'NK-PEG40-DEN-40',  101, 1,  4, 0, 2890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1002, 'NK-PEG40-TRG-42',  101, 2,  7, 0, 2890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1003, 'NK-AJ1L-DO-41',    102, 3,  6, 0, 3490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1004, 'NK-AJ1L-DEN-425',  102, 1,  8, 0, 3290000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1005, 'AD-UB22-XAM-42',   103, 5,  7, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1006, 'AD-UB22-TRG-405',  103, 2,  5, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1007, 'AD-PRED3-XNV-41',  104, 4,  6, 0, 2990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1008, 'AD-PRED3-CAM-43',  104, 8,  9, 0, 2990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1009, 'PM-RSX-DO-40',     105, 3,  4, 0, 2490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1010, 'PM-RSX-KEM-39',    105, 6,  3, 0, 2490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1011, 'VN-OLDSK-DEN-39',  106, 1,  3, 0, 1690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1012, 'VN-OLDSK-TRG-38',  106, 2,  2, 0, 1690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1013, 'CV-CT70-KEM-38',   107, 6,  2, 0, 1890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1014, 'CV-CT70-DEN-40',   107, 1,  4, 0, 1890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1015, 'NB-574C-XAM-37',   108, 5,  1, 0, 2390000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1016, 'NB-574C-XLA-38',   108, 7,  2, 0, 2390000, 0, 5);

-- Bổ sung thêm size/màu cho SP 101..108 để chọn phân loại cực mượt trên trang chi tiết & giỏ hàng
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1017, 'NK-PEG40-DEN-41',  101, 1,  6, 0, 2890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1018, 'NK-PEG40-XDU-43',  101, 9,  9, 0, 2950000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1019, 'NK-AJ1L-TRG-40',   102, 2,  4, 0, 3290000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1020, 'AD-UB22-DEN-43',   103, 1,  9, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1021, 'PM-RSX-CAM-41',    105, 8,  6, 0, 2490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1022, 'VN-OLDSK-DEN-41',  106, 1,  6, 0, 1690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1023, 'CV-CT70-KEM-41',   107, 6,  6, 0, 1890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1024, 'NB-574C-HNG-37',   108, 10, 1, 0, 2450000, 0, 5);

-- Biến thể cho 14 sản phẩm mới (109..122 — 42 biến thể)
-- 109: Nike Air Force 1 '07 Classic
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1025, 'NK-AF107-TRG-39',  109, 2,  3, 0, 2929000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1026, 'NK-AF107-TRG-41',  109, 2,  6, 0, 2929000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1027, 'NK-AF107-DEN-42',  109, 1,  7, 0, 2929000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1028, 'NK-AF107-KEM-40',  109, 6,  4, 0, 2990000, 0, 5);

-- 110: Nike Metcon 9 AMP Training
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1029, 'NK-MET9-DEN-41',   110, 1,  6, 0, 3690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1030, 'NK-MET9-XAM-42',   110, 5,  7, 0, 3690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1031, 'NK-MET9-XNV-43',   110, 4,  9, 0, 3690000, 0, 5);

-- 111: Nike Vaporfly 3 Road Racing
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1032, 'NK-VPF3-CAM-41',   111, 8,  6, 0, 5490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1033, 'NK-VPF3-TRG-42',   111, 2,  7, 0, 5490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1034, 'NK-VPF3-XDU-40',   111, 9,  4, 0, 5590000, 0, 5);

-- 112: Adidas Samba OG Classic
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1035, 'AD-SMBA-TRG-38',   112, 2,  2, 0, 2750000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1036, 'AD-SMBA-TRG-40',   112, 2,  4, 0, 2750000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1037, 'AD-SMBA-DEN-41',   112, 1,  6, 0, 2750000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1038, 'AD-SMBA-XLA-39',   112, 7,  3, 0, 2850000, 0, 5);

-- 113: Adidas Barricade 13 Pickleball
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1039, 'AD-BRC13-XDU-42',  113, 9,  7, 0, 3590000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1040, 'AD-BRC13-TRG-41',  113, 2,  6, 0, 3590000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1041, 'AD-BRC13-XNV-43',  113, 4,  9, 0, 3590000, 0, 5);

-- 114: Puma Velocity Nitro 3
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1042, 'PM-VN3-XLA-41',    114, 7,  6, 0, 3190000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1043, 'PM-VN3-CAM-42',    114, 8,  7, 0, 3190000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1044, 'PM-VN3-DEN-40',    114, 1,  4, 0, 3190000, 0, 5);

-- 115: Puma MB.03 LaMelo Ball
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1045, 'PM-MB03-DO-42',    115, 3,  7, 0, 3890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1046, 'PM-MB03-HNG-41',   115, 10, 6, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1047, 'PM-MB03-XLA-44',   115, 7, 10, 0, 3890000, 0, 5);

-- 116: Converse Run Star Hike Platform
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1048, 'CV-RSHP-HNG-36',   116, 10, 11, 0, 2450000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1049, 'CV-RSHP-HNG-38',   116, 10,  2, 0, 2450000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1050, 'CV-RSHP-DEN-37',   116, 1,   1, 0, 2450000, 0, 5);

-- 117: Vans Knu Skool Suede
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1051, 'VN-KNUSK-XAM-40',  117, 5,  4, 0, 2190000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1052, 'VN-KNUSK-XNV-42',  117, 4,  7, 0, 2190000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1053, 'VN-KNUSK-DEN-41',  117, 1,  6, 0, 2190000, 0, 5);

-- 118: New Balance 530 Retro Runner
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1054, 'NB-530R-KEM-38',   118, 6,  2, 0, 2690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1055, 'NB-530R-TRG-40',   118, 2,  4, 0, 2690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1056, 'NB-530R-XAM-42',   118, 5,  7, 0, 2690000, 0, 5);

-- 119: Air Jordan 4 Retro Bred
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1057, 'JD-AJ4BR-DEN-42',  119, 1,  7, 0, 5290000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1058, 'JD-AJ4BR-DO-43',   119, 3,  9, 0, 5490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1059, 'JD-AJ4BR-TRG-41',  119, 2,  6, 0, 5290000, 0, 5);

-- 120: Jordan Luka 2 PF Limited (Sẽ bán sạch toàn bộ lượng nhập -> tồn = 0 -> hiện nhãn "Bán hết"!)
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1060, 'JD-LUKA2-XNV-42',  120, 4,  7, 0, 3490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1061, 'JD-LUKA2-DO-43',   120, 3,  9, 0, 3490000, 0, 5);

-- 121: Hoka Clifton 9 Road Running
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1062, 'HK-CLF9-XDU-41',   121, 9,  6, 0, 3890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1063, 'HK-CLF9-HNG-38',   121, 10, 2, 0, 3890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1064, 'HK-CLF9-TRG-42',   121, 2,  7, 0, 3890000, 0, 5);

-- 122: Hoka Speedgoat 5 Trail
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1065, 'HK-SPG5-XLA-42',   122, 7,  7, 0, 4190000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1066, 'HK-SPG5-CAM-44',   122, 8, 10, 0, 4190000, 0, 5);

-- ----------------------------------------------------------------------------
-- 6. HÌNH ẢNH SẢN PHẨM THEO MÀU (58 ảnh studio local 1 màu: /images/shoes/*.jpg)
--    Mỗi cặp (ma_sp, ma_mau) khớp đúng 100% ảnh giày màu đó!
--    Ảnh đầu tiên của mỗi SP được luân phiên đủ 10 màu để trang chủ cực bắt mắt.
--    Trigger trg_anh_dong_bo_compound sẽ tự động đồng bộ về SAN_PHAM & BIEN_THE_SP!
-- ----------------------------------------------------------------------------
-- SP 101: Đen (ảnh chính - giữ cho Test 3 bảo vệ), Trắng, Xanh Dương
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (1,  101, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (2,  101, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (3,  101, 9,  '/images/shoes/xanh-duong.jpg', 'local/shoes/xanh-duong', 1, 3);
-- SP 102: Đỏ, Đen, Trắng
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (4,  102, 3,  '/images/shoes/do.jpg',         'local/shoes/do',         1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (5,  102, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (6,  102, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 3);
-- SP 103: Xám, Trắng, Đen
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (7,  103, 5,  '/images/shoes/xam.jpg',        'local/shoes/xam',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (8,  103, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (9,  103, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 3);
-- SP 104: Xanh Navy, Cam
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (10, 104, 4,  '/images/shoes/xanh-navy.jpg',  'local/shoes/xanh-navy',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (11, 104, 8,  '/images/shoes/cam.jpg',        'local/shoes/cam',        1, 2);
-- SP 105: Cam, Đỏ, Kem
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (12, 105, 8,  '/images/shoes/cam.jpg',        'local/shoes/cam',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (13, 105, 3,  '/images/shoes/do.jpg',         'local/shoes/do',         1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (14, 105, 6,  '/images/shoes/kem.jpg',        'local/shoes/kem',        1, 3);
-- SP 106: Đen, Trắng
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (15, 106, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (16, 106, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
-- SP 107: Kem, Đen
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (17, 107, 6,  '/images/shoes/kem.jpg',        'local/shoes/kem',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (18, 107, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
-- SP 108: Xanh Lá, Xám, Hồng Pastel
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (19, 108, 7,  '/images/shoes/xanh-la.jpg',    'local/shoes/xanh-la',    1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (20, 108, 5,  '/images/shoes/xam.jpg',        'local/shoes/xam',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (21, 108, 10, '/images/shoes/hong.jpg',       'local/shoes/hong',       1, 3);
-- SP 109: Trắng, Đen, Kem
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (22, 109, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (23, 109, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (24, 109, 6,  '/images/shoes/kem.jpg',        'local/shoes/kem',        1, 3);
-- SP 110: Xanh Navy, Đen, Xám
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (25, 110, 4,  '/images/shoes/xanh-navy.jpg',  'local/shoes/xanh-navy',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (26, 110, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (27, 110, 5,  '/images/shoes/xam.jpg',        'local/shoes/xam',        1, 3);
-- SP 111: Cam, Trắng, Xanh Dương
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (28, 111, 8,  '/images/shoes/cam.jpg',        'local/shoes/cam',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (29, 111, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (30, 111, 9,  '/images/shoes/xanh-duong.jpg', 'local/shoes/xanh-duong', 1, 3);
-- SP 112: Trắng, Đen, Xanh Lá
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (31, 112, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (32, 112, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (33, 112, 7,  '/images/shoes/xanh-la.jpg',    'local/shoes/xanh-la',    1, 3);
-- SP 113: Xanh Dương, Trắng, Xanh Navy
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (34, 113, 9,  '/images/shoes/xanh-duong.jpg', 'local/shoes/xanh-duong', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (35, 113, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (36, 113, 4,  '/images/shoes/xanh-navy.jpg',  'local/shoes/xanh-navy',  1, 3);
-- SP 114: Xanh Lá, Cam, Đen
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (37, 114, 7,  '/images/shoes/xanh-la.jpg',    'local/shoes/xanh-la',    1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (38, 114, 8,  '/images/shoes/cam.jpg',        'local/shoes/cam',        1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (39, 114, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 3);
-- SP 115: Đỏ, Hồng Pastel, Xanh Lá
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (40, 115, 3,  '/images/shoes/do.jpg',         'local/shoes/do',         1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (41, 115, 10, '/images/shoes/hong.jpg',       'local/shoes/hong',       1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (42, 115, 7,  '/images/shoes/xanh-la.jpg',    'local/shoes/xanh-la',    1, 3);
-- SP 116: Hồng Pastel, Đen
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (43, 116, 10, '/images/shoes/hong.jpg',       'local/shoes/hong',       1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (44, 116, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 2);
-- SP 117: Xám, Xanh Navy, Đen
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (45, 117, 5,  '/images/shoes/xam.jpg',        'local/shoes/xam',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (46, 117, 4,  '/images/shoes/xanh-navy.jpg',  'local/shoes/xanh-navy',  1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (47, 117, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 3);
-- SP 118: Kem, Trắng, Xám
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (48, 118, 6,  '/images/shoes/kem.jpg',        'local/shoes/kem',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (49, 118, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (50, 118, 5,  '/images/shoes/xam.jpg',        'local/shoes/xam',        1, 3);
-- SP 119: Đen, Đỏ, Trắng
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (51, 119, 1,  '/images/shoes/den.jpg',        'local/shoes/den',        1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (52, 119, 3,  '/images/shoes/do.jpg',         'local/shoes/do',         1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (53, 119, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 3);
-- SP 120: Xanh Navy, Đỏ (Bán hết 100%)
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (54, 120, 4,  '/images/shoes/xanh-navy.jpg',  'local/shoes/xanh-navy',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (55, 120, 3,  '/images/shoes/do.jpg',         'local/shoes/do',         1, 2);
-- SP 121: Xanh Dương, Hồng Pastel, Trắng
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (56, 121, 9,  '/images/shoes/xanh-duong.jpg', 'local/shoes/xanh-duong', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (57, 121, 10, '/images/shoes/hong.jpg',       'local/shoes/hong',       1, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (58, 121, 2,  '/images/shoes/trang.jpg',      'local/shoes/trang',      1, 3);
-- SP 122: Xanh Lá, Cam
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (59, 122, 7,  '/images/shoes/xanh-la.jpg',    'local/shoes/xanh-la',    1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (60, 122, 8,  '/images/shoes/cam.jpg',        'local/shoes/cam',        1, 2);

-- ----------------------------------------------------------------------------
-- 7. NHÀ CUNG CẤP (8 bản ghi) & NHÂN VIÊN (10 bản ghi — cây tổ chức 3 tầng)
-- ----------------------------------------------------------------------------
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (1, 'Công ty TNHH Phân phối Giày Thành Đạt', '0108123451', 'Nguyễn Quốc Dũng', '0243123456', 'kinhdoanh@thanhdatshoes.vn', '12 Nguyễn Trãi, Thanh Xuân, Hà Nội');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (2, 'Công ty CP Thể thao Minh Long', '0401789012', 'Lê Thị Thu Hà', '0236789012', 'sales@minhlongsport.vn', '45 Lê Duẩn, Hải Châu, Đà Nẵng');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (3, 'Công ty TNHH Sport Việt', '0312456783', 'Trần Hoàng Nam', '0283456789', 'contact@sportviet.vn', '8 Đường 3/2, Quận 10, TP.HCM');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (4, 'Công ty Nhập khẩu Hoàng Gia', '0315765434', 'Phạm Gia Huy', '0287654321', 'import@hoanggiasport.vn', '99 Pasteur, Quận 1, TP.HCM');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (5, 'Công ty TNHH Giày Sài Gòn', '0319988775', 'Võ Ngọc Trâm', '0289988776', 'kho@giaysaigon.vn', '21 Cách Mạng Tháng 8, Quận 3, TP.HCM');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (6, 'Công ty CP Thể Thao Đông Dương', '0109445566', 'Đào Mạnh Hùng', '0243888999', 'order@dongduongsport.vn', '88 Phạm Hùng, Nam Từ Liêm, Hà Nội');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (7, 'Công ty TNHH Running Hub VN', '0318223344', 'Phan Thanh Thảo', '0283666777', 'b2b@runninghub.vn', '156 Nguyễn Thị Minh Khai, Quận 3, TP.HCM');
INSERT INTO nha_cung_cap (ma_ncc, ten_ncc, ma_so_thue, nguoi_lien_he, sdt, email, dia_chi)
VALUES (8, 'Công ty TNHH Sneaker House Miền Bắc', '0107665544', 'Trịnh Xuân Bắc', '0243999111', 'supply@sneakerhouse.vn', '205 Xã Đàn, Đống Đa, Hà Nội');

-- Tầng 1: Quản lý cửa hàng (NV001)
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (1,  2,  'NV001', 'Trần Quang Minh',  'NAM', DATE '1990-04-12', '0981000001', 'minh.tq@shoestore.vn',  '001090012345', 'QUAN_LY',   20000000, DATE '2022-01-10', NULL);
-- Tầng 2: Trưởng ca Sáng (NV002), Trưởng kho (NV003), Trưởng ca Chiều (NV007)
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (2,  3,  'NV002', 'Vũ Quang Huy',     'NAM', DATE '1995-08-20', '0981000002', 'huy.vq@shoestore.vn',   '001095023456', 'TRUONG_CA', 13500000, DATE '2023-03-01', 1);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (3,  4,  'NV003', 'Đỗ Minh Tuấn',     'NAM', DATE '1994-11-05', '0981000003', 'tuan.dm@shoestore.vn',  '001094034567', 'THU_KHO',   12500000, DATE '2023-11-05', 1);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (7,  13, 'NV007', 'Lê Thị Thu Trang', 'NU',  DATE '1996-06-18', '0981000007', 'trang.lt@shoestore.vn', '001196078901', 'TRUONG_CA', 13000000, DATE '2023-09-12', 1);
-- Tầng 3: Nhân viên bán hàng, Thu ngân, Nhân viên phụ kho
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (4,  5,  'NV004', 'Đặng Thị Lan',     'NU',  DATE '1999-02-14', '0981000004', 'lan.dt@shoestore.vn',   '001199045678', 'BAN_HANG',   9000000, DATE '2024-06-15', 2);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (5,  6,  'NV005', 'Bùi Anh Khoa',     'NAM', DATE '2000-07-09', '0981000005', 'khoa.ba@shoestore.vn',  '001200056789', 'BAN_HANG',   9000000, DATE '2025-01-10', 2);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (6,  7,  'NV006', 'Ngô Thị Mai',      'NU',  DATE '1998-09-28', '0981000006', 'mai.nt@shoestore.vn',   '001198067890', 'THU_NGAN',   9500000, DATE '2025-05-20', 2);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (8,  14, 'NV008', 'Nguyễn Văn Hùng',  'NAM', DATE '1997-03-22', '0981000008', 'hung.nv@shoestore.vn',  '001097089012', 'THU_KHO',   10000000, DATE '2024-08-01', 3);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (9,  15, 'NV009', 'Phạm Thùy Linh',   'NU',  DATE '2001-11-30', '0981000009', 'linh.pt@shoestore.vn',  '001201090123', 'BAN_HANG',   8800000, DATE '2025-02-15', 7);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (10, 16, 'NV010', 'Đinh Hải Nam',     'NAM', DATE '1999-12-05', '0981000010', 'nam.dh@shoestore.vn',   '001099101234', 'THU_NGAN',   9500000, DATE '2025-07-01', 7);

-- ----------------------------------------------------------------------------
-- 8. KHÁCH HÀNG (18 bản ghi) & SỔ ĐỊA CHỈ GIAO HÀNG (24 bản ghi khắp cả nước)
--    (KH 5, KH 7, KH 18 chưa có tài khoản Web ma_tk = NULL để minh họa khách POS)
-- ----------------------------------------------------------------------------
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (1,  8,    'Nguyễn Văn An',     'NAM', DATE '1996-05-12', '0901112233', 'an.nguyen@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (2,  9,    'Trần Thị Bình',     'NU',  DATE '1998-10-03', '0902223344', 'binh.tran@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (3,  10,   'Lê Hoàng Cường',    'NAM', DATE '1995-01-22', '0903334455', 'cuong.le@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (4,  11,   'Phạm Thu Dung',     'NU',  DATE '2001-03-18', '0904445566', 'dung.pham@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (5,  NULL, 'Hoàng Minh Đức',    'NAM', DATE '1997-12-09', '0905556677', 'duc.hoang@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (6,  12,   'Vũ Thị Giang',      'NU',  DATE '1999-07-25', '0906667788', 'giang.vu@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (7,  NULL, 'Đỗ Gia Bảo',        'NAM', DATE '2002-11-11', '0907778899', 'bao.do@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (8,  17,   'Hoàng Quang Hải',   'NAM', DATE '1994-04-14', '0908881122', 'hai.hoang@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (9,  18,   'Nguyễn Lan Hương',  'NU',  DATE '2000-08-21', '0908882233', 'huong.nguyen@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (10, 19,   'Trần Minh Khánh',   'NAM', DATE '1993-02-09', '0908883344', 'khanh.tran@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (11, 20,   'Vũ Tùng Lâm',       'NAM', DATE '1998-06-17', '0908884455', 'lam.vu@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (12, 21,   'Lê Hà My',          'NU',  DATE '2002-09-05', '0908885566', 'my.le@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (13, 22,   'Đỗ Thanh Phong',    'NAM', DATE '1996-11-29', '0908886677', 'phong.do@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (14, 23,   'Phạm Như Quỳnh',    'NU',  DATE '2001-01-15', '0908887788', 'quynh.pham@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (15, 24,   'Bùi Thái Sơn',      'NAM', DATE '1992-07-04', '0908889900', 'son.bui@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (16, 25,   'Đặng Phương Thảo',  'NU',  DATE '1999-12-20', '0912345601', 'thao.dang@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (17, 26,   'Ngô Khánh Vy',      'NU',  DATE '2003-05-08', '0912345602', 'vy.ngo@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (18, NULL, 'Trịnh Công Thành',  'NAM', DATE '1991-03-27', '0912345603', 'thanh.trinh@gmail.com');

INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (1,  1,  'NHA_RIENG', 'Nguyễn Văn An',     '0901112233', 'Hà Nội',    'Cầu Giấy',    'Dịch Vọng Hậu', 'Số 18 Duy Tân', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (2,  1,  'VAN_PHONG', 'Nguyễn Văn An',     '0901112233', 'Hà Nội',    'Ba Đình',     'Kim Mã',        'Tầng 5, 521 Kim Mã', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (3,  2,  'NHA_RIENG', 'Trần Thị Bình',     '0902223344', 'Đà Nẵng',   'Hải Châu',    'Thạch Thang',   '120 Nguyễn Chí Thanh', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (4,  3,  'NHA_RIENG', 'Lê Hoàng Cường',    '0903334455', 'TP.HCM',    'Quận 1',      'Bến Nghé',      '45 Lê Lợi', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (5,  3,  'VAN_PHONG', 'Lê Minh Anh',       '0903339999', 'TP.HCM',    'Quận 7',      'Tân Phong',     '88 Nguyễn Văn Linh', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (6,  4,  'NHA_RIENG', 'Phạm Thu Dung',     '0904445566', 'Hà Nội',    'Đống Đa',     'Láng Hạ',       '72 Láng Hạ', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (7,  5,  'NHA_RIENG', 'Hoàng Minh Đức',    '0905556677', 'Cần Thơ',   'Ninh Kiều',   'Tân An',        '33 Hai Bà Trưng', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (8,  6,  'NHA_RIENG', 'Vũ Thị Giang',      '0906667788', 'Hải Phòng', 'Ngô Quyền',   'Lạch Tray',     '210 Lạch Tray', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (9,  7,  'NHA_RIENG', 'Đỗ Gia Bảo',        '0907778899', 'TP.HCM',    'Bình Thạnh',  'Phường 25',     '15 Điện Biên Phủ', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (10, 8,  'NHA_RIENG', 'Hoàng Quang Hải',   '0908881122', 'Hà Nội',    'Thanh Xuân',  'Nhân Chính',    '88 Lê Văn Lương', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (11, 8,  'VAN_PHONG', 'Hoàng Quang Hải',   '0908881122', 'Hà Nội',    'Nam Từ Liêm', 'Mễ Trì',        'Keangnam Landmark 72', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (12, 9,  'NHA_RIENG', 'Nguyễn Lan Hương',  '0908882233', 'TP.HCM',    'Quận 3',      'Võ Thị Sáu',    '142 Hai Bà Trưng', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (13, 10, 'NHA_RIENG', 'Trần Minh Khánh',   '0908883344', 'Hà Nội',    'Hai Bà Trưng','Bách Khoa',     'Số 3 Tạ Quang Bửu', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (14, 11, 'NHA_RIENG', 'Vũ Tùng Lâm',       '0908884455', 'Bắc Ninh',  'TP Bắc Ninh', 'Suối Hoa',      '66 Lý Thái Tổ', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (15, 12, 'NHA_RIENG', 'Lê Hà My',          '0908885566', 'Đà Nẵng',   'Sơn Trà',     'An Hải Bắc',    '29 Phạm Văn Đồng', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (16, 13, 'NHA_RIENG', 'Đỗ Thanh Phong',    '0908886677', 'TP.HCM',    'Thủ Đức',     'Thảo Điền',     '19 Xuân Thủy', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (17, 13, 'VAN_PHONG', 'Đỗ Thanh Phong',    '0908886677', 'TP.HCM',    'Quận 1',      'Đa Kao',        '37 Tôn Đức Thắng', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (18, 14, 'NHA_RIENG', 'Phạm Như Quỳnh',    '0908887788', 'Nghệ An',   'TP Vinh',     'Hưng Bình',     '54 Nguyễn Văn Cừ', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (19, 15, 'NHA_RIENG', 'Bùi Thái Sơn',      '0908889900', 'Hà Nội',    'Hoàng Mai',   'Hoàng Liệt',    'Chung cư HH2A Linh Đàm', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (20, 15, 'VAN_PHONG', 'Bùi Thái Sơn',      '0908889900', 'Hà Nội',    'Cầu Giấy',    'Quan Hoa',      'Số 3 Cầu Giấy (ĐH GTVT)', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (21, 16, 'NHA_RIENG', 'Đặng Phương Thảo',  '0912345601', 'Khánh Hòa', 'Nha Trang',   'Lộc Thọ',       '78 Trần Phú', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (22, 17, 'NHA_RIENG', 'Ngô Khánh Vy',      '0912345602', 'Bình Dương','Thủ Dầu Một', 'Phú Cường',     '112 Yersin', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (23, 18, 'NHA_RIENG', 'Trịnh Công Thành',  '0912345603', 'Hà Nội',    'Long Biên',   'Việt Hưng',     'Lô B12 Vinhomes Riverside', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (24, 2,  'VAN_PHONG', 'Trần Thị Bình',     '0902223344', 'Đà Nẵng',   'Hải Châu',    'Hải Châu 1',    '02 Quang Trung', 0);

-- ----------------------------------------------------------------------------
-- 9. KHUYẾN MÃI / VOUCHER (12 mã: 10 đang hoạt động theo thời gian thực + 2 hết hạn/tạm khóa)
-- ----------------------------------------------------------------------------
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (1, 'CHAOBANMOI',   'Giảm 200K cho khách mới [NEW_7D]', 'Áp dụng cho tài khoản mới tạo <= 7 ngày, đơn từ 1.500.000đ, tối đa 1 lượt/khách', 'TIEN_MAT',  200000, NULL,    1500000, 1, DATE '2026-01-01', TRUNC(SYSDATE) + 30, 100, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (2, 'SALE10',       'Giảm 10% tối đa 500K',             'Áp dụng cho mọi đơn hàng từ 3.000.000đ',                    'PHAN_TRAM', 10,     500000,  3000000, 5, DATE '2026-01-01', TRUNC(SYSDATE) + 45, 120, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (3, 'VIP15',        'Ưu đãi VIP giảm 15% tối đa 800K',  'Đặc quyền khách mua đơn từ 5.000.000đ trở lên',             'PHAN_TRAM', 15,     800000,  5000000, 5, DATE '2026-01-01', TRUNC(SYSDATE) + 60, 60,  1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (4, 'GIAM50K',      'Trợ giá 50K mọi đơn từ 1 triệu',   'Không giới hạn thương hiệu, dùng thả ga',                   'TIEN_MAT',  50000,  NULL,    1000000, 10,DATE '2026-01-01', TRUNC(SYSDATE) + 30, 300, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (5, 'SUMMER2025',   'Khuyến mãi Hè 2025 (Đã hết hạn)',  'Chương trình mùa hè đã kết thúc',                           'PHAN_TRAM', 20,     400000,  2000000, 1, DATE '2025-06-01', DATE '2025-08-31', 50,  0);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (6, 'SHOE100K',     'Voucher ShoeStore giảm 100K',      'Áp dụng cho đơn từ 2.000.000đ trở lên',                     'TIEN_MAT',  100000, NULL,    2000000, 4, DATE '2026-01-01', TRUNC(SYSDATE) + 30, 150, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (7, 'RUN2026',      'Ưu đãi Runner giảm 12% max 450K',  'Đồng hành giải chạy bộ 2026, đơn từ 2.500.000đ',            'PHAN_TRAM', 12,     450000,  2500000, 3, DATE '2026-01-01', TRUNC(SYSDATE) + 20, 80,  1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (8, 'FREESHIP30',   'Hỗ trợ vận chuyển 30K',            'Giảm thẳng 30K cho mọi đơn hàng từ 500.000đ',               'TIEN_MAT',  30000,  NULL,    500000,  10,DATE '2026-01-01', TRUNC(SYSDATE) + 30, 500, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (9, 'BLACKFRI25',   'Black Friday 2025 (Đã khóa)',      'Chương trình ưu đãi Black Friday năm ngoái',                'PHAN_TRAM', 25,     1000000, 4000000, 1, DATE '2025-11-20', DATE '2025-11-30', 100, 0);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (10, 'NEWMEM100K',  'Quà chào thành viên mới -100K [NEW_7D]', 'Dành riêng cho tài khoản vừa đăng ký <= 7 ngày, giới hạn 1 lượt/người', 'TIEN_MAT', 100000, NULL, 1000000, 1, DATE '2026-01-01', TRUNC(SYSDATE) + 14, 50, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (11, 'FLASH200K',   'Flash Sale giới hạn 15 suất -200K', 'Số lượng có hạn theo thời gian thực, mỗi khách chỉ 1 lượt', 'TIEN_MAT',  200000, NULL,    2500000, 1, DATE '2026-01-01', TRUNC(SYSDATE) + 2,  15,  1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (12, 'HANOI12',     'Ưu đãi nội thành Hà Nội -12%',     'Giảm 12% tối đa 350K cho đơn từ 1.800.000đ, tối đa 2 lượt/khách', 'PHAN_TRAM', 12, 350000, 1800000, 2, DATE '2026-01-01', TRUNC(SYSDATE) + 5,  40,  1);

-- ----------------------------------------------------------------------------
-- 10. NHẬP KHO QUA PKG_BAN_HANG (14 PHIẾU NHẬP: 11 DA_NHAP, 2 NHAP_TAM, 1 DA_HUY)
--     Trải đều Tháng 07/2026 -> Tháng 12/2026, tự cập nhật giá vốn bình quân gia quyền!
-- ----------------------------------------------------------------------------
DECLARE
    v_pn NUMBER;
BEGIN
    -- PN 01 (07/2026): Nhập lô Nike Pegasus, Jordan 1 Low & Air Force 1
    pkg_ban_hang.sp_tao_phieu_nhap('PN260705-001', 1, 3, TIMESTAMP '2026-07-05 09:00:00', 'DA_NHAP', 'Nhập lô Nike đợt 1 mùa Thu 2026', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1001, 20, 1920000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1002, 12, 1920000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1003,  8, 2280000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1004, 14, 2180000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1017, 15, 1920000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1018,  2, 1980000); -- Sẽ bán hết -> hết hàng size 43
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1019, 12, 2180000);

    -- PN 02 (07/2026): Nhập lô Adidas Ultraboost, Predator & Samba
    pkg_ban_hang.sp_tao_phieu_nhap('PN260710-002', 2, 3, TIMESTAMP '2026-07-10 10:30:00', 'DA_NHAP', 'Nhập lô Adidas chạy bộ & bóng đá đợt 1', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1005,  8, 2720000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1006, 12, 2720000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1007, 14, 2020000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1008, 10, 2020000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1020, 11, 2720000);

    -- PN 03 (07/2026): Nhập lô Puma RS-X & Velocity Nitro 3
    pkg_ban_hang.sp_tao_phieu_nhap('PN260715-003', 3, 8, TIMESTAMP '2026-07-15 14:15:00', 'DA_NHAP', 'Nhập lô Puma RS-X và chạy bộ Nitro', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1009, 16, 1620000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1010, 12, 1620000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1021, 14, 1620000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1042, 10, 2150000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1043,  9, 2150000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1044, 11, 2150000);

    -- PN 04 (08/2026): Nhập lô Vans & Converse
    pkg_ban_hang.sp_tao_phieu_nhap('PN260802-004', 4, 3, TIMESTAMP '2026-08-02 11:00:00', 'DA_NHAP', 'Nhập lô Vans Old Skool, Knu Skool & Converse', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1011, 18, 1050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1012, 14, 1050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1013, 12, 1200000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1014, 15, 1200000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1022, 16, 1050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1023,  2, 1200000); -- Sẽ bán hết -> hết hàng size 41
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1048, 12, 1650000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1049, 14, 1650000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1050, 10, 1650000);

    -- PN 05 (08/2026): Nhập lô New Balance 574 & 530 Retro
    pkg_ban_hang.sp_tao_phieu_nhap('PN260812-005', 5, 8, TIMESTAMP '2026-08-12 15:45:00', 'DA_NHAP', 'Nhập lô New Balance 574 Core & 530 Retro', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1015,  6, 1550000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1016, 10, 1550000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1024, 11, 1580000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1054, 15, 1780000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1055, 16, 1780000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1056, 12, 1780000);

    -- PN 06 (09/2026): Nhập lô Nike Air Force 1, Metcon 9 & Vaporfly 3
    pkg_ban_hang.sp_tao_phieu_nhap('PN260904-006', 6, 3, TIMESTAMP '2026-09-04 09:20:00', 'DA_NHAP', 'Nhập lô Nike AF1 Classic, Metcon 9 & Vaporfly 3', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1025, 18, 1980000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1026, 20, 1980000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1027, 15, 1980000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1028, 12, 2020000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1029, 10, 2450000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1030, 11, 2450000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1031,  9, 2450000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1032,  6, 3850000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1033,  8, 3850000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1034,  7, 3900000);

    -- PN 07 (09/2026): Nhập lô Adidas Samba OG & Barricade 13 Pickleball
    pkg_ban_hang.sp_tao_phieu_nhap('PN260918-007', 2, 3, TIMESTAMP '2026-09-18 13:30:00', 'DA_NHAP', 'Nhập lô Adidas Samba hot trend & Barricade Pickleball', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1035, 16, 1850000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1036, 18, 1850000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1037, 14, 1850000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1038, 12, 1920000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1039,  6, 2420000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1040, 12, 2420000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1041, 10, 2420000);

    -- PN 08 (10/2026): Nhập lô Puma MB.03 & Vans Knu Skool
    pkg_ban_hang.sp_tao_phieu_nhap('PN261006-008', 8, 8, TIMESTAMP '2026-10-06 10:15:00', 'DA_NHAP', 'Nhập lô bóng rổ Puma MB.03 & Vans Knu Skool', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1045,  6, 2650000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1046, 10, 2720000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1047,  9, 2650000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1051, 14, 1450000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1052, 12, 1450000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1053, 15, 1450000);

    -- PN 09 (10/2026): Nhập lô Jordan Brand (AJ4 Retro Bred + Luka 2 Limited)
    pkg_ban_hang.sp_tao_phieu_nhap('PN261015-009', 8, 3, TIMESTAMP '2026-10-15 16:00:00', 'DA_NHAP', 'Nhập lô Jordan Brand chính hãng giới hạn', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1057,  5, 3750000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1058,  7, 3850000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1059,  8, 3750000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1060,  2, 2380000); -- Bán hết 2/2 -> tồn 0
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1061,  1, 2380000); -- Bán hết 1/1 -> tồn 0

    -- PN 10 (10/2026): Nhập lô Hoka Clifton 9 & Speedgoat 5 Trail
    pkg_ban_hang.sp_tao_phieu_nhap('PN261022-010', 7, 3, TIMESTAMP '2026-10-22 09:40:00', 'DA_NHAP', 'Nhập lô Hoka chạy đường trường & chạy núi Trail', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1062,  6, 2680000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1063, 12, 2680000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1064, 14, 2680000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1065,  5, 2920000); -- Sắp hết hàng
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1066,  9, 2920000);

    -- PN 11 (11/2026): Nhập bổ sung đợt 2 cuối năm (test tự động tính giá vốn bình quân gia quyền!)
    pkg_ban_hang.sp_tao_phieu_nhap('PN261118-011', 1, 3, TIMESTAMP '2026-11-18 10:00:00', 'DA_NHAP', 'Nhập bổ sung hàng bán chạy mùa sale cuối năm', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1001, 10, 1980000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1026, 10, 2040000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1036, 10, 1900000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1055,  8, 1820000);

    -- PN 12 (12/2026): Phiếu NHAP_TAM chờ Thủ kho bấm Xác nhận nhập kho khi demo!
    pkg_ban_hang.sp_tao_phieu_nhap('PN261209-012', 8, 8, TIMESTAMP '2026-12-09 14:20:00', 'NHAP_TAM', 'Lô tái nhập Jordan Luka 2 & AJ4 đang chờ kiểm đếm', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1060, 10, 2400000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1061, 10, 2400000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1057,  8, 3780000);

    -- PN 13 (12/2026): Phiếu NHAP_TAM thứ 2 cho hàng Running & Pickleball sắp hết
    pkg_ban_hang.sp_tao_phieu_nhap('PN261210-013', 7, 3, TIMESTAMP '2026-12-10 16:30:00', 'NHAP_TAM', 'Lô bổ sung Hoka Clifton 9, Speedgoat 5 & Vaporfly 3', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1062, 12, 2700000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1065, 10, 2950000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1032,  8, 3880000);

    -- PN 14 (11/2026): Phiếu DA_HUY (tạo nháp rồi hủy để demo đủ 3 trạng thái phiếu nhập)
    pkg_ban_hang.sp_tao_phieu_nhap('PN261125-014', 4, 8, TIMESTAMP '2026-11-25 11:10:00', 'NHAP_TAM', 'Hủy do nhà cung cấp giao chậm lịch sale 12.12', v_pn);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1011, 20, 1080000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn, 1013, 15, 1220000);
    UPDATE phieu_nhap SET trang_thai = 'DA_HUY' WHERE ma_pn = v_pn;
END;
/

-- ----------------------------------------------------------------------------
-- 11. GIỎ HÀNG MẪU TRÊN WEB (8 GIỎ HÀNG — 16 DÒNG SẢN PHẨM)
--     KH 1 (an.nguyen@gmail.com) có sẵn 4 đôi của 3 thương hiệu -> thấy ngay gom nhóm Shopee!
-- ----------------------------------------------------------------------------
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (1, 1,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (2, 2,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (3, 3,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (4, 4,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (5, NULL, 'sess_guest_demo_2026_01');
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (6, 8,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (7, 9,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (8, 12,   NULL);

INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1026, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1004, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1036, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1064, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (2, 1010, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (2, 1049, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (3, 1008, 2);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (3, 1013, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (4, 1001, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (4, 1054, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (5, 1011, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (5, 1014, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (6, 1033, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (7, 1035, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (8, 1063, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (8, 1024, 1);

-- ----------------------------------------------------------------------------
-- 12. ĐƠN HÀNG, TIMELINE & THANH TOÁN (42 ĐƠN TRẢI ĐỀU 6 THÁNG: 07/2026 -> 12/2026)
--     Đủ mọi trạng thái (28 HOAN_THANH, 4 CHO_XAC_NHAN, 4 DA_XAC_NHAN, 3 DANG_GIAO,
--     2 DA_HUY, 1 TRA_HANG), đủ mọi phương thức TT & 2 đơn Guest Checkout!
-- ----------------------------------------------------------------------------
DECLARE
    v_dh    NUMBER;
    v_code  VARCHAR2(30);
    v_tong  NUMBER(14,0);
BEGIN
    -- ===================== THÁNG 07/2026 (4 ĐƠN HOAN_THANH) =====================
    -- ĐƠN 1: KH 1 mua ONLINE, voucher SALE10, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-07-18 10:15:00', p_ghi_chu => 'Giao giờ hành chính tòa nhà Duy Tân',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1001, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1005, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202607180001', '00', TIMESTAMP '2026-07-18 10:18:00', 'VNPay IPN thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26071801');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 2: KH 2 mua POS TAI_QUAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 6, p_phuong_thuc_tt => 'TIEN_MAT',
        p_ngay_dat => TIMESTAMP '2026-07-22 16:40:00', p_ghi_chu => 'Mua trực tiếp tại quầy POS',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1003, 2);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'TIEN_MAT', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-07-22 16:45:00', 'Thu tiền mặt tại quầy');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 6);

    -- ĐƠN 3: KH 8 mua ONLINE, CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 8, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'RUN2026', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-07-25 19:20:00', p_ghi_chu => 'Chạy giải Hồ Tây',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1002, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1006, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'VCB202607250003', '00', TIMESTAMP '2026-07-25 19:24:00', 'VietQR VCB thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHTK', 'GHTK26072503');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 4: KH 10 mua POS THE_NGAN_HANG -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 10, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 10, p_phuong_thuc_tt => 'THE',
        p_ngay_dat => TIMESTAMP '2026-07-29 18:05:00', p_ghi_chu => 'Quẹt thẻ Visa tại quầy',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1009, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1042, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'THE', v_tong, 'THU_TIEN', 'THANH_CONG', 'POS202607290004', '00', TIMESTAMP '2026-07-29 18:08:00', 'POS Visa thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 10);

    -- ===================== THÁNG 08/2026 (5 ĐƠN HOAN_THANH) =====================
    -- ĐƠN 5: KH 3 mua ONLINE, voucher CHAOBANMOI (1 lần/khách — giữ cho Test 5 bảo vệ!), COD -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 3, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-08-06 14:20:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1009, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1011, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26080605');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-08-09 11:00:00', 'Đối soát thu hộ COD thành công');

    -- ĐƠN 6: KH 9 mua ONLINE (Converse Run Star + NB 530), MOMO -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 9, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'MOMO',
        p_ngay_dat => TIMESTAMP '2026-08-14 11:30:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1048, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1054, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'THU_TIEN', 'THANH_CONG', 'MOMO2026081406', '0', TIMESTAMP '2026-08-14 11:32:00', 'Ví MoMo thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHN', 'GHN26081406');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 9);

    -- ĐƠN 7: KH 11 mua ONLINE, VNPAY -> HOAN_THANH (bán hết 1018 Pegasus Xanh Dương 43!)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 11, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-08-19 20:15:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1018, 2);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202608190007', '00', TIMESTAMP '2026-08-19 20:18:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'VIETTEL_POST', 'VTP26081907');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 8: KH 12 mua ONLINE, COD -> HOAN_THANH (bán hết 1023 Converse Chuck 70 Kem 41!)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 12, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'GIAM50K', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-08-24 09:50:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1023, 2);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHTK', 'GHTK26082408');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-08-27 14:00:00', 'Đối soát COD');

    -- ĐƠN 9: KH 18 (Khách POS offline) mua tại quầy -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 18, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 6, p_phuong_thuc_tt => 'TIEN_MAT',
        p_ngay_dat => TIMESTAMP '2026-08-30 15:10:00', p_ghi_chu => 'Khách mua 2 đôi cho gia đình tại quầy',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1015, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1022, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'TIEN_MAT', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-08-30 15:12:00', 'Thu tiền mặt tại quầy');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 6);

    -- ===================== THÁNG 09/2026 (5 ĐƠN HOAN_THANH) =====================
    -- ĐƠN 10: KH 1 mua ONLINE lần 2 (Vaporfly 3 + AF1), VIP15, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-09-08 09:30:00', p_ghi_chu => 'Chuẩn bị giải Marathon Hà Nội',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1032, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1025, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202609080010', '00', TIMESTAMP '2026-09-08 09:33:00', 'Thanh toán VNPay');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26090810');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 11: KH 13 mua ONLINE (Adidas Barricade Pickleball + Metcon 9), CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 13, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-09-20 14:40:00', p_ghi_chu => 'Đặt giày đánh Pickleball cuối tuần',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1039, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1029, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'TCB202609200011', '00', TIMESTAMP '2026-09-20 14:45:00', 'VietQR Techcombank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHTK', 'GHTK26092011');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 12: KH 14 mua ONLINE (Adidas Samba OG), COD -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 14, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-09-23 10:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1035, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1038, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHN', 'GHN26092312');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 9);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-09-26 16:00:00', 'Thu hộ COD');

    -- ĐƠN 13: KH 2 mua ONLINE (Nike AF1 + Samba), SALE10, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-09-26 21:00:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1026, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1036, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202609260013', '00', TIMESTAMP '2026-09-26 21:02:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26092613');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 14: KH 15 mua POS (Adidas Ultraboost + Metcon 9) -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 15, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 10, p_phuong_thuc_tt => 'THE',
        p_ngay_dat => TIMESTAMP '2026-09-29 17:45:00', p_ghi_chu => 'Khách thử size 42 tại shop',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1005, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1030, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'THE', v_tong, 'THU_TIEN', 'THANH_CONG', 'POS202609290014', '00', TIMESTAMP '2026-09-29 17:48:00', 'POS Mastercard');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 10);

    -- ===================== THÁNG 10/2026 (6 ĐƠN: 5 HOAN_THANH + 1 DA_HUY) =====================
    -- ĐƠN 15: KH 1 mua ONLINE lần 3 (Jordan 4 Bred + Predator), VIP15, CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-10-16 09:30:00', p_ghi_chu => 'Đặt giày đá bóng & Jordan 4 sưu tầm',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1007, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1057, 2);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'VCB202610168899', '00', TIMESTAMP '2026-10-16 09:35:00', 'Chuyển khoản Vietcombank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHTK', 'GHTK26101615');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 16: KH 8 mua ONLINE (Jordan Luka 2 Limited -> HẾT SẠCH TỒN KHO 1060 & 1061!), VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 8, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-10-18 13:15:00', p_ghi_chu => 'Đặt 3 đôi Luka 2 cho đội bóng rổ công ty',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1060, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1061, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202610180016', '00', TIMESTAMP '2026-10-18 13:18:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26101816');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 17: KH 16 mua ONLINE (Puma MB.03 + Vans Knu Skool), MOMO -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 16, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'MOMO',
        p_ngay_dat => TIMESTAMP '2026-10-21 15:20:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1045, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1051, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'THU_TIEN', 'THANH_CONG', 'MOMO2026102117', '0', TIMESTAMP '2026-10-21 15:23:00', 'Ví MoMo thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'VIETTEL_POST', 'VTP26102117');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 9);

    -- ĐƠN 18: KH 10 mua ONLINE (Hoka Clifton 9 + Speedgoat 5), RUN2026, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 10, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'RUN2026', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-10-25 08:40:00', p_ghi_chu => 'Chạy Vietnam Mountain Marathon',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1062, 2);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1065, 2);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202610250018', '00', TIMESTAMP '2026-10-25 08:42:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26102518');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 19: KH 17 mua ONLINE (Converse Run Star + NB 574 Hồng), COD -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 17, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-10-28 19:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1049, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1024, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHTK', 'GHTK26102819');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-10-31 10:00:00', 'Đối soát COD');

    -- ĐƠN 20: KH 5 mua ONLINE trả trước MOMO -> DA_HUY (tự hoàn kho + hoàn voucher + hoàn tiền MOMO)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 5, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI', p_phuong_thuc_tt => 'MOMO',
        p_ngay_dat => TIMESTAMP '2026-10-29 11:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1013, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'THU_TIEN', 'THANH_CONG', 'MOMO2026102920', '0', TIMESTAMP '2026-10-29 11:12:00', 'Thanh toán ví MoMo');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_HUY', 4, 'Khách đổi ý chọn sang mẫu chạy bộ khác');
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'HOAN_TIEN', 'THANH_CONG', 'MOMO20261029RF', '0', TIMESTAMP '2026-10-29 14:00:00', 'Hoàn tiền 100% qua MoMo');

    -- ===================== THÁNG 11/2026 (7 ĐƠN: 6 HOAN_THANH + 1 DA_HUY) =====================
    -- ĐƠN 21: KH 6 mua ONLINE 2 đôi New Balance -> HOAN_THANH (VNPAY)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 6, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-11-04 19:00:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1015, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1016, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1055, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202611040021', '00', TIMESTAMP '2026-11-04 19:04:00', 'Thanh toán VNPay');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26110421');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 22: KH 2 mua ONLINE (Hoka Clifton 9 + Puma Velocity), RUN2026, CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'RUN2026', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-11-11 00:15:00', p_ghi_chu => 'Săn sale 11.11 siêu tốc',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1063, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1043, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'MB202611110022', '00', TIMESTAMP '2026-11-11 00:18:00', 'VietQR MBBank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26111122');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 23: KH 1 mua POS TAI_QUAY (Nike AJ1 Low + Adidas Samba), TIEN_MAT -> HOAN_THANH (đẩy KH 1 lên KIM_CUONG!)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 6, p_phuong_thuc_tt => 'TIEN_MAT',
        p_ngay_dat => TIMESTAMP '2026-11-15 16:20:00', p_ghi_chu => 'Mua thêm quà sinh nhật tại cửa hàng',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1003, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1037, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'TIEN_MAT', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-11-15 16:22:00', 'Thu tiền mặt tại quầy');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 6);

    -- ĐƠN 24: KH 3 mua ONLINE (Jordan 4 Đỏ + Nike AF1 Kem), SALE10, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 3, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-11-19 21:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1058, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1028, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202611190024', '00', TIMESTAMP '2026-11-19 21:12:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHTK', 'GHTK26111924');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 9);

    -- ĐƠN 25: KH 13 mua ONLINE (Puma MB.03 + Adidas Barricade), VIP15, CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 13, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-11-24 12:30:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1046, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1039, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1021, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'TCB202611240025', '00', TIMESTAMP '2026-11-24 12:35:00', 'VietQR Techcombank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26112425');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 26: KH 15 mua ONLINE (Nike Vaporfly 3 + Hoka Speedgoat 5), VIP15, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 15, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-11-28 08:20:00', p_ghi_chu => 'Giao về cổng ĐH GTVT Cầu Giấy',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1032, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1065, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202611280026', '00', TIMESTAMP '2026-11-28 08:22:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26112826');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 27: KH 11 mua ONLINE COD -> DA_HUY (khách tự hủy trước khi duyệt)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 11, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-11-29 22:00:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1052, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_HUY', 4, 'Khách đặt nhầm size 42 sang 41');

    -- ===================== THÁNG 12/2026 (11 ĐƠN ĐỦ MỌI TRẠNG THÁI LIVE DEMO!) =====================
    -- ĐƠN 28: KH 10 mua ONLINE (Ultraboost + NB 530 + Nike AF1), VIP15, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 10, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-12-01 10:05:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1005, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1056, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1027, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202612010028', '00', TIMESTAMP '2026-12-01 10:08:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26120128');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 29: KH 2 mua ONLINE -> HOAN_THANH -> TRA_HANG (hoàn kho + trừ điểm + hoàn tiền)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-12-02 15:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1014, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'MB202612020029', '00', TIMESTAMP '2026-12-02 15:15:00', 'Chuyển khoản MBBank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHTK', 'GHTK26120229');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'TRA_HANG', 2, 'Giày hơi chật mũi, khách trả hàng còn nguyên tem hộp');
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'HOAN_TIEN', 'THANH_CONG', 'MB20261204RF29', '00', TIMESTAMP '2026-12-04 10:00:00', 'Hoàn tiền trả hàng 100%');

    -- ĐƠN 30: KH 8 mua POS TAI_QUAY (Jordan 4 + Hoka Clifton 9), THE_NGAN_HANG -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 8, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 6, p_phuong_thuc_tt => 'THE',
        p_ngay_dat => TIMESTAMP '2026-12-04 18:30:00', p_ghi_chu => 'Khách VIP ghé quầy lấy thêm 2 đôi',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1057, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1062, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'THE', v_tong, 'THU_TIEN', 'THANH_CONG', 'POS202612040030', '00', TIMESTAMP '2026-12-04 18:33:00', 'Quẹt thẻ JCB');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 6);

    -- ĐƠN 31: KH 9 mua ONLINE (Samba OG + Vans Knu Skool), SALE10, VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 9, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-12-06 11:20:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1036, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1053, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202612060031', '00', TIMESTAMP '2026-12-06 11:22:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHN', 'GHN26120631');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 9);

    -- ---------- 3 ĐƠN DANG_GIAO (có ma_kh NOT NULL để Test 6 bảo vệ PASS!) ----------
    -- ĐƠN 32: KH 4 mua ONLINE đơn < 2tr (ship 30K) -> DANG_GIAO (COD chờ thu)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 4, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-12-07 20:05:00', p_ghi_chu => 'Gọi trước khi giao 15 phút',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1012, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'VIETTEL_POST', 'VTP26120732');
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Chờ shipper thu hộ COD');

    -- ĐƠN 33: KH 12 mua ONLINE (Nike AF1 + Puma MB.03), VNPAY -> DANG_GIAO
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 12, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-12-08 09:40:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1025, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1045, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202612080033', '00', TIMESTAMP '2026-12-08 09:43:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 3, NULL, 'GHN', 'GHN26120833');

    -- ĐƠN 34: KH 16 mua ONLINE (Hoka Clifton 9 Trắng), CHUYEN_KHOAN -> DANG_GIAO
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 16, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-12-08 16:50:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1064, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'BIDV20261208034', '00', TIMESTAMP '2026-12-08 16:55:00', 'Chuyển khoản VietQR');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 9);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 8, NULL, 'GHTK', 'GHTK26120834');

    -- ---------- 4 ĐƠN DA_XAC_NHAN (Chờ Thủ kho Soạn hàng / In Pick List / Bàn giao ĐVVC!) ----------
    -- ĐƠN 35: GUEST CHECKOUT 1 (Khách vãng lai KHÔNG đăng nhập) -> DA_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh          => NULL,
        p_hinh_thuc_mua  => 'ONLINE',
        p_phuong_thuc_tt => 'COD',
        p_ten_nguoi_nhan => 'Phan Quốc Khánh',
        p_sdt_nguoi_nhan => '0918889900',
        p_email_nn       => 'khanh.guest@gmail.com',
        p_dia_chi_giao   => '256 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội',
        p_ngay_dat       => TIMESTAMP '2026-12-09 10:30:00',
        p_ghi_chu        => 'Khách mua nhanh không cần tài khoản (Guest Checkout)',
        p_ma_dh_out      => v_dh,
        p_ma_code_out    => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1004, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Thu COD khách vãng lai');

    -- ĐƠN 36: KH 14 mua ONLINE (Nike Pegasus + NB 530), VNPAY -> DA_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 14, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-12-09 15:20:00', p_ghi_chu => 'Đóng gói chống móp hộp giúp mình nhé',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1017, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1054, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202612090036', '00', TIMESTAMP '2026-12-09 15:22:00', 'VNPay thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);

    -- ĐƠN 37: KH 15 mua ONLINE (Adidas Barricade Trắng + Vans Old Skool), COD -> DA_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 15, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-12-10 08:50:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1040, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1022, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Thu COD khi nhận hàng');

    -- ĐƠN 38: KH 1 mua ONLINE (Jordan 4 Trắng + Nike AJ1 Trắng), VIP15, CHUYEN_KHOAN -> DA_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-12-10 14:10:00', p_ghi_chu => 'Giao hỏa tốc nội thành Hà Nội',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1059, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1019, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'VCB202612100038', '00', TIMESTAMP '2026-12-10 14:15:00', 'VietQR VCB thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);

    -- ---------- 4 ĐƠN CHO_XAC_NHAN (Chờ Quản lý/NV Bán hàng bấm Duyệt hàng loạt!) ----------
    -- ĐƠN 39: KH 7 đặt ONLINE mới -> CHO_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 7, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-12-11 08:45:00', p_ghi_chu => 'Đơn mới đặt chờ nhân viên gọi xác nhận',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1002, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'COD khi nhận hàng');

    -- ĐƠN 40: KH 17 đặt ONLINE mới -> CHO_XAC_NHAN (VNPAY đã thanh toán chờ duyệt!)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 17, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'GIAM50K', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-12-11 10:15:00', p_ghi_chu => 'Đã thanh toán VNPay, nhờ shop duyệt sớm',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1035, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1050, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202612110040', '00', TIMESTAMP '2026-12-11 10:17:00', 'VNPay thành công');

    -- ĐƠN 41: KH 6 đặt ONLINE mới -> CHO_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 6, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SHOE100K', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-12-11 13:40:00', p_ghi_chu => 'Cho kiểm tra hàng trước khi thanh toán',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1063, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'COD khi nhận hàng');

    -- ĐƠN 42: GUEST CHECKOUT 2 (Khách vãng lai đặt mới) -> CHO_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh          => NULL,
        p_hinh_thuc_mua  => 'ONLINE',
        p_phuong_thuc_tt => 'COD',
        p_ten_nguoi_nhan => 'Lê Minh Tuấn',
        p_sdt_nguoi_nhan => '0939112233',
        p_email_nn       => 'tuan.guest@gmail.com',
        p_dia_chi_giao   => '144 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
        p_ngay_dat       => TIMESTAMP '2026-12-11 17:05:00',
        p_ghi_chu        => 'Giao sau 18h giờ tan học',
        p_ma_dh_out      => v_dh,
        p_ma_code_out    => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1026, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Thu COD khách vãng lai');
END;
/

-- ----------------------------------------------------------------------------
-- 12B. 2 BẢN GHI KIỂM KÊ KHO (KIEM_KE) ĐỂ LỊCH SỬ KHO ĐỦ CẢ 5 LOẠI BIẾN ĐỘNG
--      (Vẫn giữ chênh lệch kiểm toán = 0 cho 100% biến thể!)
-- ----------------------------------------------------------------------------
DECLARE
    v_ton NUMBER;
BEGIN
    -- Kiểm kê cuối tháng 11: SKU 1003 (Nike AJ1 Low Đỏ 41) phát hiện lệch -1 đôi lỗi keo -> giữ tồn 4 (sắp hết)
    SELECT so_luong_ton INTO v_ton FROM bien_the_sp WHERE ma_bt = 1003 FOR UPDATE;
    UPDATE bien_the_sp SET so_luong_ton = v_ton - 1 WHERE ma_bt = 1003;
    INSERT INTO lich_su_kho (ma_bt, loai_bien_dong, so_luong_thay_doi, ton_truoc, ton_sau, ma_chung_tu, ghi_chu, thoi_gian)
    VALUES (1003, 'KIEM_KE', -1, v_ton, v_ton - 1, 'KK261130-01', 'Kiểm kê định kỳ cuối T11: xuất hủy 1 đôi bị rách hộp & ố đế', TIMESTAMP '2026-11-30 17:30:00');

    -- Kiểm kê cuối tháng 11: SKU 1011 (Vans Old Skool Đen 39) tìm thấy thêm +2 đôi ở kệ dự phòng
    SELECT so_luong_ton INTO v_ton FROM bien_the_sp WHERE ma_bt = 1011 FOR UPDATE;
    UPDATE bien_the_sp SET so_luong_ton = v_ton + 2 WHERE ma_bt = 1011;
    INSERT INTO lich_su_kho (ma_bt, loai_bien_dong, so_luong_thay_doi, ton_truoc, ton_sau, ma_chung_tu, ghi_chu, thoi_gian)
    VALUES (1011, 'KIEM_KE', 2, v_ton, v_ton + 2, 'KK261130-02', 'Kiểm kê định kỳ cuối T11: bổ sung 2 đôi nguyên seal tìm thấy ở kệ B2', TIMESTAMP '2026-11-30 17:45:00');
END;
/

-- ----------------------------------------------------------------------------
-- 13. ĐÁNH GIÁ & NHẬN XÉT SẢN PHẨM (24 ĐÁNH GIÁ VERIFIED PURCHASE TỪ ĐƠN HOAN_THANH)
--     (19 đánh giá đã phản hồi + 5 đánh giá CHƯA phản hồi để demo cảnh báo Admin Reviews!)
-- ----------------------------------------------------------------------------
DECLARE
    PROCEDURE sp_them_dg (
        p_ma_sp    NUMBER,
        p_ma_kh    NUMBER,
        p_so_sao   NUMBER,
        p_noi_dung VARCHAR2,
        p_phan_hoi VARCHAR2
    ) IS
        v_ctdh NUMBER;
    BEGIN
        SELECT ct.ma_ctdh INTO v_ctdh
          FROM chi_tiet_dh ct
          JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
          JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
         WHERE dh.ma_kh      = p_ma_kh
           AND bt.ma_sp      = p_ma_sp
           AND dh.trang_thai = 'HOAN_THANH'
           AND NOT EXISTS (SELECT 1 FROM danh_gia_sp d WHERE d.ma_ctdh = ct.ma_ctdh)
         FETCH FIRST 1 ROW ONLY;

        INSERT INTO danh_gia_sp (ma_sp, ma_kh, ma_ctdh, so_sao, noi_dung, phan_hoi_shop)
        VALUES (p_ma_sp, p_ma_kh, v_ctdh, p_so_sao, p_noi_dung, p_phan_hoi);
    END;
BEGIN
    sp_them_dg(101, 1,  5, 'Giày Pegasus 40 chạy rất êm, thoáng chân, đóng gói hộp nguyên vẹn không móp.', 'Cảm ơn anh An đã tin tưởng ủng hộ ShoeStore ạ!');
    sp_them_dg(103, 1,  5, 'Đế Ultraboost 22 nảy và ôm chân cực thích, giao hàng nội thành Hà Nội siêu nhanh.', 'Shop cảm ơn anh nhiều, chúc anh có những buổi chạy thật sung sức!');
    sp_them_dg(102, 2,  5, 'Phối màu đỏ lên chân nổi bật, nhân viên tại quầy tư vấn chọn size rất nhiệt tình.', 'Cảm ơn bạn Bình đã ghé trực tiếp cửa hàng trải nghiệm nhé!');
    sp_them_dg(104, 1,  4, 'Giày đá bóng bám sân tốt, form hơi ôm ngang nên anh em chân bè nhớ tăng nửa size.', 'Góp ý chọn size của anh rất hữu ích cho các khách sau ạ!');
    sp_them_dg(105, 3,  5, 'Đế chunky hack dáng nhưng cầm nhẹ hơn tưởng tượng, áp mã CHAOBANMOI giảm 200K quá hời.', NULL);
    sp_them_dg(108, 6,  5, 'Màu xanh lá và xám ngoài đời xinh xỉu, mang đi làm cả ngày không bị đau gót.', 'Cảm ơn chị Giang đã mua ủng hộ shop nhiều đôi ạ!');
    sp_them_dg(101, 8,  5, 'Chạy 10km Hồ Tây chân vẫn rất khỏe, đáng từng đồng trong tầm giá dưới 3 triệu.', 'Cảm ơn anh Hải, chúc anh phá PR ở giải tới nhé!');
    sp_them_dg(103, 8,  5, 'Đế Boost chính hãng đàn hồi rõ rệt, hộp full tem tag check chuẩn.', 'Cảm ơn anh Hải đã để lại đánh giá 5 sao cho shop!');
    sp_them_dg(114, 10, 4, 'Puma Velocity Nitro 3 chạy tempo rất ngon, giao hàng nhanh, hộp có vết xước nhẹ ở góc.', 'Shop ghi nhận và sẽ bọc chống sốc 2 lớp kỹ hơn ạ, cảm ơn anh Khánh!');
    sp_them_dg(106, 3,  5, 'Vans Old Skool kinh điển dễ phối quần jeans, đế waffle bám chắc.', 'Cảm ơn anh Cường đã luôn đồng hành cùng ShoeStore!');
    sp_them_dg(116, 9,  5, 'Run Star Hike màu hồng pastel siêu cưng, độn 5cm đi rất chắc chân không bị nặng.', 'Cảm ơn chị Hương nhiều ạ, mang lên chân cực tôn dáng luôn!');
    sp_them_dg(118, 9,  5, 'New Balance 530 nhẹ tênh, đi du lịch bộ 15.000 bước không hề đau chân.', 'Cảm ơn chị Hương đã tin tưởng ShoeStore!');
    sp_them_dg(101, 11, 5, 'Màu xanh dương cực nổi, chạy sáng sớm rất thoáng khí.', 'Cảm ơn anh Lâm đã ủng hộ shop ạ!');
    sp_them_dg(107, 12, 4, 'Converse Chuck 70 vải dày dặn, lót êm hơn bản thường nhiều.', 'Cảm ơn bạn My, hẹn gặp bạn ở đơn hàng tiếp theo!');
    sp_them_dg(111, 1,  5, 'Siêu giày Vaporfly 3 đúng đỉnh cao, chạy half-marathon rút ngắn được gần 4 phút!', 'Chúc mừng thành tích mới cực cháy của anh An ạ!');
    sp_them_dg(109, 1,  5, 'Air Force 1 trắng tinh khôi, da mềm và form chuẩn size EU.', 'Cảm ơn khách hàng Kim Cương của shop!');
    sp_them_dg(113, 13, 5, 'Đánh Pickleball di chuyển ngang cực vững, không hề bị trơn trượt trên sân cứng.', 'Cảm ơn anh Phong đã review siêu có tâm cho anh em hội Pickleball!');
    sp_them_dg(110, 13, 5, 'Metcon 9 squat gánh tạ cực chắc gót, đáng mua nhất cho dân tập gym.', 'Cảm ơn anh Phong rất nhiều ạ!');
    sp_them_dg(112, 14, 5, 'Samba OG lên đồ đi học hay đi cafe đều đẹp xuất sắc, giao về Vinh chỉ mất 2 ngày.', NULL);
    sp_them_dg(119, 1,  5, 'Jordan 4 Retro Bred hoàn thiện cực kỳ sắc nét, đóng double box chuẩn sưu tầm.', 'Cảm ơn anh An đã tin tưởng chốt đơn siêu phẩm nhà Jordan!');
    sp_them_dg(120, 8,  5, 'Luka 2 đánh bóng rổ bước step-back siêu chắc chân, may quá mua kịp 3 đôi cuối cùng!', NULL);
    sp_them_dg(115, 16, 4, 'MB.03 màu đỏ rực cực ngầu, đệm êm, nên đi tất dày sẽ ôm cổ chân hơn.', NULL);
    sp_them_dg(121, 10, 5, 'Hoka Clifton 9 êm như đi trên mây thật sự, chạy recovery cực đã.', 'Cảm ơn anh Khánh đã tin dùng dòng Hoka chính hãng tại shop!');
    sp_them_dg(122, 15, 5, 'Speedgoat 5 đế Vibram bám đường rừng siêu dính, áp voucher VIP15 tiết kiệm hẳn 800K.', NULL);
END;
/

COMMIT;

-- ----------------------------------------------------------------------------
-- 14. ĐỒNG BỘ BỘ ĐẾM IDENTITY (START WITH LIMIT VALUE) & CẬP NHẬT THỐNG KÊ CBO
-- ----------------------------------------------------------------------------
ALTER TABLE vai_tro      MODIFY (ma_vt   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE tai_khoan    MODIFY (ma_tk   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE thuong_hieu  MODIFY (ma_th   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE danh_muc     MODIFY (ma_dm   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE mau_sac      MODIFY (ma_mau  GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE kich_co      MODIFY (ma_size GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE san_pham     MODIFY (ma_sp   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE bien_the_sp  MODIFY (ma_bt   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE hinh_anh_sp  MODIFY (ma_anh  GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE nha_cung_cap MODIFY (ma_ncc  GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE nhan_vien    MODIFY (ma_nv   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE khach_hang   MODIFY (ma_kh   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE dia_chi_kh   MODIFY (ma_dc   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE gio_hang     MODIFY (ma_gh   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE khuyen_mai   MODIFY (ma_km   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE));

BEGIN
    -- Biên dịch lại các View/Trigger/Package bị đánh dấu INVALID sau lệnh ALTER TABLE IDENTITY
    DBMS_UTILITY.COMPILE_SCHEMA(schema => USER, compile_all => FALSE);
    DBMS_STATS.GATHER_SCHEMA_STATS(ownname => USER);
END;
/

-- Kiểm tra tổng quan toàn bộ 24 bảng, số bản ghi và trạng thái đối tượng
SELECT table_name, tablespace_name, num_rows
  FROM user_tables
 ORDER BY table_name;

SELECT object_name, object_type, status
  FROM user_objects
 WHERE status <> 'VALID';
