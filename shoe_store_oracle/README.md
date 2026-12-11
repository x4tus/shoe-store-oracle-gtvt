# Shoe Store Oracle Database — Hướng Dẫn Setup Cho Cả Nhóm Làm Web

Bộ cơ sở dữ liệu **Oracle (24 bảng chuẩn 3NF - 7 phân hệ)** thiết kế cho dự án **Web Bán Hàng Giày Thể Thao (E-Commerce + POS Tại quầy + Quản lý kho)** và đồng thời đạt chuẩn kỹ thuật cao nhất cho kỳ thi bảo vệ môn Hệ quản trị CSDL Oracle.

---

## 1. Cấu trúc thư mục

| File | Người chạy | Công dụng |
|---|---|---|
| `docker-compose.yml` | Docker | Dựng nhanh Oracle 23ai Free + tự nạp toàn bộ 24 bảng & dữ liệu mẫu chỉ bằng 1 lệnh |
| `00_reset_shoe_schema.sql` | `SHOE_USER` | Xóa sạch bảng/view/package trong `SHOE_USER` để reset dữ liệu khi test Web (không cần quyền `SYSTEM`) |
| `01_setup_tablespace_user.sql` | `SYSTEM` | Tạo tablespace `TS_SHOE_DATA` (tự động dò đường dẫn datafile trên mọi máy) & tạo user `SHOE_USER` |
| `02_schema_tables_indexes.sql` | `SHOE_USER` | Khởi tạo **24 bảng** (100% khóa chính đơn `IDENTITY` thân thiện JPA/ORM) + 330 ràng buộc + 28 Indexes |
| `03_logic_triggers_packages_views.sql` | `SHOE_USER` | `PKG_CAU_HINH`, Functions, 12 Triggers (đồng bộ ảnh, kho, voucher, timeline đơn, thanh toán), `PKG_BAN_HANG` & **8 Views** |
| `04_seed_data_and_demo.sql` | `SHOE_USER` | Nạp dữ liệu mẫu cho cả 24 bảng (sẵn tài khoản BCrypt, ảnh giày CDN, giỏ hàng, phiếu nhập, 10 đơn hàng, review 5 sao) |
| `05_truy_van_bao_ve.sql` | `SHOE_USER` | 16 câu truy vấn mẫu (cơ bản + nâng cao + API Web) & 6 kịch bản Live Demo kiểm chứng ràng buộc |
| `06_phan_quyen_rbac.sql` | `SYSTEM` / `SHOE_USER` | Script tham khảo View bảo mật ẩn giá vốn `V_BIEN_THE_BAN_HANG` |
| `07_dba_quan_ly_instance.sql` | `SYS AS SYSDBA` | **[Mục 4.1 Đề thi - 5đ DBA]** Quản lý Instance (`STARTUP NOMOUNT/MOUNT/OPEN`, `SHUTDOWN`, `READ ONLY`, `RESTRICTED SESSION`) |
| `08_dba_tablespace_datafile_rman.sql` | `SYS` / `SYSTEM` | **[Mục 4.2 Đề thi - 5đ DBA]** Thêm/sửa/xóa tablespace `TS_SHOE_LAB`, bật/tắt `AUTOEXTEND`, di chuyển datafile & **khôi phục datafile mất bằng RMAN** |
| `09_dba_user_profile_datapump.sql` | `SYSTEM` | **[Mục 4.3 & 4.4 Đề thi - 5đ DBA]** Quản lý `PROFILE`, User, Chức danh (Role), `GRANT/REVOKE` & **Export/Import Schema bằng Data Pump (`expdp/impdp`)** |
| `run_all_shoe_user.sql` | `SHOE_USER` | Master script chạy gộp `00` -> `02` -> `03` -> `04` bằng 1 lệnh trong SQL*Plus / SQLcl |
| `README_BAO_VE.md` | Sinh viên | Tài liệu sơ đồ ERD 24 bảng + 12 câu hỏi vấn đáp hội đồng bảo vệ môn Oracle |
| `DAN_Y_BAO_CAO_GTVT.md` | Cả nhóm | Khung sườn viết báo cáo Word >15 trang đúng chuẩn ĐH GTVT (Times New Roman 13, 5 chương khớp thang điểm) |

---

## 2. Cài đặt Database cho các thành viên trong nhóm (Chọn 1 trong 2 cách)

### Cách 1: Dựng bằng Docker (Khuyên dùng cho máy chưa cài Oracle — 1 lệnh là xong)

Yêu cầu máy đã bật **Docker Desktop**. Mở terminal tại thư mục `shoe_store_oracle` và chạy:

```powershell
docker compose up -d
docker logs -f shoe-store-oracle
```

- Đợi khoảng **30–50 giây** đến khi log in ra `DATABASE IS READY TO USE!` là toàn bộ Tablespace, `SHOE_USER`, 24 bảng, Triggers, Views và dữ liệu mẫu đã được cài đặt tự động 100% (chuẩn tiếng Việt UTF-8).
- Khi muốn xóa trắng dữ liệu làm lại từ đầu:
  ```powershell
  docker compose down -v
  docker compose up -d
  ```

---

### Cách 2: Máy đã cài sẵn Oracle Database (23ai Free / 21c XE / 19c) + SQL Developer / DBeaver

#### Bước 1: Tạo Tablespace & User (chỉ làm 1 lần đầu)
1. Mở **Oracle SQL Developer** (hoặc DBeaver/DataGrip), đăng nhập tài khoản **`SYSTEM`** vào Pluggable Database **`FREEPDB1`** *(hoặc `XEPDB1` nếu máy bạn cài bản Oracle XE)*.
2. Mở file `01_setup_tablespace_user.sql` -> nhấn **`F5` (Run Script)**.
   *(Script đã tự động dò thư mục datafile của máy bạn, không cần sửa đường dẫn cứng ổ `C:` hay `D:`).*

#### Bước 2: Kết nối vào `SHOE_USER` và chạy bộ Schema + Data
Tạo Connection mới với thông số chuẩn của cả nhóm:
- **Hostname**: `localhost`
- **Port**: `1521`
- **Service Name**: `FREEPDB1` *(hoặc `XEPDB1` tùy máy)*
- **Username**: `shoe_user`
- **Password**: `ShoeUser_2026`

Mở lần lượt 3 file dưới đây trên connection `SHOE_USER` và nhấn **`F5` (Run Script)** theo đúng thứ tự:
1. `02_schema_tables_indexes.sql`
2. `03_logic_triggers_packages_views.sql`
3. `04_seed_data_and_demo.sql`

> **Mẹo cho anh em lúc code Web:** Khi test API thêm/xóa dữ liệu bị lộn xộn và muốn reset DB sạch như mới, chỉ cần mở `00_reset_shoe_schema.sql` trên `SHOE_USER` nhấn **F5**, sau đó chạy lại `02` -> `03` -> `04` (không cần đăng nhập lại `SYSTEM`).

---

## 3. Tài khoản Đăng nhập Web có sẵn trong Seed Data

Tất cả 12 tài khoản mẫu trong bảng `TAI_KHOAN` đều dùng chung mật khẩu gốc là **`123456`** (đã băm chuẩn **Spring Security `BCryptPasswordEncoder(10)`**):

| Vai trò (`ma_code_vt`) | Email đăng nhập | SĐT | Mật khẩu | Ghi chú hồ sơ liên kết |
|---|---|---|---|---|
| `ADMIN` | `admin@shoestore.vn` | `0981000000` | `123456` | Quản trị viên toàn hệ thống |
| `QUAN_LY` | `minh.tq@shoestore.vn` | `0981000001` | `123456` | Quản lý cửa hàng (`NV001` - Trần Quang Minh) |
| `QUAN_LY` | `huy.vq@shoestore.vn` | `0981000002` | `123456` | Trưởng ca (`NV002` - Vũ Quang Huy) |
| `THU_KHO` | `tuan.dm@shoestore.vn` | `0981000003` | `123456` | Thủ kho (`NV003` - Đỗ Minh Tuấn) |
| `BAN_HANG` | `lan.dt@shoestore.vn` | `0981000004` | `123456` | Nhân viên bán hàng (`NV004` - Đặng Thị Lan) |
| `BAN_HANG` | `mai.nt@shoestore.vn` | `0981000006` | `123456` | Thu ngân POS tại quầy (`NV006` - Ngô Thị Mai) |
| `KHACH_HANG` | `an.nguyen@gmail.com` | `0901112233` | `123456` | Khách hạng `BAC` (có sẵn 2 địa chỉ, giỏ hàng & đơn mẫu) |
| `KHACH_HANG` | `binh.tran@gmail.com` | `0902223344` | `123456` | Khách thành viên Đà Nẵng |
| `KHACH_HANG` | `cuong.le@gmail.com` | `0903334455` | `123456` | Khách thành viên TP.HCM |

---

## 4. Cấu hình kết nối cho Backend (Spring Boot + JPA / Hibernate)

### 4.1. Dependency trong `pom.xml`
```xml
<dependency>
    <groupId>com.oracle.database.jdbc</groupId>
    <artifactId>ojdbc11</artifactId>
    <scope>runtime</scope>
</dependency>
```

### 4.2. Cấu hình `application.yml`
> **CỰC KỲ QUAN TRỌNG:** Luôn để `ddl-auto: none` (hoặc `validate`). **TUYỆT ĐỐI KHÔNG** để `create`, `create-drop` hay `update` để tránh Hibernate ghi đè hỏng hệ thống Triggers và Function-based Indexes của Oracle!

```yaml
spring:
  datasource:
    url: jdbc:oracle:thin:@//localhost:1521/FREEPDB1
    username: shoe_user
    password: ShoeUser_2026
    driver-class-name: oracle.jdbc.OracleDriver
    hikari:
      maximum-pool-size: 10
  jpa:
    open-in-view: false
    show-sql: true
    hibernate:
      ddl-auto: none
    properties:
      hibernate:
        format_sql: true
```

### 4.3. Quy ước Mapping Entity JPA
- **24/24 bảng đều có khóa chính đơn 1 cột `IDENTITY`**, nên mọi Entity trong Java đều viết đồng nhất, **không bảng nào cần `@EmbeddedId`**:
  ```java
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "MA_DH")
  private Long maDh;
  ```
- Các cột tính toán (`thanh_tien`, `loi_nhuan_gop`, `tong_thanh_toan`) đã được thiết kế là **cột thực** có Trigger `BEFORE` tự tính toán, nên Hibernate `save()` / `saveAll()` hoạt động bình thường không lo lỗi `ORA-54013`.

---

## 5. 5 Quy tắc Vàng cho anh em Backend (Đọc kỹ để không code trùng với DB!)

1. **KHÔNG viết lại query trừ tồn kho & trừ lượt voucher ở code Java/Node:**
   - Khi Backend `INSERT` vào `CHI_TIET_DH`, Trigger `trg_ctdh_compound` ở Oracle đã **tự động khóa dòng `FOR UPDATE`, kiểm tra tồn kho, trừ `BIEN_THE_SP.so_luong_ton` và ghi `LICH_SU_KHO`**.
   - Khi Backend `INSERT` vào `DON_HANG` có `ma_km`, Trigger tự động tăng `KHUYEN_MAI.so_luong_da_dung` nguyên tử.
   - Khi Backend `UPDATE` `DON_HANG.trang_thai` sang `'DA_HUY'` hoặc `'TRA_HANG'`, Trigger **tự động hoàn lại tồn kho và hoàn lượt voucher**.
   - *(Nếu bạn viết thêm câu `UPDATE bien_the_sp SET so_luong_ton = so_luong_ton - ?` ở Backend nữa thì sẽ bị trừ kho 2 lần!).*
2. **Tự động tính tiền đơn & Snapshot hóa đơn:**
   - Khi tạo đơn Online: Lưu `DON_HANG` (`trang_thai = 'CHO_XAC_NHAN'`) -> Lưu danh sách `CHI_TIET_DH` (chỉ cần truyền `ma_dh`, `ma_bt`, `so_luong`).
   - Trigger DB sẽ tự động điền `don_gia`, `gia_von`, `ten_sp_snapshot`, `mau_sac_snapshot`, `size_eu_snapshot`, `anh_snapshot` và tự tính lại `tien_hang`, `tien_giam` (theo `ma_km`), `phi_van_chuyen` (Freeship đơn Online >= 2.000.000đ, dưới 2tr phí 30.000đ, đơn `TAI_QUAY` phí 0đ), `tong_thanh_toan`.
   - Đối với bán **POS tại quầy (`hinh_thuc_mua = 'TAI_QUAY'`)**: Cho phép tạo thẳng `DON_HANG` ở trạng thái `'HOAN_THANH'` (bắt buộc truyền `ma_nv`) và thêm `CHI_TIET_DH` ngay trong cùng 1 `@Transactional`.
3. **Tự động đồng bộ ảnh sản phẩm theo màu:**
   - Khi làm chức năng Admin Upload / Xóa / Đặt ảnh chính trong bảng `HINH_ANH_SP`, Trigger `trg_anh_dong_bo_compound` sẽ **tự động cập nhật `SAN_PHAM.anh_dai_dien` và `BIEN_THE_SP.anh_url` đúng theo màu**. Mỗi nhóm màu của 1 sản phẩm chỉ được có tối đa 1 ảnh `la_anh_chinh = 1` (nhớ hạ ảnh chính cũ về `0` trước hoặc cập nhật trong cùng câu `UPDATE`).
4. **Tự động Timeline đơn hàng, Trạng thái thanh toán & Tích điểm:**
   - Mỗi lần tạo mới hoặc đổi `DON_HANG.trang_thai`, bảng `LICH_SU_DON_HANG` tự động được ghi thêm 1 mốc thời gian.
   - Khi thêm/cập nhật bản ghi trong `THANH_TOAN`, cột `DON_HANG.trang_thai_tt` tự động cập nhật (`CHUA_THANH_TOAN` / `DA_THANH_TOAN` / `CHO_HOAN_TIEN` / `DA_HOAN_TIEN`).
   - Khi đơn chuyển sang `'HOAN_THANH'` (và có `ma_kh`), khách tự động được cộng điểm (`1 điểm / 100.000đ`) và nâng hạng (`>=50: BAC`, `>=150: VANG`, `>=300: KIM_CUONG`).
5. **Tận dụng 8 Views có sẵn để viết API GET cực nhanh:**
   - Trang chủ / Lọc sản phẩm: `SELECT * FROM v_san_pham_web WHERE trang_thai = 'DANG_BAN'` (có sẵn giá min/max, tổng tồn, sao đánh giá TB, lượt đánh giá).
   - Giỏ hàng khách: `SELECT * FROM v_gio_hang_chi_tiet WHERE ma_kh = :maKh` (có sẵn ảnh theo màu, tạm tính, cờ `co_the_mua` kiểm tra tồn kho).
   - Thống kê Dashboard Admin: `v_don_hang_tong_hop`, `v_doanh_thu_loi_nhuan_thang`, `v_top_san_pham_ban_chay`, `v_ton_kho_chi_tiet`, `v_thong_ke_khach_hang`.

---

## 6. Từ điển Hằng số / Enum (Dùng chung cho Frontend & Backend)

| Bảng.Cột | Các giá trị hợp lệ (Viết IN HOA không dấu đúng chuẩn `CHECK` constraint) |
|---|---|
| `vai_tro.ma_code_vt` | `ADMIN`, `QUAN_LY`, `BAN_HANG`, `THU_KHO`, `KHACH_HANG` |
| `san_pham.gioi_tinh` | `NAM`, `NU`, `UNISEX`, `TRE_EM` |
| `san_pham.trang_thai` | `DANG_BAN`, `TAM_NGUNG`, `NGUNG_KINH_DOANH` |
| `khach_hang.hang_thanh_vien` | `THANH_VIEN`, `BAC`, `VANG`, `KIM_CUONG` |
| `dia_chi_kh.loai_dia_chi` | `NHA_RIENG`, `VAN_PHONG`, `KHAC` |
| `khuyen_mai.loai_giam` | `PHAN_TRAM`, `TIEN_MAT` |
| `don_hang.hinh_thuc_mua` | `ONLINE`, `TAI_QUAY` |
| `don_hang.trang_thai` | `CHO_XAC_NHAN` -> `DA_XAC_NHAN` -> `DANG_GIAO` -> `HOAN_THANH` *(hoặc `DA_HUY`, `TRA_HANG` — hủy/trả bắt buộc truyền `ly_do_huy`)* |
| `don_hang.phuong_thuc_tt` | `COD`, `TIEN_MAT`, `CHUYEN_KHOAN`, `VNPAY`, `MOMO`, `THE` |
| `don_hang.trang_thai_tt` | `CHUA_THANH_TOAN`, `DA_THANH_TOAN`, `CHO_HOAN_TIEN`, `DA_HOAN_TIEN` |
| `thanh_toan.loai_giao_dich` | `THU_TIEN`, `HOAN_TIEN` |
| `thanh_toan.trang_thai` | `CHO_THANH_TOAN`, `THANH_CONG`, `THAT_BAI`, `DA_HOAN` |
| `phieu_nhap.trang_thai` | `NHAP_TAM`, `DA_NHAP`, `DA_HUY` |
| `nhan_vien.chuc_vu` | `QUAN_LY`, `TRUONG_CA`, `BAN_HANG`, `THU_NGAN`, `THU_KHO` |

### Mã lỗi nghiệp vụ từ Oracle Trigger (để Backend bắt Exception báo về UI)
- `ORA-20005` .. `ORA-20013`: Lỗi luồng trạng thái đơn hàng không hợp lệ.
- `ORA-20008`, `ORA-20009`, `ORA-20014`, `ORA-20023`, `ORA-20024`: Lỗi mã khuyến mãi (không tồn tại / hết hạn / hết lượt / chưa đủ đơn tối thiểu / vượt số lượt mỗi khách).
- `ORA-20018`, `ORA-20019`: Xác nhận đơn khi đơn chưa có sản phẩm hoặc chưa gán `ma_nv`.
- `ORA-20031`, `ORA-20033`: Sản phẩm ngừng bán hoặc **không đủ số lượng tồn kho**.
- `ORA-20040`, `ORA-20041`: Thanh toán cho đơn đã hủy hoặc thu vượt số tiền phải trả.
- `ORA-20050` .. `ORA-20052`: Đánh giá sản phẩm khi đơn chưa `HOAN_THANH`.

---

## 7. Xử lý lỗi thường gặp khi Setup nhóm

1. **Lỗi `ORA-12514: Cannot connect to database. Service FREEPDB1 is not registered`**:
   - Nếu máy bạn cài bản Oracle 21c XE, hãy đổi Service Name từ `FREEPDB1` sang `XEPDB1`.
   - Nếu dùng Docker, đợi thêm 20 giây để container khởi tạo xong PDB.
2. **SQL Developer bật hộp thoại `Enter Substitution Variable` khi chạy script**:
   - Nhấn nút **`F5` (Run Script)** thay vì `Ctrl+Enter` từ dòng 1 để lệnh `SET DEFINE OFF` ở đầu file có hiệu lực.
3. **Lỗi chữ tiếng Việt bị `???` khi chạy qua terminal `sqlplus` trên Windows**:
   - Trước khi gọi `sqlplus`, chạy lệnh PowerShell:
     ```powershell
     $env:NLS_LANG = "AMERICAN_AMERICA.AL32UTF8"
     chcp 65001
     ```
