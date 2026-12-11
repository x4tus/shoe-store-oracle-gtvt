-- ============================================================================
-- ĐỀ SỐ 3 & DỰ ÁN WEB: HỆ THỐNG BÁN HÀNG GIÀY THỂ THAO (ORACLE DATABASE)
-- FILE 03 : PKG_CAU_HINH, FUNCTIONS, TRIGGERS (COMPOUND), PKG_BAN_HANG & 8 VIEWS
-- NGƯỜI CHẠY: SHOE_USER (localhost:1521/FREEPDB1) -> Nhấn F5 (Run Script)
-- ============================================================================

SET ECHO ON
SET DEFINE OFF
SET SERVEROUTPUT ON

-- Sequence hỗ trợ sinh mã đơn hàng định danh (HDYYMMDD-XXXX)
CREATE SEQUENCE seq_ma_don_hang
    START WITH 1
    INCREMENT BY 1
    NOCACHE;

-- ============================================================================
-- PHẦN 0: PACKAGE CẤU HÌNH SESSION (CHỐNG XUNG ĐỘT GIỮA TRIGGER DB & BACKEND)
-- Mặc định AUTO_KHO_VOUCHER = TRUE (Trigger Oracle tự trừ/hoàn kho & voucher).
-- Nếu một API ở Backend muốn tự trừ kho thủ công, gọi:
--   pkg_cau_hinh.set_auto_kho_voucher(FALSE);
-- ============================================================================

CREATE OR REPLACE PACKAGE pkg_cau_hinh AS
    PROCEDURE set_auto_kho_voucher (p_enable IN BOOLEAN);
    FUNCTION  is_auto_kho_voucher RETURN BOOLEAN;

    PROCEDURE set_current_account (p_ma_tk IN NUMBER);
    FUNCTION  get_current_account RETURN NUMBER;
END pkg_cau_hinh;
/

CREATE OR REPLACE PACKAGE BODY pkg_cau_hinh AS
    g_auto_kho_voucher BOOLEAN := TRUE;
    g_current_ma_tk    NUMBER  := NULL;

    PROCEDURE set_auto_kho_voucher (p_enable IN BOOLEAN) IS
    BEGIN
        g_auto_kho_voucher := NVL(p_enable, TRUE);
    END set_auto_kho_voucher;

    FUNCTION is_auto_kho_voucher RETURN BOOLEAN IS
    BEGIN
        RETURN g_auto_kho_voucher;
    END is_auto_kho_voucher;

    PROCEDURE set_current_account (p_ma_tk IN NUMBER) IS
    BEGIN
        g_current_ma_tk := p_ma_tk;
    END set_current_account;

    FUNCTION get_current_account RETURN NUMBER IS
    BEGIN
        RETURN g_current_ma_tk;
    END get_current_account;
END pkg_cau_hinh;
/

-- ============================================================================
-- PHẦN 1: CÁC HÀM TÍNH TOÁN NGHIỆP VỤ (STORED FUNCTIONS)
-- ============================================================================

-- 1.1. Tính số tiền giảm giá theo mã khuyến mãi và tiền hàng
CREATE OR REPLACE FUNCTION fn_tinh_tien_giam (
    p_ma_km     IN NUMBER,
    p_tien_hang IN NUMBER
) RETURN NUMBER
IS
    v_loai_giam      khuyen_mai.loai_giam%TYPE;
    v_gia_tri_giam   khuyen_mai.gia_tri_giam%TYPE;
    v_giam_toi_da    khuyen_mai.giam_toi_da%TYPE;
    v_don_toi_thieu  khuyen_mai.don_toi_thieu%TYPE;
    v_tien_giam      NUMBER(14,0) := 0;
BEGIN
    IF p_ma_km IS NULL OR NVL(p_tien_hang, 0) <= 0 THEN
        RETURN 0;
    END IF;

    SELECT loai_giam, gia_tri_giam, giam_toi_da, don_toi_thieu
      INTO v_loai_giam, v_gia_tri_giam, v_giam_toi_da, v_don_toi_thieu
      FROM khuyen_mai
     WHERE ma_km = p_ma_km;

    IF p_tien_hang < v_don_toi_thieu THEN
        RETURN 0;
    END IF;

    IF v_loai_giam = 'PHAN_TRAM' THEN
        v_tien_giam := ROUND(p_tien_hang * v_gia_tri_giam / 100);
    ELSE
        v_tien_giam := v_gia_tri_giam;
    END IF;

    IF v_giam_toi_da IS NOT NULL AND v_tien_giam > v_giam_toi_da THEN
        v_tien_giam := v_giam_toi_da;
    END IF;

    IF v_tien_giam > p_tien_hang THEN
        v_tien_giam := p_tien_hang;
    END IF;

    RETURN NVL(v_tien_giam, 0);
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RETURN 0;
END fn_tinh_tien_giam;
/

-- 1.2. Tính phí vận chuyển tự động (Freeship đơn Online từ 2.000.000 VND; dưới 2tr phí 30.000 VND)
CREATE OR REPLACE FUNCTION fn_tinh_phi_ship (
    p_hinh_thuc IN VARCHAR2,
    p_tien_hang IN NUMBER
) RETURN NUMBER
IS
BEGIN
    IF p_hinh_thuc = 'TAI_QUAY' OR NVL(p_tien_hang, 0) <= 0 THEN
        RETURN 0;
    ELSIF p_tien_hang >= 2000000 THEN
        RETURN 0;
    ELSE
        RETURN 30000;
    END IF;
END fn_tinh_phi_ship;
/

-- ============================================================================
-- PHẦN 2: HỆ THỐNG TRIGGERS TỰ ĐỘNG HÓA NGHIỆP VỤ WEB, KHO & ĐƠN HÀNG
-- ============================================================================

-- 2.1. Tự động cập nhật timestamp cho TAI_KHOAN, SAN_PHAM, GIO_HANG
CREATE OR REPLACE TRIGGER trg_tk_cap_nhat_time
BEFORE UPDATE ON tai_khoan
FOR EACH ROW
BEGIN
    :NEW.ngay_cap_nhat := SYSTIMESTAMP;
END trg_tk_cap_nhat_time;
/

CREATE OR REPLACE TRIGGER trg_sp_cap_nhat_time
BEFORE UPDATE ON san_pham
FOR EACH ROW
BEGIN
    :NEW.ngay_cap_nhat := SYSTIMESTAMP;
END trg_sp_cap_nhat_time;
/

CREATE OR REPLACE TRIGGER trg_ctgh_touch_gio_hang
AFTER INSERT OR UPDATE ON chi_tiet_gio_hang
FOR EACH ROW
BEGIN
    UPDATE gio_hang
       SET ngay_cap_nhat = SYSTIMESTAMP
     WHERE ma_gh = :NEW.ma_gh;
END trg_ctgh_touch_gio_hang;
/

-- 2.2. COMPOUND TRIGGER ĐỒNG BỘ ẢNH SẢN PHẨM & BIẾN THỂ THEO MÀU:
--   Khi upload ảnh mới, đổi ảnh chính hoặc xóa ảnh trong HINH_ANH_SP:
--   + Tự cập nhật BIEN_THE_SP.anh_url đúng theo màu của biến thể (giỏ hàng/hóa đơn không bị trống ảnh)
--   + Tự cập nhật SAN_PHAM.anh_dai_dien để trang chủ hiển thị nhanh không cần JOIN bảng ảnh
CREATE OR REPLACE TRIGGER trg_anh_dong_bo_compound
FOR INSERT OR UPDATE OR DELETE ON hinh_anh_sp
COMPOUND TRIGGER
    TYPE t_sp_set IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
    v_ds_sp t_sp_set;

    AFTER EACH ROW IS
        v_ma_sp NUMBER;
    BEGIN
        IF DELETING THEN
            v_ma_sp := :OLD.ma_sp;
        ELSE
            v_ma_sp := :NEW.ma_sp;
        END IF;
        v_ds_sp(v_ma_sp) := TRUE;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_idx PLS_INTEGER;
    BEGIN
        v_idx := v_ds_sp.FIRST;
        WHILE v_idx IS NOT NULL LOOP
            BEGIN
                -- Đồng bộ ảnh chính theo màu sang các biến thể của sản phẩm
                UPDATE bien_the_sp bt
                   SET bt.anh_url = NVL(
                           (SELECT a.anh_url
                              FROM hinh_anh_sp a
                             WHERE a.ma_sp  = bt.ma_sp
                               AND a.ma_mau = bt.ma_mau
                             ORDER BY a.la_anh_chinh DESC, a.thu_tu ASC, a.ma_anh ASC
                             FETCH FIRST 1 ROW ONLY),
                           (SELECT a.anh_url
                              FROM hinh_anh_sp a
                             WHERE a.ma_sp = bt.ma_sp
                             ORDER BY a.la_anh_chinh DESC, a.thu_tu ASC, a.ma_anh ASC
                             FETCH FIRST 1 ROW ONLY)
                       )
                 WHERE bt.ma_sp = v_idx;

                -- Đồng bộ ảnh bìa đại diện lên bảng SAN_PHAM
                UPDATE san_pham sp
                   SET sp.anh_dai_dien = (
                           SELECT a.anh_url
                             FROM hinh_anh_sp a
                            WHERE a.ma_sp = sp.ma_sp
                            ORDER BY a.la_anh_chinh DESC,
                                     CASE WHEN a.ma_mau IS NULL THEN 0 ELSE 1 END,
                                     a.thu_tu ASC,
                                     a.ma_anh ASC
                            FETCH FIRST 1 ROW ONLY
                       )
                 WHERE sp.ma_sp = v_idx;
            EXCEPTION
                WHEN OTHERS THEN
                    -- Bỏ qua nếu SAN_PHAM cha đang trong quá trình xóa CASCADE
                    IF SQLCODE <> -4091 THEN
                        RAISE;
                    END IF;
            END;

            v_idx := v_ds_sp.NEXT(v_idx);
        END LOOP;
    END AFTER STATEMENT;
END trg_anh_dong_bo_compound;
/

-- Tự điền anh_url cho biến thể mới tạo nếu màu đó đã có ảnh sẵn trong HINH_ANH_SP
CREATE OR REPLACE TRIGGER trg_bt_auto_lay_anh
BEFORE INSERT ON bien_the_sp
FOR EACH ROW
BEGIN
    IF :NEW.anh_url IS NULL THEN
        SELECT NVL(
                   (SELECT a.anh_url
                      FROM hinh_anh_sp a
                     WHERE a.ma_sp  = :NEW.ma_sp
                       AND a.ma_mau = :NEW.ma_mau
                     ORDER BY a.la_anh_chinh DESC, a.thu_tu ASC, a.ma_anh ASC
                     FETCH FIRST 1 ROW ONLY),
                   (SELECT a.anh_url
                      FROM hinh_anh_sp a
                     WHERE a.ma_sp = :NEW.ma_sp
                     ORDER BY a.la_anh_chinh DESC, a.thu_tu ASC, a.ma_anh ASC
                     FETCH FIRST 1 ROW ONLY)
               )
          INTO :NEW.anh_url
          FROM dual;
    END IF;
END trg_bt_auto_lay_anh;
/

-- 2.3. Kiểm soát trạng thái & tồn kho của Phiếu nhập kho
CREATE OR REPLACE TRIGGER trg_pn_kiem_soat_tt
BEFORE UPDATE OF trang_thai ON phieu_nhap
FOR EACH ROW
BEGIN
    IF :OLD.trang_thai = 'DA_HUY' AND :NEW.trang_thai <> 'DA_HUY' THEN
        RAISE_APPLICATION_ERROR(-20015, 'Phiếu nhập đã hủy không thể khôi phục hoặc mở lại.');
    END IF;

    IF :OLD.trang_thai = 'DA_NHAP' AND :NEW.trang_thai = 'NHAP_TAM' THEN
        RAISE_APPLICATION_ERROR(-20016, 'Phiếu nhập đã chốt kho không thể chuyển ngược về NHAP_TAM.');
    END IF;
END trg_pn_kiem_soat_tt;
/

CREATE OR REPLACE TRIGGER trg_pn_sau_doi_tt
AFTER UPDATE OF trang_thai ON phieu_nhap
FOR EACH ROW
DECLARE
    v_ton_truoc NUMBER(10);
BEGIN
    IF NOT pkg_cau_hinh.is_auto_kho_voucher THEN
        RETURN;
    END IF;

    IF :OLD.trang_thai = 'NHAP_TAM' AND :NEW.trang_thai = 'DA_NHAP' THEN
        FOR r IN (
            SELECT ma_bt, so_luong_nhap, don_gia_nhap
              FROM chi_tiet_phieu_nhap
             WHERE ma_pn = :NEW.ma_pn
             ORDER BY ma_bt
        ) LOOP
            SELECT so_luong_ton INTO v_ton_truoc
              FROM bien_the_sp
             WHERE ma_bt = r.ma_bt
               FOR UPDATE;

            UPDATE bien_the_sp
               SET so_luong_ton = v_ton_truoc + r.so_luong_nhap,
                   gia_nhap     = r.don_gia_nhap
             WHERE ma_bt = r.ma_bt;

            INSERT INTO lich_su_kho (
                ma_bt, loai_bien_dong, so_luong_thay_doi,
                ton_truoc, ton_sau, ma_chung_tu, ghi_chu
            ) VALUES (
                r.ma_bt, 'NHAP_KHO', r.so_luong_nhap,
                v_ton_truoc, v_ton_truoc + r.so_luong_nhap,
                :NEW.so_phieu, 'Chốt nhập kho theo phiếu ' || :NEW.so_phieu
            );
        END LOOP;

    ELSIF :OLD.trang_thai = 'DA_NHAP' AND :NEW.trang_thai = 'DA_HUY' THEN
        FOR r IN (
            SELECT ma_bt, so_luong_nhap
              FROM chi_tiet_phieu_nhap
             WHERE ma_pn = :NEW.ma_pn
             ORDER BY ma_bt
        ) LOOP
            SELECT so_luong_ton INTO v_ton_truoc
              FROM bien_the_sp
             WHERE ma_bt = r.ma_bt
               FOR UPDATE;

            IF v_ton_truoc < r.so_luong_nhap THEN
                RAISE_APPLICATION_ERROR(
                    -20017,
                    'Không thể hủy phiếu nhập ' || :NEW.so_phieu
                    || ' vì biến thể #' || r.ma_bt || ' đã được xuất bán một phần.'
                );
            END IF;

            UPDATE bien_the_sp
               SET so_luong_ton = v_ton_truoc - r.so_luong_nhap
             WHERE ma_bt = r.ma_bt;

            INSERT INTO lich_su_kho (
                ma_bt, loai_bien_dong, so_luong_thay_doi,
                ton_truoc, ton_sau, ma_chung_tu, ghi_chu
            ) VALUES (
                r.ma_bt, 'KIEM_KE', -r.so_luong_nhap,
                v_ton_truoc, v_ton_truoc - r.so_luong_nhap,
                :NEW.so_phieu, 'Hoàn trừ tồn kho do hủy phiếu nhập ' || :NEW.so_phieu
            );
        END LOOP;
    END IF;
END trg_pn_sau_doi_tt;
/

-- 2.4. COMPOUND TRIGGER trên CHI_TIET_PHIEU_NHAP
CREATE OR REPLACE TRIGGER trg_ctpn_compound
FOR INSERT OR UPDATE OR DELETE ON chi_tiet_phieu_nhap
COMPOUND TRIGGER
    TYPE t_pn_set IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
    v_ds_pn t_pn_set;

    BEFORE EACH ROW IS
    BEGIN
        IF INSERTING OR UPDATING THEN
            :NEW.thanh_tien := :NEW.so_luong_nhap * :NEW.don_gia_nhap;
        END IF;
    END BEFORE EACH ROW;

    AFTER EACH ROW IS
        v_trang_thai phieu_nhap.trang_thai%TYPE;
        v_so_phieu   phieu_nhap.so_phieu%TYPE;
        v_ton_truoc  NUMBER(10);
        v_delta      NUMBER(10) := 0;
        v_ma_bt      NUMBER;
        v_ma_pn      NUMBER;
        v_ghi_chu    VARCHAR2(250 CHAR);
    BEGIN
        IF DELETING THEN
            v_ma_pn := :OLD.ma_pn;
        ELSE
            v_ma_pn := :NEW.ma_pn;
        END IF;
        v_ds_pn(v_ma_pn) := TRUE;

        SELECT trang_thai, so_phieu
          INTO v_trang_thai, v_so_phieu
          FROM phieu_nhap
         WHERE ma_pn = v_ma_pn;

        IF v_trang_thai = 'DA_HUY' THEN
            RAISE_APPLICATION_ERROR(-20020, 'Không thể thay đổi chi tiết của phiếu nhập đã hủy.');
        END IF;

        IF v_trang_thai = 'DA_NHAP' AND pkg_cau_hinh.is_auto_kho_voucher THEN
            IF INSERTING THEN
                v_ma_bt := :NEW.ma_bt;
                v_delta := :NEW.so_luong_nhap;
            ELSIF DELETING THEN
                v_ma_bt := :OLD.ma_bt;
                v_delta := -:OLD.so_luong_nhap;
            ELSIF UPDATING THEN
                IF :OLD.ma_bt <> :NEW.ma_bt THEN
                    RAISE_APPLICATION_ERROR(-20021, 'Không được đổi mã biến thể trên chi tiết phiếu nhập; hãy xóa và thêm mới.');
                END IF;
                v_ma_bt := :NEW.ma_bt;
                v_delta := :NEW.so_luong_nhap - :OLD.so_luong_nhap;
            END IF;

            IF v_delta <> 0 THEN
                SELECT so_luong_ton INTO v_ton_truoc
                  FROM bien_the_sp
                 WHERE ma_bt = v_ma_bt
                   FOR UPDATE;

                IF v_ton_truoc + v_delta < 0 THEN
                    RAISE_APPLICATION_ERROR(-20022, 'Không đủ tồn kho để giảm/xóa dòng nhập của biến thể #' || v_ma_bt || '.');
                END IF;

                IF INSERTING OR UPDATING THEN
                    UPDATE bien_the_sp
                       SET so_luong_ton = v_ton_truoc + v_delta,
                           gia_nhap     = :NEW.don_gia_nhap
                     WHERE ma_bt = v_ma_bt;
                ELSE
                    UPDATE bien_the_sp
                       SET so_luong_ton = v_ton_truoc + v_delta
                     WHERE ma_bt = v_ma_bt;
                END IF;

                IF v_delta > 0 THEN
                    v_ghi_chu := 'Nhập kho theo phiếu ' || v_so_phieu;
                ELSE
                    v_ghi_chu := 'Điều chỉnh giảm chi tiết phiếu nhập ' || v_so_phieu;
                END IF;

                INSERT INTO lich_su_kho (
                    ma_bt, loai_bien_dong, so_luong_thay_doi,
                    ton_truoc, ton_sau, ma_chung_tu, ghi_chu
                ) VALUES (
                    v_ma_bt, 'NHAP_KHO', v_delta,
                    v_ton_truoc, v_ton_truoc + v_delta,
                    v_so_phieu, v_ghi_chu
                );
            ELSIF UPDATING AND :NEW.don_gia_nhap <> :OLD.don_gia_nhap THEN
                UPDATE bien_the_sp
                   SET gia_nhap = :NEW.don_gia_nhap
                 WHERE ma_bt = v_ma_bt;
            END IF;
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_idx PLS_INTEGER;
    BEGIN
        v_idx := v_ds_pn.FIRST;
        WHILE v_idx IS NOT NULL LOOP
            BEGIN
                UPDATE phieu_nhap pn
                   SET pn.tong_tien_nhap = (
                           SELECT NVL(SUM(ct.thanh_tien), 0)
                             FROM chi_tiet_phieu_nhap ct
                            WHERE ct.ma_pn = v_idx
                       )
                 WHERE pn.ma_pn = v_idx;
            EXCEPTION
                WHEN OTHERS THEN
                    IF SQLCODE <> -4091 THEN RAISE; END IF;
            END;
            v_idx := v_ds_pn.NEXT(v_idx);
        END LOOP;
    END AFTER STATEMENT;
END trg_ctpn_compound;
/

-- 2.5. Trigger kiểm soát tạo đơn, tự tính tong_thanh_toan và State Machine trạng thái đơn
CREATE OR REPLACE TRIGGER trg_dh_truoc_luu
BEFORE INSERT OR UPDATE ON don_hang
FOR EACH ROW
DECLARE
    v_kh_tt       khach_hang.trang_thai%TYPE;
    v_nv_tt       nhan_vien.trang_thai%TYPE;
    v_km_tt       khuyen_mai.trang_thai%TYPE;
    v_km_bd       khuyen_mai.ngay_bat_dau%TYPE;
    v_km_kt       khuyen_mai.ngay_ket_thuc%TYPE;
    v_km_max      khuyen_mai.so_luong_toi_da%TYPE;
    v_km_dung     khuyen_mai.so_luong_da_dung%TYPE;
    v_km_min      khuyen_mai.don_toi_thieu%TYPE;
    v_ngay_check  DATE;
BEGIN
    -- Đảm bảo các cột số tiền không bị NULL và luôn đúng công thức toán học (tương thích ORM)
    :NEW.tien_hang      := NVL(:NEW.tien_hang, 0);
    :NEW.tien_giam      := LEAST(NVL(:NEW.tien_giam, 0), :NEW.tien_hang);
    :NEW.phi_van_chuyen := NVL(:NEW.phi_van_chuyen, 0);
    :NEW.tong_thanh_toan := :NEW.tien_hang - :NEW.tien_giam + :NEW.phi_van_chuyen;

    IF INSERTING THEN
        -- Đơn ONLINE mới tạo phải bắt đầu từ CHO_XAC_NHAN; đơn POS TAI_QUAY cho phép tạo thẳng HOAN_THANH
        IF :NEW.hinh_thuc_mua = 'ONLINE' AND :NEW.trang_thai <> 'CHO_XAC_NHAN' THEN
            RAISE_APPLICATION_ERROR(-20005, 'Đơn hàng ONLINE mới đặt phải bắt đầu ở trạng thái CHO_XAC_NHAN.');
        ELSIF :NEW.hinh_thuc_mua = 'TAI_QUAY' AND :NEW.trang_thai NOT IN ('CHO_XAC_NHAN', 'HOAN_THANH') THEN
            RAISE_APPLICATION_ERROR(-20005, 'Đơn hàng TAI_QUAY mới tạo chỉ nhận CHO_XAC_NHAN hoặc HOAN_THANH.');
        END IF;

        -- Kiểm tra khách hàng (nếu đơn gắn ma_kh; khách vãng lai ma_kh IS NULL vẫn cho phép)
        IF :NEW.ma_kh IS NOT NULL THEN
            SELECT trang_thai INTO v_kh_tt
              FROM khach_hang
             WHERE ma_kh = :NEW.ma_kh;

            IF v_kh_tt <> 1 THEN
                RAISE_APPLICATION_ERROR(-20006, 'Hồ sơ khách hàng đang bị khóa, không thể đặt đơn.');
            END IF;
        END IF;

        -- Kiểm tra nhân viên phụ trách (nếu có)
        IF :NEW.ma_nv IS NOT NULL THEN
            SELECT trang_thai INTO v_nv_tt
              FROM nhan_vien
             WHERE ma_nv = :NEW.ma_nv;

            IF v_nv_tt <> 'DANG_LAM' THEN
                RAISE_APPLICATION_ERROR(-20007, 'Nhân viên phụ trách hiện không còn trong trạng thái DANG_LAM.');
            END IF;
        END IF;

        -- Kiểm tra hiệu lực mã khuyến mãi vào ngày đặt đơn
        IF :NEW.ma_km IS NOT NULL THEN
            v_ngay_check := TRUNC(NVL(:NEW.ngay_dat, SYSTIMESTAMP));
            SELECT trang_thai, ngay_bat_dau, ngay_ket_thuc, so_luong_toi_da, so_luong_da_dung
              INTO v_km_tt, v_km_bd, v_km_kt, v_km_max, v_km_dung
              FROM khuyen_mai
             WHERE ma_km = :NEW.ma_km;

            IF v_km_tt <> 1 THEN
                RAISE_APPLICATION_ERROR(-20008, 'Mã khuyến mãi đang bị vô hiệu hóa.');
            END IF;

            IF v_ngay_check < v_km_bd OR v_ngay_check > v_km_kt THEN
                RAISE_APPLICATION_ERROR(-20009, 'Mã khuyến mãi không nằm trong thời gian hiệu lực.');
            END IF;

            IF pkg_cau_hinh.is_auto_kho_voucher AND v_km_dung >= v_km_max THEN
                RAISE_APPLICATION_ERROR(-20014, 'Mã khuyến mãi đã hết lượt sử dụng.');
            END IF;
        END IF;

    ELSIF UPDATING THEN
        :NEW.ngay_cap_nhat := SYSTIMESTAMP;

        -- Kiểm soát State Machine chuyển đổi trạng thái đơn hàng
        IF :OLD.trang_thai <> :NEW.trang_thai THEN
            IF :OLD.trang_thai IN ('DA_HUY', 'TRA_HANG') THEN
                RAISE_APPLICATION_ERROR(
                    -20010,
                    'Đơn hàng ở trạng thái kết thúc (' || :OLD.trang_thai || ') không thể chuyển trạng thái.'
                );
            END IF;

            IF :OLD.trang_thai = 'HOAN_THANH' AND :NEW.trang_thai <> 'TRA_HANG' THEN
                RAISE_APPLICATION_ERROR(-20011, 'Đơn hàng đã HOAN_THANH chỉ có thể chuyển sang TRA_HANG.');
            END IF;

            IF :OLD.trang_thai = 'CHO_XAC_NHAN' THEN
                IF :NEW.trang_thai = 'HOAN_THANH' AND :NEW.hinh_thuc_mua <> 'TAI_QUAY' THEN
                    RAISE_APPLICATION_ERROR(-20012, 'Đơn ONLINE phải qua DA_XAC_NHAN -> DANG_GIAO trước khi HOAN_THANH.');
                END IF;
                IF :NEW.trang_thai NOT IN ('DA_XAC_NHAN', 'HOAN_THANH', 'DA_HUY') THEN
                    RAISE_APPLICATION_ERROR(-20013, 'Chuyển trạng thái không hợp lệ từ CHO_XAC_NHAN sang ' || :NEW.trang_thai || '.');
                END IF;
            ELSIF :OLD.trang_thai = 'DA_XAC_NHAN' AND :NEW.trang_thai NOT IN ('DANG_GIAO', 'HOAN_THANH', 'DA_HUY') THEN
                RAISE_APPLICATION_ERROR(-20013, 'Chuyển trạng thái không hợp lệ từ DA_XAC_NHAN sang ' || :NEW.trang_thai || '.');
            ELSIF :OLD.trang_thai = 'DANG_GIAO' AND :NEW.trang_thai NOT IN ('HOAN_THANH', 'DA_HUY', 'TRA_HANG') THEN
                RAISE_APPLICATION_ERROR(-20013, 'Chuyển trạng thái không hợp lệ từ DANG_GIAO sang ' || :NEW.trang_thai || '.');
            END IF;

            IF :NEW.trang_thai IN ('DA_XAC_NHAN', 'DANG_GIAO', 'HOAN_THANH') THEN
                IF :NEW.tien_hang <= 0 THEN
                    RAISE_APPLICATION_ERROR(-20018, 'Không thể xác nhận/hoàn thành đơn hàng chưa có sản phẩm.');
                END IF;

                IF :NEW.ma_nv IS NULL THEN
                    RAISE_APPLICATION_ERROR(-20019, 'Phải gán nhân viên phụ trách (ma_nv) khi xác nhận/xử lý đơn hàng.');
                END IF;

                IF :NEW.ma_km IS NOT NULL THEN
                    SELECT don_toi_thieu INTO v_km_min
                      FROM khuyen_mai
                     WHERE ma_km = :NEW.ma_km;

                    IF :NEW.tien_hang < v_km_min THEN
                        RAISE_APPLICATION_ERROR(
                            -20023,
                            'Tiền hàng (' || :NEW.tien_hang || ') chưa đạt mức tối thiểu (' || v_km_min || ') của mã khuyến mãi.'
                        );
                    END IF;
                END IF;
            END IF;

            -- Nếu đơn đã thanh toán mà chuyển sang Hủy / Trả hàng -> đánh dấu CHO_HOAN_TIEN
            IF :NEW.trang_thai IN ('DA_HUY', 'TRA_HANG') AND :OLD.trang_thai_tt = 'DA_THANH_TOAN' THEN
                :NEW.trang_thai_tt := 'CHO_HOAN_TIEN';
            END IF;
        END IF;
    END IF;
END trg_dh_truoc_luu;
/

-- 2.6. Trigger sau khi tạo/đổi trạng thái đơn hàng:
--   + Tự động ghi LICH_SU_DON_HANG phục vụ Timeline theo dõi đơn trên Web
--   + Giữ/hoàn lượt voucher nguyên tử, hoàn tồn kho khi hủy/trả, tích điểm thành viên
CREATE OR REPLACE TRIGGER trg_dh_sau_luu
AFTER INSERT OR UPDATE OF trang_thai ON don_hang
FOR EACH ROW
DECLARE
    v_ton_truoc   NUMBER(10);
    v_loai_bd     lich_su_kho.loai_bien_dong%TYPE;
    v_diem_delta  NUMBER(10);
    v_ma_tk_actor NUMBER := pkg_cau_hinh.get_current_account;
BEGIN
    IF INSERTING THEN
        -- Ghi mốc Timeline đầu tiên cho đơn hàng
        INSERT INTO lich_su_don_hang (
            ma_dh, trang_thai_cu, trang_thai_moi, ma_tk_thao_tac, ghi_chu, thoi_gian
        ) VALUES (
            :NEW.ma_dh, NULL, :NEW.trang_thai, v_ma_tk_actor,
            'Khởi tạo đơn hàng (' || :NEW.hinh_thuc_mua || ')',
            NVL(:NEW.ngay_dat, SYSTIMESTAMP)
        );

        -- Giữ lượt voucher nguyên tử (nếu bật chế độ tự động DB)
        IF :NEW.ma_km IS NOT NULL AND pkg_cau_hinh.is_auto_kho_voucher THEN
            UPDATE khuyen_mai
               SET so_luong_da_dung = so_luong_da_dung + 1
             WHERE ma_km = :NEW.ma_km
               AND trang_thai = 1
               AND so_luong_da_dung < so_luong_toi_da;

            IF SQL%ROWCOUNT = 0 THEN
                RAISE_APPLICATION_ERROR(-20014, 'Mã khuyến mãi vừa hết lượt sử dụng hoặc đã bị khóa.');
            END IF;
        END IF;

        -- Nếu đơn POS TAI_QUAY lưu thẳng HOAN_THANH và đã có sẵn tổng tiền > 0
        IF :NEW.trang_thai = 'HOAN_THANH' AND :NEW.ma_kh IS NOT NULL AND :NEW.tong_thanh_toan >= 100000 THEN
            v_diem_delta := FLOOR(:NEW.tong_thanh_toan / 100000);
            UPDATE khach_hang
               SET diem_tich_luy   = diem_tich_luy + v_diem_delta,
                   hang_thanh_vien = CASE
                       WHEN diem_tich_luy + v_diem_delta >= 300 THEN 'KIM_CUONG'
                       WHEN diem_tich_luy + v_diem_delta >= 150 THEN 'VANG'
                       WHEN diem_tich_luy + v_diem_delta >= 50  THEN 'BAC'
                       ELSE 'THANH_VIEN'
                   END
             WHERE ma_kh = :NEW.ma_kh;
        END IF;

    ELSIF UPDATING AND :OLD.trang_thai <> :NEW.trang_thai THEN
        -- Tự lấy ma_tk từ nhân viên xử lý nếu session chưa set current_account
        IF v_ma_tk_actor IS NULL AND :NEW.ma_nv IS NOT NULL THEN
            SELECT ma_tk INTO v_ma_tk_actor
              FROM nhan_vien
             WHERE ma_nv = :NEW.ma_nv;
        END IF;

        -- Ghi mốc Timeline chuyển trạng thái đơn hàng
        INSERT INTO lich_su_don_hang (
            ma_dh, trang_thai_cu, trang_thai_moi, ma_tk_thao_tac, ghi_chu
        ) VALUES (
            :NEW.ma_dh, :OLD.trang_thai, :NEW.trang_thai, v_ma_tk_actor,
            NVL(:NEW.ly_do_huy, 'Chuyển trạng thái từ ' || :OLD.trang_thai || ' sang ' || :NEW.trang_thai)
        );

        v_diem_delta := FLOOR(:NEW.tong_thanh_toan / 100000);

        -- (A) Hủy đơn hoặc Trả hàng -> Hoàn lại tồn kho & voucher
        IF :NEW.trang_thai IN ('DA_HUY', 'TRA_HANG')
           AND :OLD.trang_thai NOT IN ('DA_HUY', 'TRA_HANG') THEN

            IF pkg_cau_hinh.is_auto_kho_voucher THEN
                v_loai_bd := CASE WHEN :NEW.trang_thai = 'DA_HUY' THEN 'HOAN_HUY_DON' ELSE 'HOAN_TRA_HANG' END;

                FOR r IN (
                    SELECT ma_bt, so_luong
                      FROM chi_tiet_dh
                     WHERE ma_dh = :NEW.ma_dh
                     ORDER BY ma_bt
                ) LOOP
                    SELECT so_luong_ton INTO v_ton_truoc
                      FROM bien_the_sp
                     WHERE ma_bt = r.ma_bt
                       FOR UPDATE;

                    UPDATE bien_the_sp
                       SET so_luong_ton = v_ton_truoc + r.so_luong
                     WHERE ma_bt = r.ma_bt;

                    INSERT INTO lich_su_kho (
                        ma_bt, loai_bien_dong, so_luong_thay_doi,
                        ton_truoc, ton_sau, ma_chung_tu, ghi_chu
                    ) VALUES (
                        r.ma_bt, v_loai_bd, r.so_luong,
                        v_ton_truoc, v_ton_truoc + r.so_luong,
                        :NEW.ma_code_dh,
                        CASE WHEN :NEW.trang_thai = 'DA_HUY'
                             THEN 'Hoàn kho do hủy đơn ' || :NEW.ma_code_dh
                             ELSE 'Hoàn kho do trả hàng đơn ' || :NEW.ma_code_dh END
                    );
                END LOOP;

                IF :NEW.trang_thai = 'DA_HUY' AND :NEW.ma_km IS NOT NULL THEN
                    UPDATE khuyen_mai
                       SET so_luong_da_dung = GREATEST(0, so_luong_da_dung - 1)
                     WHERE ma_km = :NEW.ma_km;
                END IF;
            END IF;

            -- Nếu đơn đã thu tiền thành công mà bị hủy/trả -> đánh dấu chờ hoàn tiền (nếu chưa hoàn)
            IF :NEW.trang_thai_tt = 'DA_THANH_TOAN' THEN
                -- Việc đồng bộ trang_thai_tt chi tiết sẽ được cập nhật khi phát sinh giao dịch HOAN_TIEN
                NULL;
            END IF;

            -- Trừ lại điểm tích lũy nếu trả hàng từ đơn đã HOAN_THANH
            IF :OLD.trang_thai = 'HOAN_THANH' AND :NEW.trang_thai = 'TRA_HANG'
               AND :NEW.ma_kh IS NOT NULL AND v_diem_delta > 0 THEN
                UPDATE khach_hang
                   SET diem_tich_luy   = GREATEST(0, diem_tich_luy - v_diem_delta),
                       hang_thanh_vien = CASE
                           WHEN GREATEST(0, diem_tich_luy - v_diem_delta) >= 300 THEN 'KIM_CUONG'
                           WHEN GREATEST(0, diem_tich_luy - v_diem_delta) >= 150 THEN 'VANG'
                           WHEN GREATEST(0, diem_tich_luy - v_diem_delta) >= 50  THEN 'BAC'
                           ELSE 'THANH_VIEN'
                       END
                 WHERE ma_kh = :NEW.ma_kh;
            END IF;

        -- (B) Đơn hàng hoàn thành -> Cộng điểm tích lũy cho khách hàng thành viên
        ELSIF :NEW.trang_thai = 'HOAN_THANH' AND :OLD.trang_thai <> 'HOAN_THANH' THEN
            IF :NEW.ma_kh IS NOT NULL AND v_diem_delta > 0 THEN
                UPDATE khach_hang
                   SET diem_tich_luy   = diem_tich_luy + v_diem_delta,
                       hang_thanh_vien = CASE
                           WHEN diem_tich_luy + v_diem_delta >= 300 THEN 'KIM_CUONG'
                           WHEN diem_tich_luy + v_diem_delta >= 150 THEN 'VANG'
                           WHEN diem_tich_luy + v_diem_delta >= 50  THEN 'BAC'
                           ELSE 'THANH_VIEN'
                       END
                 WHERE ma_kh = :NEW.ma_kh;
            END IF;
        END IF;
    END IF;
END trg_dh_sau_luu;
/

-- 2.7. COMPOUND TRIGGER trên CHI_TIET_DH:
--   + Tự động snapshot giá bán, giá vốn, tên SP, màu, size, ảnh tại thời điểm mua
--   + Tự tính thanh_tien & loi_nhuan_gop (tương thích hoàn toàn với ORM)
--   + Kiểm tra & trừ kho FOR UPDATE, ghi LICH_SU_KHO, cập nhật tổng tiền DON_HANG
CREATE OR REPLACE TRIGGER trg_ctdh_compound
FOR INSERT OR UPDATE OR DELETE ON chi_tiet_dh
COMPOUND TRIGGER
    TYPE t_dh_set IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
    v_ds_dh t_dh_set;

    BEFORE EACH ROW IS
        v_dh_tt      don_hang.trang_thai%TYPE;
        v_dh_ht      don_hang.hinh_thuc_mua%TYPE;
        v_bt_tt      bien_the_sp.trang_thai%TYPE;
        v_sp_tt      san_pham.trang_thai%TYPE;
        v_gia_ban    bien_the_sp.gia_ban%TYPE;
        v_gia_nhap   bien_the_sp.gia_nhap%TYPE;
        v_bt_anh     bien_the_sp.anh_url%TYPE;
        v_sp_anh     san_pham.anh_dai_dien%TYPE;
        v_ten_sp     san_pham.ten_sp%TYPE;
        v_ten_mau    mau_sac.ten_mau%TYPE;
        v_size_eu    kich_co.size_eu%TYPE;
        v_ma_dh      NUMBER;
    BEGIN
        IF DELETING THEN
            v_ma_dh := :OLD.ma_dh;
        ELSE
            v_ma_dh := :NEW.ma_dh;
        END IF;

        SELECT trang_thai, hinh_thuc_mua
          INTO v_dh_tt, v_dh_ht
          FROM don_hang
         WHERE ma_dh = v_ma_dh;

        -- Cho phép thêm chi tiết khi đơn CHO_XAC_NHAN hoặc đơn POS TAI_QUAY lưu thẳng HOAN_THANH
        IF NOT (v_dh_tt = 'CHO_XAC_NHAN' OR (INSERTING AND v_dh_ht = 'TAI_QUAY' AND v_dh_tt = 'HOAN_THANH')) THEN
            RAISE_APPLICATION_ERROR(
                -20030,
                'Chỉ được thay đổi sản phẩm khi đơn hàng đang ở trạng thái CHO_XAC_NHAN.'
            );
        END IF;

        IF INSERTING THEN
            SELECT bt.gia_ban, bt.gia_nhap, bt.anh_url, bt.trang_thai,
                   sp.ten_sp, sp.anh_dai_dien, sp.trang_thai,
                   ms.ten_mau, kc.size_eu
              INTO v_gia_ban, v_gia_nhap, v_bt_anh, v_bt_tt,
                   v_ten_sp, v_sp_anh, v_sp_tt,
                   v_ten_mau, v_size_eu
              FROM bien_the_sp bt
              JOIN san_pham sp ON bt.ma_sp   = sp.ma_sp
              JOIN mau_sac ms  ON bt.ma_mau  = ms.ma_mau
              JOIN kich_co kc  ON bt.ma_size = kc.ma_size
             WHERE bt.ma_bt = :NEW.ma_bt;

            IF v_bt_tt <> 1 OR v_sp_tt <> 'DANG_BAN' THEN
                RAISE_APPLICATION_ERROR(-20031, 'Sản phẩm "' || v_ten_sp || '" hiện không còn được mở bán.');
            END IF;

            IF :NEW.don_gia IS NULL OR :NEW.don_gia = 0 THEN
                :NEW.don_gia := v_gia_ban;
            END IF;
            IF :NEW.gia_von IS NULL OR :NEW.gia_von = 0 THEN
                :NEW.gia_von := v_gia_nhap;
            END IF;
            :NEW.ten_sp_snapshot  := NVL(:NEW.ten_sp_snapshot, v_ten_sp);
            :NEW.mau_sac_snapshot := NVL(:NEW.mau_sac_snapshot, v_ten_mau);
            :NEW.size_eu_snapshot := NVL(:NEW.size_eu_snapshot, v_size_eu);
            :NEW.anh_snapshot     := NVL(:NEW.anh_snapshot, NVL(v_bt_anh, v_sp_anh));
        ELSIF UPDATING THEN
            IF :OLD.ma_bt <> :NEW.ma_bt THEN
                RAISE_APPLICATION_ERROR(-20032, 'Không được đổi mã biến thể trên chi tiết đơn; hãy xóa và thêm mới.');
            END IF;
        END IF;

        IF INSERTING OR UPDATING THEN
            :NEW.thanh_tien    := :NEW.so_luong * :NEW.don_gia;
            :NEW.loi_nhuan_gop := :NEW.so_luong * (:NEW.don_gia - :NEW.gia_von);
        END IF;
    END BEFORE EACH ROW;

    AFTER EACH ROW IS
        v_ma_dh       NUMBER;
        v_ma_bt       NUMBER;
        v_delta       NUMBER(10) := 0;
        v_ton_truoc   NUMBER(10);
        v_ma_code_dh  don_hang.ma_code_dh%TYPE;
        v_loai_bd     lich_su_kho.loai_bien_dong%TYPE;
        v_ghi_chu     VARCHAR2(250 CHAR);
    BEGIN
        IF INSERTING THEN
            v_ma_dh := :NEW.ma_dh;
            v_ma_bt := :NEW.ma_bt;
            v_delta := :NEW.so_luong;
        ELSIF DELETING THEN
            v_ma_dh := :OLD.ma_dh;
            v_ma_bt := :OLD.ma_bt;
            v_delta := -:OLD.so_luong;
        ELSIF UPDATING THEN
            v_ma_dh := :NEW.ma_dh;
            v_ma_bt := :NEW.ma_bt;
            v_delta := :NEW.so_luong - :OLD.so_luong;
        END IF;

        v_ds_dh(v_ma_dh) := TRUE;

        IF v_delta <> 0 AND pkg_cau_hinh.is_auto_kho_voucher THEN
            SELECT ma_code_dh INTO v_ma_code_dh
              FROM don_hang
             WHERE ma_dh = v_ma_dh;

            SELECT so_luong_ton INTO v_ton_truoc
              FROM bien_the_sp
             WHERE ma_bt = v_ma_bt
               FOR UPDATE;

            IF v_ton_truoc - v_delta < 0 THEN
                RAISE_APPLICATION_ERROR(
                    -20033,
                    'Biến thể #' || v_ma_bt || ' không đủ tồn kho (hiện còn ' || v_ton_truoc || ' đôi).'
                );
            END IF;

            UPDATE bien_the_sp
               SET so_luong_ton = v_ton_truoc - v_delta
             WHERE ma_bt = v_ma_bt;

            IF v_delta > 0 THEN
                v_loai_bd := 'XUAT_BAN';
                v_ghi_chu := 'Xuất kho bán cho đơn ' || v_ma_code_dh;
            ELSE
                v_loai_bd := 'HOAN_HUY_DON';
                v_ghi_chu := 'Hoàn tồn kho do giảm/xóa sản phẩm trên đơn ' || v_ma_code_dh;
            END IF;

            INSERT INTO lich_su_kho (
                ma_bt, loai_bien_dong, so_luong_thay_doi,
                ton_truoc, ton_sau, ma_chung_tu, ghi_chu
            ) VALUES (
                v_ma_bt, v_loai_bd, -v_delta,
                v_ton_truoc, v_ton_truoc - v_delta,
                v_ma_code_dh, v_ghi_chu
            );
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_idx          PLS_INTEGER;
        v_tien_hang    NUMBER(14,0);
        v_tien_giam    NUMBER(14,0);
        v_phi_ship     NUMBER(12,0);
        v_ma_km        don_hang.ma_km%TYPE;
        v_hinh_thuc    don_hang.hinh_thuc_mua%TYPE;
        v_dh_tt        don_hang.trang_thai%TYPE;
        v_ma_kh        don_hang.ma_kh%TYPE;
        v_tong_cu      don_hang.tong_thanh_toan%TYPE;
        v_tong_moi     NUMBER(14,0);
        v_diem_bu      NUMBER(10);
    BEGIN
        v_idx := v_ds_dh.FIRST;
        WHILE v_idx IS NOT NULL LOOP
            BEGIN
                SELECT NVL(SUM(thanh_tien), 0)
                  INTO v_tien_hang
                  FROM chi_tiet_dh
                 WHERE ma_dh = v_idx;

                SELECT ma_km, hinh_thuc_mua, trang_thai, ma_kh, tong_thanh_toan
                  INTO v_ma_km, v_hinh_thuc, v_dh_tt, v_ma_kh, v_tong_cu
                  FROM don_hang
                 WHERE ma_dh = v_idx;

                v_tien_giam := fn_tinh_tien_giam(v_ma_km, v_tien_hang);
                v_phi_ship  := fn_tinh_phi_ship(v_hinh_thuc, v_tien_hang);
                v_tong_moi  := v_tien_hang - v_tien_giam + v_phi_ship;

                UPDATE don_hang
                   SET tien_hang       = v_tien_hang,
                       tien_giam       = v_tien_giam,
                       phi_van_chuyen  = v_phi_ship,
                       tong_thanh_toan = v_tong_moi
                 WHERE ma_dh = v_idx;

                -- Nếu đơn POS TAI_QUAY được tạo thẳng ở HOAN_THANH với header rỗng ban đầu -> cộng bù điểm tích lũy
                IF v_dh_tt = 'HOAN_THANH' AND v_ma_kh IS NOT NULL THEN
                    v_diem_bu := FLOOR(v_tong_moi / 100000) - FLOOR(v_tong_cu / 100000);
                    IF v_diem_bu > 0 THEN
                        UPDATE khach_hang
                           SET diem_tich_luy   = diem_tich_luy + v_diem_bu,
                               hang_thanh_vien = CASE
                                   WHEN diem_tich_luy + v_diem_bu >= 300 THEN 'KIM_CUONG'
                                   WHEN diem_tich_luy + v_diem_bu >= 150 THEN 'VANG'
                                   WHEN diem_tich_luy + v_diem_bu >= 50  THEN 'BAC'
                                   ELSE 'THANH_VIEN'
                               END
                         WHERE ma_kh = v_ma_kh;
                    END IF;
                END IF;
            EXCEPTION
                WHEN OTHERS THEN
                    IF SQLCODE <> -4091 THEN RAISE; END IF;
            END;

            v_idx := v_ds_dh.NEXT(v_idx);
        END LOOP;
    END AFTER STATEMENT;
END trg_ctdh_compound;
/

-- 2.8. COMPOUND TRIGGER trên THANH_TOAN:
--   + Kiểm tra giao dịch hợp lệ & tự gán thời gian thanh toán
--   + Tự động đồng bộ DON_HANG.TRANG_THAI_TT và PHUONG_THUC_TT
CREATE OR REPLACE TRIGGER trg_tt_compound
FOR INSERT OR UPDATE OR DELETE ON thanh_toan
COMPOUND TRIGGER
    TYPE t_dh_set IS TABLE OF BOOLEAN INDEX BY PLS_INTEGER;
    v_ds_dh t_dh_set;

    BEFORE EACH ROW IS
        v_dh_tt don_hang.trang_thai%TYPE;
    BEGIN
        IF INSERTING OR UPDATING THEN
            SELECT trang_thai INTO v_dh_tt
              FROM don_hang
             WHERE ma_dh = :NEW.ma_dh;

            IF INSERTING AND :NEW.loai_giao_dich = 'THU_TIEN' AND v_dh_tt = 'DA_HUY' THEN
                RAISE_APPLICATION_ERROR(-20040, 'Không thể tạo giao dịch thu tiền cho đơn hàng đã hủy.');
            END IF;

            IF :NEW.trang_thai = 'THANH_CONG' AND :NEW.ngay_thanh_toan IS NULL THEN
                :NEW.ngay_thanh_toan := SYSTIMESTAMP;
            END IF;
        END IF;
    END BEFORE EACH ROW;

    AFTER EACH ROW IS
    BEGIN
        IF DELETING THEN
            v_ds_dh(:OLD.ma_dh) := TRUE;
        ELSE
            v_ds_dh(:NEW.ma_dh) := TRUE;
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_idx       PLS_INTEGER;
        v_da_thu    NUMBER(14,0);
        v_da_hoan   NUMBER(14,0);
        v_tong_dh   NUMBER(14,0);
        v_dh_tt     don_hang.trang_thai%TYPE;
        v_pt_cuoi   don_hang.phuong_thuc_tt%TYPE;
        v_tttt_moi  don_hang.trang_thai_tt%TYPE;
    BEGIN
        v_idx := v_ds_dh.FIRST;
        WHILE v_idx IS NOT NULL LOOP
            BEGIN
                SELECT NVL(SUM(CASE WHEN loai_giao_dich = 'THU_TIEN'  AND trang_thai = 'THANH_CONG' THEN so_tien ELSE 0 END), 0),
                       NVL(SUM(CASE WHEN loai_giao_dich = 'HOAN_TIEN' AND trang_thai = 'THANH_CONG' THEN so_tien ELSE 0 END), 0)
                  INTO v_da_thu, v_da_hoan
                  FROM thanh_toan
                 WHERE ma_dh = v_idx;

                SELECT tong_thanh_toan, trang_thai, phuong_thuc_tt
                  INTO v_tong_dh, v_dh_tt, v_pt_cuoi
                  FROM don_hang
                 WHERE ma_dh = v_idx;

                BEGIN
                    SELECT phuong_thuc INTO v_pt_cuoi
                      FROM thanh_toan
                     WHERE ma_dh = v_idx
                     ORDER BY ma_tt DESC
                     FETCH FIRST 1 ROW ONLY;
                EXCEPTION
                    WHEN NO_DATA_FOUND THEN NULL;
                END;

                IF v_da_hoan > 0 THEN
                    v_tttt_moi := 'DA_HOAN_TIEN';
                ELSIF v_dh_tt IN ('DA_HUY', 'TRA_HANG') AND v_da_thu > 0 THEN
                    v_tttt_moi := 'CHO_HOAN_TIEN';
                ELSIF v_tong_dh > 0 AND v_da_thu >= v_tong_dh THEN
                    v_tttt_moi := 'DA_THANH_TOAN';
                ELSE
                    v_tttt_moi := 'CHUA_THANH_TOAN';
                END IF;

                UPDATE don_hang
                   SET trang_thai_tt  = v_tttt_moi,
                       phuong_thuc_tt = v_pt_cuoi
                 WHERE ma_dh = v_idx;
            EXCEPTION
                WHEN OTHERS THEN
                    IF SQLCODE <> -4091 THEN RAISE; END IF;
            END;

            v_idx := v_ds_dh.NEXT(v_idx);
        END LOOP;
    END AFTER STATEMENT;
END trg_tt_compound;
/

-- 2.9. Trigger kiểm duyệt đánh giá sản phẩm (Verified Purchase phải từ đơn HOAN_THANH)
CREATE OR REPLACE TRIGGER trg_dg_kiem_tra_mua
BEFORE INSERT OR UPDATE ON danh_gia_sp
FOR EACH ROW
DECLARE
    v_ma_kh   don_hang.ma_kh%TYPE;
    v_dh_tt   don_hang.trang_thai%TYPE;
    v_ma_sp   bien_the_sp.ma_sp%TYPE;
BEGIN
    IF :NEW.ma_ctdh IS NOT NULL THEN
        SELECT dh.ma_kh, dh.trang_thai, bt.ma_sp
          INTO v_ma_kh, v_dh_tt, v_ma_sp
          FROM chi_tiet_dh ct
          JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
          JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
         WHERE ct.ma_ctdh = :NEW.ma_ctdh;

        IF v_ma_kh IS NULL OR v_ma_kh <> :NEW.ma_kh THEN
            RAISE_APPLICATION_ERROR(-20050, 'Chi tiết đơn hàng này không thuộc về khách hàng đang đánh giá.');
        END IF;

        IF v_ma_sp <> :NEW.ma_sp THEN
            RAISE_APPLICATION_ERROR(-20051, 'Mã sản phẩm đánh giá không khớp với sản phẩm trong chi tiết đơn hàng.');
        END IF;

        IF v_dh_tt <> 'HOAN_THANH' THEN
            RAISE_APPLICATION_ERROR(-20052, 'Chỉ được gửi đánh giá xác thực sau khi đơn hàng đã HOAN_THANH.');
        END IF;
    END IF;
END trg_dg_kiem_tra_mua;
/

-- ============================================================================
-- PHẦN 3: PACKAGE PL/SQL NGHIỆP VỤ BÁN HÀNG & NHẬP KHO (PKG_BAN_HANG)
-- ============================================================================

CREATE OR REPLACE PACKAGE pkg_ban_hang AS
    -- Nhập kho
    PROCEDURE sp_tao_phieu_nhap (
        p_so_phieu    IN  VARCHAR2,
        p_ma_ncc      IN  NUMBER,
        p_ma_nv       IN  NUMBER,
        p_ngay_nhap   IN  TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_trang_thai  IN  VARCHAR2  DEFAULT 'DA_NHAP',
        p_ghi_chu     IN  VARCHAR2  DEFAULT NULL,
        p_ma_pn_out   OUT NUMBER
    );

    PROCEDURE sp_them_ct_phieu_nhap (
        p_ma_pn        IN NUMBER,
        p_ma_bt        IN NUMBER,
        p_so_luong     IN NUMBER,
        p_don_gia_nhap IN NUMBER
    );

    -- Đặt hàng Online / Guest Checkout / POS Tại quầy
    PROCEDURE sp_tao_don_hang (
        p_ma_kh           IN  NUMBER    DEFAULT NULL,
        p_hinh_thuc_mua   IN  VARCHAR2  DEFAULT 'ONLINE',
        p_ma_nv           IN  NUMBER    DEFAULT NULL,
        p_ma_code_km      IN  VARCHAR2  DEFAULT NULL,
        p_phuong_thuc_tt  IN  VARCHAR2  DEFAULT 'COD',
        p_ten_nguoi_nhan  IN  VARCHAR2  DEFAULT NULL,
        p_sdt_nguoi_nhan  IN  VARCHAR2  DEFAULT NULL,
        p_email_nn        IN  VARCHAR2  DEFAULT NULL,
        p_dia_chi_giao    IN  VARCHAR2  DEFAULT NULL,
        p_ngay_dat        IN  TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_ghi_chu         IN  VARCHAR2  DEFAULT NULL,
        p_ma_dh_out       OUT NUMBER,
        p_ma_code_out     OUT VARCHAR2
    );

    PROCEDURE sp_them_sp_don_hang (
        p_ma_dh    IN NUMBER,
        p_ma_bt    IN NUMBER,
        p_so_luong IN NUMBER
    );

    PROCEDURE sp_cap_nhat_trang_thai_dh (
        p_ma_dh           IN NUMBER,
        p_trang_thai_moi  IN VARCHAR2,
        p_ma_nv           IN NUMBER   DEFAULT NULL,
        p_ly_do           IN VARCHAR2 DEFAULT NULL,
        p_don_vi_vc       IN VARCHAR2 DEFAULT NULL,
        p_ma_van_don      IN VARCHAR2 DEFAULT NULL
    );

    PROCEDURE sp_ghi_nhan_thanh_toan (
        p_ma_dh        IN NUMBER,
        p_phuong_thuc  IN VARCHAR2,
        p_so_tien      IN NUMBER,
        p_loai_gd      IN VARCHAR2  DEFAULT 'THU_TIEN',
        p_trang_thai   IN VARCHAR2  DEFAULT 'THANH_CONG',
        p_ma_gd        IN VARCHAR2  DEFAULT NULL,
        p_ma_phan_hoi  IN VARCHAR2  DEFAULT NULL,
        p_ngay_tt      IN TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_ghi_chu      IN VARCHAR2  DEFAULT NULL
    );
END pkg_ban_hang;
/

CREATE OR REPLACE PACKAGE BODY pkg_ban_hang AS

    PROCEDURE sp_tao_phieu_nhap (
        p_so_phieu    IN  VARCHAR2,
        p_ma_ncc      IN  NUMBER,
        p_ma_nv       IN  NUMBER,
        p_ngay_nhap   IN  TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_trang_thai  IN  VARCHAR2  DEFAULT 'DA_NHAP',
        p_ghi_chu     IN  VARCHAR2  DEFAULT NULL,
        p_ma_pn_out   OUT NUMBER
    ) IS
    BEGIN
        INSERT INTO phieu_nhap (
            so_phieu, ma_ncc, ma_nv, ngay_nhap, trang_thai, ghi_chu
        ) VALUES (
            UPPER(TRIM(p_so_phieu)), p_ma_ncc, p_ma_nv,
            NVL(p_ngay_nhap, SYSTIMESTAMP), p_trang_thai, p_ghi_chu
        )
        RETURNING ma_pn INTO p_ma_pn_out;
    END sp_tao_phieu_nhap;

    PROCEDURE sp_them_ct_phieu_nhap (
        p_ma_pn        IN NUMBER,
        p_ma_bt        IN NUMBER,
        p_so_luong     IN NUMBER,
        p_don_gia_nhap IN NUMBER
    ) IS
    BEGIN
        INSERT INTO chi_tiet_phieu_nhap (ma_pn, ma_bt, so_luong_nhap, don_gia_nhap)
        VALUES (p_ma_pn, p_ma_bt, p_so_luong, p_don_gia_nhap);
    END sp_them_ct_phieu_nhap;

    PROCEDURE sp_tao_don_hang (
        p_ma_kh           IN  NUMBER    DEFAULT NULL,
        p_hinh_thuc_mua   IN  VARCHAR2  DEFAULT 'ONLINE',
        p_ma_nv           IN  NUMBER    DEFAULT NULL,
        p_ma_code_km      IN  VARCHAR2  DEFAULT NULL,
        p_phuong_thuc_tt  IN  VARCHAR2  DEFAULT 'COD',
        p_ten_nguoi_nhan  IN  VARCHAR2  DEFAULT NULL,
        p_sdt_nguoi_nhan  IN  VARCHAR2  DEFAULT NULL,
        p_email_nn        IN  VARCHAR2  DEFAULT NULL,
        p_dia_chi_giao    IN  VARCHAR2  DEFAULT NULL,
        p_ngay_dat        IN  TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_ghi_chu         IN  VARCHAR2  DEFAULT NULL,
        p_ma_dh_out       OUT NUMBER,
        p_ma_code_out     OUT VARCHAR2
    ) IS
        v_ma_km        khuyen_mai.ma_km%TYPE := NULL;
        v_gh_moi_kh    khuyen_mai.gioi_han_moi_khach%TYPE;
        v_da_dung_kh   NUMBER;
        v_ten_nn       don_hang.ten_nguoi_nhan%TYPE    := p_ten_nguoi_nhan;
        v_sdt_nn       don_hang.sdt_nguoi_nhan%TYPE    := p_sdt_nguoi_nhan;
        v_email_nn     don_hang.email_nguoi_nhan%TYPE  := p_email_nn;
        v_dia_chi      don_hang.dia_chi_giao_hang%TYPE := p_dia_chi_giao;
        v_ngay_dat     TIMESTAMP := NVL(p_ngay_dat, SYSTIMESTAMP);
    BEGIN
        -- Tra mã khuyến mãi & kiểm tra giới hạn lượt dùng trên từng khách hàng
        IF p_ma_code_km IS NOT NULL AND TRIM(p_ma_code_km) IS NOT NULL THEN
            BEGIN
                SELECT ma_km, gioi_han_moi_khach
                  INTO v_ma_km, v_gh_moi_kh
                  FROM khuyen_mai
                 WHERE ma_code = UPPER(TRIM(p_ma_code_km));
            EXCEPTION
                WHEN NO_DATA_FOUND THEN
                    RAISE_APPLICATION_ERROR(-20008, 'Mã khuyến mãi "' || p_ma_code_km || '" không tồn tại.');
            END;

            IF p_ma_kh IS NOT NULL THEN
                SELECT COUNT(*) INTO v_da_dung_kh
                  FROM don_hang
                 WHERE ma_kh = p_ma_kh
                   AND ma_km = v_ma_km
                   AND trang_thai <> 'DA_HUY';

                IF v_da_dung_kh >= v_gh_moi_kh THEN
                    RAISE_APPLICATION_ERROR(
                        -20024,
                        'Bạn đã sử dụng hết số lượt cho phép (' || v_gh_moi_kh || ' lần) của mã khuyến mãi này.'
                    );
                END IF;
            END IF;
        END IF;

        -- Tự động lấy thông tin người nhận từ địa chỉ mặc định nếu có p_ma_kh
        IF p_ma_kh IS NOT NULL AND (v_ten_nn IS NULL OR v_sdt_nn IS NULL OR (p_hinh_thuc_mua = 'ONLINE' AND v_dia_chi IS NULL)) THEN
            BEGIN
                SELECT NVL(v_ten_nn, dc.ten_nguoi_nhan),
                       NVL(v_sdt_nn, dc.sdt_nguoi_nhan),
                       NVL(v_email_nn, kh.email),
                       CASE
                           WHEN p_hinh_thuc_mua = 'ONLINE' THEN
                               NVL(v_dia_chi, dc.duong_so_nha || ', ' || dc.xa_phuong || ', ' || dc.quan_huyen || ', ' || dc.tinh_thanh)
                           ELSE
                               v_dia_chi
                       END
                  INTO v_ten_nn, v_sdt_nn, v_email_nn, v_dia_chi
                  FROM khach_hang kh
                  LEFT JOIN dia_chi_kh dc ON kh.ma_kh = dc.ma_kh AND dc.mac_dinh = 1
                 WHERE kh.ma_kh = p_ma_kh;
            EXCEPTION
                WHEN NO_DATA_FOUND THEN NULL;
            END;
        END IF;

        IF v_ten_nn IS NULL AND p_hinh_thuc_mua = 'TAI_QUAY' THEN
            v_ten_nn := 'Khách lẻ tại quầy';
        END IF;

        p_ma_code_out := 'HD' || TO_CHAR(v_ngay_dat, 'YYMMDD')
                         || '-' || LPAD(seq_ma_don_hang.NEXTVAL, 4, '0');

        INSERT INTO don_hang (
            ma_code_dh, ma_kh, ma_nv, ma_km, hinh_thuc_mua, phuong_thuc_tt,
            ngay_dat, ten_nguoi_nhan, sdt_nguoi_nhan, email_nguoi_nhan,
            dia_chi_giao_hang, ghi_chu
        ) VALUES (
            p_ma_code_out, p_ma_kh, p_ma_nv, v_ma_km, p_hinh_thuc_mua, p_phuong_thuc_tt,
            v_ngay_dat, v_ten_nn, v_sdt_nn, v_email_nn, v_dia_chi, p_ghi_chu
        )
        RETURNING ma_dh INTO p_ma_dh_out;

        -- Nếu khách đã đăng nhập có giỏ hàng trên Server -> tự động dọn giỏ sau khi tạo đơn?
        -- (Để an toàn, chỉ xóa giỏ khi đặt từ giỏ hàng ở tầng Web hoặc gọi DELETE tường minh)
    END sp_tao_don_hang;

    PROCEDURE sp_them_sp_don_hang (
        p_ma_dh    IN NUMBER,
        p_ma_bt    IN NUMBER,
        p_so_luong IN NUMBER
    ) IS
    BEGIN
        INSERT INTO chi_tiet_dh (ma_dh, ma_bt, so_luong)
        VALUES (p_ma_dh, p_ma_bt, p_so_luong);
    END sp_them_sp_don_hang;

    PROCEDURE sp_cap_nhat_trang_thai_dh (
        p_ma_dh           IN NUMBER,
        p_trang_thai_moi  IN VARCHAR2,
        p_ma_nv           IN NUMBER   DEFAULT NULL,
        p_ly_do           IN VARCHAR2 DEFAULT NULL,
        p_don_vi_vc       IN VARCHAR2 DEFAULT NULL,
        p_ma_van_don      IN VARCHAR2 DEFAULT NULL
    ) IS
    BEGIN
        UPDATE don_hang
           SET trang_thai        = p_trang_thai_moi,
               ma_nv             = NVL(p_ma_nv, ma_nv),
               ly_do_huy         = NVL(p_ly_do, ly_do_huy),
               don_vi_van_chuyen = NVL(p_don_vi_vc, don_vi_van_chuyen),
               ma_van_don        = NVL(p_ma_van_don, ma_van_don)
         WHERE ma_dh = p_ma_dh;

        IF SQL%ROWCOUNT = 0 THEN
            RAISE_APPLICATION_ERROR(-20035, 'Không tìm thấy đơn hàng #' || p_ma_dh || '.');
        END IF;
    END sp_cap_nhat_trang_thai_dh;

    PROCEDURE sp_ghi_nhan_thanh_toan (
        p_ma_dh        IN NUMBER,
        p_phuong_thuc  IN VARCHAR2,
        p_so_tien      IN NUMBER,
        p_loai_gd      IN VARCHAR2  DEFAULT 'THU_TIEN',
        p_trang_thai   IN VARCHAR2  DEFAULT 'THANH_CONG',
        p_ma_gd        IN VARCHAR2  DEFAULT NULL,
        p_ma_phan_hoi  IN VARCHAR2  DEFAULT NULL,
        p_ngay_tt      IN TIMESTAMP DEFAULT SYSTIMESTAMP,
        p_ghi_chu      IN VARCHAR2  DEFAULT NULL
    ) IS
        v_tong_phai_thu NUMBER(14,0);
        v_da_thu        NUMBER(14,0);
    BEGIN
        IF p_loai_gd = 'THU_TIEN' AND p_trang_thai = 'THANH_CONG' THEN
            SELECT tong_thanh_toan INTO v_tong_phai_thu
              FROM don_hang
             WHERE ma_dh = p_ma_dh;

            SELECT NVL(SUM(so_tien), 0) INTO v_da_thu
              FROM thanh_toan
             WHERE ma_dh = p_ma_dh
               AND loai_giao_dich = 'THU_TIEN'
               AND trang_thai = 'THANH_CONG';

            IF v_da_thu + p_so_tien > v_tong_phai_thu THEN
                RAISE_APPLICATION_ERROR(
                    -20041,
                    'Số tiền thu vượt quá tổng phải thanh toán của đơn (' || v_tong_phai_thu || ' VND).'
                );
            END IF;
        END IF;

        INSERT INTO thanh_toan (
            ma_dh, phuong_thuc, loai_giao_dich, so_tien,
            ma_giao_dich, ma_phan_hoi, trang_thai, ngay_thanh_toan, ghi_chu
        ) VALUES (
            p_ma_dh, p_phuong_thuc, p_loai_gd, p_so_tien,
            p_ma_gd, p_ma_phan_hoi, p_trang_thai,
            CASE WHEN p_trang_thai = 'THANH_CONG' THEN NVL(p_ngay_tt, SYSTIMESTAMP) ELSE NULL END,
            p_ghi_chu
        );
    END sp_ghi_nhan_thanh_toan;

END pkg_ban_hang;
/

-- ============================================================================
-- PHẦN 4: 8 VIEWS PHỤC VỤ API WEB BÁN HÀNG & BÁO CÁO QUẢN TRỊ
-- ============================================================================

-- 4.1. [API TRANG CHỦ & BỘ LỌC WEB] Sản phẩm kèm ảnh bìa, slug, khung giá, tồn kho & sao đánh giá
--      (Dùng 2 CTE độc lập chống nhân bản chéo giữa số biến thể và số lượt review)
CREATE OR REPLACE VIEW v_san_pham_web AS
WITH bt_agg AS (
    SELECT ma_sp,
           MIN(gia_ban)              AS gia_ban_tu,
           MAX(gia_ban)              AS gia_ban_den,
           COUNT(ma_bt)              AS so_bien_the,
           COUNT(DISTINCT ma_mau)    AS so_mau_sac,
           NVL(SUM(so_luong_ton), 0) AS tong_ton_kho
      FROM bien_the_sp
     WHERE trang_thai = 1
     GROUP BY ma_sp
),
dg_agg AS (
    SELECT ma_sp,
           ROUND(AVG(so_sao), 1) AS diem_sao_tb,
           COUNT(ma_dg)          AS so_luot_danh_gia
      FROM danh_gia_sp
     WHERE trang_thai = 1
     GROUP BY ma_sp
)
SELECT sp.ma_sp,
       sp.ma_code_sp,
       sp.ten_sp,
       sp.slug,
       th.ma_th,
       th.ten_th,
       th.slug                       AS thuong_hieu_slug,
       dm.ma_dm,
       dm.ten_dm,
       dm.slug                       AS danh_muc_slug,
       sp.gioi_tinh,
       sp.gia_niem_yet,
       NVL(bt.gia_ban_tu, sp.gia_niem_yet)  AS gia_ban_thap_nhat,
       NVL(bt.gia_ban_den, sp.gia_niem_yet) AS gia_ban_cao_nhat,
       sp.anh_dai_dien,
       sp.noi_bat,
       sp.luot_xem,
       NVL(bt.so_mau_sac, 0)         AS so_mau_sac,
       NVL(bt.so_bien_the, 0)        AS so_bien_the,
       NVL(bt.tong_ton_kho, 0)       AS tong_ton_kho,
       NVL(dg.diem_sao_tb, 0)        AS diem_sao_tb,
       NVL(dg.so_luot_danh_gia, 0)   AS so_luot_danh_gia,
       sp.trang_thai
  FROM san_pham sp
  JOIN thuong_hieu th ON sp.ma_th = th.ma_th
  JOIN danh_muc dm    ON sp.ma_dm = dm.ma_dm
  LEFT JOIN bt_agg bt ON sp.ma_sp = bt.ma_sp
  LEFT JOIN dg_agg dg ON sp.ma_sp = dg.ma_sp;

-- 4.2. Danh sách sản phẩm quản trị Admin
CREATE OR REPLACE VIEW v_danh_sach_san_pham AS
SELECT ma_sp, ma_code_sp, ten_sp, slug, ten_th, ten_dm, gioi_tinh,
       gia_niem_yet, gia_ban_thap_nhat, gia_ban_cao_nhat,
       so_bien_the, tong_ton_kho, diem_sao_tb, so_luot_danh_gia, trang_thai
  FROM v_san_pham_web;

-- 4.3. Chi tiết tồn kho từng SKU kèm ảnh màu & cảnh báo nhập hàng
CREATE OR REPLACE VIEW v_ton_kho_chi_tiet AS
SELECT bt.ma_bt,
       bt.ma_sku,
       sp.ma_sp,
       sp.ten_sp,
       th.ten_th,
       dm.ten_dm,
       ms.ten_mau,
       ms.ma_hex,
       kc.size_eu,
       kc.size_us,
       NVL(bt.anh_url, sp.anh_dai_dien) AS anh_hien_thi,
       bt.gia_nhap,
       bt.gia_ban,
       (bt.gia_ban - bt.gia_nhap)       AS lai_du_kien_don_vi,
       bt.so_luong_ton,
       bt.ton_toi_thieu,
       CASE
           WHEN bt.so_luong_ton = 0 THEN 'HET_HANG'
           WHEN bt.so_luong_ton <= bt.ton_toi_thieu THEN 'SAP_HET'
           ELSE 'CON_HANG'
       END AS tinh_trang_kho
  FROM bien_the_sp bt
  JOIN san_pham sp    ON bt.ma_sp   = sp.ma_sp
  JOIN thuong_hieu th ON sp.ma_th   = th.ma_th
  JOIN danh_muc dm    ON sp.ma_dm   = dm.ma_dm
  JOIN mau_sac ms     ON bt.ma_mau  = ms.ma_mau
  JOIN kich_co kc     ON bt.ma_size = kc.ma_size;

-- 4.4. [API GIỎ HÀNG WEB] Chi tiết giỏ hàng kèm ảnh theo màu, giá bán hiện tại & kiểm tra đủ tồn
CREATE OR REPLACE VIEW v_gio_hang_chi_tiet AS
SELECT gh.ma_gh,
       gh.ma_kh,
       gh.session_id,
       ct.ma_ctgh,
       bt.ma_bt,
       bt.ma_sku,
       sp.ma_sp,
       sp.ten_sp,
       sp.slug,
       ms.ten_mau,
       ms.ma_hex,
       kc.size_eu,
       NVL(bt.anh_url, sp.anh_dai_dien) AS anh_url,
       bt.gia_ban                       AS don_gia_hien_tai,
       ct.so_luong,
       (ct.so_luong * bt.gia_ban)       AS tam_tinh,
       bt.so_luong_ton,
       CASE
           WHEN bt.trang_thai = 1 AND sp.trang_thai = 'DANG_BAN' AND bt.so_luong_ton >= ct.so_luong
           THEN 1 ELSE 0
       END                              AS co_the_mua
  FROM gio_hang gh
  JOIN chi_tiet_gio_hang ct ON gh.ma_gh   = ct.ma_gh
  JOIN bien_the_sp bt       ON ct.ma_bt   = bt.ma_bt
  JOIN san_pham sp          ON bt.ma_sp   = sp.ma_sp
  JOIN mau_sac ms           ON bt.ma_mau  = ms.ma_mau
  JOIN kich_co kc           ON bt.ma_size = kc.ma_size;

-- 4.5. Tổng hợp đơn hàng kèm tình trạng thu/hoàn tiền (CTE chống fan-out)
CREATE OR REPLACE VIEW v_don_hang_tong_hop AS
WITH tt_agg AS (
    SELECT ma_dh,
           NVL(SUM(CASE WHEN loai_giao_dich = 'THU_TIEN'  AND trang_thai = 'THANH_CONG' THEN so_tien ELSE 0 END), 0) AS da_thu,
           NVL(SUM(CASE WHEN loai_giao_dich = 'HOAN_TIEN' AND trang_thai = 'THANH_CONG' THEN so_tien ELSE 0 END), 0) AS da_hoan
      FROM thanh_toan
     GROUP BY ma_dh
)
SELECT dh.ma_dh,
       dh.ma_code_dh,
       dh.ngay_dat,
       dh.hinh_thuc_mua,
       NVL(kh.ho_ten, dh.ten_nguoi_nhan || ' (Khách lẻ)') AS ten_khach_hang,
       dh.sdt_nguoi_nhan,
       nv.ho_ten                                          AS nhan_vien_xu_ly,
       km.ma_code                                         AS ma_khuyen_mai,
       dh.phuong_thuc_tt,
       dh.trang_thai_tt,
       dh.tien_hang,
       dh.tien_giam,
       dh.phi_van_chuyen,
       dh.tong_thanh_toan,
       NVL(t.da_thu, 0)                                   AS so_tien_da_thu,
       NVL(t.da_hoan, 0)                                  AS so_tien_da_hoan,
       GREATEST(0, dh.tong_thanh_toan - NVL(t.da_thu, 0)) AS con_phai_thu,
       dh.trang_thai
  FROM don_hang dh
  LEFT JOIN khach_hang kh ON dh.ma_kh = kh.ma_kh
  LEFT JOIN nhan_vien nv  ON dh.ma_nv = nv.ma_nv
  LEFT JOIN khuyen_mai km ON dh.ma_km = km.ma_km
  LEFT JOIN tt_agg t      ON dh.ma_dh = t.ma_dh;

-- 4.6. Báo cáo doanh thu & lợi nhuận gộp theo tháng (chỉ tính đơn HOAN_THANH)
CREATE OR REPLACE VIEW v_doanh_thu_loi_nhuan_thang AS
WITH ct_dh_agg AS (
    SELECT ma_dh,
           SUM(so_luong)           AS tong_doi_ban,
           SUM(so_luong * gia_von) AS tong_gia_von
      FROM chi_tiet_dh
     GROUP BY ma_dh
)
SELECT TO_CHAR(dh.ngay_dat, 'YYYY-MM')                    AS thang,
       COUNT(dh.ma_dh)                                    AS so_don_hoan_thanh,
       SUM(ct.tong_doi_ban)                               AS tong_so_doi_ban,
       SUM(dh.tien_hang)                                  AS doanh_thu_gop,
       SUM(dh.tien_giam)                                  AS tong_tien_giam,
       SUM(dh.tien_hang - dh.tien_giam)                   AS doanh_thu_thuan,
       SUM(ct.tong_gia_von)                               AS tong_gia_von,
       SUM(dh.tien_hang - dh.tien_giam - ct.tong_gia_von) AS loi_nhuan_gop,
       ROUND(
           SUM(dh.tien_hang - dh.tien_giam - ct.tong_gia_von) * 100
           / NULLIF(SUM(dh.tien_hang - dh.tien_giam), 0),
           2
       )                                                  AS bien_loi_nhuan_pct
  FROM don_hang dh
  JOIN ct_dh_agg ct ON dh.ma_dh = ct.ma_dh
 WHERE dh.trang_thai = 'HOAN_THANH'
 GROUP BY TO_CHAR(dh.ngay_dat, 'YYYY-MM');

-- 4.7. Xếp hạng Top sản phẩm bán chạy
CREATE OR REPLACE VIEW v_top_san_pham_ban_chay AS
SELECT RANK() OVER (ORDER BY SUM(ct.so_luong) DESC, SUM(ct.thanh_tien) DESC) AS xep_hang,
       sp.ma_sp,
       sp.ma_code_sp,
       sp.ten_sp,
       sp.slug,
       sp.anh_dai_dien,
       th.ten_th,
       dm.ten_dm,
       SUM(ct.so_luong)      AS tong_so_luong_ban,
       SUM(ct.thanh_tien)    AS tong_doanh_so,
       SUM(ct.loi_nhuan_gop) AS tong_loi_nhuan_gop
  FROM chi_tiet_dh ct
  JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
  JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
  JOIN san_pham sp    ON bt.ma_sp = sp.ma_sp
  JOIN thuong_hieu th ON sp.ma_th = th.ma_th
  JOIN danh_muc dm    ON sp.ma_dm = dm.ma_dm
 WHERE dh.trang_thai = 'HOAN_THANH'
 GROUP BY sp.ma_sp, sp.ma_code_sp, sp.ten_sp, sp.slug, sp.anh_dai_dien, th.ten_th, dm.ten_dm;

-- 4.8. Thống kê khách hàng, tài khoản Web và tổng chi tiêu
CREATE OR REPLACE VIEW v_thong_ke_khach_hang AS
SELECT kh.ma_kh,
       kh.ho_ten,
       kh.sdt,
       kh.email,
       tk.ma_tk,
       CASE WHEN tk.ma_tk IS NOT NULL THEN 1 ELSE 0 END AS da_co_tk_web,
       kh.hang_thanh_vien,
       kh.diem_tich_luy,
       COUNT(dh.ma_dh)                                  AS so_don_hoan_thanh,
       NVL(SUM(dh.tong_thanh_toan), 0)                  AS tong_chi_tieu,
       MAX(dh.ngay_dat)                                 AS lan_mua_gan_nhat
  FROM khach_hang kh
  LEFT JOIN tai_khoan tk ON kh.ma_tk = tk.ma_tk
  LEFT JOIN don_hang dh  ON kh.ma_kh = dh.ma_kh AND dh.trang_thai = 'HOAN_THANH'
 GROUP BY kh.ma_kh, kh.ho_ten, kh.sdt, kh.email, tk.ma_tk,
          kh.hang_thanh_vien, kh.diem_tich_luy;

-- Kiểm tra tất cả Triggers, Packages, Functions, Views đều VALID (0 lỗi biên dịch)
SELECT object_name, object_type, status
  FROM user_objects
 WHERE status <> 'VALID'
 ORDER BY object_type, object_name;

SELECT name, type, line, position, text
  FROM user_errors
 ORDER BY name, sequence;
