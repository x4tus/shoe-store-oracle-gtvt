import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Empty, Form, Input, Modal, Radio, Select, Spin, Switch, Tag } from 'antd';
import {
  BankOutlined,
  CarOutlined,
  CheckCircleFilled,
  CloseCircleOutlined,
  CreditCardOutlined,
  EnvironmentFilled,
  GiftOutlined,
  PlusOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import VietnamAddressPicker from '../../components/VietnamAddressPicker';
import VoucherPickerModal from '../../components/VoucherPickerModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useVoucherStore } from '../../store/useVoucherStore';
import { FALLBACK_SHOE_IMG, formatVnd, PAYMENT_STATUS_META } from '../../utils/format';

const PAYMENT_OPTIONS = [
  {
    value: 'COD',
    title: 'Thanh toán khi nhận hàng',
    desc: 'Thanh toán tiền mặt cho shipper khi nhận hàng. Kiểm tra giày trước khi thanh toán.',
  },
  {
    value: 'VNPAY',
    title: 'VNPay — Thẻ ATM / Visa / VNPay-QR',
    desc: 'Chuyển hướng trực tiếp sang cổng thanh toán VNPay chính thức, xác thực chữ ký HMAC-SHA512 và đồng bộ trạng thái tự động.',
  },
  {
    value: 'CHUYEN_KHOAN',
    title: 'Chuyển khoản VietQR',
    desc: 'Sinh mã QR VietQR đúng số tiền và nội dung mã đơn hàng tự động ngay sau khi đặt.',
  },
];

const ADDRESS_TYPE_LABELS = {
  NHA_RIENG: 'Nhà riêng',
  VAN_PHONG: 'Văn phòng',
  KHAC: 'Khác',
};

const EMPTY_LOC = {
  tinhThanh: 'Thành phố Hà Nội',
  quanHuyen: '',
  xaPhuong: '',
  duongSoNha: '',
};

export default function CheckoutPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const { items: cartItems, selectedIds, loading: cartLoading, loaded: cartLoaded, fetchCart } = useCartStore();
  const {
    selectedCode,
    selectVoucher,
    clearSelectedVoucher,
    fetchAvailableVouchers,
  } = useVoucherStore();

  const isBuyNow = searchParams.get('mode') === 'buy-now' || Boolean(location.state?.buyNowItem);
  const [buyNowItem, setBuyNowItem] = useState(() => {
    if (location.state?.buyNowItem) return location.state.buyNowItem;
    if (searchParams.get('mode') === 'buy-now') {
      try {
        return JSON.parse(sessionStorage.getItem('shoe_buy_now_item') || 'null');
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    if (location.state?.buyNowItem) {
      setBuyNowItem(location.state.buyNowItem);
      sessionStorage.setItem('shoe_buy_now_item', JSON.stringify(location.state.buyNowItem));
    }
  }, [location.state?.buyNowItem]);

  const [form] = Form.useForm();
  const [addrForm] = Form.useForm();
  const selectedPayment = Form.useWatch('phuongThucTt', form) || 'COD';

  const [addresses, setAddresses] = useState([]);
  const [addressMode, setAddressMode] = useState('saved');
  const [selectedDc, setSelectedDc] = useState(null);
  const [addrPickerOpen, setAddrPickerOpen] = useState(false);
  const [tempSelectedDc, setTempSelectedDc] = useState(null);
  const [addAddrOpen, setAddAddrOpen] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  // Tọa độ & địa giới hành chính chuẩn 3 cấp từ VietnamAddressPicker (OSM + 63 tỉnh thành)
  const [newAddrLoc, setNewAddrLoc] = useState(EMPTY_LOC);
  const [guestAddrLoc, setGuestAddrLoc] = useState(EMPTY_LOC);

  const [voucherCode, setVoucherCode] = useState(selectedCode || '');
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [quote, setQuote] = useState(null);
  const [vnpayConfigured, setVnpayConfigured] = useState(true);
  const [vnpayConfigLoaded, setVnpayConfigLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);
  const [retryingVnpay, setRetryingVnpay] = useState(false);

  const initialQuoteDoneRef = useRef(false);

  // Phân tách rõ 2 luồng:
  // 1) Mua ngay (?mode=buy-now): CHỈ thanh toán đúng 1 sản phẩm đó, không đụng tới giỏ hàng!
  // 2) Thanh toán từ giỏ hàng: lọc đúng các sản phẩm đã tick (selectedIds)
  const validCartItems = useMemo(
    () => (cartItems || []).filter((i) => Number(i.coTheMua) === 1),
    [cartItems]
  );

  const checkoutItems = useMemo(() => {
    if (isBuyNow) {
      return buyNowItem ? [buyNowItem] : [];
    }
    if (validCartItems.length === 0) return [];
    if (selectedIds && selectedIds.length > 0) {
      const selSet = new Set(selectedIds.map(Number));
      const picked = validCartItems.filter((i) => selSet.has(Number(i.maCtgh)));
      if (picked.length > 0) return picked;
    }
    return validCartItems;
  }, [isBuyNow, buyNowItem, validCartItems, selectedIds]);

  const rawSubtotal = useMemo(
    () =>
      checkoutItems.reduce(
        (sum, it) => sum + Number(it.tamTinh ?? Number(it.donGiaHienTai || 0) * Number(it.soLuong || 1)),
        0
      ),
    [checkoutItems]
  );

  const checkoutItemsKey = useMemo(
    () => checkoutItems.map((i) => `${i.maCtgh}:${i.maBt}:${i.soLuong}`).join(','),
    [checkoutItems]
  );

  const loadAddresses = async (preferNewId = null) => {
    if (!user?.maKh) {
      setAddressMode('custom');
      return;
    }
    try {
      const res = await axiosClient.get('/customer/addresses');
      const list = res.data || [];
      setAddresses(list);
      if (list.length > 0) {
        const picked =
          (preferNewId && list.find((a) => a.maDc === preferNewId)) ||
          list.find((a) => a.macDinh === 1) ||
          list[0];
        setSelectedDc(picked.maDc);
        setAddressMode('saved');
      } else {
        setAddressMode('custom');
        form.setFieldsValue({
          tenNguoiNhan: user.hoTen,
          sdtNguoiNhan: user.sdt,
          emailNguoiNhan: user.email,
        });
      }
    } catch {
      setAddressMode('custom');
    }
  };

  useEffect(() => {
    fetchCart();
    fetchAvailableVouchers();
    axiosClient
      .get('/public/payments/vnpay-config')
      .then((res) => {
        setVnpayConfigured(Boolean(res.data?.configured));
      })
      .catch(() => {
        setVnpayConfigured(false);
      })
      .finally(() => {
        setVnpayConfigLoaded(true);
      });
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [user]);

  useEffect(() => {
    if (selectedCode && !voucherCode && !initialQuoteDoneRef.current) {
      setVoucherCode(selectedCode);
    }
  }, [selectedCode]);

  const fetchQuote = async (codeToApply = voucherCode, showToast = false) => {
    if (!checkoutItems || checkoutItems.length === 0) {
      setQuote(null);
      return;
    }
    try {
      const res = await axiosClient.post('/public/checkout/quote', {
        items: checkoutItems.map((i) => ({ maBt: i.maBt, soLuong: i.soLuong })),
        maCodeKm: codeToApply || null,
        hinhThucMua: 'ONLINE',
      });
      setQuote(res.data);
      if (showToast && codeToApply) {
        message.success(`Đã áp dụng mã ${res.data.maCodeApDung}: -${formatVnd(res.data.tienGiam)}`);
      }
    } catch (err) {
      if (showToast) {
        message.error(err.message);
      } else if (codeToApply) {
        message.info(`Mã ${codeToApply} chưa đủ điều kiện áp dụng cho đơn này: ${err.message}`);
      }
      if (codeToApply) {
        setVoucherCode('');
        selectVoucher('');
        try {
          const fallbackRes = await axiosClient.post('/public/checkout/quote', {
            items: checkoutItems.map((i) => ({ maBt: i.maBt, soLuong: i.soLuong })),
            maCodeKm: null,
            hinhThucMua: 'ONLINE',
          });
          setQuote(fallbackRes.data);
        } catch {
          // ignore
        }
      }
    }
  };

  useEffect(() => {
    if (checkoutItems.length > 0) {
      const code = initialQuoteDoneRef.current ? voucherCode : selectedCode || voucherCode;
      initialQuoteDoneRef.current = true;
      if (code !== voucherCode) {
        setVoucherCode(code);
      }
      fetchQuote(code, false);
    } else {
      setQuote(null);
    }
  }, [checkoutItemsKey]);

  const handleApplyVoucher = (code) => {
    const clean = String(code || '').trim().toUpperCase();
    setVoucherCode(clean);
    selectVoucher(clean);
    fetchQuote(clean, Boolean(clean));
    if (!clean) {
      message.info('Đã gỡ mã giảm giá');
    }
  };

  const openAddAddressModal = () => {
    addrForm.resetFields();
    addrForm.setFieldsValue({
      tenNguoiNhan: user?.hoTen || '',
      sdtNguoiNhan: user?.sdt || '',
      loaiDiaChi: 'NHA_RIENG',
      macDinh: addresses.length === 0,
    });
    setNewAddrLoc(EMPTY_LOC);
    setAddAddrOpen(true);
  };

  const handleSaveNewAddress = async (vals) => {
    const tinhThanh = (newAddrLoc.tinhThanh || '').trim();
    const quanHuyen = (newAddrLoc.quanHuyen || '').trim();
    const xaPhuong = (newAddrLoc.xaPhuong || '').trim();
    const duongSoNha = (newAddrLoc.duongSoNha || '').trim();

    if (!tinhThanh || !quanHuyen || !xaPhuong || !duongSoNha) {
      message.warning('Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và Số nhà/Tên đường');
      return;
    }

    setSavingAddr(true);
    try {
      const payload = {
        tenNguoiNhan: vals.tenNguoiNhan,
        sdtNguoiNhan: vals.sdtNguoiNhan,
        loaiDiaChi: vals.loaiDiaChi || 'NHA_RIENG',
        macDinh: Boolean(vals.macDinh),
        tinhThanh,
        quanHuyen,
        xaPhuong,
        duongSoNha,
      };
      const res = await axiosClient.post('/customer/addresses', payload);
      message.success('Đã thêm địa chỉ giao hàng mới');
      setAddAddrOpen(false);
      setAddrPickerOpen(false);
      await loadAddresses(res.data?.maDc);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSavingAddr(false);
    }
  };

  const onSubmitOrder = async (values) => {
    if (checkoutItems.length === 0) {
      message.warning('Không có sản phẩm hợp lệ nào để thanh toán');
      return;
    }

    const pttt = values.phuongThucTt || 'COD';
    const useSavedAddress = Boolean(user?.maKh && addressMode === 'saved' && selectedDc);

    let composedGuestAddress = '';
    if (!useSavedAddress) {
      const tinhThanh = (guestAddrLoc.tinhThanh || '').trim();
      const quanHuyen = (guestAddrLoc.quanHuyen || '').trim();
      const xaPhuong = (guestAddrLoc.xaPhuong || '').trim();
      const duongSoNha = (guestAddrLoc.duongSoNha || '').trim();
      if (!tinhThanh || !quanHuyen || !xaPhuong || !duongSoNha) {
        message.warning('Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và Số nhà/Tên đường trên bản đồ hoặc ô nhập');
        return;
      }
      composedGuestAddress = [duongSoNha, xaPhuong, quanHuyen, tinhThanh].filter(Boolean).join(', ');
    }

    setSubmitting(true);
    try {
      const payload = {
        fromCart: !isBuyNow,
        selectedCartItemIds: isBuyNow ? null : checkoutItems.map((i) => i.maCtgh),
        items: checkoutItems.map((i) => ({ maBt: i.maBt, soLuong: i.soLuong })),
        maCodeKm: quote?.maCodeApDung || null,
        phuongThucTt: pttt,
        ghiChu: values.ghiChu || null,
      };

      if (useSavedAddress) {
        payload.maDc = selectedDc;
        payload.emailNguoiNhan = user.email;
      } else {
        payload.tenNguoiNhan = values.tenNguoiNhan;
        payload.sdtNguoiNhan = values.sdtNguoiNhan;
        payload.emailNguoiNhan = values.emailNguoiNhan;
        payload.diaChiGiaoHang = composedGuestAddress;
      }

      const res = await axiosClient.post('/public/orders/checkout', payload);
      const data = res.data;

      // Xóa voucher đã chọn; nếu mua ngay thì xóa session Buy Now (giữ nguyên giỏ hàng!)
      clearSelectedVoucher();
      sessionStorage.setItem('shoe_last_order_done', String(Date.now()));
      if (isBuyNow) {
        sessionStorage.removeItem('shoe_buy_now_item');
      } else {
        await fetchCart();
      }

      // VNPay thật: dùng location.replace để bấm Back không quay lại trang thanh toán rỗng!
      if (pttt === 'VNPAY' && data?.vnpayPaymentUrl) {
        message.loading('Đang chuyển hướng sang cổng thanh toán VNPay...', 2);
        window.location.replace(data.vnpayPaymentUrl);
        return;
      }

      setCreatedOrder(data);
      message.success(`Đặt hàng thành công! Mã đơn: ${data.order.maCodeDh}`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Chỉ dành cho xác nhận chuyển khoản VietQR (CHUYEN_KHOAN) — tuyệt đối không dùng cho VNPay
  const handleConfirmBankTransfer = async () => {
    if (!createdOrder || createdOrder.order?.phuongThucTt !== 'CHUYEN_KHOAN') return;
    setConfirmingTransfer(true);
    try {
      const res = await axiosClient.post('/public/payments/simulate-callback', {
        maCodeDh: createdOrder.order.maCodeDh,
        phuongThuc: 'CHUYEN_KHOAN',
      });
      setCreatedOrder(res.data);
      message.success('Đã ghi nhận chuyển khoản VietQR thành công!');
    } catch (err) {
      message.error(err.message);
    } finally {
      setConfirmingTransfer(false);
    }
  };

  const handleGoVnpayGateway = async (maDh, existingUrl) => {
    if (existingUrl) {
      window.location.href = existingUrl;
      return;
    }
    setRetryingVnpay(true);
    try {
      const res = await axiosClient.post(`/public/payments/vnpay-url/${maDh}`);
      if (res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        message.error('Không lấy được đường dẫn thanh toán VNPay');
      }
    } catch (err) {
      message.error(err.message);
    } finally {
      setRetryingVnpay(false);
    }
  };

  // Chặn chưa đăng nhập truy cập /thanh-toan
  if (!user) {
    return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />;
  }

  // ==================== MÀN HÌNH HOÀN TẤT ĐƠN HÀNG ====================
  if (createdOrder) {
    const ord = createdOrder.order;
    const isVietQr = ord.phuongThucTt === 'CHUYEN_KHOAN';
    const isVnpay = ord.phuongThucTt === 'VNPAY';
    const isPaid = ord.trangThaiTt === 'DA_THANH_TOAN';

    return (
      <div className="shp-container py-6">
        <div className="max-w-3xl mx-auto shp-card overflow-hidden">
          <div className="shp-airmail" />

          <div className="p-6 space-y-5">
            {/* Header thành công */}
            <div className="text-center pb-5 border-b border-shp-border space-y-2">
              <CheckCircleFilled className="text-5xl text-shp-green" />
              <h1 className="text-xl font-medium text-shp-text m-0">Đặt hàng thành công!</h1>
              <div className="text-sm text-shp-muted">
                Mã đơn hàng: <strong className="text-shp-text font-medium">{ord.maCodeDh}</strong> • Phương thức:{' '}
                <strong className="text-shp-text font-medium">{ord.phuongThucTt}</strong>
              </div>
              <div className="text-2xl text-shp font-medium">{formatVnd(ord.tongThanhToan)}</div>
            </div>

            {/* Thông tin người nhận */}
            <div className="p-4 rounded-sm bg-shp-bg/70 border border-shp-border text-sm space-y-1.5">
              <div className="flex flex-wrap gap-2">
                <span className="text-shp-muted w-40 shrink-0">Người nhận:</span>
                <span className="font-medium text-shp-text">
                  {ord.tenNguoiNhan} ({ord.sdtNguoiNhan})
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-shp-muted w-40 shrink-0">Địa chỉ nhận hàng:</span>
                <span className="text-shp-text flex-1">{ord.diaChiGiaoHang}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-shp-muted w-40 shrink-0">Trạng thái thanh toán:</span>
                <Tag color={PAYMENT_STATUS_META[ord.trangThaiTt]?.color || 'default'} className="m-0">
                  {PAYMENT_STATUS_META[ord.trangThaiTt]?.label || ord.trangThaiTt}
                </Tag>
              </div>
            </div>

            {/* Khu vực chuyển khoản VietQR */}
            {isVietQr && !isPaid && (
              <div className="p-5 rounded-sm bg-shp-light/40 border border-shp/30 space-y-4">
                <div className="text-sm font-medium text-shp-text flex items-center justify-center gap-2">
                  <QrcodeOutlined className="text-shp text-lg" />
                  <span>QUÉT MÃ VIETQR ĐỂ CHUYỂN KHOẢN NGÂN HÀNG</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                  <div className="text-center">
                    {createdOrder.vietQrUrl ? (
                      <img
                        src={createdOrder.vietQrUrl}
                        alt="Mã chuyển khoản VietQR"
                        className="w-60 mx-auto rounded-sm border border-shp-border bg-white p-2"
                      />
                    ) : (
                      <div className="py-8 text-xs text-shp-muted border border-dashed border-shp-border rounded-sm bg-white">
                        Vui lòng chuyển khoản theo thông tin bên cạnh
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-shp-border rounded-sm p-4 text-sm space-y-2">
                    <div className="flex items-center gap-1.5 text-xs uppercase font-medium text-shp-muted pb-1 border-b border-shp-border">
                      <BankOutlined className="text-shp" /> Thông tin chuyển khoản
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-shp-muted">Số tiền:</span>
                      <strong className="text-shp">{formatVnd(ord.tongThanhToan)}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-shp-muted">Nội dung CK:</span>
                      <strong className="font-mono text-shp-text">{ord.maCodeDh}</strong>
                    </div>
                    <div className="text-xs text-shp-muted pt-1">
                      Số tiền và nội dung chuyển khoản đã được tích hợp sẵn trong mã VietQR. Sau khi chuyển khoản thành
                      công, đơn hàng sẽ được xác nhận ngay.
                    </div>
                    <div className="pt-2">
                      <Button
                        size="small"
                        loading={confirmingTransfer}
                        onClick={handleConfirmBankTransfer}
                        className="w-full"
                      >
                        Tôi đã chuyển khoản VietQR
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VNPay thật nếu chưa tự chuyển hướng */}
            {isVnpay && !isPaid && (
              <div className="p-5 rounded-sm bg-shp-light/40 border border-shp/30 text-center space-y-3">
                <div className="text-sm font-medium text-shp-text">
                  Đơn hàng đang chờ thanh toán qua cổng VNPay
                </div>
                <Button
                  type="primary"
                  size="large"
                  icon={<CreditCardOutlined />}
                  loading={retryingVnpay}
                  onClick={() => handleGoVnpayGateway(ord.maDh, createdOrder.vnpayPaymentUrl)}
                >
                  Thanh toán ngay qua cổng VNPay
                </Button>
              </div>
            )}

            {isPaid && (
              <div className="p-3.5 rounded-sm bg-shp-green/10 border border-shp-green/30 text-shp-green text-sm text-center font-medium">
                <CheckCircleFilled className="mr-1.5" />
                Đơn hàng đã được thanh toán thành công!
              </div>
            )}

            {/* Điều hướng sau khi đặt */}
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {user?.maKh ? (
                <Button type="primary" size="large" onClick={() => navigate('/tai-khoan?tab=orders')}>
                  Xem Đơn Mua của tôi
                </Button>
              ) : (
                <Button
                  type="primary"
                  size="large"
                  onClick={() =>
                    navigate(`/tra-cuu-don?maCodeDh=${ord.maCodeDh}&sdt=${encodeURIComponent(ord.sdtNguoiNhan || '')}`)
                  }
                >
                  Theo dõi Timeline đơn hàng
                </Button>
              )}
              <Button size="large" onClick={() => navigate('/san-pham')}>
                Tiếp tục mua sắm
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Chặn hiển thị trang thanh toán rỗng khi nhấn Back hoặc khi chưa tải xong giỏ hàng
  if (!isBuyNow && (!cartLoaded || cartLoading)) {
    return (
      <div className="shp-container py-20 text-center">
        <Spin size="large" tip="Đang tải thông tin thanh toán..." />
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    const recentlyOrdered = Number(sessionStorage.getItem('shoe_last_order_done') || 0);
    if (recentlyOrdered && Date.now() - recentlyOrdered < 5 * 60 * 1000) {
      sessionStorage.removeItem('shoe_last_order_done');
      return <Navigate to="/tai-khoan?tab=orders" replace />;
    }
    return <Navigate to={isBuyNow ? '/san-pham' : '/gio-hang'} replace />;
  }

  const currentAddr = addresses.find((a) => a.maDc === selectedDc) || addresses[0];
  const totalQty = checkoutItems.reduce((sum, it) => sum + Number(it.soLuong || 0), 0);
  const activePaymentMeta = PAYMENT_OPTIONS.find((p) => p.value === selectedPayment) || PAYMENT_OPTIONS[0];
  const isFreeShip = (quote?.phiVanChuyen ?? 0) === 0;
  const isPartialCheckout =
    !isBuyNow && validCartItems.length > 0 && checkoutItems.length < validCartItems.length;

  return (
    <div className="shp-container py-5 space-y-3">
      {/* Banner nhắc luồng Mua Ngay riêng biệt */}
      {isBuyNow && buyNowItem && (
        <div className="shp-card px-5 py-2.5 border-l-2 border-shp bg-[#fff8f6] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-shp-text">
            <Tag color="volcano" className="mr-1.5!">MUA NGAY</Tag>
            Bạn đang thanh toán trực tiếp sản phẩm <strong>{buyNowItem.tenSp}</strong> (Giỏ hàng hiện tại của bạn được giữ nguyên không bị ảnh hưởng).
          </span>
          <Link to={`/san-pham/${buyNowItem.slug}`} className="text-[#05a]! hover:underline">
            Quay lại sản phẩm
          </Link>
        </div>
      )}

      {isPartialCheckout && (
        <div className="shp-card px-5 py-2.5 border border-shp/20 bg-[#fffefb] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-shp-text">
            Đang thanh toán <strong>{checkoutItems.length}</strong> / {validCartItems.length} sản phẩm bạn đã chọn từ
            Giỏ hàng. Các sản phẩm còn lại vẫn được giữ nguyên trong giỏ.
          </span>
          <Link to="/gio-hang" className="text-[#05a] hover:underline">
            Quay lại Giỏ hàng
          </Link>
        </div>
      )}

      <Form
        form={form}
        layout="vertical"
        initialValues={{ phuongThucTt: 'COD' }}
        onFinish={onSubmitOrder}
        className="space-y-3"
      >
        {/* 1. KHỐI ĐỊA CHỈ NHẬN HÀNG (dải thư airmail + Sổ địa chỉ / Bản đồ thật OSM) */}
        <div className="shp-card overflow-hidden">
          <div className="shp-airmail" />
          <div className="px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-base font-medium text-shp flex items-center gap-2">
                <EnvironmentFilled />
                <span>Địa Chỉ Nhận Hàng</span>
              </div>

              {user?.maKh && (
                <div className="flex items-center gap-3 text-xs">
                  {addressMode === 'saved' && addresses.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={openAddAddressModal}
                        className="text-shp hover:underline cursor-pointer bg-transparent border-0 inline-flex items-center gap-1"
                      >
                        <PlusOutlined /> Thêm địa chỉ mới
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTempSelectedDc(selectedDc);
                          setAddrPickerOpen(true);
                        }}
                        className="text-[#05a] hover:underline cursor-pointer bg-transparent border-0 font-medium"
                      >
                        Thay đổi
                      </button>
                    </>
                  ) : (
                    <>
                      {addresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAddressMode('saved')}
                          className="text-[#05a] hover:underline cursor-pointer bg-transparent border-0"
                        >
                          Chọn từ Sổ địa chỉ ({addresses.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openAddAddressModal}
                        className="text-shp hover:underline cursor-pointer bg-transparent border-0 inline-flex items-center gap-1"
                      >
                        <PlusOutlined /> Lưu vào Sổ địa chỉ
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {user?.maKh && addressMode === 'saved' && currentAddr ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <div className="font-medium text-shp-text shrink-0">
                  {currentAddr.tenNguoiNhan}{' '}
                  <span className="font-medium">({currentAddr.sdtNguoiNhan})</span>
                </div>
                <div className="text-shp-text flex-1 min-w-60">
                  {currentAddr.duongSoNha}, {currentAddr.xaPhuong}, {currentAddr.quanHuyen}, {currentAddr.tinhThanh}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {currentAddr.macDinh === 1 && (
                    <span className="text-[11px] text-shp border border-shp px-1.5 py-0.5 rounded-sm leading-none">
                      Mặc Định
                    </span>
                  )}
                  {currentAddr.loaiDiaChi && (
                    <span className="text-[11px] text-shp-muted border border-shp-border px-1.5 py-0.5 rounded-sm leading-none">
                      {ADDRESS_TYPE_LABELS[currentAddr.loaiDiaChi] || currentAddr.loaiDiaChi}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-3">
                  <Form.Item
                    name="tenNguoiNhan"
                    label="Họ tên người nhận"
                    rules={[{ required: true, message: 'Nhập họ tên người nhận' }]}
                    className="mb-2!"
                  >
                    <Input placeholder="Nguyễn Văn An" />
                  </Form.Item>
                  <Form.Item
                    name="sdtNguoiNhan"
                    label="Số điện thoại nhận hàng"
                    rules={[
                      { required: true, message: 'Nhập số điện thoại' },
                      { pattern: /^0[0-9]{9,10}$/, message: 'SĐT gồm 10-11 chữ số bắt đầu bằng 0' },
                    ]}
                    className="mb-2!"
                  >
                    <Input placeholder="0901112233" />
                  </Form.Item>
                  <Form.Item
                    name="emailNguoiNhan"
                    label="Email nhận thông báo đơn"
                    rules={[{ type: 'email', message: 'Email không hợp lệ' }]}
                    className="mb-2!"
                  >
                    <Input placeholder="email@gmail.com (tùy chọn)" />
                  </Form.Item>
                </div>

                {/* Bộ chọn 63 Tỉnh/Thành + Bản đồ OpenStreetMap cho Guest / Nhập địa chỉ khác */}
                <VietnamAddressPicker
                  value={guestAddrLoc}
                  onChange={setGuestAddrLoc}
                  compact
                />
              </div>
            )}
          </div>
        </div>

        {/* 2. KHỐI BẢNG SẢN PHẨM */}
        <div className="shp-card overflow-hidden">
          <div className="px-6 py-4 border-b border-shp-border grid grid-cols-12 items-center text-xs text-shp-muted">
            <div className="col-span-12 md:col-span-6 text-base font-medium text-shp-text">Sản phẩm</div>
            <div className="hidden md:block md:col-span-2 text-right">Đơn giá</div>
            <div className="hidden md:block md:col-span-2 text-center">Số lượng</div>
            <div className="hidden md:block md:col-span-2 text-right">Thành tiền</div>
          </div>

          <div className="px-6 py-2.5 border-b border-shp-border/60 flex items-center gap-2 text-xs">
            <span className="bg-shp text-white text-[11px] px-2 py-0.5 rounded-[2px] font-medium leading-none">
              ShoeStore
            </span>
            <span className="font-medium text-shp-text">Đơn hàng bán trực tiếp từ hệ thống ShoeStore GTVT</span>
          </div>

          {checkoutItems.length === 0 ? (
            <div className="py-10 text-center">
              <Empty description="Giỏ hàng hiện chưa có sản phẩm nào để thanh toán" />
              <Button type="primary" className="mt-3" onClick={() => navigate('/san-pham')}>
                Chọn mua sản phẩm
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-shp-border/60">
              {checkoutItems.map((it) => {
                const unitPrice = it.donGiaHienTai ?? Number(it.tamTinh || 0) / Math.max(1, it.soLuong || 1);
                return (
                  <div
                    key={it.maCtgh}
                    className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-12 md:items-center gap-3 text-sm"
                  >
                    <div className="md:col-span-6 flex items-center gap-3 min-w-0">
                      <img
                        src={it.anhUrl || FALLBACK_SHOE_IMG}
                        alt={it.tenSp}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SHOE_IMG;
                        }}
                        className="w-12 h-12 rounded-sm object-cover border border-shp-border shrink-0 bg-shp-bg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-shp-text truncate">{it.tenSp}</div>
                        <div className="text-xs text-shp-muted">
                          {it.tenTh ? `${it.tenTh} • ` : ''}Loại: {it.tenMau}, Size EU {it.sizeEu}
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2 flex justify-between md:justify-end text-shp-muted md:text-shp-text text-xs md:text-sm">
                      <span className="md:hidden">Đơn giá:</span>
                      <span>{formatVnd(unitPrice)}</span>
                    </div>

                    <div className="md:col-span-2 flex justify-between md:justify-center text-xs md:text-sm text-shp-text">
                      <span className="md:hidden text-shp-muted">Số lượng:</span>
                      <span>{it.soLuong}</span>
                    </div>

                    <div className="md:col-span-2 flex justify-between md:justify-end text-sm font-medium text-shp-text">
                      <span className="md:hidden text-xs font-normal text-shp-muted">Thành tiền:</span>
                      <span>{formatVnd(it.tamTinh)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Lời nhắn & Đơn vị vận chuyển */}
          <div className="border-t border-dashed border-shp-border bg-[#fafdff] px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-6 flex items-center gap-3">
              <span className="text-sm text-shp-text shrink-0">Lời nhắn:</span>
              <Form.Item name="ghiChu" className="mb-0! flex-1">
                <Input placeholder="Lưu ý cho Người bán (giao giờ hành chính, gọi trước khi đến...)" />
              </Form.Item>
            </div>

            <div className="md:col-span-6 md:border-l md:border-dashed md:border-shp-border md:pl-5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-shp-green font-medium flex items-center gap-1.5">
                  <CarOutlined /> Phương thức vận chuyển: Giao Hàng Tiêu Chuẩn
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isFreeShip ? (
                    <>
                      <span className="text-[11px] bg-shp-green/10 text-shp-green border border-shp-green/30 px-1.5 py-0.5 rounded-sm font-medium">
                        Freeship
                      </span>
                      <span className="text-shp-green font-medium">0 ₫</span>
                    </>
                  ) : (
                    <span className="font-medium text-shp-text">{formatVnd(quote?.phiVanChuyen || 0)}</span>
                  )}
                </div>
              </div>
              <div className="text-xs text-shp-muted">
                Miễn phí vận chuyển cho đơn từ 2.000.000 ₫ • Nhận hàng dự kiến trong 2–4 ngày
              </div>
            </div>
          </div>

          <div className="border-t border-dashed border-shp-border bg-[#fafdff] px-6 py-3 flex justify-end items-center gap-4 text-sm">
            <span className="text-shp-muted">Tổng số tiền ({totalQty} sản phẩm):</span>
            <span className="text-lg text-shp font-medium">{formatVnd(quote?.tienHang ?? rawSubtotal)}</span>
          </div>
        </div>

        {/* 3. KHỐI SHOESTORE VOUCHER */}
        <div className="shp-card px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-medium text-shp-text">
            <GiftOutlined className="text-shp text-lg" />
            <span>ShoeStore Voucher</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {quote?.maCodeApDung ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 bg-shp-soft border border-shp/35 text-shp px-2.5 py-1 rounded-[2px] font-medium">
                  <span className="font-mono">{quote.maCodeApDung}</span>
                  <span>: -{formatVnd(quote.tienGiam)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyVoucher('')}
                  className="text-shp-muted hover:text-shp cursor-pointer bg-transparent border-0 inline-flex items-center gap-1"
                >
                  <CloseCircleOutlined /> Bỏ mã
                </button>
              </div>
            ) : (
              <span className="text-xs text-shp-muted">Chưa áp dụng mã giảm giá</span>
            )}

            <Button
              type="primary"
              ghost
              size="small"
              disabled={checkoutItems.length === 0}
              onClick={() => setVoucherModalOpen(true)}
            >
              {quote?.maCodeApDung ? 'Đổi Voucher' : 'Chọn Voucher'}
            </Button>
          </div>
        </div>

        {/* 4. KHỐI PHƯƠNG THỨC THANH TOÁN & TỔNG KẾT ĐẶT HÀNG */}
        <div className="shp-card overflow-hidden">
          <div className="px-6 py-5 border-b border-shp-border space-y-3.5">
            {/* Hidden bound Form.Item preserving exact phuongThucTt value */}
            <Form.Item name="phuongThucTt" hidden>
              <Input />
            </Form.Item>

            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="text-base font-medium text-shp-text flex items-center gap-2 shrink-0 md:w-52">
                <CreditCardOutlined className="text-shp" />
                <span>Phương thức thanh toán</span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => form.setFieldValue('phuongThucTt', opt.value)}
                    className={`shp-option ${selectedPayment === opt.value ? 'is-active' : ''}`}
                  >
                    {opt.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-shp-bg/70 border border-shp-border/70 px-4 py-2.5 rounded-sm text-xs text-shp-muted flex items-center gap-2">
              <SafetyCertificateOutlined className="text-shp-green text-sm shrink-0" />
              <span>
                <strong className="text-shp-text font-medium">{activePaymentMeta.title}:</strong>{' '}
                {activePaymentMeta.desc}
              </span>
            </div>

            {selectedPayment === 'VNPAY' && vnpayConfigLoaded && !vnpayConfigured && (
              <Alert
                type="info"
                showIcon
                message="Cổng thanh toán VNPay thật chưa được cấu hình khóa Merchant/Sandbox"
                description={
                  <span className="text-xs">
                    Vui lòng thiết lập biến môi trường <code>VNPAY_TMN_CODE</code> và{' '}
                    <code>VNPAY_HASH_SECRET</code> trong file <code>.env</code> (đăng ký miễn phí tại{' '}
                    <a
                      href="https://sandbox.vnpayment.vn/devreg/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#05a] underline"
                    >
                      sandbox.vnpayment.vn/devreg/
                    </a>{' '}
                    hoặc VNPay Merchant) rồi khởi động lại Backend để chuyển hướng trực tiếp tới cổng VNPay.
                  </span>
                }
              />
            )}
          </div>

          {/* Tổng tiền căn phải kiểu Shopee */}
          <div className="bg-[#fffefb] px-6 py-5">
            <div className="max-w-sm ml-auto space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-shp-muted">
                <span>Tổng tiền hàng</span>
                <span className="text-shp-text">{formatVnd(quote?.tienHang ?? rawSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-shp-muted">
                <span>Phí vận chuyển</span>
                <span className={isFreeShip ? 'text-shp-green' : 'text-shp-text'}>
                  {isFreeShip ? 'Miễn phí (0 ₫)' : formatVnd(quote?.phiVanChuyen || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between text-shp-muted">
                <span>
                  Tổng cộng Voucher giảm giá {quote?.maCodeApDung ? `(${quote.maCodeApDung})` : ''}
                </span>
                <span className="text-shp-green">- {formatVnd(quote?.tienGiam || 0)}</span>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-dashed border-shp-border">
                <span className="text-shp-muted">Tổng thanh toán</span>
                <span className="text-2xl text-shp font-medium">
                  {formatVnd(quote?.tongThanhToan ?? rawSubtotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Thanh xác nhận đặt hàng */}
          <div className="bg-[#fffefb] border-t border-dashed border-shp-border px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-shp-muted">
              Nhấn &quot;Đặt hàng&quot; đồng nghĩa với việc bạn đồng ý tuân theo Điều khoản ShoeStore
            </span>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={submitting}
              disabled={checkoutItems.length === 0}
              className="h-11! px-14! text-sm! font-medium"
            >
              {selectedPayment === 'VNPAY' ? 'Đặt hàng & Thanh toán VNPay' : 'Đặt hàng'}
            </Button>
          </div>
        </div>
      </Form>

      {/* Modal Chọn địa chỉ từ Sổ địa chỉ */}
      <Modal
        title="Địa Chỉ Của Tôi"
        open={addrPickerOpen}
        onCancel={() => setAddrPickerOpen(false)}
        footer={[
          <Button
            key="custom"
            onClick={() => {
              setAddrPickerOpen(false);
              setAddressMode('custom');
              form.setFieldsValue({
                tenNguoiNhan: user?.hoTen || '',
                sdtNguoiNhan: user?.sdt || '',
                emailNguoiNhan: user?.email || '',
              });
            }}
          >
            Nhập địa chỉ khác
          </Button>,
          <Button key="add" icon={<PlusOutlined />} onClick={openAddAddressModal}>
            Thêm địa chỉ mới
          </Button>,
          <Button
            key="ok"
            type="primary"
            onClick={() => {
              if (tempSelectedDc) {
                setSelectedDc(tempSelectedDc);
                setAddressMode('saved');
              }
              setAddrPickerOpen(false);
            }}
          >
            Xác nhận
          </Button>,
        ]}
      >
        <Radio.Group
          value={tempSelectedDc}
          onChange={(e) => setTempSelectedDc(e.target.value)}
          className="w-full divide-y divide-shp-border"
        >
          {addresses.map((dc) => (
            <label key={dc.maDc} className="flex items-start gap-2.5 py-3 cursor-pointer">
              <Radio value={dc.maDc} className="mt-0.5" />
              <div className="flex-1 min-w-0 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-shp-text">{dc.tenNguoiNhan}</span>
                  <span className="text-shp-muted">| {dc.sdtNguoiNhan}</span>
                </div>
                <div className="text-xs text-shp-muted mt-0.5">
                  {dc.duongSoNha}, {dc.xaPhuong}, {dc.quanHuyen}, {dc.tinhThanh}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  {dc.macDinh === 1 && (
                    <span className="text-[11px] text-shp border border-shp px-1.5 py-0.5 rounded-sm leading-none">
                      Mặc định
                    </span>
                  )}
                  <span className="text-[11px] text-shp-muted border border-shp-border px-1.5 py-0.5 rounded-sm leading-none">
                    {ADDRESS_TYPE_LABELS[dc.loaiDiaChi] || dc.loaiDiaChi}
                  </span>
                </div>
              </div>
            </label>
          ))}
        </Radio.Group>
      </Modal>

      {/* Modal Thêm địa chỉ mới (63 Tỉnh/Thành + Bản đồ OpenStreetMap) */}
      <Modal
        title="Thêm địa chỉ giao hàng mới"
        open={addAddrOpen}
        width={720}
        onCancel={() => setAddAddrOpen(false)}
        onOk={() => addrForm.submit()}
        confirmLoading={savingAddr}
        okText="Hoàn thành"
        cancelText="Trở lại"
      >
        <Form form={addrForm} layout="vertical" onFinish={handleSaveNewAddress}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Form.Item
              name="tenNguoiNhan"
              label="Họ và tên"
              rules={[{ required: true, message: 'Nhập họ tên người nhận' }]}
            >
              <Input placeholder="Nguyễn Văn An" />
            </Form.Item>
            <Form.Item
              name="sdtNguoiNhan"
              label="Số điện thoại"
              rules={[
                { required: true, message: 'Nhập số điện thoại' },
                { pattern: /^0[0-9]{9,10}$/, message: 'SĐT gồm 10-11 chữ số bắt đầu bằng 0' },
              ]}
            >
              <Input placeholder="0901112233" />
            </Form.Item>
            <Form.Item name="loaiDiaChi" label="Loại địa chỉ">
              <Select
                options={[
                  { value: 'NHA_RIENG', label: 'Nhà riêng' },
                  { value: 'VAN_PHONG', label: 'Văn phòng' },
                  { value: 'KHAC', label: 'Khác' },
                ]}
              />
            </Form.Item>
            <Form.Item name="macDinh" label="Đặt làm địa chỉ mặc định" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>

          {addAddrOpen && (
            <VietnamAddressPicker
              value={newAddrLoc}
              onChange={setNewAddrLoc}
              compact={false}
            />
          )}
        </Form>
      </Modal>

      {/* Modal chọn / lưu Voucher */}
      <VoucherPickerModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        subtotal={rawSubtotal}
        appliedCode={voucherCode}
        onApply={handleApplyVoucher}
        mode="select"
      />
    </div>
  );
}
