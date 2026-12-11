import { formatDateTime, formatVnd } from '../../utils/format';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPrintWindow(title, bodyHtml) {
  const w = window.open('', '_blank', 'width=900,height=720');
  if (!w) {
    alert('Trình duyệt đang chặn cửa sổ in (popup). Vui lòng cho phép popup cho trang này rồi thử lại.');
    return;
  }
  w.document.open();
  w.document.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Roboto, Arial, sans-serif;
      color: #111;
      margin: 0;
      padding: 20px;
      font-size: 13px;
      line-height: 1.45;
    }
    .doc { max-width: 780px; margin: 0 auto 28px; padding: 18px 22px; border: 1px solid #333; page-break-after: always; }
    .doc:last-child { page-break-after: auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { font-size: 18px; font-weight: 800; color: #ee4d2d; letter-spacing: 0.3px; }
    .doc-title { text-align: center; font-size: 18px; font-weight: 700; text-transform: uppercase; margin: 10px 0 4px; }
    .sub-center { text-align: center; font-size: 12px; color: #555; margin-bottom: 14px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; margin-bottom: 14px; background: #fafafa; padding: 10px 12px; border: 1px solid #e5e5e5; }
    .meta-row strong { color: #111; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #444; padding: 6px 8px; font-size: 12.5px; }
    th { background: #f2f2f2; text-align: left; font-weight: 700; }
    .r { text-align: right; }
    .c { text-align: center; }
    .totals { margin-top: 12px; width: 320px; margin-left: auto; }
    .totals div { display: flex; justify-content: space-between; padding: 3px 0; }
    .totals .grand { font-size: 15px; font-weight: 800; border-top: 1.5px solid #222; margin-top: 4px; padding-top: 6px; color: #ee4d2d; }
    .cod-box { margin-top: 14px; border: 2px dashed #ee4d2d; background: #fff7f5; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; }
    .cod-amount { font-size: 20px; font-weight: 800; color: #ee4d2d; }
    .sign-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 28px; text-align: center; }
    .sign-title { font-weight: 700; }
    .sign-note { font-size: 11px; color: #666; font-style: italic; margin-bottom: 48px; }
    .checkbox { display: inline-block; width: 15px; height: 15px; border: 1.5px solid #222; vertical-align: middle; }
    @media print {
      body { padding: 0; }
      .no-print-bar { display: none !important; }
    }
    .no-print-bar { max-width: 780px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { padding: 7px 14px; border: 1px solid #ccc; background: #fff; cursor: pointer; font-size: 13px; border-radius: 3px; }
    .btn-primary { background: #ee4d2d; border-color: #ee4d2d; color: #fff; font-weight: 600; }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <button class="btn" onclick="window.close()">Đóng</button>
    <button class="btn btn-primary" onclick="window.print()">In chứng từ ngay</button>
  </div>
  ${bodyHtml}
</body>
</html>`);
  w.document.close();
}

/**
 * 1. IN PHIẾU NHẬP KHO CHUẨN KẾ TOÁN / KHO
 */
export function printImportReceipt(record) {
  if (!record?.receipt) return;
  const pn = record.receipt;
  const items = record.items || [];
  const totalQty = items.reduce((s, i) => s + Number(i.detail?.soLuongNhap || 0), 0);

  const rowsHtml = items
    .map(
      (i, idx) => `<tr>
        <td class="c">${idx + 1}</td>
        <td><code>${escapeHtml(i.maSku)}</code></td>
        <td>${escapeHtml(i.tenSp)}</td>
        <td>${escapeHtml(i.tenMau)} · EU ${escapeHtml(i.sizeEu)}</td>
        <td class="c"><strong>${i.detail?.soLuongNhap ?? 0}</strong></td>
        <td class="r">${escapeHtml(formatVnd(i.detail?.donGiaNhap))}</td>
        <td class="r"><strong>${escapeHtml(formatVnd(i.detail?.thanhTien))}</strong></td>
      </tr>`
    )
    .join('');

  const html = `<div class="doc">
    <div class="header">
      <div>
        <div class="brand">SHOESTORE GTVT — KHO TRUNG TÂM</div>
        <div>Số 3 Phố Cầu Giấy, Đống Đa, Hà Nội · Hotline: 1900 2026</div>
      </div>
      <div class="r">
        <div><strong>Số phiếu:</strong> ${escapeHtml(pn.soPhieu)}</div>
        <div><strong>Trạng thái:</strong> ${escapeHtml(pn.trangThai)}</div>
      </div>
    </div>
    <div class="doc-title">Phiếu Nhập Kho</div>
    <div class="sub-center">Ngày lập: ${escapeHtml(formatDateTime(pn.ngayNhap))}</div>

    <div class="meta-grid">
      <div class="meta-row"><strong>Nhà cung cấp:</strong> ${escapeHtml(record.tenNcc || '—')}</div>
      <div class="meta-row"><strong>Người lập phiếu:</strong> ${escapeHtml(record.tenNhanVien || '—')}</div>
      <div class="meta-row" style="grid-column: 1 / -1;"><strong>Ghi chú lô hàng:</strong> ${escapeHtml(pn.ghiChu || 'Nhập hàng bổ sung tồn kho')}</div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="c" style="width:36px">STT</th>
          <th style="width:130px">Mã SKU</th>
          <th>Tên sản phẩm</th>
          <th style="width:120px">Màu / Size</th>
          <th class="c" style="width:58px">SL</th>
          <th class="r" style="width:105px">Đơn giá nhập</th>
          <th class="r" style="width:115px">Thành tiền</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot>
        <tr>
          <td colspan="4" class="r"><strong>Tổng cộng (${items.length} mã SKU)</strong></td>
          <td class="c"><strong>${totalQty}</strong></td>
          <td></td>
          <td class="r"><strong style="color:#ee4d2d">${escapeHtml(formatVnd(pn.tongTienNhap))}</strong></td>
        </tr>
      </tfoot>
    </table>

    <div class="sign-grid">
      <div><div class="sign-title">Người lập phiếu</div><div class="sign-note">(Ký, ghi rõ họ tên)</div><div>${escapeHtml(record.tenNhanVien || '')}</div></div>
      <div><div class="sign-title">Thủ kho nhận hàng</div><div class="sign-note">(Ký, ghi rõ họ tên)</div></div>
      <div><div class="sign-title">Đại diện Nhà cung cấp</div><div class="sign-note">(Ký, đóng dấu)</div></div>
    </div>
  </div>`;

  openPrintWindow(`Phiếu nhập kho ${pn.soPhieu}`, html);
}

/**
 * 2. IN PHIẾU GIAO HÀNG / VẬN ĐƠN (PACKING SLIP) — HỖ TRỢ IN 1 HOẶC NHIỀU ĐƠN HÀNG LOẠT
 */
export function printPackingSlips(orderDetails) {
  const list = Array.isArray(orderDetails) ? orderDetails : [orderDetails];
  const valid = list.filter((d) => d?.order);
  if (valid.length === 0) return;

  const docsHtml = valid
    .map((detail) => {
      const ord = detail.order;
      const items = detail.items || [];
      const isCodDue = ord.phuongThucTt === 'COD' && ord.trangThaiTt !== 'DA_THANH_TOAN';
      const codCollect = isCodDue ? Number(ord.tongThanhToan || 0) : 0;
      const totalPairs = items.reduce((s, it) => s + Number(it.item?.soLuong || 0), 0);

      const rowsHtml = items
        .map(
          (it, idx) => `<tr>
            <td class="c">${idx + 1}</td>
            <td><code>${escapeHtml(it.maSku)}</code></td>
            <td><strong>${escapeHtml(it.item?.tenSpSnapshot)}</strong><br/><span style="color:#666;font-size:11px">${escapeHtml(it.item?.mauSacSnapshot ?? it.item?.tenMauSnapshot ?? '')} · Size EU ${escapeHtml(it.item?.sizeEuSnapshot ?? it.item?.sizeSnapshot ?? '')}</span></td>
            <td class="c"><strong>${it.item?.soLuong ?? 1}</strong></td>
            <td class="r">${escapeHtml(formatVnd(it.item?.thanhTien))}</td>
          </tr>`
        )
        .join('');

      return `<div class="doc">
        <div class="header">
          <div>
            <div class="brand">SHOESTORE GTVT</div>
            <div>Kho gửi: Số 3 Cầu Giấy, Đống Đa, Hà Nội · ĐT: 1900 2026</div>
          </div>
          <div class="r">
            <div style="font-size:15px"><strong>MÃ ĐƠN: ${escapeHtml(ord.maCodeDh)}</strong></div>
            <div>ĐVVC: <strong>${escapeHtml(ord.donViVanChuyen || 'Chờ gán ĐVVC')}</strong>${ord.maVanDon ? ` · MVĐ: <strong>${escapeHtml(ord.maVanDon)}</strong>` : ''}</div>
          </div>
        </div>

        <div class="meta-grid">
          <div>
            <div style="font-size:11px;color:#666;text-transform:uppercase">Người nhận</div>
            <div style="font-size:15px;font-weight:700">${escapeHtml(ord.tenNguoiNhan)}</div>
            <div>SĐT: <strong>${escapeHtml(ord.sdtNguoiNhan || '—')}</strong></div>
            <div>Địa chỉ: ${escapeHtml(ord.diaChiGiaoHang || 'Mua tại quầy')}</div>
          </div>
          <div>
            <div style="font-size:11px;color:#666;text-transform:uppercase">Thông tin đơn hàng</div>
            <div>Ngày đặt: ${escapeHtml(formatDateTime(ord.ngayDat))}</div>
            <div>Kênh bán: ${escapeHtml(ord.hinhThucMua)} · TT: ${escapeHtml(ord.phuongThucTt)}</div>
            <div>Ghi chú khách: ${escapeHtml(ord.ghiChu || 'Không có')}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th class="c" style="width:34px">#</th>
              <th style="width:130px">SKU</th>
              <th>Sản phẩm (Tổng ${totalPairs} đôi)</th>
              <th class="c" style="width:52px">SL</th>
              <th class="r" style="width:110px">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="totals">
          <div><span>Tiền hàng:</span><span>${escapeHtml(formatVnd(ord.tienHang ?? ord.tongTienHang))}</span></div>
          <div><span>Giảm giá:</span><span>-${escapeHtml(formatVnd(ord.tienGiam ?? ord.tienGiamGia))}</span></div>
          <div><span>Phí vận chuyển:</span><span>${escapeHtml(formatVnd(ord.phiVanChuyen))}</span></div>
          <div class="grand"><span>Tổng giá trị đơn:</span><span>${escapeHtml(formatVnd(ord.tongThanhToan))}</span></div>
        </div>

        <div class="cod-box">
          <div>
            <div style="font-weight:700;font-size:13px">TIỀN THU NGƯỜI NHẬN (COD)</div>
            <div style="font-size:11px;color:#666">${codCollect > 0 ? 'Shipper thu tiền mặt khi giao hàng · Cho khách kiểm tra hàng' : 'Đơn đã thanh toán trước — KHÔNG THU TIỀN NGƯỜI NHẬN'}</div>
          </div>
          <div class="cod-amount">${escapeHtml(formatVnd(codCollect))}</div>
        </div>

        <div class="sign-grid">
          <div><div class="sign-title">Thủ kho đóng gói</div><div class="sign-note">(Ký xác nhận đủ hàng)</div></div>
          <div><div class="sign-title">Bưu tá / Shipper</div><div class="sign-note">(Ký nhận bàn giao)</div></div>
          <div><div class="sign-title">Khách hàng nhận hàng</div><div class="sign-note">(Ký xác nhận nguyên vẹn)</div></div>
        </div>
      </div>`;
    })
    .join('');

  openPrintWindow(
    valid.length === 1 ? `Phiếu giao hàng ${valid[0].order.maCodeDh}` : `In hàng loạt ${valid.length} phiếu giao hàng`,
    docsHtml
  );
}

/**
 * 3. IN PHIẾU NHẶT HÀNG TỔNG HỢP (PICK LIST) CHO THỦ KHO SOẠN NHIỀU ĐƠN CÙNG LÚC
 */
export function printPickList(orderDetails) {
  const valid = (orderDetails || []).filter((d) => d?.order);
  if (valid.length === 0) return;

  const skuAgg = new Map();
  valid.forEach((d) => {
    const code = d.order.maCodeDh;
    (d.items || []).forEach((it) => {
      const sku = it.maSku || `#${it.item?.maBt}`;
      const prev = skuAgg.get(sku) || {
        maSku: sku,
        tenSp: it.item?.tenSpSnapshot || '',
        mau: it.item?.mauSacSnapshot ?? it.item?.tenMauSnapshot ?? '',
        size: it.item?.sizeEuSnapshot ?? it.item?.sizeSnapshot ?? '',
        qty: 0,
        orders: [],
      };
      prev.qty += Number(it.item?.soLuong || 0);
      prev.orders.push(`${code} (×${it.item?.soLuong || 1})`);
      skuAgg.set(sku, prev);
    });
  });

  const rows = Array.from(skuAgg.values()).sort((a, b) => a.maSku.localeCompare(b.maSku));
  const totalPairs = rows.reduce((s, r) => s + r.qty, 0);

  const rowsHtml = rows
    .map(
      (r, idx) => `<tr>
        <td class="c">${idx + 1}</td>
        <td><strong><code>${escapeHtml(r.maSku)}</code></strong></td>
        <td>${escapeHtml(r.tenSp)}</td>
        <td>${escapeHtml(r.mau)} · EU ${escapeHtml(r.size)}</td>
        <td class="c" style="font-size:15px"><strong>${r.qty}</strong></td>
        <td style="font-size:11.5px;color:#444">${escapeHtml(r.orders.join(', '))}</td>
        <td class="c"><span class="checkbox"></span></td>
      </tr>`
    )
    .join('');

  const html = `<div class="doc">
    <div class="header">
      <div>
        <div class="brand">SHOESTORE GTVT — WMS PICK LIST</div>
        <div>Phiếu nhặt hàng xuất kho tổng hợp theo kệ SKU</div>
      </div>
      <div class="r">
        <div><strong>Số đơn gom:</strong> ${valid.length} đơn</div>
        <div><strong>Tổng số đôi cần lấy:</strong> ${totalPairs} đôi</div>
      </div>
    </div>
    <div class="doc-title">Phiếu Nhặt Hàng Xuất Kho (Pick List)</div>
    <div class="sub-center">Thời điểm xuất phiếu: ${escapeHtml(formatDateTime(new Date()))}</div>

    <div class="meta-grid">
      <div style="grid-column: 1 / -1;">
        <strong>Danh sách mã đơn (${valid.length}):</strong> ${escapeHtml(valid.map((d) => d.order.maCodeDh).join(', '))}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="c" style="width:34px">#</th>
          <th style="width:130px">Mã SKU</th>
          <th>Tên sản phẩm</th>
          <th style="width:115px">Màu / Size</th>
          <th class="c" style="width:65px">Tổng lấy</th>
          <th>Phân bổ theo đơn</th>
          <th class="c" style="width:64px">Đã nhặt</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="sign-grid">
      <div><div class="sign-title">Nhân viên nhặt hàng</div><div class="sign-note">(Ký, ghi rõ họ tên)</div></div>
      <div><div class="sign-title">Thủ kho kiểm đếm</div><div class="sign-note">(Ký xác nhận đủ SKU)</div></div>
      <div><div class="sign-title">Quản lý kho</div><div class="sign-note">(Duyệt xuất kho)</div></div>
    </div>
  </div>`;

  openPrintWindow(`Phiếu nhặt hàng (${valid.length} đơn)`, html);
}
