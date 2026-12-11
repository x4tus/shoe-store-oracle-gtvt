# UI GUIDE — Phong cách Shopee / Tiki cho ShoeStore GTVT

> Mục tiêu: giao diện kiểu **sàn TMĐT Việt Nam** — nền xám nhạt, khối trắng, cam Shopee, dày thông tin,
> nhiều nhãn khuyến mãi, chữ nhỏ gọn. Code tự viết 100%, KHÔNG dùng logo / ảnh / tên thương hiệu Shopee.

## 1. Màu & Font (đã khai báo trong `src/index.css` qua `@theme` của Tailwind v4)

| Token Tailwind | Mã màu | Dùng cho |
|---|---|---|
| `shp` (`bg-shp`, `text-shp`, `border-shp`) | `#ee4d2d` | Màu chủ đạo: giá tiền, nút chính, tab active |
| `shp-dark` | `#d73211` | Hover nút chính |
| `shp-light` | `#fff1ee` | Nền nhạt nút phụ "Thêm vào giỏ", menu active |
| `shp-soft` | `#ffeee8` | Nền dải voucher / highlight |
| `shp-bg` | `#f5f5f5` | Nền trang |
| `shp-text` | `#222` | Chữ chính |
| `shp-muted` | `#757575` | Chữ phụ |
| `shp-border` | `#e8e8e8` | Viền |
| `shp-yellow` | `#ffce3d` | Nhãn giảm giá, sao |
| `shp-green` | `#26aa99` | Freeship, trạng thái tốt |

- Font: **Roboto** (đã load ở `index.html`).
- Bo góc nhỏ: `rounded-sm` (2px) / `rounded` (4px). **Không** dùng `rounded-2xl`, `rounded-3xl`, gradient đen, `font-black` tràn lan.
- Cỡ chữ: thân 14px (`text-sm`), phụ 12px (`text-xs`), tiêu đề section 16px `font-medium uppercase text-black/55`.
- Bóng: rất nhẹ (`shadow-sm` hoặc class `.shp-card`).

## 2. Class tiện ích có sẵn (`src/index.css`)

| Class | Mô tả |
|---|---|
| `.shp-container` | Khung rộng 1200px giữa trang (thay `max-w-7xl mx-auto px-4`) |
| `.shp-header-bg` | Gradient cam header |
| `.shp-card` | Khối trắng bo 3px + bóng mờ |
| `.shp-section-title` | Tiêu đề section kiểu "GỢI Ý HÔM NAY" |
| `.shp-airmail` | Viền thư xanh-đỏ (trên khối địa chỉ trang Thanh toán) |
| `.shp-option` + `.is-active` | Nút chọn màu/size có tick tam giác góc phải |
| `.shp-discount-flag` | Cờ vàng "-20% GIẢM" ở góc ảnh sản phẩm |
| `.shp-voucher` / `.shp-voucher-left` | Ticket voucher răng cưa |

## 3. Ant Design theme (`src/App.jsx`)

`colorPrimary #ee4d2d`, `borderRadius 2`, font Roboto, Menu/Tabs/Table đã chỉnh sẵn màu cam → cứ dùng component
Ant Design bình thường (`Button type="primary"`, `Tabs`, `Table`, `Tag`...) là ra đúng tông.

## 4. Quy tắc bố cục

- **Storefront**: nền `bg-shp-bg`, mỗi khối nội dung là `.shp-card` (hoặc `bg-white rounded-sm`), khoảng cách các khối `mt-3`/`space-y-3`.
- Giá tiền: `text-shp`, ký hiệu `₫` nhỏ phía trước (dùng `formatVnd`).
- Nút chính: `Button type="primary"` (cam đặc). Nút phụ: viền cam nền `bg-shp-light text-shp border-shp`.
- Trạng thái đơn hàng: dùng tab ngang kiểu Shopee "Tất cả | Chờ xác nhận | Đang giao | Hoàn thành | Đã hủy | Trả hàng".
- **Admin / Kênh quản trị**: phong cách *Seller Centre* — header trắng cao 56px có logo cam + chữ "Kênh Quản Trị",
  sidebar trắng nhóm menu theo mục (Vận chuyển / Quản lý đơn hàng / Sản phẩm / Kho / Marketing / Dữ liệu),
  nội dung nền `#f6f6f6`, mỗi trang có **PageHeader** (tiêu đề 20px + mô tả xám), các khối là Card trắng không viền đậm.

## 5. KHÔNG được thay đổi

- Logic gọi API (`axiosClient`), tên field dữ liệu từ Backend/Oracle, route React Router, store Zustand.
- Mọi tính năng hiện có (lọc, giỏ hàng, voucher, thanh toán VietQR, POS, nhập kho, CONNECT BY, ROLLUP...) phải giữ nguyên.
