-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 04 : DỮ LIỆU MẪU ĐẦY ĐỦ 24 BẢNG CHO WEB BÁN HÀNG & THI BẢO VỆ
-- NGƯỜI CHẠY: SHOE_USER (localhost:1521/FREEPDB1) -> Nhấn F5 (Run Script)
--
-- THÔNG TIN ĐĂNG NHẬP WEB TEST CHO CẢ NHÓM (MẬT KHẨU CHUNG: 123456):
--   + Admin hệ thống : admin@shoestore.vn
--   + Quản lý shop   : minh.tq@shoestore.vn
--   + Thủ kho        : tuan.dm@shoestore.vn
--   + NV Bán hàng    : lan.dt@shoestore.vn  | mai.nt@shoestore.vn (Thu ngân)
--   + Khách hàng     : an.nguyen@gmail.com  | binh.tran@gmail.com
--   (Hash BCrypt được sinh từ Spring Security BCryptPasswordEncoder strength=10)
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- ----------------------------------------------------------------------------
-- 1. VAI TRÒ & TÀI KHOẢN ĐĂNG NHẬP WEB (Mật khẩu gốc của mọi TK mẫu: 123456)
-- ----------------------------------------------------------------------------
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (1, 'ADMIN',      'Quản trị hệ thống',       'Toàn quyền cấu hình hệ thống và tài khoản');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (2, 'QUAN_LY',    'Quản lý cửa hàng',        'Quản lý sản phẩm, khuyến mãi, nhân sự và báo cáo lãi lỗ');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (3, 'BAN_HANG',   'Nhân viên bán hàng/POS',  'Tư vấn, duyệt đơn Online và thanh toán POS tại quầy');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (4, 'THU_KHO',    'Nhân viên kho',           'Quản lý nhà cung cấp, nhập kho và kiểm kê tồn kho');
INSERT INTO vai_tro (ma_vt, ma_code_vt, ten_vt, mo_ta) VALUES (5, 'KHACH_HANG', 'Khách hàng thành viên',   'Mua sắm trên Web, lưu sổ địa chỉ, tích điểm và đánh giá');

-- BCrypt chuẩn của chuỗi "123456": $2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (1,  'admin@shoestore.vn',   '0981000000', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 1, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (2,  'minh.tq@shoestore.vn', '0981000001', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 2, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (3,  'huy.vq@shoestore.vn',  '0981000002', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 2, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (4,  'tuan.dm@shoestore.vn', '0981000003', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 4, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (5,  'lan.dt@shoestore.vn',  '0981000004', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (6,  'khoa.ba@shoestore.vn', '0981000005', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (7,  'mai.nt@shoestore.vn',  '0981000006', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 3, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (8,  'an.nguyen@gmail.com',  '0901112233', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (9,  'binh.tran@gmail.com',  '0902223344', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (10, 'cuong.le@gmail.com',   '0903334455', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (11, 'dung.pham@gmail.com',  '0904445566', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);
INSERT INTO tai_khoan (ma_tk, email, sdt, mat_khau_hash, ma_vt, da_xac_thuc) VALUES (12, 'giang.vu@gmail.com',   '0906667788', '$2a$10$ZGDlKFanWLe8uDURAWygP.nkyZ1SgzUumqBFO9ct/kgsArw7PUv/O', 5, 1);

-- ----------------------------------------------------------------------------
-- 2. THƯƠNG HIỆU (7 bản ghi - Asics chưa có SP để test LEFT JOIN)
-- ----------------------------------------------------------------------------
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (1, 'Nike',        'nike',        'Mỹ',       'https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_NIKE.svg', 'Thương hiệu giày thể thao hàng đầu thế giới');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (2, 'Adidas',      'adidas',      'Đức',      'https://upload.wikimedia.org/wikipedia/commons/2/20/Adidas_Logo.svg', 'Nổi bật với công nghệ đệm Boost và giày bóng đá');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (3, 'Puma',        'puma',        'Đức',      'https://upload.wikimedia.org/wikipedia/en/d/da/Puma_complete_logo.svg', 'Phong cách thể thao năng động, trẻ trung');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (4, 'Converse',    'converse',    'Mỹ',       'https://upload.wikimedia.org/wikipedia/commons/3/30/Converse_logo.svg', 'Giày canvas cổ điển biểu tượng');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (5, 'Vans',        'vans',        'Mỹ',       'https://upload.wikimedia.org/wikipedia/commons/9/91/Vans-logo.svg', 'Giày trượt ván và thời trang đường phố');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (6, 'New Balance', 'new-balance', 'Mỹ',       'https://upload.wikimedia.org/wikipedia/commons/e/ea/New_Balance_logo.svg', 'Giày chạy bộ và lifestyle êm ái');
INSERT INTO thuong_hieu (ma_th, ten_th, slug, quoc_gia, logo_url, mo_ta) VALUES (7, 'Asics',       'asics',       'Nhật Bản', 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Asics_Logo.svg', 'Chuyên giày chạy bộ kỹ thuật cao (sắp mở bán)');

-- ----------------------------------------------------------------------------
-- 3. DANH MỤC (8 bản ghi - phân cấp cha con 2 tầng kèm slug cho menu Web)
-- ----------------------------------------------------------------------------
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (1, 'Giày thể thao chuyên dụng', 'giay-the-thao-chuyen-dung', NULL, 1, 'Nhóm giày tối ưu hiệu năng luyện tập và thi đấu');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (2, 'Giày thời trang Lifestyle',  'giay-thoi-trang-lifestyle', NULL, 2, 'Nhóm giày mang hằng ngày và phong cách đường phố');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (3, 'Chạy bộ',                   'giay-chay-bo',              1,    1, 'Giày chạy đường dài, đệm êm hoàn trả lực tốt');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (4, 'Bóng đá',                   'giay-bong-da',              1,    2, 'Giày đá bóng sân cỏ tự nhiên và nhân tạo');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (5, 'Bóng rổ',                   'giay-bong-ro',              1,    3, 'Giày hỗ trợ bật nhảy và bảo vệ cổ chân');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (6, 'Tập gym',                   'giay-tap-gym',              1,    4, 'Giày đế phẳng ổn định cho tập tạ và cross-training');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (7, 'Sneaker thường ngày',       'sneaker-thuong-ngay',       2,    1, 'Giày đi học, đi làm, dạo phố dễ phối đồ');
INSERT INTO danh_muc (ma_dm, ten_dm, slug, ma_dm_cha, thu_tu, mo_ta) VALUES (8, 'Trượt ván Skate',           'giay-truot-van-skate',      2,    2, 'Giày đế waffle bám ván chống mài mòn');

-- ----------------------------------------------------------------------------
-- 4. MÀU SẮC (8 màu) & KÍCH CỠ (10 size EU/US/CM)
-- ----------------------------------------------------------------------------
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (1, 'Đen',       '#111111');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (2, 'Trắng',     '#FFFFFF');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (3, 'Đỏ',        '#D92D20');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (4, 'Xanh Navy', '#1D3557');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (5, 'Xám',       '#6B7280');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (6, 'Kem',       '#F5F0E6');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (7, 'Xanh Lá',   '#16A34A');
INSERT INTO mau_sac (ma_mau, ten_mau, ma_hex) VALUES (8, 'Cam',       '#EA580C');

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

-- ----------------------------------------------------------------------------
-- 5. SẢN PHẨM (8 mẫu giày) & BIẾN THỂ SKU (16 biến thể)
--    (anh_dai_dien và anh_url sẽ được Trigger tự động đồng bộ ngay ở bước 6!)
-- ----------------------------------------------------------------------------
INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (101, 'NK-PEG40', 'Nike Air Zoom Pegasus 40', 'nike-air-zoom-pegasus-40', 1, 3, 'UNISEX', 'Vải Mesh thoáng khí', 2890000, 1, 340, 'Giày chạy bộ đệm React kết hợp 2 túi Zoom Air êm ái, phù hợp chạy hằng ngày và marathon.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (102, 'NK-AJ1L', 'Nike Air Jordan 1 Low', 'nike-air-jordan-1-low', 1, 5, 'UNISEX', 'Da tổng hợp cao cấp', 3290000, 1, 520, 'Thiết kế biểu tượng dòng Jordan cổ thấp với đệm Air-Sole êm chân, dễ phối mọi outfit.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (103, 'AD-UB22', 'Adidas Ultraboost 22', 'adidas-ultraboost-22', 2, 3, 'NAM', 'Vải dệt Primeknit+', 3990000, 1, 410, 'Giày chạy bộ cao cấp đế Boost hoàn trả năng lượng vượt trội kèm đế ngoài Continental bám đường.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (104, 'AD-PRED3', 'Adidas Predator Edge.3', 'adidas-predator-edge-3', 2, 4, 'NAM', 'Da tổng hợp Control Zone', 2990000, 0, 195, 'Giày bóng đá chuyên dụng với vân nổi kiểm soát bóng chính xác trên sân cỏ tự nhiên.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (105, 'PM-RSX', 'Puma RS-X Sneaker', 'puma-rs-x-sneaker', 3, 7, 'UNISEX', 'Mesh phối da lộn', 2490000, 1, 275, 'Giày sneaker chunky phong cách retro tương lai với bộ đệm Running System êm ái.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (106, 'VN-OLDSK', 'Vans Old Skool Classic', 'vans-old-skool-classic', 5, 8, 'UNISEX', 'Vải Canvas phối da lộn', 1690000, 0, 310, 'Giày trượt ván sọc Jazz kinh điển với đế cao su Waffle bám ván bền bỉ.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (107, 'CV-CT70', 'Converse Chuck 70 Low', 'converse-chuck-70-low', 4, 7, 'UNISEX', 'Canvas 12oz cao cấp', 1890000, 0, 230, 'Phiên bản nâng cấp dòng Chuck Taylor với đế ngà bóng cổ điển và lót OrthoLite.');

INSERT INTO san_pham (ma_sp, ma_code_sp, ten_sp, slug, ma_th, ma_dm, gioi_tinh, chat_lieu, gia_niem_yet, noi_bat, luot_xem, mo_ta)
VALUES (108, 'NB-574C', 'New Balance 574 Core', 'new-balance-574-core', 6, 7, 'NU', 'Da lộn và lưới Mesh', 2390000, 1, 290, 'Mẫu giày lifestyle biểu tượng của New Balance với công nghệ đệm đế giữa ENCAP ổn định.');

-- Biến thể SKU (tồn kho khởi điểm = 0, sẽ tự tăng khi chạy Phiếu nhập kho)
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1001, 'NK-PEG40-DEN-40',  101, 1, 4, 0, 2890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1002, 'NK-PEG40-TRG-42',  101, 2, 7, 0, 2890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1003, 'NK-AJ1L-DO-41',    102, 3, 6, 0, 3490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1004, 'NK-AJ1L-DEN-425',  102, 1, 8, 0, 3290000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1005, 'AD-UB22-XAM-42',   103, 5, 7, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1006, 'AD-UB22-TRG-405',  103, 2, 5, 0, 3990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1007, 'AD-PRED3-XNV-41',  104, 4, 6, 0, 2990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1008, 'AD-PRED3-CAM-43',  104, 8, 9, 0, 2990000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1009, 'PM-RSX-DO-40',     105, 3, 4, 0, 2490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1010, 'PM-RSX-KEM-39',    105, 6, 3, 0, 2490000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1011, 'VN-OLDSK-DEN-39',  106, 1, 3, 0, 1690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1012, 'VN-OLDSK-TRG-38',  106, 2, 2, 0, 1690000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1013, 'CV-CT70-KEM-38',   107, 6, 2, 0, 1890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1014, 'CV-CT70-DEN-40',   107, 1, 4, 0, 1890000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1015, 'NB-574C-XAM-37',   108, 5, 1, 0, 2390000, 0, 5);
INSERT INTO bien_the_sp (ma_bt, ma_sku, ma_sp, ma_mau, ma_size, gia_nhap, gia_ban, so_luong_ton, ton_toi_thieu) VALUES (1016, 'NB-574C-XLA-38',   108, 7, 2, 0, 2390000, 0, 5);

-- ----------------------------------------------------------------------------
-- 6. HÌNH ẢNH SẢN PHẨM THEO MÀU (18 ảnh CDN Unsplash hiển thị thật trên Web)
--    Trigger trg_anh_dong_bo_compound sẽ tự động gán ảnh về SAN_PHAM & BIEN_THE_SP!
-- ----------------------------------------------------------------------------
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (1,  101, 1, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', 'shoes/nk_peg40_den_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (2,  101, 1, 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80', 'shoes/nk_peg40_den_2', 0, 2);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (3,  101, 2, 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=800&q=80', 'shoes/nk_peg40_trg_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (4,  102, 3, 'https://images.unsplash.com/photo-1597045566677-8cf032ed6634?auto=format&fit=crop&w=800&q=80', 'shoes/nk_aj1l_do_1',   1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (5,  102, 1, 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80', 'shoes/nk_aj1l_den_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (6,  103, 5, 'https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=800&q=80', 'shoes/ad_ub22_xam_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (7,  103, 2, 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80', 'shoes/ad_ub22_trg_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (8,  104, 4, 'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=800&q=80', 'shoes/ad_pred3_xnv_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (9,  104, 8, 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80', 'shoes/ad_pred3_cam_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (10, 105, 3, 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=800&q=80', 'shoes/pm_rsx_do_1',    1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (11, 105, 6, 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=800&q=80', 'shoes/pm_rsx_kem_1',   1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (12, 106, 1, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=800&q=80', 'shoes/vn_oldsk_den_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (13, 106, 2, 'https://images.unsplash.com/photo-1562183241-b937e95585b6?auto=format&fit=crop&w=800&q=80', 'shoes/vn_oldsk_trg_1', 1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (14, 107, 6, 'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=800&q=80', 'shoes/cv_ct70_kem_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (15, 107, 1, 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=800&q=80', 'shoes/cv_ct70_den_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (16, 108, 5, 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=80', 'shoes/nb_574c_xam_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (17, 108, 7, 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=800&q=80', 'shoes/nb_574c_xla_1',  1, 1);
INSERT INTO hinh_anh_sp (ma_anh, ma_sp, ma_mau, anh_url, public_id, la_anh_chinh, thu_tu) VALUES (18, 108, 5, 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80', 'shoes/nb_574c_xam_2',  0, 2);

-- ----------------------------------------------------------------------------
-- 7. NHÀ CUNG CẤP (5 bản ghi) & NHÂN VIÊN (6 bản ghi gắn với TAI_KHOAN)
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

INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (1, 2, 'NV001', 'Trần Quang Minh', 'NAM', DATE '1990-04-12', '0981000001', 'minh.tq@shoestore.vn', '001090012345', 'QUAN_LY', 18000000, DATE '2022-01-10', NULL);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (2, 3, 'NV002', 'Vũ Quang Huy',    'NAM', DATE '1995-08-20', '0981000002', 'huy.vq@shoestore.vn',  '001095023456', 'TRUONG_CA', 12500000, DATE '2023-03-01', 1);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (3, 4, 'NV003', 'Đỗ Minh Tuấn',    'NAM', DATE '1994-11-05', '0981000003', 'tuan.dm@shoestore.vn', '001094034567', 'THU_KHO', 11500000, DATE '2023-11-05', 1);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (4, 5, 'NV004', 'Đặng Thị Lan',    'NU',  DATE '1999-02-14', '0981000004', 'lan.dt@shoestore.vn',  '001199045678', 'BAN_HANG', 8500000, DATE '2024-06-15', 2);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (5, 6, 'NV005', 'Bùi Anh Khoa',    'NAM', DATE '2000-07-09', '0981000005', 'khoa.ba@shoestore.vn', '001200056789', 'BAN_HANG', 8500000, DATE '2025-01-10', 2);
INSERT INTO nhan_vien (ma_nv, ma_tk, ma_code_nv, ho_ten, gioi_tinh, ngay_sinh, sdt, email, cccd, chuc_vu, luong_co_ban, ngay_vao_lam, ma_quan_ly)
VALUES (6, 7, 'NV006', 'Ngô Thị Mai',     'NU',  DATE '1998-09-28', '0981000006', 'mai.nt@shoestore.vn',  '001198067890', 'THU_NGAN', 9000000, DATE '2025-05-20', 2);

-- ----------------------------------------------------------------------------
-- 8. KHÁCH HÀNG (7 bản ghi) & SỔ ĐỊA CHỈ GIAO HÀNG (9 bản ghi)
--    (KH 5 & KH 7 chưa tạo tài khoản Web ma_tk = NULL để minh họa khách POS/offline)
-- ----------------------------------------------------------------------------
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (1, 8,    'Nguyễn Văn An',  'NAM', DATE '1996-05-12', '0901112233', 'an.nguyen@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (2, 9,    'Trần Thị Bình',  'NU',  DATE '1998-10-03', '0902223344', 'binh.tran@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (3, 10,   'Lê Hoàng Cường', 'NAM', DATE '1995-01-22', '0903334455', 'cuong.le@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (4, 11,   'Phạm Thu Dung',  'NU',  DATE '2001-03-18', '0904445566', 'dung.pham@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (5, NULL, 'Hoàng Minh Đức', 'NAM', DATE '1997-12-09', '0905556677', 'duc.hoang@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (6, 12,   'Vũ Thị Giang',   'NU',  DATE '1999-07-25', '0906667788', 'giang.vu@gmail.com');
INSERT INTO khach_hang (ma_kh, ma_tk, ho_ten, gioi_tinh, ngay_sinh, sdt, email) VALUES (7, NULL, 'Đỗ Gia Bảo',     'NAM', DATE '2002-11-11', '0907778899', 'bao.do@gmail.com');

INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (1, 1, 'NHA_RIENG', 'Nguyễn Văn An', '0901112233', 'Hà Nội', 'Cầu Giấy', 'Dịch Vọng Hậu', 'Số 18 Duy Tân', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (2, 1, 'VAN_PHONG', 'Nguyễn Văn An', '0901112233', 'Hà Nội', 'Ba Đình', 'Kim Mã', 'Tầng 5, 521 Kim Mã', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (3, 2, 'NHA_RIENG', 'Trần Thị Bình', '0902223344', 'Đà Nẵng', 'Hải Châu', 'Thạch Thang', '120 Nguyễn Chí Thanh', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (4, 3, 'NHA_RIENG', 'Lê Hoàng Cường', '0903334455', 'TP.HCM', 'Quận 1', 'Bến Nghé', '45 Lê Lợi', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (5, 3, 'VAN_PHONG', 'Lê Minh Anh',    '0903339999', 'TP.HCM', 'Quận 7', 'Tân Phong', '88 Nguyễn Văn Linh', 0);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (6, 4, 'NHA_RIENG', 'Phạm Thu Dung',  '0904445566', 'Hà Nội', 'Đống Đa', 'Láng Hạ', '72 Láng Hạ', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (7, 5, 'NHA_RIENG', 'Hoàng Minh Đức', '0905556677', 'Cần Thơ', 'Ninh Kiều', 'Tân An', '33 Hai Bà Trưng', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (8, 6, 'NHA_RIENG', 'Vũ Thị Giang',   '0906667788', 'Hải Phòng', 'Ngô Quyền', 'Lạch Tray', '210 Lạch Tray', 1);
INSERT INTO dia_chi_kh (ma_dc, ma_kh, loai_dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
VALUES (9, 7, 'NHA_RIENG', 'Đỗ Gia Bảo',     '0907778899', 'TP.HCM', 'Bình Thạnh', 'Phường 25', '15 Điện Biên Phủ', 1);

-- ----------------------------------------------------------------------------
-- 9. KHUYẾN MÃI / VOUCHER (5 bản ghi)
-- ----------------------------------------------------------------------------
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (1, 'CHAOBANMOI', 'Giảm 200K cho khách mới', 'Áp dụng cho đơn từ 1.500.000đ, mỗi khách tối đa 1 lần', 'TIEN_MAT', 200000, NULL, 1500000, 1, DATE '2026-01-01', DATE '2027-12-31', 100, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (2, 'SALE10', 'Giảm 10% tối đa 500K', 'Áp dụng cho đơn từ 3.000.000đ', 'PHAN_TRAM', 10, 500000, 3000000, 3, DATE '2026-01-01', DATE '2027-12-31', 50, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (3, 'VIP15', 'Ưu đãi VIP giảm 15% tối đa 800K', 'Áp dụng cho đơn từ 5.000.000đ', 'PHAN_TRAM', 15, 800000, 5000000, 2, DATE '2026-01-01', DATE '2027-12-31', 20, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (4, 'GIAM50K', 'Trợ giá 50K mọi đơn từ 1 triệu', 'Không giới hạn thương hiệu', 'TIEN_MAT', 50000, NULL, 1000000, 5, DATE '2026-01-01', DATE '2027-12-31', 200, 1);
INSERT INTO khuyen_mai (ma_km, ma_code, ten_km, mo_ta, loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu, gioi_han_moi_khach, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, trang_thai)
VALUES (5, 'SUMMER2025', 'Khuyến mãi Hè 2025 (Đã hết hạn)', 'Chương trình đã kết thúc', 'PHAN_TRAM', 20, 400000, 2000000, 1, DATE '2025-06-01', DATE '2025-08-31', 50, 0);

-- ----------------------------------------------------------------------------
-- 10. NHẬP KHO QUA PKG_BAN_HANG (5 PHIẾU NHẬP - 16 CHI TIẾT)
-- ----------------------------------------------------------------------------
DECLARE
    v_pn1 NUMBER;
    v_pn2 NUMBER;
    v_pn3 NUMBER;
    v_pn4 NUMBER;
    v_pn5 NUMBER;
BEGIN
    pkg_ban_hang.sp_tao_phieu_nhap('PN261001-001', 1, 3, TIMESTAMP '2026-10-01 09:00:00', 'DA_NHAP', 'Nhập lô giày Nike quý IV', v_pn1);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn1, 1001, 15, 1950000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn1, 1002,  6, 1950000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn1, 1003,  5, 2300000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn1, 1004, 10, 2200000);

    pkg_ban_hang.sp_tao_phieu_nhap('PN261003-002', 2, 3, TIMESTAMP '2026-10-03 10:30:00', 'DA_NHAP', 'Nhập lô Adidas Ultraboost & Predator', v_pn2);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn2, 1005,  6, 2750000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn2, 1006,  8, 2750000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn2, 1007, 10, 2050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn2, 1008,  7, 2050000);

    pkg_ban_hang.sp_tao_phieu_nhap('PN261005-003', 3, 3, TIMESTAMP '2026-10-05 14:15:00', 'DA_NHAP', 'Nhập lô Puma RS-X', v_pn3);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn3, 1009, 12, 1650000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn3, 1010,  9, 1650000);

    pkg_ban_hang.sp_tao_phieu_nhap('PN261008-004', 4, 3, TIMESTAMP '2026-10-08 11:00:00', 'DA_NHAP', 'Nhập lô Vans & Converse', v_pn4);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn4, 1011, 14, 1050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn4, 1012, 10, 1050000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn4, 1013,  8, 1200000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn4, 1014, 10, 1200000);

    pkg_ban_hang.sp_tao_phieu_nhap('PN261010-005', 5, 3, TIMESTAMP '2026-10-10 15:45:00', 'DA_NHAP', 'Nhập lô New Balance 574 Core', v_pn5);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn5, 1015,  5, 1550000);
    pkg_ban_hang.sp_them_ct_phieu_nhap(v_pn5, 1016,  6, 1550000);
END;
/

-- ----------------------------------------------------------------------------
-- 11. GIỎ HÀNG MẪU TRÊN WEB (5 GIỎ HÀNG - 8 DÒNG SẢN PHẨM ĐỂ TEST API GIỎ HÀNG)
-- ----------------------------------------------------------------------------
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (1, 1,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (2, 2,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (3, 3,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (4, 4,    NULL);
INSERT INTO gio_hang (ma_gh, ma_kh, session_id) VALUES (5, NULL, 'sess_guest_demo_2026_01');

INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1004, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (1, 1006, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (2, 1010, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (3, 1008, 2);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (3, 1013, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (4, 1001, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (5, 1011, 1);
INSERT INTO chi_tiet_gio_hang (ma_gh, ma_bt, so_luong) VALUES (5, 1014, 1);

-- ----------------------------------------------------------------------------
-- 12. ĐƠN HÀNG, TIMELINE & THANH TOÁN (10 ĐƠN ĐỦ MỌI KỊCH BẢN WEB + GUEST + POS)
-- ----------------------------------------------------------------------------
DECLARE
    v_dh    NUMBER;
    v_code  VARCHAR2(30);
    v_tong  NUMBER(14,0);
BEGIN
    -- ĐƠN 1: KH 1 mua ONLINE, voucher SALE10, thanh toán VNPAY -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'SALE10', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-10-15 10:15:00', p_ghi_chu => 'Giao giờ hành chính',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1001, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1005, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202610150001', '00', TIMESTAMP '2026-10-15 10:18:00', 'VNPay IPN thành công');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 4, NULL, 'GHN', 'GHN26101501');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 2: KH 2 mua trực tiếp POS TAI_QUAY (Thu ngân NV 6) -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'TAI_QUAY', p_ma_nv => 6, p_phuong_thuc_tt => 'TIEN_MAT',
        p_ngay_dat => TIMESTAMP '2026-10-22 16:40:00', p_ghi_chu => 'Mua trực tiếp tại quầy POS',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1003, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'TIEN_MAT', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-10-22 16:45:00', 'Thu tiền mặt tại quầy');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 6);

    -- ĐƠN 3: KH 1 mua ONLINE lần 2, voucher VIP15, CHUYEN_KHOAN -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'VIP15', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-11-02 09:30:00', p_ghi_chu => 'Đặt giày đá bóng cho team',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1007, 2);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'VCB202611028899', '00', TIMESTAMP '2026-11-02 09:35:00', 'Chuyển khoản Vietcombank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 5, NULL, 'GHTK', 'GHTK26110203');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);

    -- ĐƠN 4: KH 3 mua ONLINE, voucher CHAOBANMOI, COD -> HOAN_THANH
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 3, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-11-08 14:20:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1009, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1011, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 4, NULL, 'GHN', 'GHN26110804');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'THANH_CONG', NULL, NULL, TIMESTAMP '2026-11-11 11:00:00', 'Đối soát thu hộ COD thành công');

    -- ĐƠN 5: KH 4 mua ONLINE đơn < 2tr (ship 30K) -> DANG_GIAO (COD chờ thu)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 4, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-11-12 20:05:00', p_ghi_chu => 'Gọi trước khi giao 15 phút',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1012, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 5, NULL, 'VIETTEL_POST', 'VTP26111205');
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Chờ shipper thu hộ COD');

    -- ĐƠN 6: KH 5 mua ONLINE trả trước MOMO -> HỦY ĐƠN (tự hoàn kho + hoàn voucher + hoàn tiền MOMO)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 5, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI', p_phuong_thuc_tt => 'MOMO',
        p_ngay_dat => TIMESTAMP '2026-11-18 11:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1013, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'THU_TIEN', 'THANH_CONG', 'MOMO2026111801', '0', TIMESTAMP '2026-11-18 11:12:00', 'Thanh toán ví MoMo');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_HUY', 4, 'Khách đổi ý chọn sang mẫu chạy bộ khác');
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'MOMO', v_tong, 'HOAN_TIEN', 'THANH_CONG', 'MOMO20261118RF', '0', TIMESTAMP '2026-11-18 14:00:00', 'Hoàn tiền 100% qua MoMo');

    -- ĐƠN 7: KH 6 mua ONLINE 2 đôi New Balance -> HOAN_THANH (VNPAY)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 6, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'VNPAY',
        p_ngay_dat => TIMESTAMP '2026-11-25 19:00:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1015, 1);
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1016, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'VNPAY', v_tong, 'THU_TIEN', 'THANH_CONG', 'VNP202611250007', '00', TIMESTAMP '2026-11-25 19:05:00', 'Thanh toán VNPay');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 4, NULL, 'GHN', 'GHN26112507');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 4);

    -- ĐƠN 8: KH 7 đặt ONLINE mới -> CHO_XAC_NHAN (chờ nhân viên gọi duyệt)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 7, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'COD',
        p_ngay_dat => TIMESTAMP '2026-12-01 08:45:00', p_ghi_chu => 'Đơn mới đặt chờ nhân viên xác nhận',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1002, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'COD khi nhận hàng');

    -- ĐƠN 9: KH 2 mua ONLINE -> HOAN_THANH -> TRA_HANG (hoàn kho + trừ điểm + hoàn tiền)
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh => 2, p_hinh_thuc_mua => 'ONLINE', p_phuong_thuc_tt => 'CHUYEN_KHOAN',
        p_ngay_dat => TIMESTAMP '2026-12-02 15:10:00',
        p_ma_dh_out => v_dh, p_ma_code_out => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1014, 1);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'THU_TIEN', 'THANH_CONG', 'MB202612020009', '00', TIMESTAMP '2026-12-02 15:15:00', 'Chuyển khoản MBBank');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DANG_GIAO', 5, NULL, 'GHTK', 'GHTK26120209');
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'HOAN_THANH', 5);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'TRA_HANG', 2, 'Giày hơi chật mũi, khách trả hàng còn nguyên tem hộp');
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'CHUYEN_KHOAN', v_tong, 'HOAN_TIEN', 'THANH_CONG', 'MB20261204RF09', '00', TIMESTAMP '2026-12-04 10:00:00', 'Hoàn tiền trả hàng');

    -- ĐƠN 10: GUEST CHECKOUT (Khách vãng lai mua Online KHÔNG đăng nhập: p_ma_kh = NULL) -> DA_XAC_NHAN
    pkg_ban_hang.sp_tao_don_hang(
        p_ma_kh          => NULL,
        p_hinh_thuc_mua  => 'ONLINE',
        p_phuong_thuc_tt => 'COD',
        p_ten_nguoi_nhan => 'Phan Quốc Khánh',
        p_sdt_nguoi_nhan => '0918889900',
        p_email_nn       => 'khanh.guest@gmail.com',
        p_dia_chi_giao   => '256 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội',
        p_ngay_dat       => TIMESTAMP '2026-12-05 21:30:00',
        p_ghi_chu        => 'Khách mua nhanh không cần tạo tài khoản (Guest Checkout)',
        p_ma_dh_out      => v_dh,
        p_ma_code_out    => v_code
    );
    pkg_ban_hang.sp_them_sp_don_hang(v_dh, 1004, 1);
    pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh, 'DA_XAC_NHAN', 4);
    SELECT tong_thanh_toan INTO v_tong FROM don_hang WHERE ma_dh = v_dh;
    pkg_ban_hang.sp_ghi_nhan_thanh_toan(v_dh, 'COD', v_tong, 'THU_TIEN', 'CHO_THANH_TOAN', NULL, NULL, NULL, 'Thu COD khách vãng lai');
END;
/

-- ----------------------------------------------------------------------------
-- 13. ĐÁNH GIÁ & NHẬN XÉT SẢN PHẨM (6 ĐÁNH GIÁ VERIFIED PURCHASE TỪ ĐƠN HOAN_THANH)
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
         FETCH FIRST 1 ROW ONLY;

        INSERT INTO danh_gia_sp (ma_sp, ma_kh, ma_ctdh, so_sao, noi_dung, phan_hoi_shop)
        VALUES (p_ma_sp, p_ma_kh, v_ctdh, p_so_sao, p_noi_dung, p_phan_hoi);
    END;
BEGIN
    sp_them_dg(101, 1, 5, 'Giày Pegasus 40 chạy rất êm, thoáng chân, đóng gói hộp nguyên vẹn.', 'Cảm ơn anh An đã tin tưởng ủng hộ shop ạ!');
    sp_them_dg(103, 1, 5, 'Đế Ultraboost 22 nảy và ôm chân cực thích, giao hàng Hà Nội rất nhanh.', 'Shop cảm ơn anh nhiều, chúc anh có những buổi chạy thật sung sức!');
    sp_them_dg(102, 2, 5, 'Phối màu đỏ đen lên chân siêu đẹp, nhân viên tại quầy tư vấn nhiệt tình.', 'Cảm ơn bạn Bình đã ghé trực tiếp cửa hàng trải nghiệm nhé!');
    sp_them_dg(104, 1, 4, 'Giày bám sân tốt, form hơi ôm ngang nên anh em chân bè nhớ tăng nửa size.', 'Góp ý chọn size của anh rất hữu ích cho các khách sau ạ!');
    sp_them_dg(105, 3, 5, 'Đế dày hack dáng nhưng cầm nhẹ hơn tưởng tượng, áp voucher giảm 200K quá hời.', NULL);
    sp_them_dg(108, 6, 5, 'Màu xám và xanh lá ngoài đời xinh xỉu, mang đi làm cả ngày không mỏi chân.', 'Cảm ơn chị Giang đã mua 2 đôi ủng hộ shop ạ!');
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
