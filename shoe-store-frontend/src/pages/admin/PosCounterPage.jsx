import React, { useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Tag,
} from 'antd';
import {
  DeleteOutlined,
  PrinterOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  TagOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { formatDateTime, formatVnd, FALLBACK_SHOE_IMG } from '../../utils/format';
import PageHeader from '../../components/admin/PageHeader';

const PAYMENT_OPTIONS = [
  { value: 'TIEN_MAT', label: 'Tiền mặt' },
  { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản QR' },
  { value: 'THE', label: 'Quẹt thẻ POS' },
];

const COLOR_FALLBACK = {
  đen: '#222222',
  trắng: '#ffffff',
  đỏ: '#dc2626',
  xanh: '#2563eb',
  vàng: '#eab308',
  xám: '#9ca3af',
  nâu: '#78350f',
  cam: '#f97316',
  hồng: '#ec4899',
  be: '#d6c6b2',
  tím: '#7c3aed',
};

const resolveColorDot = (sku) => {
  if (sku.maHex) return sku.maHex;
  const name = (sku.tenMau || '').toLowerCase();
  const matched = Object.entries(COLOR_FALLBACK).find(([key]) => name.includes(key));
  return matched ? matched[1] : '#d9d9d9';
};

export default function PosCounterPage() {
  const { message } = App.useApp();
  const [skus, setSkus] = useState([]);
  const [kw, setKw] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [cart, setCart] = useState([]);

  const [customers, setCustomers] = useState([]);
  const [selectedKh, setSelectedKh] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [voucherCode, setVoucherCode] = useState('');
  const [quote, setQuote] = useState(null);

  const [payMethod, setPayMethod] = useState('TIEN_MAT');
  const [cashGiven, setCashGiven] = useState(0);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [newCustOpen, setNewCustOpen] = useState(false);
  const [custForm] = Form.useForm();
  const [receipt, setReceipt] = useState(null);

  const loadSkus = (search = '') => {
    axiosClient
      .get('/admin/pos/skus', { params: search ? { keyword: search } : {} })
      .then((res) => setSkus(res.data || []))
      .catch(() => {});
  };

  const loadCustomers = (q = '') => {
    axiosClient
      .get('/admin/pos/customers', { params: q ? { q } : {} })
      .then((res) => setCustomers(res.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadSkus();
    loadCustomers();
    axiosClient
      .get('/public/vouchers/available')
      .then((res) => setVouchers(res.data || []))
      .catch(() => {});
  }, []);

  const visibleSkus = useMemo(
    () => (onlyInStock ? skus.filter((s) => s.soLuongTon > 0) : skus),
    [skus, onlyInStock]
  );

  const cartQtyByBt = useMemo(() => {
    const map = {};
    cart.forEach((item) => {
      map[item.maBt] = item.soLuong;
    });
    return map;
  }, [cart]);

  const totalItemsInCart = useMemo(
    () => cart.reduce((acc, item) => acc + item.soLuong, 0),
    [cart]
  );

  const addSkuToBill = (sku) => {
    if (sku.soLuongTon <= 0) {
      message.warning(`SKU ${sku.maSku} đã hết hàng trong kho!`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.maBt === sku.maBt);
      if (idx >= 0) {
        const nextQty = prev[idx].soLuong + 1;
        if (nextQty > sku.soLuongTon) {
          message.warning(`Tồn kho chỉ còn ${sku.soLuongTon} đôi`);
          return prev;
        }
        const clone = [...prev];
        clone[idx] = { ...clone[idx], soLuong: nextQty };
        return clone;
      }
      return [...prev, { ...sku, soLuong: 1 }];
    });
  };

  const updateBillQty = (maBt, qty) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.maBt !== maBt) return item;
        const clamped = Math.min(item.soLuongTon, Math.max(1, qty || 1));
        return { ...item, soLuong: clamped };
      })
    );
  };

  const removeFromBill = (maBt) => {
    setCart((prev) => prev.filter((item) => item.maBt !== maBt));
  };

  // Gọi Oracle Function báo giá mỗi khi giỏ POS hoặc mã giảm giá đổi
  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      return;
    }
    axiosClient
      .post('/public/checkout/quote', {
        items: cart.map((c) => ({ maBt: c.maBt, soLuong: c.soLuong })),
        maCodeKm: voucherCode || null,
        hinhThucMua: 'TAI_QUAY',
      })
      .then((res) => {
        setQuote(res.data);
        setCashGiven(Number(res.data.tongThanhToan || 0));
      })
      .catch((err) => {
        message.error(err.message);
        if (voucherCode) setVoucherCode('');
      });
  }, [cart, voucherCode]);

  const totalPay = Number(quote?.tongThanhToan || 0);
  const changeAmount = useMemo(
    () => Math.max(0, Number(cashGiven || 0) - totalPay),
    [cashGiven, totalPay]
  );

  const handlePosCheckout = async () => {
    if (cart.length === 0) {
      message.warning('Chưa có sản phẩm nào trong hóa đơn');
      return;
    }
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/admin/pos/checkout', {
        items: cart.map((c) => ({ maBt: c.maBt, soLuong: c.soLuong })),
        maKh: selectedKh || null,
        maCodeKm: quote?.maCodeApDung || null,
        phuongThucTt: payMethod,
        ghiChu: note || 'Bán trực tiếp tại quầy POS',
      });
      setReceipt(res.data);
      setCart([]);
      setVoucherCode('');
      setNote('');
      loadSkus(kw);
      message.success(`Đã xuất hóa đơn ${res.data.order.maCodeDh} thành công!`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print">
        <PageHeader
          title="Quầy Thu Ngân POS"
          subtitle="Bán hàng trực tiếp tại cửa hàng — trừ tồn kho thời gian thực qua Oracle PKG_BAN_HANG"
          extra={
            <div className="flex items-center gap-2">
              <Tag className="m-0! border-shp-border bg-[#fafafa] text-xs text-shp-muted">
                {visibleSkus.length} SKU
              </Tag>
              {totalItemsInCart > 0 && (
                <Tag color="volcano" className="m-0! text-xs">
                  Đang chọn {totalItemsInCart} đôi
                </Tag>
              )}
            </div>
          }
        />
      </div>

      <div className="no-print grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        {/* Left: Dense SKU Catalog Grid */}
        <div className="shp-card border border-shp-border p-4 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
            <Input
              placeholder="Quét mã SKU hoặc tìm tên giày, màu..."
              prefix={<SearchOutlined className="text-shp-muted" />}
              value={kw}
              onChange={(e) => {
                setKw(e.target.value);
                loadSkus(e.target.value);
              }}
              allowClear
              className="flex-1 sm:max-w-sm"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOnlyInStock(false)}
                className={`cursor-pointer rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  !onlyInStock
                    ? 'border-shp bg-shp-light font-medium text-shp'
                    : 'border-shp-border bg-white text-shp-muted hover:text-shp-text'
                }`}
              >
                Tất cả ({skus.length})
              </button>
              <button
                type="button"
                onClick={() => setOnlyInStock(true)}
                className={`cursor-pointer rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  onlyInStock
                    ? 'border-shp bg-shp-light font-medium text-shp'
                    : 'border-shp-border bg-white text-shp-muted hover:text-shp-text'
                }`}
              >
                Còn hàng ({skus.filter((s) => s.soLuongTon > 0).length})
              </button>
            </div>
          </div>

          {visibleSkus.length === 0 ? (
            <div className="py-12">
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không tìm thấy SKU phù hợp" />
            </div>
          ) : (
            <div className="grid max-h-[calc(100vh-248px)] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {visibleSkus.map((s) => {
                const out = s.soLuongTon <= 0;
                const inCartQty = cartQtyByBt[s.maBt] || 0;
                const lowStock = !out && s.soLuongTon <= s.tonToiThieu;
                return (
                  <button
                    key={s.maBt}
                    type="button"
                    disabled={out}
                    onClick={() => addSkuToBill(s)}
                    className={`relative flex flex-col justify-between gap-2 rounded-sm border p-2.5 text-left transition-all ${
                      out
                        ? 'cursor-not-allowed border-shp-border bg-[#fafafa] opacity-50'
                        : inCartQty > 0
                        ? 'cursor-pointer border-shp bg-shp-light/30 shadow-[0_1px_2px_rgba(238,77,45,0.12)]'
                        : 'cursor-pointer border-shp-border bg-white hover:border-shp hover:shadow-sm'
                    }`}
                  >
                    {inCartQty > 0 && (
                      <span className="absolute top-1.5 right-1.5 rounded-sm bg-shp px-1.5 py-0.5 text-[11px] font-medium leading-none text-white">
                        ×{inCartQty}
                      </span>
                    )}

                    <div className="flex items-start gap-2.5">
                      <img
                        src={s.anhHienThi || FALLBACK_SHOE_IMG}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-sm border border-[#efefef] object-cover"
                      />
                      <div className="min-w-0 flex-1 pr-4">
                        <div className="truncate font-mono text-[11px] text-shp-muted">
                          {s.maSku}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-shp-text">
                          {s.tenSp}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-shp-muted">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: resolveColorDot(s) }}
                        />
                        <span className="truncate">{s.tenMau}</span>
                      </span>
                      <span className="shrink-0 rounded-sm border border-shp-border bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] font-medium text-shp-text">
                        EU {s.sizeEu}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 border-t border-[#f0f0f0] pt-1.5">
                      <span className="text-sm font-medium text-shp">{formatVnd(s.giaBan)}</span>
                      <Tag
                        color={out ? 'error' : lowStock ? 'warning' : 'green'}
                        className="m-0! px-1.5! text-[11px]! leading-4!"
                      >
                        {out ? 'Hết hàng' : `Tồn: ${s.soLuongTon}`}
                      </Tag>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sticky Checkout Panel */}
        <div className="shp-card border border-shp-border p-4 xl:sticky xl:top-[72px] xl:col-span-5">
          <div className="mb-3 flex items-center justify-between border-b border-[#efefef] pb-2.5">
            <div className="flex items-center gap-2">
              <ShoppingCartOutlined className="text-base text-shp" />
              <h2 className="m-0 text-[15px] font-medium text-shp-text">Hóa đơn hiện tại</h2>
              {totalItemsInCart > 0 && (
                <span className="rounded-sm bg-shp-light px-1.5 py-0.5 text-xs font-medium text-shp">
                  {totalItemsInCart} đôi
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <Button size="small" danger type="text" onClick={() => setCart([])}>
                Làm mới hóa đơn
              </Button>
            )}
          </div>

          <div className="space-y-3.5">
            {/* Customer Selector for Loyalty Points */}
            <div>
              <div className="mb-1 text-xs text-shp-muted">Khách hàng tích điểm</div>
              <div className="flex gap-2">
                <Select
                  allowClear
                  showSearch
                  placeholder="Khách lẻ tại quầy (hoặc tìm SĐT tích điểm)"
                  className="flex-1"
                  value={selectedKh}
                  onSearch={loadCustomers}
                  onChange={(val) => setSelectedKh(val || null)}
                  filterOption={false}
                  options={customers.map((c) => ({
                    value: c.maKh,
                    label: `${c.hoTen} — ${c.sdt} (${c.hangThanhVien} • ${c.diemTichLuy}đ)`,
                  }))}
                />
                <Button
                  icon={<UserAddOutlined />}
                  onClick={() => setNewCustOpen(true)}
                  className="shrink-0"
                >
                  + Khách mới
                </Button>
              </div>
            </div>

            {/* Cart Items List */}
            <div>
              {cart.length === 0 ? (
                <div className="rounded-sm border border-dashed border-shp-border bg-[#fafafa] py-8">
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Chọn sản phẩm bên trái để thêm vào hóa đơn"
                    className="m-0!"
                  />
                </div>
              ) : (
                <div className="max-h-60 divide-y divide-[#efefef] overflow-y-auto rounded-sm border border-shp-border bg-white">
                  {cart.map((item) => (
                    <div
                      key={item.maBt}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-[#fffaf8]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-shp-text">
                          {item.tenSp}
                        </div>
                        <div className="truncate text-[11px] text-shp-muted">
                          {item.maSku} · {item.tenMau} / EU {item.sizeEu}
                        </div>
                        <div className="text-xs font-medium text-shp">
                          {formatVnd(item.giaBan)}
                        </div>
                      </div>

                      {/* Clean − qty + stepper */}
                      <div className="inline-flex shrink-0 items-center rounded-sm border border-[#d9d9d9] bg-white">
                        <button
                          type="button"
                          disabled={item.soLuong <= 1}
                          onClick={() => updateBillQty(item.maBt, item.soLuong - 1)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center border-0 bg-transparent text-sm text-[#555] hover:text-shp disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label="Giảm số lượng"
                        >
                          −
                        </button>
                        <span className="w-7 border-x border-[#efefef] text-center text-xs font-medium leading-6 text-shp-text">
                          {item.soLuong}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.soLuong >= item.soLuongTon) {
                              message.warning(`Tồn kho chỉ còn ${item.soLuongTon} đôi`);
                              return;
                            }
                            updateBillQty(item.maBt, item.soLuong + 1);
                          }}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center border-0 bg-transparent text-sm text-[#555] hover:text-shp"
                          aria-label="Tăng số lượng"
                        >
                          +
                        </button>
                      </div>

                      <div className="w-22 shrink-0 text-right text-xs font-medium text-shp-text">
                        {formatVnd(item.giaBan * item.soLuong)}
                      </div>

                      <Button
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => removeFromBill(item.maBt)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Voucher */}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-shp-muted">
                <span className="inline-flex items-center gap-1">
                  <TagOutlined className="text-shp" /> Mã khuyến mãi
                </span>
                {quote?.maCodeApDung && (
                  <span className="font-medium text-shp-green">
                    Đã áp dụng: {quote.maCodeApDung}
                  </span>
                )}
              </div>
              <Select
                allowClear
                showSearch
                placeholder="Áp dụng mã khuyến mãi (nếu có)"
                className="w-full"
                value={voucherCode || undefined}
                onChange={(val) => setVoucherCode(val || '')}
                options={vouchers.map((v) => ({
                  value: v.maCode,
                  label: `${v.maCode} — ${v.tenKm}`,
                }))}
              />
            </div>

            {/* Payment Method Selector (.shp-option buttons) */}
            <div>
              <div className="mb-1.5 text-xs text-shp-muted">Phương thức thu tiền</div>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPayMethod(opt.value)}
                    className={`shp-option w-full! min-w-0! px-2! text-xs! ${
                      payMethod === opt.value ? 'is-active font-medium' : ''
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {payMethod === 'TIEN_MAT' && cart.length > 0 && (
              <div className="grid grid-cols-2 gap-3 rounded-sm border border-shp-border bg-[#fafafa] p-3 text-xs">
                <div>
                  <div className="mb-1 text-shp-muted">Tiền khách đưa</div>
                  <InputNumber
                    min={0}
                    step={50000}
                    value={cashGiven}
                    onChange={(v) => setCashGiven(v || 0)}
                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                    parser={(v) => Number((v || '').replace(/\./g, ''))}
                    className="w-full!"
                  />
                </div>
                <div>
                  <div className="mb-1 text-shp-muted">Tiền thừa trả khách</div>
                  <div className="pt-1.5 text-base font-medium text-shp-green">
                    {formatVnd(changeAmount)}
                  </div>
                </div>
              </div>
            )}

            <Input
              placeholder="Ghi chú hóa đơn tại quầy..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            {/* Total Summary */}
            <div className="space-y-1.5 rounded-sm border border-[#ffd6cc] bg-shp-light p-3.5 text-sm">
              <div className="flex justify-between text-xs text-[#555]">
                <span>Tiền hàng ({totalItemsInCart} sản phẩm)</span>
                <span className="font-medium text-shp-text">
                  {formatVnd(quote?.tienHang || 0)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-shp-green">
                <span>Giảm giá khuyến mãi</span>
                <span className="font-medium">- {formatVnd(quote?.tienGiam || 0)}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#ffd6cc] pt-2">
                <span className="text-sm font-medium text-shp-text">Khách phải trả</span>
                <span className="text-2xl font-medium text-shp">{formatVnd(totalPay)}</span>
              </div>
            </div>

            <Button
              type="primary"
              size="large"
              block
              loading={submitting}
              disabled={cart.length === 0}
              onClick={handlePosCheckout}
              className="h-11! text-[15px]! font-medium!"
            >
              Thanh toán & Xuất hóa đơn
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Create POS Customer Modal */}
      <Modal
        title="Tạo nhanh hồ sơ khách hàng tích điểm tại quầy"
        open={newCustOpen}
        onCancel={() => setNewCustOpen(false)}
        onOk={() => custForm.submit()}
        okText="Lưu khách hàng"
        cancelText="Hủy"
      >
        <Form
          form={custForm}
          layout="vertical"
          onFinish={async (vals) => {
            try {
              const res = await axiosClient.post('/admin/pos/customers', vals);
              message.success(
                'Đã tạo hồ sơ khách hàng (ma_tk = NULL, sau này khách đăng ký Web sẽ tự khớp SĐT)'
              );
              setNewCustOpen(false);
              custForm.resetFields();
              loadCustomers(res.data.sdt);
              setSelectedKh(res.data.maKh);
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <Form.Item name="hoTen" label="Họ tên khách hàng" rules={[{ required: true }]}>
            <Input placeholder="Nguyễn Văn B" />
          </Form.Item>
          <Form.Item
            name="sdt"
            label="Số điện thoại"
            rules={[
              {
                required: true,
                pattern: /^0[0-9]{9,10}$/,
                message: 'SĐT gồm 10-11 số bắt đầu bằng 0',
              },
            ]}
          >
            <Input placeholder="0912345678" />
          </Form.Item>
          <Form.Item name="gioiTinh" label="Giới tính" initialValue="NAM">
            <Select
              options={[
                { value: 'NAM', label: 'Nam' },
                { value: 'NU', label: 'Nữ' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Printable POS Receipt Modal */}
      <Modal
        title={<span className="no-print">Phiếu Hóa Đơn Bán Lẻ Tại Quầy</span>}
        open={!!receipt}
        onCancel={() => setReceipt(null)}
        footer={
          <div className="no-print flex justify-end gap-2">
            <Button key="close" onClick={() => setReceipt(null)}>
              Đóng
            </Button>
            <Button
              key="print"
              type="primary"
              icon={<PrinterOutlined />}
              onClick={() => window.print()}
            >
              In hóa đơn
            </Button>
          </div>
        }
      >
        {receipt && (
          <div className="space-y-3 font-mono text-sm text-shp-text">
            <div className="border-b border-dashed border-[#bbb] pb-2 text-center">
              <div className="text-base font-bold tracking-wide">SHOE STORE GTVT</div>
              <div className="text-xs text-shp-muted">Hóa đơn: {receipt.order.maCodeDh}</div>
              <div className="text-xs text-shp-muted">
                Ngày: {formatDateTime(receipt.order.ngayDat)}
              </div>
            </div>
            <div className="space-y-0.5 text-xs">
              <div>Khách hàng: {receipt.order.tenNguoiNhan}</div>
              <div>Thu ngân: {receipt.summary?.nhanVienXuLy || 'Nhân viên POS'}</div>
            </div>
            <div className="space-y-1.5 border-y border-dashed border-[#bbb] py-2 text-xs">
              {receipt.items.map(({ item }) => (
                <div key={item.maCtdh} className="flex justify-between gap-2">
                  <span>
                    {item.tenSpSnapshot} ({item.mauSacSnapshot}/{item.sizeEuSnapshot}) x
                    {item.soLuong}
                  </span>
                  <span className="shrink-0 font-medium">{formatVnd(item.thanhTien)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Tiền hàng:</span>
                <span>{formatVnd(receipt.order.tienHang)}</span>
              </div>
              <div className="flex justify-between">
                <span>Giảm giá:</span>
                <span>-{formatVnd(receipt.order.tienGiam)}</span>
              </div>
              <div className="flex justify-between border-t border-[#d9d9d9] pt-1.5 text-sm font-bold">
                <span>TỔNG ĐÃ THU ({receipt.order.phuongThucTt}):</span>
                <span className="text-shp">{formatVnd(receipt.order.tongThanhToan)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
