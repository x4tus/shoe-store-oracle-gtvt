# TÀI LIỆU ÔN THI BẢO VỆ MÔN HỆ QUẢN TRỊ CSDL ORACLE
## Đề số 3: Hệ Thống Quản Lý Bán Hàng Giày Thể Thao Đa Kênh (Web E-Commerce + POS + Kho)

---

## 1. Tổng quan Kiến trúc 24 Bảng Chuẩn 3NF (7 Phân hệ)

Hệ thống được thiết kế chuẩn **3NF** kết hợp kỹ thuật **Historical Snapshot** cho chứng từ thương mại điện tử, giải quyết trọn vẹn cả hai mục tiêu: **vận hành Web bán hàng thực tế** và **đáp ứng các tiêu chuẩn khắt khe nhất của Oracle Database**.

```mermaid
erDiagram
    VAI_TRO ||--o{ TAI_KHOAN : "phan_quyen"
    TAI_KHOAN |o--o| KHACH_HANG : "lien_ket_kh"
    TAI_KHOAN |o--o| NHAN_VIEN : "lien_ket_nv"

    THUONG_HIEU ||--o{ SAN_PHAM : "so_huu"
    DANH_MUC ||--o{ DANH_MUC : "cha_con"
    DANH_MUC ||--o{ SAN_PHAM : "phan_loai"
    SAN_PHAM ||--o{ BIEN_THE_SP : "bien_the_sku"
    MAU_SAC ||--o{ BIEN_THE_SP : "mau"
    KICH_CO ||--o{ BIEN_THE_SP : "size"
    SAN_PHAM ||--o{ HINH_ANH_SP : "thu_vien_anh"
    MAU_SAC |o--o{ HINH_ANH_SP : "anh_theo_mau"

    KHACH_HANG ||--o{ DIA_CHI_KH : "so_dia_chi"
    KHACH_HANG |o--o| GIO_HANG : "gio_hang"
    GIO_HANG ||--o{ CHI_TIET_GIO_HANG : "chua_sp"
    BIEN_THE_SP ||--o{ CHI_TIET_GIO_HANG : "chon_mua"

    KHACH_HANG |o--o{ DON_HANG : "dat_mua"
    NHAN_VIEN |o--o{ DON_HANG : "phu_trach"
    KHUYEN_MAI |o--o{ DON_HANG : "giam_gia"
    DON_HANG ||--|{ CHI_TIET_DH : "chi_tiet"
    BIEN_THE_SP ||--o{ CHI_TIET_DH : "xuat_ban"
    DON_HANG ||--o{ LICH_SU_DON_HANG : "timeline"
    DON_HANG ||--o{ THANH_TOAN : "giao_dich"

    SAN_PHAM ||--o{ DANH_GIA_SP : "nhan_review"
    KHACH_HANG ||--o{ DANH_GIA_SP : "viet_review"
    CHI_TIET_DH |o--o| DANH_GIA_SP : "xac_nhan_da_mua"

    NHA_CUNG_CAP ||--o{ PHIEU_NHAP : "cung_cap"
    NHAN_VIEN ||--o{ PHIEU_NHAP : "nhap_kho"
    PHIEU_NHAP ||--|{ CHI_TIET_PHIEU_NHAP : "chi_tiet_nhap"
    BIEN_THE_SP ||--o{ CHI_TIET_PHIEU_NHAP : "cong_ton"
    BIEN_THE_SP ||--o{ LICH_SU_KHO : "kiem_toan_kho"
```

---

## 2. Các điểm nhấn kỹ thuật Oracle Database để thuyết trình trước hội đồng

1. **Quản trị lưu trữ & Bảo mật nhiều lớp**:
   - Tạo Tablespace riêng `TS_SHOE_DATA` (`EXTENT MANAGEMENT LOCAL`, `SEGMENT SPACE MANAGEMENT AUTO`, `AUTOEXTEND`) bằng PL/SQL tự động dò thư mục datafile của PDB.
   - Áp dụng **Least Privilege** cho schema `SHOE_USER` + phân quyền **RBAC** 3 vai trò (`ROLE_NV_BAN_HANG`, `ROLE_THU_KHO`, `ROLE_QUAN_LY`) và **View-based Column Security** (`V_BIEN_THE_BAN_HANG` ẩn giá vốn nhập đối với nhân viên bán hàng).
2. **Chiến lược Index đặc thù Oracle (28 Indexes)**:
   - B-Tree Index cho toàn bộ các cột `FOREIGN KEY` chưa nằm ở leading column của `UNIQUE/PK` -> tối ưu `JOIN` và ngăn chặn **TM Full Table Lock** trên bảng con.
   - **2 Function-based Unique Indexes** tận dụng đặc tính B-Tree Oracle không đánh chỉ mục các bộ giá trị toàn `NULL`:
     - `uq_dc_kh_mac_dinh`: Mỗi khách hàng có nhiều địa chỉ nhưng tối đa **1 địa chỉ mặc định**.
     - `uq_anh_chinh_sp_mau`: Mỗi phối màu của 1 sản phẩm có nhiều ảnh nhưng tối đa **1 ảnh chính**.
3. **4 Compound Triggers xử lý triệt để lỗi `ORA-04091: table is mutating`**:
   - `trg_anh_dong_bo_compound`: Tự động đồng bộ ảnh chính theo màu sang `BIEN_THE_SP.anh_url` và `SAN_PHAM.anh_dai_dien`.
   - `trg_ctpn_compound`: Cộng tồn kho, cập nhật giá nhập, ghi `LICH_SU_KHO` và tổng hợp lại `PHIEU_NHAP.tong_tien_nhap` ở `AFTER STATEMENT`.
   - `trg_ctdh_compound`: Tự snapshot thông tin sản phẩm/giá vốn/ảnh tại thời điểm bán, khóa dòng `SELECT ... FOR UPDATE` chống bán âm kho, ghi `LICH_SU_KHO` và tính lại tiền hàng/voucher/phí ship của `DON_HANG`.
   - `trg_tt_compound`: Tổng hợp giao dịch thu/hoàn tiền để tự động cập nhật `DON_HANG.trang_thai_tt`.
4. **Truy vấn SQL chuyên sâu của Oracle** ([05_truy_van_bao_ve.sql](file:///d:/Study/Oracle/shoe_store_oracle/05_truy_van_bao_ve.sql)):
   - Truy vấn phân cấp `START WITH ... CONNECT BY PRIOR` + `SYS_CONNECT_BY_PATH` trên cây Danh mục và sơ đồ Nhân sự.
   - Window Functions `RANK() OVER (PARTITION BY ...)` và `SUM(...) OVER ()`.
   - Báo cáo đa chiều `GROUP BY ROLLUP` + `GROUPING()`.
   - CTE (`WITH`) chống lỗi nhân bản số liệu (fan-out) khi JOIN nhiều nhánh 1-N (`BIEN_THE_SP` x `DANH_GIA_SP`, `DON_HANG` x `CHI_TIET_DH` x `THANH_TOAN`).

---

## 3. Bộ 12 câu hỏi vấn đáp hội đồng hay hỏi nhất & Gợi ý trả lời

1. **Tại sao tách riêng bảng `TAI_KHOAN` khỏi `KHACH_HANG` và `NHAN_VIEN`, lại cho phép `KHACH_HANG.ma_tk` nhận `NULL`?**
   - Giúp gom chung 1 luồng xác thực đăng nhập (Email/BCrypt/Vai trò) cho toàn bộ hệ thống Web, đồng thời hỗ trợ thực tế bán lẻ: khách mua trực tiếp tại quầy POS đọc SĐT để tích điểm tạo hồ sơ `KHACH_HANG` mà chưa cần tạo tài khoản Web (`ma_tk IS NULL`); sau này khách đăng ký Web bằng SĐT đó thì liên kết `ma_tk` vào mà không mất điểm tích lũy cũ.

2. **Tại sao `DON_HANG.ma_kh` cũng cho phép `NULL`?**
   - Để hỗ trợ **Guest Checkout** (khách vãng lai đặt hàng nhanh trên Web không muốn đăng ký tài khoản) và **khách mua lẻ tại quầy** không để lại thông tin thành viên. Khi `ma_kh IS NULL`, ràng buộc `ck_dh_onl_ship` vẫn bắt buộc đơn `ONLINE` phải có đủ `ten_nguoi_nhan`, `sdt_nguoi_nhan` và `dia_chi_giao_hang`.

3. **Tại sao tách `MAU_SAC` và `KICH_CO` khỏi `BIEN_THE_SP`?**
   - Chuẩn hóa **3NF**, tránh nhập tay sai lệch (`'Đen'`/`'Den'`), lưu mã màu HEX hiển thị bộ chọn màu trên Web và bảng quy đổi size giày `EU / US / CM`. Cột `size_eu` có `CHECK (MOD(size_eu * 10, 5) = 0)` chỉ cho phép cỡ giày nguyên hoặc `.5` (40, 40.5, 41...).

4. **Tại sao bỏ `MA_NCC` khỏi `SAN_PHAM` mà quản lý qua `PHIEU_NHAP`?**
   - Một mẫu giày thực tế có thể nhập từ nhiều nhà cung cấp qua nhiều lô hàng với giá nhập khác nhau. Tách sang `PHIEU_NHAP` và `CHI_TIET_PHIEU_NHAP` giúp quản lý chứng từ nhập kho, tự động cộng tồn kho từ `0` và ghi nhận giá vốn (`gia_nhap`) để tính lợi nhuận gộp.

5. **Tại sao `DON_HANG` và `CHI_TIET_DH` lưu lại các cột snapshot (`dia_chi_giao_hang`, `ten_sp_snapshot`, `don_gia`, `gia_von`, `anh_snapshot`)?**
   - Đây là kỹ thuật **Historical Snapshot** cho dữ liệu chứng từ: khi khách đổi địa chỉ trong `DIA_CHI_KH` hoặc Admin đổi giá/tên/ảnh sản phẩm trong tương lai, hóa đơn lịch sử và báo cáo lợi nhuận các tháng trước vẫn giữ nguyên giá trị chính xác tại thời điểm giao dịch.

6. **Làm sao đảm bảo mỗi khách chỉ có tối đa 1 địa chỉ mặc định và mỗi màu giày chỉ có tối đa 1 ảnh chính ngay ở tầng Oracle?**
   - Em sử dụng **Function-based Unique Index**:
     `CREATE UNIQUE INDEX uq_dc_kh_mac_dinh ON dia_chi_kh (CASE WHEN mac_dinh = 1 THEN ma_kh END);`
     Trong Oracle, B-Tree Index bỏ qua các dòng có khóa chỉ mục hoàn toàn `NULL`. Khi `mac_dinh = 0` biểu thức trả về `NULL` nên tạo bao nhiêu địa chỉ phụ cũng được; khi `mac_dinh = 1` biểu thức trả về `ma_kh` nên bị ép duy nhất. Cơ chế tương tự áp dụng cho `uq_anh_chinh_sp_mau`.

7. **Tại sao Oracle cần tạo Index thủ công cho các cột Foreign Key?**
   - Oracle chỉ tự đánh Index cho `PRIMARY KEY` và `UNIQUE`, không tự tạo cho `FOREIGN KEY`. Thiếu FK Index sẽ gây Full Table Scan khi `JOIN` và gây **TM Table Lock** lên toàn bộ bảng con khi cập nhật/xóa ở bảng cha.

8. **Lỗi `ORA-04091: table is mutating` xảy ra khi nào và em xử lý thế nào?**
   - Xảy ra khi một Row-level Trigger (`FOR EACH ROW`) cố đọc hoặc tổng hợp lại chính bảng đang bị câu lệnh DML đó thay đổi (ví dụ `SELECT SUM(thanh_tien) FROM chi_tiet_dh` ngay trong row trigger của `chi_tiet_dh`). Em xử lý bằng **Compound Trigger**: thu thập danh sách ID cha bị ảnh hưởng vào mảng trong `AFTER EACH ROW`, rồi mới tính `SUM` và cập nhật bảng cha ở `AFTER STATEMENT`.

9. **Làm sao chống bán âm kho (Overselling) khi 2 khách trên Web cùng đặt đôi giày cuối cùng một lúc?**
   - Trong `trg_ctdh_compound`, em khóa bi quan dòng biến thể bằng `SELECT so_luong_ton ... FROM bien_the_sp WHERE ma_bt = ... FOR UPDATE` trước khi kiểm tra và trừ tồn. Giao dịch đến sau phải đợi giao dịch trước commit/rollback xong mới đọc số tồn thực tế. Khi hoàn kho nhiều sản phẩm lúc hủy đơn, em sắp xếp `ORDER BY ma_bt` tăng dần để triệt tiêu nguy cơ **Deadlock**.

10. **Tại sao các cột `thanh_tien`, `loi_nhuan_gop`, `tong_thanh_toan` được thiết kế là cột thực kết hợp `BEFORE` Trigger + `CHECK` constraint thay vì `VIRTUAL` column?**
    - Khi tích hợp với Web ORM (như Hibernate/JPA), ORM mặc định sinh câu `INSERT` cho mọi thuộc tính trong Entity; gặp `VIRTUAL` column sẽ dễ sinh lỗi `ORA-54013: INSERT operation disallowed on virtual columns`. Dùng cột thực được `BEFORE` Trigger tự động tính đè kết hợp `CHECK (tong_thanh_toan = tien_hang - tien_giam + phi_van_chuyen)` vừa đảm bảo bất biến toán học 100% ở mức DB, vừa tương thích mượt với mọi framework Web.

11. **Tại sao View `V_SAN_PHAM_WEB` và `V_DOANH_THU_LOI_NHUAN_THANG` phải tách nhiều CTE (`WITH`) trước khi `JOIN`?**
    - Để chống lỗi **nhân bản dữ liệu chéo (fan-out)**. Ví dụ 1 sản phẩm có 2 biến thể (tổng tồn 20) và 3 đánh giá: nếu `JOIN` trực tiếp cả 2 bảng rồi `SUM(so_luong_ton)` sẽ ra `60` (gấp 3 lần thực tế). Gom nhóm từng nhánh 1-N trong CTE về quan hệ 1-1 theo `ma_sp` hoặc `ma_dh` trước khi `JOIN` giúp số liệu tồn kho, tiền giảm giá và lợi nhuận luôn chính xác tuyệt đối.

12. **Tại sao cuối file nạp dữ liệu mẫu cần chạy `START WITH LIMIT VALUE` và `DBMS_STATS.GATHER_SCHEMA_STATS`?**
    - `START WITH LIMIT VALUE` đồng bộ bộ đếm Sequence ẩn của cột `IDENTITY` lên `MAX(id) + 1` sau khi chèn dữ liệu mẫu có ID tường minh, ngăn lỗi trùng khóa chính `ORA-00001` khi ứng dụng Web thêm bản ghi mới. `GATHER_SCHEMA_STATS` cập nhật thống kê cho bộ tối ưu hóa truy vấn (CBO) và hiển thị đúng cột `NUM_ROWS` trong `USER_TABLES`.
