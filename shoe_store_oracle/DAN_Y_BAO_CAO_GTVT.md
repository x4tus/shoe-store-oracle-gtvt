# DÀN Ý BÁO CÁO BÀI TẬP LỚN HỌC PHẦN CÔNG NGHỆ ORACLE (>15 TRANG WORD)
**Trường Đại học Giao thông Vận tải — Khoa Công nghệ Thông tin**
**Đề số 3: Xây dựng cơ sở dữ liệu hệ thống quản lý bán hàng giày thể thao**

> **Quy chuẩn trình bày bắt buộc theo đề thi (Mục I):**
> - Font chữ: **Times New Roman**, cỡ chữ **13**, giãn dòng `1.3` – `1.5 lines`, căn đều 2 bên (`Justify`).
> - Có bìa chính, bìa phụ, bảng phân công nhiệm vụ các thành viên (tối đa 5 SV/nhóm), **Mục lục tự động**, danh mục hình ảnh/bảng biểu, đánh số trang.
> - Độ dài phần nội dung: **Tối thiểu 15 trang Word** *(theo khung dàn ý dưới đây sẽ đạt tự nhiên khoảng **22–28 trang** cực kỳ chất lượng)*.
> - Nộp: In **01 quyển bản cứng** mang đi bảo vệ + **máy tính chạy sẵn Oracle & Web** + nộp file mềm lên Google Drive share cho Giảng viên trong vòng **tối đa 3 ngày sau ngày thi** (quá hạn trừ 50% điểm!).

---

## BỐ CỤC 5 CHƯƠNG BÁO CÁO (KHỚP 100% THANG ĐIỂM 10 + ĐIỂM CỘNG CỦA ĐỀ THI)

### CHƯƠNG 1: GIỚI THIỆU ĐỀ TÀI VÀ PHÂN TÍCH NGHIỆP VỤ (0.5 điểm — ~3–4 trang)
1. **1.1. Đặt vấn đề & Mục tiêu đề tài**
   - Bài toán quản lý cửa hàng bán giày thể thao đa kênh (Bán Online trên Website & Bán POS trực tiếp tại quầy).
   - Yêu cầu đặc thù ngành giày: quản lý tồn kho theo biến thể SKU (`Mẫu giày + Màu sắc + Kích cỡ EU/US`), thư viện ảnh theo từng phối màu, nhập hàng theo lô từ nhiều nhà cung cấp, khuyến mãi voucher, theo dõi tiến trình đơn hàng và kiểm toán kho.
2. **1.2. Mô tả chi tiết 24 thực thể (chia theo 7 phân hệ)**
   - Lấy nội dung mô tả bảng & cột từ [02_schema_tables_indexes.sql](file:///d:/Study/Oracle/shoe_store_oracle/02_schema_tables_indexes.sql).
3. **1.3. Mô tả mối quan hệ giữa các thực thể**
   - Liệt kê các quan hệ `1-1` (`TAI_KHOAN` – `KHACH_HANG`/`NHAN_VIEN`), `1-N` (`THUONG_HIEU` – `SAN_PHAM`, `SAN_PHAM` – `BIEN_THE_SP`, `DON_HANG` – `CHI_TIET_DH`...), và tự tham chiếu đệ quy (`DANH_MUC.ma_dm_cha`, `NHAN_VIEN.ma_quan_ly`).

---

### CHƯƠNG 2: THIẾT KẾ VÀ XÂY DỰNG CƠ SỞ DỮ LIỆU TRÊN ORACLE (2.5 điểm — ~6–8 trang)
1. **2.1. Khởi tạo Tablespace riêng (`TS_SHOE_DATA`) và User mới (`SHOE_USER`)**
   - Dán code và ảnh chụp kết quả chạy [01_setup_tablespace_user.sql](file:///d:/Study/Oracle/shoe_store_oracle/01_setup_tablespace_user.sql) chứng minh toàn bộ 24 bảng nằm trên tablespace mới `TS_SHOE_DATA` (nhấn mạnh đúng dòng chữ đỏ của đề thi!).
2. **2.2. Thiết kế bảng, khóa chính, khóa ngoại, ràng buộc toàn vẹn & Indexes**
   - Trình bày cấu trúc bảng, giải thích các ràng buộc `CHECK` (regex SĐT/Email/HEX, cỡ giày bước `0.5`, bất biến kế toán kho `ton_sau = ton_truoc + so_luong_thay_doi`) và **Function-based Unique Index** (`uq_dc_kh_mac_dinh`, `uq_anh_chinh_sp_mau`).
3. **2.3. Lược đồ quan hệ (ERD) xuất từ Oracle SQL Developer**
   - *Cách xuất ảnh ERD thật đẹp từ SQL Developer dán vào Word:*
     Vào `File` -> `Data Modeler` -> `Import` -> `Data Dictionary` -> Chọn connection `SHOE_USER` -> Tick chọn đủ 24 bảng -> `Finish` -> `File -> Data Modeler -> Print Diagram -> To Image File`.
4. **2.4. Cài đặt Triggers, Package PL/SQL (`PKG_BAN_HANG`) & Nạp dữ liệu mẫu**
   - Giải thích cơ chế **Compound Trigger** chống lỗi `ORA-04091`, khóa dòng `FOR UPDATE` chống bán âm kho, và chụp ảnh kết quả bảng `USER_TABLES` từ [04_seed_data_and_demo.sql](file:///d:/Study/Oracle/shoe_store_oracle/04_seed_data_and_demo.sql) chứng minh **24/24 bảng đều có từ 5 đến 32 bản ghi**.

---

### CHƯƠNG 3: XÂY DỰNG CÁC CÂU LỆNH TRUY VẤN SQL (1.0 điểm — ~3–4 trang)
- Trình bày câu lệnh + giải thích ý nghĩa + chụp ảnh bảng kết quả chạy trên SQL Developer từ [05_truy_van_bao_ve.sql](file:///d:/Study/Oracle/shoe_store_oracle/05_truy_van_bao_ve.sql):
  1. Nhóm truy vấn cơ bản & kết nối nhiều bảng (`JOIN`, `WHERE`, `ORDER BY`): Câu 1, 2, 3.
  2. Nhóm truy vấn lồng nhau (`Subquery`): Câu 4, 5, 6.
  3. Nhóm truy vấn gom nhóm & lọc nhóm (`LEFT JOIN`, `GROUP BY`, `HAVING`): Câu 7, 8.
  4. Nhóm hàm thống kê tổng hợp (`MIN`, `MAX`, `AVG`, `SUM`, `COUNT`): Câu 9, 10.
  5. Nhóm truy vấn Oracle nâng cao ghi điểm thêm (`CONNECT BY PRIOR`, `RANK() OVER`, `GROUP BY ROLLUP`, đối soát `LICH_SU_KHO`): Câu 11 -> 15.

---

### CHƯƠNG 4: QUẢN TRỊ CƠ SỞ DỮ LIỆU ORACLE (5.0 ĐIỂM TRỌNG TÂM — ~6–8 trang)
> **Lưu ý:** Đây là chương chiếm **50% tổng số điểm bài thi**. Cần chụp ảnh màn hình thực thi rõ ràng cả 4 mục con dưới đây!

1. **4.1. Quản trị Instance Oracle** *(theo [07_dba_quan_ly_instance.sql](file:///d:/Study/Oracle/shoe_store_oracle/07_dba_quan_ly_instance.sql))*
   - Chụp ảnh thực hiện `SHUTDOWN IMMEDIATE` và khởi động từng bước `STARTUP NOMOUNT` -> `ALTER DATABASE MOUNT` -> `ALTER DATABASE OPEN`.
   - Chụp ảnh chuyển `FREEPDB1` sang `OPEN READ ONLY` (thử `UPDATE` bị chặn `ORA-16000`) rồi mở lại `OPEN READ WRITE`.
   - Chụp ảnh bật `ENABLE RESTRICTED SESSION` (thử đăng nhập user thường bị chặn `ORA-01035`) rồi `DISABLE RESTRICTED SESSION`.
2. **4.2. Quản lý Tablespace, Datafile & Khôi phục Datafile bị mất** *(theo [08_dba_tablespace_datafile_rman.sql](file:///d:/Study/Oracle/shoe_store_oracle/08_dba_tablespace_datafile_rman.sql))*
   - Chụp ảnh truy vấn thống kê dung lượng `DBA_TABLESPACES`, `DBA_DATA_FILES`, `DBA_FREE_SPACE`.
   - Chụp ảnh tạo `TS_SHOE_LAB`, thêm datafile thứ 2, `RESIZE`, bật/tắt `AUTOEXTEND OFF` / `AUTOEXTEND ON`.
   - Chụp ảnh di chuyển vị trí datafile online bằng `ALTER DATABASE MOVE DATAFILE`.
   - Chụp ảnh quy trình **Backup & Khôi phục datafile bị mất bằng RMAN** (`ARCHIVE LOG LIST` -> `BACKUP TABLESPACE` -> xóa mất file gây lỗi `ORA-01157` -> `RESTORE` & `RECOVER TABLESPACE` -> dữ liệu phục hồi nguyên vẹn) và lệnh `DROP TABLESPACE`.
3. **4.3. Quản trị Người dùng, Profile, Phân quyền & Chức danh (Role)** *(theo [09_dba_user_profile_datapump.sql](file:///d:/Study/Oracle/shoe_store_oracle/09_dba_user_profile_datapump.sql))*
   - Chụp ảnh tạo `PROFILE prf_nhan_vien_shoe`, tạo 3 chức danh (`ROLE_NV_BAN_HANG`, `ROLE_THU_KHO`, `ROLE_QUAN_LY`), tạo 3 user nhân viên, khóa/mở khóa tài khoản, `GRANT`/`REVOKE` và bảng tra cứu `DBA_ROLE_PRIVS`, `DBA_TAB_PRIVS`.
4. **4.4. Minh họa Export và Import 1 Schema bằng Data Pump** *(theo Phần 2 của [09_dba_user_profile_datapump.sql](file:///d:/Study/Oracle/shoe_store_oracle/09_dba_user_profile_datapump.sql))*
   - Chụp ảnh tạo `DIRECTORY DPUMP_SHOE_DIR`, chạy lệnh `expdp` xuất `shoe_user_backup.dmp` và chạy `impdp` với `REMAP_SCHEMA=SHOE_USER:SHOE_USER_BACKUP` thành công đủ 24 bảng.

---

### CHƯƠNG 5: XÂY DỰNG ỨNG DỤNG WEB BÁN HÀNG KẾT NỐI ORACLE (1.0 điểm + Cộng 2–3 điểm ưu tiên — ~3–4 trang)
1. **5.1. Kiến trúc ứng dụng Web & Cấu hình kết nối Oracle (`ojdbc11`)**
2. **5.2. Minh họa các giao diện & chức năng chính**
   - Giao diện Khách hàng: Trang chủ hiển thị giày (từ `V_SAN_PHAM_WEB`), lọc theo thương hiệu/danh mục/giá, trang chi tiết chọn màu đổi ảnh + chọn size xem tồn kho, Giỏ hàng, Đặt hàng áp mã giảm giá & theo dõi Timeline đơn hàng.
   - Giao diện Admin: Quản lý sản phẩm/biến thể/upload ảnh theo màu, duyệt chuyển trạng thái đơn hàng, tạo phiếu nhập kho, thống kê doanh thu & lợi nhuận tháng.
3. **5.3. Kết luận & Hướng phát triển**
