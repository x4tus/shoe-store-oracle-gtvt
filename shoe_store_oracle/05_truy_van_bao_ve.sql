-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 05 : 10 CÂU TRUY VẤN CƠ BẢN + 6 CÂU NÂNG CAO/WEB + 6 LIVE DEMO BẢO VỆ
-- NGƯỜI CHẠY: SHOE_USER (localhost:1521/FREEPDB1)
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- ============================================================================
-- PHẦN A: 10 CÂU TRUY VẤN CƠ BẢN (ĐỒNG BỘ TỪ ĐỀ GỐC TRÊN SCHEMA 24 BẢNG)
-- ============================================================================

-- 1. [JOIN] Danh sách sản phẩm kèm tên thương hiệu, danh mục và slug Web
SELECT sp.ma_sp,
       sp.ma_code_sp,
       sp.ten_sp,
       sp.slug,
       th.ten_th,
       dm.ten_dm,
       sp.gia_niem_yet
  FROM san_pham sp
  JOIN thuong_hieu th ON sp.ma_th = th.ma_th
  JOIN danh_muc dm    ON sp.ma_dm = dm.ma_dm
 ORDER BY sp.ma_sp;

-- 2. [WHERE + ORDER BY] Sản phẩm có giá niêm yết trên 2.500.000 VND, sắp xếp giảm dần
SELECT ma_sp,
       ten_sp,
       gia_niem_yet
  FROM san_pham
 WHERE gia_niem_yet > 2500000
 ORDER BY gia_niem_yet DESC;

-- 3. [JOIN SỔ ĐỊA CHỈ] Khách hàng có địa chỉ giao hàng mặc định tại Hà Nội
SELECT kh.ma_kh,
       kh.ho_ten,
       kh.sdt,
       kh.email,
       dc.duong_so_nha || ', ' || dc.quan_huyen || ', ' || dc.tinh_thanh AS dia_chi_mac_dinh
  FROM khach_hang kh
  JOIN dia_chi_kh dc ON kh.ma_kh = dc.ma_kh
 WHERE dc.tinh_thanh = 'Hà Nội'
   AND dc.mac_dinh = 1;

-- 4. [SUBQUERY] Sản phẩm có giá niêm yết cao hơn giá trung bình toàn cửa hàng
SELECT ma_sp,
       ten_sp,
       gia_niem_yet
  FROM san_pham
 WHERE gia_niem_yet > (
     SELECT AVG(gia_niem_yet)
       FROM san_pham
 )
 ORDER BY gia_niem_yet DESC;

-- 5. [SUBQUERY IN] Khách hàng đã có ít nhất một đơn hàng ở trạng thái HOAN_THANH
SELECT ma_kh,
       ho_ten,
       hang_thanh_vien,
       diem_tich_luy
  FROM khach_hang
 WHERE ma_kh IN (
     SELECT ma_kh
       FROM don_hang
      WHERE trang_thai = 'HOAN_THANH'
        AND ma_kh IS NOT NULL
 )
 ORDER BY diem_tich_luy DESC;

-- 6. [SUBQUERY + JOIN] Biến thể sản phẩm có tồn kho thấp hơn mức tồn kho trung bình
SELECT bt.ma_bt,
       bt.ma_sku,
       sp.ten_sp,
       ms.ten_mau,
       kc.size_eu,
       bt.so_luong_ton
  FROM bien_the_sp bt
  JOIN san_pham sp ON bt.ma_sp   = sp.ma_sp
  JOIN mau_sac ms  ON bt.ma_mau  = ms.ma_mau
  JOIN kich_co kc  ON bt.ma_size = kc.ma_size
 WHERE bt.so_luong_ton < (
     SELECT AVG(so_luong_ton)
       FROM bien_the_sp
 )
 ORDER BY bt.so_luong_ton ASC;

-- 7. [LEFT JOIN + GROUP BY] Số sản phẩm của mỗi thương hiệu (kể cả thương hiệu chưa có sản phẩm)
SELECT th.ten_th,
       th.quoc_gia,
       COUNT(sp.ma_sp) AS so_san_pham
  FROM thuong_hieu th
  LEFT JOIN san_pham sp ON th.ma_th = sp.ma_th
 GROUP BY th.ten_th, th.quoc_gia
 ORDER BY so_san_pham DESC, th.ten_th ASC;

-- 8. [GROUP BY + HAVING] Danh mục có giá niêm yết trung bình trên 2.000.000 VND
SELECT dm.ten_dm,
       COUNT(sp.ma_sp)             AS so_san_pham,
       ROUND(AVG(sp.gia_niem_yet)) AS gia_trung_binh
  FROM san_pham sp
  JOIN danh_muc dm ON sp.ma_dm = dm.ma_dm
 GROUP BY dm.ten_dm
HAVING AVG(sp.gia_niem_yet) > 2000000
 ORDER BY gia_trung_binh DESC;

-- 9. [AGGREGATE] Giá thấp nhất, cao nhất, trung bình và tổng số mẫu giày
SELECT MIN(gia_niem_yet)        AS gia_thap_nhat,
       MAX(gia_niem_yet)        AS gia_cao_nhat,
       ROUND(AVG(gia_niem_yet)) AS gia_trung_binh,
       COUNT(*)                 AS tong_san_pham
  FROM san_pham;

-- 10. [JOIN + GROUP BY] Tổng đơn và doanh thu thực thanh toán của từng khách hàng từ đơn HOAN_THANH
SELECT kh.ma_kh,
       kh.ho_ten,
       kh.hang_thanh_vien,
       COUNT(dh.ma_dh)         AS so_don_hoan_thanh,
       SUM(dh.tien_hang)       AS tong_tien_hang,
       SUM(dh.tien_giam)       AS tong_duoc_giam,
       SUM(dh.tong_thanh_toan) AS tong_thuc_chi
  FROM khach_hang kh
  JOIN don_hang dh ON kh.ma_kh = dh.ma_kh
 WHERE dh.trang_thai = 'HOAN_THANH'
 GROUP BY kh.ma_kh, kh.ho_ten, kh.hang_thanh_vien
 ORDER BY tong_thuc_chi DESC;

-- ============================================================================
-- PHẦN B: 6 CÂU TRUY VẤN ORACLE NÂNG CAO & API WEB BÁN HÀNG
-- ============================================================================

-- 11. [HIERARCHICAL QUERY - CONNECT BY] Cây menu danh mục Web & Sơ đồ tổ chức nhân sự
SELECT LEVEL AS cap,
       LPAD(' ', (LEVEL - 1) * 4) || ten_dm AS cay_menu_danh_muc,
       slug,
       SYS_CONNECT_BY_PATH(ten_dm, ' > ')   AS breadcrumb
  FROM danh_muc
 START WITH ma_dm_cha IS NULL
CONNECT BY PRIOR ma_dm = ma_dm_cha
 ORDER SIBLINGS BY thu_tu, ten_dm;

SELECT LEVEL AS cap_bac,
       LPAD(' ', (LEVEL - 1) * 4) || ho_ten || ' (' || chuc_vu || ')' AS so_do_nhan_su,
       luong_co_ban
  FROM nhan_vien
 START WITH ma_quan_ly IS NULL
CONNECT BY PRIOR ma_nv = ma_quan_ly
 ORDER SIBLINGS BY ma_nv;

-- 12. [WINDOW FUNCTION] Xếp hạng sản phẩm bán chạy trong từng thương hiệu & tỷ trọng doanh số
WITH sp_sales AS (
    SELECT th.ten_th,
           sp.ten_sp,
           SUM(ct.so_luong)      AS tong_sl_ban,
           SUM(ct.thanh_tien)    AS doanh_so,
           SUM(ct.loi_nhuan_gop) AS loi_nhuan_gop
      FROM chi_tiet_dh ct
      JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
      JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
      JOIN san_pham sp    ON bt.ma_sp = sp.ma_sp
      JOIN thuong_hieu th ON sp.ma_th = th.ma_th
     WHERE dh.trang_thai = 'HOAN_THANH'
     GROUP BY th.ten_th, sp.ten_sp
)
SELECT ten_th,
       ten_sp,
       tong_sl_ban,
       doanh_so,
       loi_nhuan_gop,
       RANK() OVER (PARTITION BY ten_th ORDER BY doanh_so DESC) AS hang_trong_thuong_hieu,
       ROUND(doanh_so * 100 / SUM(doanh_so) OVER (), 2)         AS ty_trong_doanh_so_pct
  FROM sp_sales
 ORDER BY doanh_so DESC;

-- 13. [GROUP BY ROLLUP] Tổng hợp doanh số theo Thương hiệu -> Danh mục (có tổng phụ & tổng cộng)
SELECT NVL(th.ten_th, '=== TỔNG TOÀN CỬA HÀNG ===') AS thuong_hieu,
       CASE
           WHEN GROUPING(th.ten_th) = 0 AND GROUPING(dm.ten_dm) = 1 THEN '-- Tổng theo ' || th.ten_th
           WHEN GROUPING(th.ten_th) = 1 THEN '---'
           ELSE dm.ten_dm
       END                                          AS danh_muc,
       SUM(ct.so_luong)                             AS tong_doi_ban,
       SUM(ct.thanh_tien)                           AS doanh_so_hang,
       SUM(ct.loi_nhuan_gop)                        AS loi_nhuan_gop
  FROM chi_tiet_dh ct
  JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
  JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
  JOIN san_pham sp    ON bt.ma_sp = sp.ma_sp
  JOIN thuong_hieu th ON sp.ma_th = th.ma_th
  JOIN danh_muc dm    ON sp.ma_dm = dm.ma_dm
 WHERE dh.trang_thai = 'HOAN_THANH'
 GROUP BY ROLLUP(th.ten_th, dm.ten_dm)
 ORDER BY GROUPING(th.ten_th), th.ten_th, GROUPING(dm.ten_dm), doanh_so_hang DESC;

-- 14. [KIỂM TOÁN KHO] Đối soát tồn kho thực tế với LICH_SU_KHO (chênh lệch phải = 0)
SELECT bt.ma_bt,
       bt.ma_sku,
       sp.ten_sp,
       bt.so_luong_ton                                        AS ton_hien_tai,
       NVL(SUM(lsk.so_luong_thay_doi), 0)                     AS tong_bien_dong_lich_su,
       (bt.so_luong_ton - NVL(SUM(lsk.so_luong_thay_doi), 0)) AS chenh_lech_kiem_toan,
       CASE
           WHEN bt.so_luong_ton <= bt.ton_toi_thieu THEN 'CẦN NHẬP THÊM'
           ELSE 'AN TOÀN'
       END                                                    AS canh_bao
  FROM bien_the_sp bt
  JOIN san_pham sp          ON bt.ma_sp = sp.ma_sp
  LEFT JOIN lich_su_kho lsk ON bt.ma_bt = lsk.ma_bt
 GROUP BY bt.ma_bt, bt.ma_sku, sp.ten_sp, bt.so_luong_ton, bt.ton_toi_thieu
 ORDER BY bt.so_luong_ton ASC;

-- 15. [WEB API QUERIES] Dữ liệu Trang chủ Web, Giỏ hàng và Timeline theo dõi đơn hàng
SELECT ma_sp, ten_sp, slug, ten_th, gia_ban_thap_nhat, tong_ton_kho, diem_sao_tb, so_luot_danh_gia, anh_dai_dien
  FROM v_san_pham_web
 ORDER BY noi_bat DESC, luot_xem DESC;

SELECT ma_gh, ma_kh, session_id, ten_sp, ten_mau, size_eu, don_gia_hien_tai, so_luong, tam_tinh, co_the_mua
  FROM v_gio_hang_chi_tiet
 ORDER BY ma_gh, ma_ctgh;

SELECT dh.ma_code_dh,
       ls.trang_thai_cu,
       ls.trang_thai_moi,
       ls.ghi_chu,
       TO_CHAR(ls.thoi_gian, 'YYYY-MM-DD HH24:MI:SS') AS moc_thoi_gian
  FROM lich_su_don_hang ls
  JOIN don_hang dh ON ls.ma_dh = dh.ma_dh
 WHERE dh.ma_dh IN (1, 6, 9)
 ORDER BY dh.ma_dh, ls.ma_lsdh;

-- 16. [REPORTING VIEWS] Báo cáo doanh thu - lợi nhuận tháng & Tổng hợp đơn hàng
SELECT * FROM v_doanh_thu_loi_nhuan_thang ORDER BY thang;
SELECT * FROM v_don_hang_tong_hop ORDER BY ma_dh;

-- ============================================================================
-- PHẦN C: LIVE DEMO KIỂM CHỨNG 6 RÀNG BUỘC & TRIGGER TRƯỚC HỘI ĐỒNG BẢO VỆ
--         (Tự động ROLLBACK sau mỗi test, bảo toàn 100% dữ liệu gốc)
-- ============================================================================
DECLARE
    v_dh_test      NUMBER;
    v_code_test    VARCHAR2(30);
    v_dh_huy       NUMBER;
    v_ctdh_chua_ht NUMBER;
    v_kh_chua_ht   NUMBER;
    v_sp_chua_ht   NUMBER;
BEGIN
    DBMS_OUTPUT.PUT_LINE('=== BẮT ĐẦU LIVE DEMO 6 RÀNG BUỘC NGHIỆP VỤ WEB & ORACLE ===');

    -- TEST 1: Mua vượt tồn kho -> Trigger FOR UPDATE chặn bán âm kho
    SAVEPOINT sp_test1;
    BEGIN
        pkg_ban_hang.sp_tao_don_hang(p_ma_kh => 1, p_hinh_thuc_mua => 'ONLINE', p_ma_dh_out => v_dh_test, p_ma_code_out => v_code_test);
        pkg_ban_hang.sp_them_sp_don_hang(v_dh_test, 1003, 50);
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 1: Không chặn được mua vượt tồn kho!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 1 (Chặn bán âm kho): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test1;

    -- TEST 2: Thêm địa chỉ mặc định thứ 2 cho cùng 1 khách -> Function-based Unique Index chặn
    SAVEPOINT sp_test2;
    BEGIN
        INSERT INTO dia_chi_kh (ma_kh, ten_nguoi_nhan, sdt_nguoi_nhan, tinh_thanh, quan_huyen, xa_phuong, duong_so_nha, mac_dinh)
        VALUES (1, 'Nguyễn Văn An', '0901112233', 'Hà Nội', 'Hoàn Kiếm', 'Hàng Trống', '10 Lê Thái Tổ', 1);
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 2: Không chặn được 2 địa chỉ mặc định!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 2 (Unique tối đa 1 địa chỉ mặc định): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test2;

    -- TEST 3: Thêm ảnh chính thứ 2 cho cùng 1 màu của SP 101 -> Function-based Unique Index chặn
    SAVEPOINT sp_test3;
    BEGIN
        INSERT INTO hinh_anh_sp (ma_sp, ma_mau, anh_url, la_anh_chinh, thu_tu)
        VALUES (101, 1, 'https://example.com/dup-primary.jpg', 1, 3);
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 3: Không chặn được 2 ảnh chính cùng màu!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 3 (Unique tối đa 1 ảnh chính/màu): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test3;

    -- TEST 4: Chuyển trạng thái đơn DA_HUY sang HOAN_THANH -> State Machine Trigger chặn
    SAVEPOINT sp_test4;
    BEGIN
        SELECT ma_dh INTO v_dh_huy FROM don_hang WHERE trang_thai = 'DA_HUY' FETCH FIRST 1 ROW ONLY;
        pkg_ban_hang.sp_cap_nhat_trang_thai_dh(v_dh_huy, 'HOAN_THANH', 4);
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 4: Không chặn được sửa đơn đã hủy!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 4 (State Machine đơn hàng): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test4;

    -- TEST 5: Khách dùng lại mã CHAOBANMOI (giới hạn 1 lần/khách) lần thứ 2 -> Package chặn
    SAVEPOINT sp_test5;
    BEGIN
        pkg_ban_hang.sp_tao_don_hang(
            p_ma_kh => 3, p_hinh_thuc_mua => 'ONLINE', p_ma_code_km => 'CHAOBANMOI',
            p_ma_dh_out => v_dh_test, p_ma_code_out => v_code_test
        );
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 5: Không chặn được dùng vượt lượt voucher/khách!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 5 (Giới hạn lượt voucher mỗi khách): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test5;

    -- TEST 6: Gửi đánh giá Verified Purchase cho đơn đang DANG_GIAO (chưa HOAN_THANH) -> Trigger chặn
    SAVEPOINT sp_test6;
    BEGIN
        SELECT ct.ma_ctdh, dh.ma_kh, bt.ma_sp
          INTO v_ctdh_chua_ht, v_kh_chua_ht, v_sp_chua_ht
          FROM chi_tiet_dh ct
          JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
          JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
         WHERE dh.trang_thai = 'DANG_GIAO'
           AND dh.ma_kh IS NOT NULL
         FETCH FIRST 1 ROW ONLY;

        INSERT INTO danh_gia_sp (ma_sp, ma_kh, ma_ctdh, so_sao, noi_dung)
        VALUES (v_sp_chua_ht, v_kh_chua_ht, v_ctdh_chua_ht, 5, 'Đánh giá sớm khi chưa nhận hàng');
        DBMS_OUTPUT.PUT_LINE('[FAIL] Test 6: Không chặn được review đơn chưa hoàn thành!');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('[PASS] Test 6 (Chặn review đơn chưa hoàn thành): ' || SQLERRM);
    END;
    ROLLBACK TO sp_test6;

    DBMS_OUTPUT.PUT_LINE('=== HOÀN TẤT 6/6 LIVE DEMO (DỮ LIỆU GỐC ĐƯỢC BẢO TOÀN 100%) ===');
END;
/
