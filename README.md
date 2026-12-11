# ShoeStore GTVT — Hệ Thống Bán Hàng Giày Thể Thao & Quản Lý Kho Đa Kênh

**Đề số 3 — Học phần Công nghệ Oracle (Khoa CNTT — Trường Đại học Giao thông Vận tải)**

Hệ thống Full-Stack hoàn chỉnh gồm **Sàn TMĐT bán giày phong cách Shopee/Tiki** + **Kênh Quản Trị (OMS/Seller Centre)** + **Quầy Thu Ngân POS** + **Quản lý Kho WMS (Nhập/Xuất/Pick List/Kiểm kê)**, vận hành trực tiếp trên **Oracle Database 23ai/26ai (24 bảng chuẩn 3NF, 8 Views, 12 Triggers/Compound Triggers, PL/SQL Packages `PKG_BAN_HANG` & `PKG_CAU_HINH`, `CONNECT BY PRIOR`, `GROUP BY ROLLUP`)**.

---

## 1. Cấu trúc Monorepo

```text
.
├── shoe_store_oracle/      # Toàn bộ SQL Oracle (00..09), Docker bootstrap tự động, ERD & Dàn ý bảo vệ
├── shoe-store-backend/     # Backend Spring Boot 3.4.5 (Java 21, ojdbc11, Hybrid JPA + PL/SQL, JWT, VNPay, Port 8080)
├── shoe-store-frontend/    # Frontend React 19 + Vite + Ant Design 5 + Tailwind CSS v4 (Port 5173)
├── docker-compose.yml      # Dựng cả Oracle DB + Backend chỉ bằng 1 lệnh
└── .env.example            # Mẫu biến môi trường (VNPay, Cloudinary, VietQR, Port)
```

---

## 2. Hướng dẫn Cài đặt & Chạy cho Thành viên Nhóm (2 phút xong!)

### Yêu cầu tối thiểu trên máy
- **Docker Desktop** (đã bật và hiện `Engine running` màu xanh) — *không cần cài Oracle hay Java riêng nếu chạy bằng Docker!*
- **Node.js 20+** (để chạy Frontend React/Vite)

### Bước 1: Clone repo & (tùy chọn) cấu hình `.env`
```bash
git clone https://github.com/x4tus/shoe-store-oracle-gtvt.git
cd shoe-store-oracle-gtvt
```
*(Tùy chọn)* Nếu muốn bật thanh toán **VNPay thật**, upload ảnh **Cloudinary**, hoặc đổi cổng nếu bị trùng `1521`/`8080`:
```powershell
# Windows PowerShell
Copy-Item .env.example .env
# macOS / Linux
# cp .env.example .env
```
Mở `.env` điền khóa `VNPAY_TMN_CODE` / `VNPAY_HASH_SECRET` (đăng ký Sandbox miễn phí tại https://sandbox.vnpayment.vn/devreg/). **Tuyệt đối không commit file `.env` lên Git!**

### Bước 2: Chạy Oracle Database (`1521`) + Backend Spring Boot (`8080`) bằng Docker
```bash
docker compose up -d --build
```
- Lần đầu tiên Docker sẽ tự kéo Oracle 23ai Free, tự tạo tablespace `TS_SHOE_DATA`, user `SHOE_USER`, 24 bảng, 13 trigger, 8 view và nạp đầy đủ **bộ dữ liệu demo chuẩn chỉnh** (22 mẫu giày, 66 biến thể SKU, 42 đơn hàng trải đều 6 tháng, 14 phiếu nhập kho, 18 khách hàng đủ 4 hạng, 10 nhân viên cây 3 tầng, 9 voucher, 24 đánh giá & 10 ảnh giày studio 1 màu local chạy mượt kể cả khi mất mạng). Các lần khởi động sau chỉ mất ~10 giây.
- **Nếu máy bạn đã dựng Docker từ bản cũ và vừa `git pull` bản dữ liệu mới**, chạy 1 lệnh sau để nạp lại dữ liệu mới nhất vào Oracle:
  ```bash
  docker exec shoe-store-oracle sh -c "cd /opt/shoe_sql && echo EXIT | sqlplus -L -S SHOE_USER/ShoeUser_2026@localhost:1521/FREEPDB1 @run_all_shoe_user.sql"
  ```
  *(Hoặc reset sạch hoàn toàn volume: `docker compose down -v && docker compose up -d`).*
- Kiểm tra trạng thái:
  ```bash
  docker ps
  docker logs -f shoe-store-backend
  ```
- API Docs (Swagger UI): `http://localhost:8080/swagger-ui.html`

> **Mẹo khi dev Backend Java trực tiếp (khỏi chờ build lại Docker image):**
> Chỉ chạy Oracle bằng Docker `docker compose up -d oracle-shoe-db`, sau đó chạy Spring Boot bằng Maven Wrapper (cần Java 21):
> - Windows: `cd shoe-store-backend; .\mvnw.cmd spring-boot:run`
> - macOS/Linux: `cd shoe-store-backend && ./mvnw spring-boot:run`

### Bước 3: Chạy Frontend React (`5173`)
```bash
cd shoe-store-frontend
npm install
npm run dev
```
- Mở trình duyệt truy cập: **`http://localhost:5173`**

*(Lưu ý nếu npm 11 báo cảnh báo `esbuild` allowScripts trên Windows, chạy 1 lần: `node node_modules/esbuild/install.js` rồi chạy `npm run dev`).*

---

## 3. Tài khoản Đăng nhập Demo (Mật khẩu chung: `123456`)

| Vai trò | Email đăng nhập | SĐT | Màn hình & Quyền chính |
|---|---|---|---|
| **Admin hệ thống** | `admin@shoestore.vn` | `0981000000` | `/admin/dashboard` — Toàn quyền hệ thống |
| **Quản lý cửa hàng** | `minh.tq@shoestore.vn` | `0981000001` | `/admin/dashboard` — Dashboard Lãi/Lỗ, Đơn hàng (Bulk + In), SP/SKU, Kho, Voucher, Nhân sự & CRM 360° |
| **Thu ngân POS** | `mai.nt@shoestore.vn` | `0981000006` | `/admin/pos` — Quầy thu ngân POS (in hóa đơn), Đơn hàng & Đánh giá |
| **Thủ kho (WMS)** | `tuan.dm@shoestore.vn` | `0981000003` | `/admin/warehouse` — Tồn kho & Định giá, Đóng gói xuất kho (Pick List/Packing Slip), Nhập kho, Kiểm kê `KIEM_KE`, Thẻ kho |
| **Khách hàng (Kim Cương)** | `an.nguyen@gmail.com` | `0901112233` | `/` & `/tai-khoan` — Hạng `KIM_CUONG`, có sẵn 4 đôi (3 hãng) trong Giỏ hàng Shopee, Kho Voucher, 2 địa chỉ & nhiều đơn mẫu |
| **Khách hàng (Vàng)** | `binh.tran@gmail.com` | `0902223344` | `/` & `/tai-khoan` — Hạng `VANG`, có cả đơn hoàn thành & đơn trả hàng hoàn tiền |

---

## 4. Kết nối Oracle SQL Developer (Chạy Truy vấn & DBA Bảo vệ)

| Thông số | Tài khoản Quản trị (`SYSTEM`) | Tài khoản Ứng dụng (`SHOE_USER`) |
|---|---|---|
| **Hostname** | `localhost` | `localhost` |
| **Port** | `1521` | `1521` |
| **Service Name** | `FREEPDB1` | `FREEPDB1` |
| **Username** | `system` | `shoe_user` |
| **Password** | `SystemPassword_2026` | `ShoeUser_2026` |

---

## 5. Tài liệu phục vụ Báo cáo & Bảo vệ Môn Công nghệ Oracle

- **Hướng dẫn CSDL & 5 Quy tắc ORM–Trigger:** [`shoe_store_oracle/README.md`](./shoe_store_oracle/README.md)
- **ERD 24 bảng & 12 Câu hỏi vấn đáp hội đồng:** [`shoe_store_oracle/README_BAO_VE.md`](./shoe_store_oracle/README_BAO_VE.md)
- **Dàn ý Báo cáo Word (>15 trang chuẩn ĐH GTVT):** [`shoe_store_oracle/DAN_Y_BAO_CAO_GTVT.md`](./shoe_store_oracle/DAN_Y_BAO_CAO_GTVT.md)
- **Script thực hành DBA 5.0 điểm:** `07_dba_quan_ly_instance.sql`, `08_dba_tablespace_datafile_rman.sql`, `09_dba_user_profile_datapump.sql` trong [`shoe_store_oracle/`](./shoe_store_oracle/).

---

## 6. Quy tắc Git cho cả nhóm
1. Luôn `git pull origin main` trước khi code mới.
2. Mỗi thành viên tạo nhánh riêng (VD: `git checkout -b feat/ten-ban`) rồi merge về `main` sau khi test ổn định.
3. Không bao giờ commit `.env`, `node_modules/`, `target/`, `dist/` (đã được chặn sẵn trong `.gitignore`).
