import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  App,
  Button,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Progress,
  Rate,
  Select,
  Switch,
  Tag,
  Timeline,
  Upload,
} from 'antd';
import {
  CameraOutlined,
  ClockCircleOutlined,
  CreditCardOutlined,
  CrownFilled,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  GiftOutlined,
  InfoCircleOutlined,
  LockOutlined,
  PlusOutlined,
  RedoOutlined,
  SearchOutlined,
  StarFilled,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import VietnamAddressPicker from '../../components/VietnamAddressPicker';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useVoucherStore } from '../../store/useVoucherStore';
import {
  FALLBACK_SHOE_IMG,
  formatDate,
  formatDateTime,
  formatVnd,
  formatVoucherCountdown,
  MEMBER_TIER_META,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  VN_MOBILE_REGEX,
} from '../../utils/format';

const ORDER_STATUS_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
  { key: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { key: 'DANG_GIAO', label: 'Đang giao' },
  { key: 'HOAN_THANH', label: 'Hoàn thành' },
  { key: 'DA_HUY', label: 'Đã hủy' },
  { key: 'TRA_HANG', label: 'Trả hàng' },
];

const ADDRESS_TYPE_LABELS = {
  NHA_RIENG: 'Nhà riêng',
  VAN_PHONG: 'Văn phòng',
  KHAC: 'Khác',
};

const RATE_DESC = ['Tệ', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Tuyệt vời'];

const EMPTY_LOC = {
  tinhThanh: 'Thành phố Hà Nội',
  quanHuyen: '',
  xaPhuong: '',
  duongSoNha: '',
};

export default function AccountPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, refreshMe } = useAuthStore();
  const { items: cartItems, addItem, fetchCart } = useCartStore();
  const {
    availableVouchers,
    claimedCodes,
    selectedCode,
    fetchAvailableVouchers,
    syncForUser,
    claimVoucher,
    claimAllAvailable,
    selectVoucher,
  } = useVoucherStore();

  const [orders, setOrders] = useState([]);
  const [orderDetailsMap, setOrderDetailsMap] = useState({});
  const [orderStatusTab, setOrderStatusTab] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [rebuyingId, setRebuyingId] = useState(null);
  const [payingVnpayId, setPayingVnpayId] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
  const [addrLoc, setAddrLoc] = useState(EMPTY_LOC);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrForm] = Form.useForm();

  const [manualVoucherCode, setManualVoucherCode] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [cancelModal, setCancelModal] = useState({ open: false, maDh: null });
  const [cancelForm] = Form.useForm();

  const [reviewModal, setReviewModal] = useState({ open: false, item: null, maSp: null, maDh: null });
  const [reviewForm] = Form.useForm();
  const [reviewImageUrl, setReviewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  const [profileForm] = Form.useForm();
  const [passForm] = Form.useForm();

  const validTabs = user?.maKh
    ? ['profile', 'addresses', 'password', 'orders', 'vouchers']
    : ['profile', 'password', 'vouchers'];
  const tabParam = searchParams.get('tab');
  const activeSection = validTabs.includes(tabParam) ? tabParam : 'profile';

  const switchSection = (key) => {
    if (key === 'profile') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: key });
    }
  };

  const hydrateOrderDetails = async (orderList) => {
    if (!orderList || orderList.length === 0) return;
    const targets = orderList.slice(0, 15);
    const results = await Promise.allSettled(
      targets.map((o) => axiosClient.get(`/customer/orders/${o.maDh}`).then((res) => [o.maDh, res.data]))
    );
    const patch = {};
    results.forEach((r) => {
      if (r.status === 'fulfilled' && r.value[1]) {
        patch[r.value[0]] = r.value[1];
      }
    });
    if (Object.keys(patch).length > 0) {
      setOrderDetailsMap((prev) => ({ ...prev, ...patch }));
    }
  };

  const loadOrders = () => {
    if (!user?.maKh) return;
    axiosClient
      .get('/customer/orders')
      .then((res) => {
        const list = res.data || [];
        setOrders(list);
        hydrateOrderDetails(list);
      })
      .catch(() => {});
  };

  const loadAddresses = () => {
    if (!user?.maKh) return;
    axiosClient
      .get('/customer/addresses')
      .then((res) => setAddresses(res.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (user) {
      refreshMe();
      profileForm.setFieldsValue({ hoTen: user.hoTen, sdt: user.sdt });
      loadOrders();
      loadAddresses();
      syncForUser(user.maTk);
      fetchAvailableVouchers();
      fetchCart();
    }
  }, []);

  useEffect(() => {
    if (activeSection !== 'vouchers') return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeSection]);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({ hoTen: user.hoTen, sdt: user.sdt });
    }
  }, [user?.hoTen, user?.sdt]);

  const statusCounts = useMemo(() => {
    const counts = { ALL: orders.length };
    orders.forEach((o) => {
      counts[o.trangThai] = (counts[o.trangThai] || 0) + 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const kw = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusTab !== 'ALL' && o.trangThai !== orderStatusTab) return false;
      if (!kw) return true;
      if ((o.maCodeDh || '').toLowerCase().includes(kw)) return true;
      const detail = orderDetailsMap[o.maDh];
      if (detail?.items?.some((it) => (it.item?.tenSpSnapshot || '').toLowerCase().includes(kw))) {
        return true;
      }
      return false;
    });
  }, [orders, orderStatusTab, orderSearch, orderDetailsMap]);

  const claimedVouchers = useMemo(
    () =>
      availableVouchers.filter((v) =>
        claimedCodes.includes(String(v.maCode || '').toUpperCase())
      ),
    [availableVouchers, claimedCodes]
  );

  const unclaimedVouchers = useMemo(
    () =>
      availableVouchers.filter(
        (v) => !claimedCodes.includes(String(v.maCode || '').toUpperCase())
      ),
    [availableVouchers, claimedCodes]
  );

  if (!user) {
    return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />;
  }

  const openOrderDetail = async (maDh) => {
    if (orderDetailsMap[maDh]) {
      setSelectedOrder(orderDetailsMap[maDh]);
      setDrawerOpen(true);
    }
    try {
      const res = await axiosClient.get(`/customer/orders/${maDh}`);
      setSelectedOrder(res.data);
      setOrderDetailsMap((prev) => ({ ...prev, [maDh]: res.data }));
      setDrawerOpen(true);
    } catch (err) {
      message.error(err.message);
    }
  };

  const openReviewForItem = (item, maSp, maDh) => {
    reviewForm.setFieldsValue({ soSao: 5, noiDung: '' });
    setReviewImageUrl('');
    setReviewModal({ open: true, item, maSp, maDh });
  };

  const handlePayVnpay = async (maDh) => {
    setPayingVnpayId(maDh);
    try {
      const res = await axiosClient.post(`/public/payments/vnpay-url/${maDh}`);
      if (res.data?.paymentUrl) {
        message.loading('Đang chuyển hướng sang cổng thanh toán VNPay...', 2);
        window.location.href = res.data.paymentUrl;
      } else {
        message.error('Không lấy được đường dẫn thanh toán VNPay');
      }
    } catch (err) {
      message.error(err.message || 'Không thể khởi tạo thanh toán VNPay');
    } finally {
      setPayingVnpayId(null);
    }
  };

  const handleBuyAgain = async (maDh) => {
    setRebuyingId(maDh);
    try {
      let detail = orderDetailsMap[maDh];
      if (!detail) {
        const res = await axiosClient.get(`/customer/orders/${maDh}`);
        detail = res.data;
        setOrderDetailsMap((prev) => ({ ...prev, [maDh]: detail }));
      }
      const orderItems = detail?.items || [];
      if (orderItems.length === 0) {
        navigate('/san-pham');
        return;
      }
      let addedCount = 0;
      let firstSlug = null;
      for (const entry of orderItems) {
        if (!firstSlug && entry.slug) firstSlug = entry.slug;
        const maBt = entry.item?.maBt;
        if (!maBt) continue;
        try {
          await addItem(maBt, 1);
          addedCount += 1;
        } catch {
          // Biến thể có thể đã hết hàng
        }
      }
      if (addedCount > 0) {
        message.success(`Đã thêm ${addedCount} sản phẩm vào giỏ hàng`);
        navigate('/gio-hang');
      } else {
        message.warning('Các sản phẩm trong đơn hiện đã hết hàng');
        navigate(firstSlug ? `/san-pham/${firstSlug}` : '/san-pham');
      }
    } catch (err) {
      message.error(err.message);
    } finally {
      setRebuyingId(null);
    }
  };

  const handleUploadReviewImage = async ({ file, onSuccess, onError }) => {
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axiosClient.post('/customer/reviews/upload', formData);
      const url = res.data?.url || '';
      setReviewImageUrl(url);
      message.success('Đã tải ảnh đánh giá lên');
      onSuccess?.(res.data);
    } catch (err) {
      message.error(err.message || 'Không tải được ảnh lên');
      onError?.(err);
    } finally {
      setUploadingImg(false);
    }
  };

  const openAddAddressModal = () => {
    setEditingAddr(null);
    addrForm.resetFields();
    addrForm.setFieldsValue({
      tenNguoiNhan: user.hoTen,
      sdtNguoiNhan: user.sdt,
      loaiDiaChi: 'NHA_RIENG',
      macDinh: addresses.length === 0,
    });
    setAddrLoc(EMPTY_LOC);
    setAddrModalOpen(true);
  };

  const openEditAddressModal = (dc) => {
    setEditingAddr(dc);
    addrForm.setFieldsValue({
      tenNguoiNhan: dc.tenNguoiNhan,
      sdtNguoiNhan: dc.sdtNguoiNhan,
      loaiDiaChi: dc.loaiDiaChi || 'NHA_RIENG',
      macDinh: dc.macDinh === 1,
    });
    setAddrLoc({
      tinhThanh: dc.tinhThanh || '',
      quanHuyen: dc.quanHuyen || '',
      xaPhuong: dc.xaPhuong || '',
      duongSoNha: dc.duongSoNha || '',
    });
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (vals) => {
    const tinhThanh = (addrLoc.tinhThanh || '').trim();
    const quanHuyen = (addrLoc.quanHuyen || '').trim();
    const xaPhuong = (addrLoc.xaPhuong || '').trim();
    const duongSoNha = (addrLoc.duongSoNha || '').trim();

    if (!tinhThanh || !quanHuyen || !xaPhuong || !duongSoNha) {
      message.warning('Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và Số nhà/Tên đường');
      return;
    }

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

    setSavingAddr(true);
    try {
      if (editingAddr) {
        await axiosClient.put(`/customer/addresses/${editingAddr.maDc}`, payload);
        message.success('Đã cập nhật địa chỉ');
      } else {
        await axiosClient.post('/customer/addresses', payload);
        message.success('Đã thêm địa chỉ');
      }
      setAddrModalOpen(false);
      setEditingAddr(null);
      loadAddresses();
    } catch (err) {
      message.error(err.message);
    } finally {
      setSavingAddr(false);
    }
  };

  const handleUseVoucherNow = (code) => {
    selectVoucher(code);
    message.success(`Đã chọn mã ${code}!`);
    if (cartItems && cartItems.length > 0) {
      navigate('/gio-hang');
    } else {
      navigate('/san-pham');
    }
  };

  const handleManualSaveVoucher = () => {
    const code = manualVoucherCode.trim().toUpperCase();
    if (!code) {
      message.warning('Vui lòng nhập mã giảm giá');
      return;
    }
    const added = claimVoucher(code);
    if (added) {
      message.success(`Đã lưu mã ${code} vào Kho Voucher!`);
    } else {
      message.info(`Mã ${code} đã có trong Kho Voucher của bạn`);
    }
    setManualVoucherCode('');
  };

  const renderVoucherTicket = (v, isClaimed) => {
    const minOrder = Number(v.donToiThieu || 0);
    const totalQuota = Number(v.soLuongToiDa || 0);
    const remaining =
      v.soLuongConLai !== undefined && v.soLuongConLai !== null
        ? Math.max(0, Number(v.soLuongConLai))
        : Math.max(0, totalQuota - Number(v.soLuongDaDung || 0));
    const countdown = formatVoucherCountdown(v.hetHanLuc, v.ngayKetThuc, nowMs);
    const isEligible = v.duDieuKien !== false && !countdown.expired && remaining > 0;
    const isSelected = String(selectedCode || '').toUpperCase() === String(v.maCode || '').toUpperCase();
    const badgeText =
      v.loaiGiam === 'PHAN_TRAM'
        ? `-${v.giaTriGiam}%`
        : `-${Math.round(Number(v.giaTriGiam || 0) / 1000)}K`;

    return (
      <div
        key={v.maKm}
        className={`shp-voucher border transition-colors ${
          isSelected ? 'border-shp ring-1 ring-shp/25' : 'border-shp-border'
        } ${!isEligible ? 'opacity-65 bg-[#fafafa]' : ''}`}
      >
        <div className={`shp-voucher-left w-[96px]! ${!isEligible ? 'grayscale opacity-75' : ''}`}>
          <span className="text-[10px] uppercase tracking-wider text-white/85">ShoeStore</span>
          <span className="text-lg font-bold leading-tight mt-0.5">{badgeText}</span>
          <span className="text-[10px] bg-white/20 px-1.5 py-[1px] rounded-[2px] mt-1 font-mono">
            {v.maCode}
          </span>
        </div>

        <div className="flex-1 min-w-0 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium text-shp-text line-clamp-1">{v.tenKm}</span>
              {v.chiDanhChoKhachMoi && (
                <Tag color="gold" className="m-0! text-[10px]! leading-tight">
                  Khách mới (≤{v.soNgayTaiKhoanToiDa || 7} ngày)
                </Tag>
              )}
              {isSelected && (
                <Tag color="volcano" className="m-0! text-[10px]! leading-tight">
                  Đang chọn
                </Tag>
              )}
            </div>
            <div className="text-xs text-shp-muted">
              Đơn tối thiểu {formatVnd(minOrder)}
              {v.giamToiDa ? ` · Giảm tối đa ${formatVnd(v.giamToiDa)}` : ''}
              {` · Tối đa ${v.gioiHanMoiKhach || 1} lượt/khách`}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
              <span className={`font-medium flex items-center gap-1 ${countdown.urgent ? 'text-shp' : 'text-black/55'}`}>
                <ClockCircleOutlined /> {countdown.text}
              </span>
              <span className="text-black/45">
                Còn {remaining}/{totalQuota} lượt
              </span>
              {v.conLuotCuaToi !== undefined && v.conLuotCuaToi !== null && (
                <span className={v.conLuotCuaToi > 0 ? 'text-emerald-700' : 'text-red-600'}>
                  Của bạn: {v.conLuotCuaToi}/{v.gioiHanMoiKhach || 1}
                </span>
              )}
            </div>
            {!isEligible && (
              <div className="text-[11px] text-shp flex items-start gap-1 leading-snug">
                <InfoCircleOutlined className="mt-0.5 shrink-0" />
                <span>{v.lyDoKhongDuDieuKien || (countdown.expired ? 'Mã đã hết hạn' : 'Mã đã hết lượt')}</span>
              </div>
            )}
          </div>

          <div className="shrink-0">
            {!isEligible ? (
              <Tag icon={<LockOutlined />} color="default" className="m-0!">
                Không đủ ĐK
              </Tag>
            ) : isClaimed ? (
              <Button
                type="primary"
                size="small"
                onClick={() => handleUseVoucherNow(v.maCode)}
              >
                Dùng ngay
              </Button>
            ) : (
              <Button
                type="primary"
                ghost
                size="small"
                onClick={() => {
                  const added = claimVoucher(v.maCode);
                  if (added) {
                    message.success(`Đã lưu mã ${v.maCode} vào Kho Voucher!`);
                  }
                }}
              >
                Lưu
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const canPayOrderWithVnpay = (ord) =>
    ord &&
    ord.phuongThucTt === 'VNPAY' &&
    ord.trangThaiTt === 'CHUA_THANH_TOAN' &&
    ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(ord.trangThai);

  const points = Number(user.diemTichLuy || 0);
  const nextMilestone = points < 50 ? 50 : points < 150 ? 150 : 300;
  const pct = Math.min(100, Math.round((points / nextMilestone) * 100));
  const tierMeta = MEMBER_TIER_META[user.hangThanhVien];

  return (
    <div className="shp-container py-5">
      <div className="flex flex-col md:flex-row gap-5 items-start">
        {/* LEFT SIDEBAR (~210px kiểu Tài khoản của tôi Shopee) */}
        <aside className="w-full md:w-[210px] shrink-0 space-y-4">
          {/* Avatar + tên + Sửa hồ sơ */}
          <div className="pb-4 border-b border-shp-border">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-shp-soft border border-shp/20 text-shp flex items-center justify-center text-lg font-medium shrink-0 overflow-hidden">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.hoTen} className="w-full h-full object-cover" />
                ) : (
                  (user.hoTen || 'U').trim().charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-shp-text truncate">{user.hoTen}</div>
                <button
                  type="button"
                  onClick={() => switchSection('profile')}
                  className="text-xs text-shp-muted hover:text-shp inline-flex items-center gap-1 mt-0.5 cursor-pointer bg-transparent border-0 p-0"
                >
                  <EditOutlined /> Sửa Hồ Sơ
                </button>
              </div>
            </div>

            {/* Thẻ hạng thành viên & điểm tích lũy gọn gàng */}
            {user.maKh && (
              <div className="shp-card p-3 mt-3 space-y-2 border border-shp-border/70">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-shp-text">
                    <CrownFilled className="text-shp-yellow" />
                    <Tag color={tierMeta?.color || 'gold'} className="m-0 text-[11px] leading-tight">
                      {tierMeta?.label || user.hangThanhVien || 'Thành viên'}
                    </Tag>
                  </span>
                  <span className="text-xs font-medium text-shp">{points} điểm</span>
                </div>
                <Progress percent={pct} size="small" strokeColor="#ee4d2d" showInfo={false} />
                <div className="text-[11px] text-shp-muted leading-snug">
                  Mốc tiếp theo: <strong>{nextMilestone}đ</strong> (1đ / 100.000₫ đơn hoàn thành)
                </div>
              </div>
            )}
          </div>

          {/* Menu điều hướng dọc */}
          <nav className="flex md:flex-col gap-1 overflow-x-auto shp-scroll-x pb-1 md:pb-0">
            <div className="hidden md:flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-shp-text">
              <UserOutlined className="text-[#05a] text-base" />
              <span>Tài Khoản Của Tôi</span>
            </div>

            <button
              type="button"
              onClick={() => switchSection('profile')}
              className={`flex items-center gap-2 md:pl-8 pr-3 py-2 text-sm rounded-sm cursor-pointer bg-transparent border-0 text-left shrink-0 transition-colors ${
                activeSection === 'profile' ? 'text-shp font-medium' : 'text-shp-text/80 hover:text-shp'
              }`}
            >
              <UserOutlined className="md:hidden" />
              <span>Hồ Sơ</span>
            </button>

            {user.maKh && (
              <button
                type="button"
                onClick={() => switchSection('addresses')}
                className={`flex items-center gap-2 md:pl-8 pr-3 py-2 text-sm rounded-sm cursor-pointer bg-transparent border-0 text-left shrink-0 transition-colors ${
                  activeSection === 'addresses' ? 'text-shp font-medium' : 'text-shp-text/80 hover:text-shp'
                }`}
              >
                <EnvironmentOutlined className="md:hidden" />
                <span>Địa Chỉ</span>
                {addresses.length > 0 && (
                  <span className="text-xs text-shp-muted">({addresses.length})</span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => switchSection('password')}
              className={`flex items-center gap-2 md:pl-8 pr-3 py-2 text-sm rounded-sm cursor-pointer bg-transparent border-0 text-left shrink-0 transition-colors ${
                activeSection === 'password' ? 'text-shp font-medium' : 'text-shp-text/80 hover:text-shp'
              }`}
            >
              <LockOutlined className="md:hidden" />
              <span>Đổi Mật Khẩu</span>
            </button>

            {user.maKh && (
              <button
                type="button"
                onClick={() => switchSection('orders')}
                className={`flex items-center gap-2 px-2 py-2 md:mt-1 text-sm rounded-sm cursor-pointer bg-transparent border-0 text-left shrink-0 transition-colors ${
                  activeSection === 'orders' ? 'text-shp font-medium' : 'text-shp-text hover:text-shp'
                }`}
              >
                <FileTextOutlined className="text-[#05a] text-base" />
                <span>Đơn Mua</span>
                {orders.length > 0 && (
                  <span className="ml-auto text-xs bg-shp-soft text-shp px-1.5 py-0.5 rounded-sm font-medium leading-none">
                    {orders.length}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => switchSection('vouchers')}
              className={`flex items-center gap-2 px-2 py-2 text-sm rounded-sm cursor-pointer bg-transparent border-0 text-left shrink-0 transition-colors ${
                activeSection === 'vouchers' ? 'text-shp font-medium' : 'text-shp-text hover:text-shp'
              }`}
            >
              <GiftOutlined className="text-shp text-base" />
              <span>Kho Voucher</span>
              {claimedVouchers.length > 0 && (
                <span className="ml-auto text-xs bg-shp-soft text-shp px-1.5 py-0.5 rounded-sm font-medium leading-none">
                  {claimedVouchers.length}
                </span>
              )}
            </button>
          </nav>
        </aside>

        {/* RIGHT PANEL */}
        <div className="flex-1 min-w-0 w-full">
          {/* ===================== TAB ĐƠN MUA ===================== */}
          {activeSection === 'orders' && user.maKh && (
            <div className="space-y-3">
              {/* Thanh Tab trạng thái đơn ngang kiểu Shopee */}
              <div className="shp-card flex overflow-x-auto shp-scroll-x border-b border-shp-border">
                {ORDER_STATUS_TABS.map((t) => {
                  const active = orderStatusTab === t.key;
                  const count = statusCounts[t.key] || 0;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setOrderStatusTab(t.key)}
                      className={`flex-1 min-w-fit px-4 py-3.5 text-sm whitespace-nowrap cursor-pointer bg-transparent border-0 border-b-2 transition-colors ${
                        active
                          ? 'border-shp text-shp font-medium'
                          : 'border-transparent text-shp-text hover:text-shp'
                      }`}
                    >
                      {t.label}
                      {count > 0 && (
                        <span className={`ml-1 text-xs ${active ? 'text-shp' : 'text-shp-muted'}`}>({count})</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Thanh tìm kiếm đơn hàng */}
              <div className="bg-[#eaeaea] rounded-sm px-3.5 py-2 flex items-center gap-2">
                <SearchOutlined className="text-shp-muted" />
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Bạn có thể tìm kiếm theo Mã đơn hàng hoặc Tên sản phẩm..."
                  className="flex-1 bg-transparent border-0 outline-none text-sm text-shp-text placeholder:text-black/40"
                />
                {orderSearch && (
                  <button
                    type="button"
                    onClick={() => setOrderSearch('')}
                    className="text-xs text-shp-muted hover:text-shp cursor-pointer bg-transparent border-0"
                  >
                    Xóa
                  </button>
                )}
              </div>

              {/* Danh sách thẻ đơn hàng */}
              {filteredOrders.length === 0 ? (
                <div className="shp-card py-16 text-center">
                  <Empty description="Chưa có đơn hàng nào trong mục này" />
                  <Button type="primary" className="mt-4" onClick={() => navigate('/san-pham')}>
                    Mua sắm ngay
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((o) => {
                    const detail = orderDetailsMap[o.maDh];
                    const orderItems = detail?.items || [];
                    const unreviewedItems = orderItems.filter((it) => it.maSp && !it.daDanhGia);
                    const showVnpayBtn = canPayOrderWithVnpay(o);

                    return (
                      <div key={o.maDh} className="shp-card overflow-hidden">
                        {/* Header đơn hàng */}
                        <div className="px-5 py-3 border-b border-shp-border flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <FileTextOutlined className="text-shp" />
                            <span className="font-medium text-shp-text text-sm">{o.maCodeDh}</span>
                            <span className="text-shp-muted">•</span>
                            <span className="text-shp-muted">{formatDateTime(o.ngayDat)}</span>
                            <span className="text-shp-muted">•</span>
                            <span className="text-shp-muted">
                              {o.hinhThucMua === 'TAI_QUAY' ? 'Mua tại quầy' : 'Đặt Online'} ({o.phuongThucTt})
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <Tag color={PAYMENT_STATUS_META[o.trangThaiTt]?.color || 'default'} className="m-0">
                              {PAYMENT_STATUS_META[o.trangThaiTt]?.label || o.trangThaiTt}
                            </Tag>
                            <span className="text-shp-border">|</span>
                            <span className="text-shp font-medium uppercase text-xs tracking-wide">
                              {ORDER_STATUS_META[o.trangThai]?.label || o.trangThai}
                            </span>
                          </div>
                        </div>

                        {/* Danh sách sản phẩm trong đơn */}
                        <div
                          onClick={() => openOrderDetail(o.maDh)}
                          className="px-5 divide-y divide-shp-border/70 cursor-pointer hover:bg-shp-bg/30 transition-colors"
                        >
                          {orderItems.length > 0 ? (
                            orderItems.map(({ item }) => (
                              <div key={item.maCtdh} className="py-3.5 flex items-center justify-between gap-4">
                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                  <img
                                    src={item.anhSnapshot || FALLBACK_SHOE_IMG}
                                    alt={item.tenSpSnapshot}
                                    onError={(e) => {
                                      e.currentTarget.src = FALLBACK_SHOE_IMG;
                                    }}
                                    className="w-[72px] h-[72px] rounded-sm object-cover border border-shp-border shrink-0 bg-shp-bg"
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="text-sm text-shp-text line-clamp-1">{item.tenSpSnapshot}</div>
                                    <div className="text-xs text-shp-muted">
                                      Phân loại hàng: {item.mauSacSnapshot}, Size EU {item.sizeEuSnapshot}
                                    </div>
                                    <div className="text-xs text-shp-text">x{item.soLuong}</div>
                                  </div>
                                </div>
                                <div className="text-sm text-shp font-medium shrink-0">
                                  {formatVnd(item.thanhTien)}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="py-4 flex items-center justify-between gap-4 text-sm">
                              <div className="text-shp-muted">
                                Đơn hàng <strong className="text-shp-text font-medium">{o.maCodeDh}</strong> — Tiền hàng:{' '}
                                {formatVnd(o.tienHang)}
                                {Number(o.phiVanChuyen || 0) > 0 ? ` • Ship: ${formatVnd(o.phiVanChuyen)}` : ''}
                              </div>
                              <span className="text-xs text-[#05a]">Nhấn để xem sản phẩm</span>
                            </div>
                          )}
                        </div>

                        {/* Footer tổng tiền + nút thao tác */}
                        <div className="px-5 py-4 bg-[#fffefb] border-t border-dashed border-shp-border space-y-3">
                          <div className="flex flex-wrap items-baseline justify-end gap-3">
                            {Number(o.tienGiam || 0) > 0 && (
                              <span className="text-xs text-shp-green">
                                Đã giảm {formatVnd(o.tienGiam)}
                                {o.maKhuyenMai ? ` (${o.maKhuyenMai})` : ''}
                              </span>
                            )}
                            <span className="text-sm text-shp-text">Thành tiền:</span>
                            <span className="text-xl text-shp font-medium">{formatVnd(o.tongThanhToan)}</span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs text-shp-muted">
                              {showVnpayBtn
                                ? 'Đơn hàng chưa hoàn tất thanh toán qua cổng VNPay'
                                : o.trangThai === 'HOAN_THANH'
                                  ? unreviewedItems.length > 0
                                    ? 'Đơn hàng đã hoàn thành — hãy đánh giá sản phẩm để chia sẻ cảm nhận!'
                                    : 'Cảm ơn bạn đã mua sắm tại ShoeStore!'
                                  : o.trangThai === 'CHO_XAC_NHAN'
                                    ? 'Đơn hàng đang chờ cửa hàng xác nhận'
                                    : 'Nhấn Xem chi tiết để theo dõi lịch sử vận chuyển'}
                            </span>

                            <div className="flex flex-wrap items-center gap-2">
                              {showVnpayBtn && (
                                <Button
                                  type="primary"
                                  icon={<CreditCardOutlined />}
                                  loading={payingVnpayId === o.maDh}
                                  onClick={() => handlePayVnpay(o.maDh)}
                                >
                                  Thanh toán VNPay
                                </Button>
                              )}

                              {o.trangThai === 'HOAN_THANH' && unreviewedItems.length > 0 && (
                                <Button
                                  type="primary"
                                  icon={<StarFilled />}
                                  onClick={() => {
                                    if (unreviewedItems.length === 1) {
                                      const u = unreviewedItems[0];
                                      openReviewForItem(u.item, u.maSp, o.maDh);
                                    } else {
                                      openOrderDetail(o.maDh);
                                    }
                                  }}
                                >
                                  Đánh giá
                                </Button>
                              )}

                              {['HOAN_THANH', 'DA_HUY', 'TRA_HANG'].includes(o.trangThai) && (
                                <Button
                                  type={unreviewedItems.length === 0 ? 'primary' : 'default'}
                                  icon={<RedoOutlined />}
                                  loading={rebuyingId === o.maDh}
                                  onClick={() => handleBuyAgain(o.maDh)}
                                >
                                  Mua lại
                                </Button>
                              )}

                              {o.trangThai === 'CHO_XAC_NHAN' && (
                                <Button
                                  danger
                                  onClick={() => setCancelModal({ open: true, maDh: o.maDh })}
                                >
                                  Hủy đơn
                                </Button>
                              )}

                              <Button onClick={() => openOrderDetail(o.maDh)}>Xem chi tiết</Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB KHO VOUCHER ===================== */}
          {activeSection === 'vouchers' && (
            <div className="space-y-4">
              <div className="shp-card p-6 space-y-5">
                <div className="pb-4 border-b border-shp-border flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-lg font-medium text-shp-text m-0">Kho Voucher</h1>
                    <p className="text-xs text-shp-muted mt-1 mb-0">
                      Quản lý mã giảm giá đã lưu và săn thêm ưu đãi đang mở tại ShoeStore
                    </p>
                  </div>
                  <span className="text-xs text-shp-muted">
                    Đã lưu: <strong className="text-shp">{claimedVouchers.length}</strong> mã
                  </span>
                </div>

                {/* Thanh nhập & lưu mã nhanh kiểu Shopee */}
                <div className="bg-[#f8f8f8] px-4 py-3.5 rounded-sm flex flex-wrap items-center justify-center gap-2.5">
                  <span className="text-sm text-shp-text font-medium shrink-0">Mã Voucher</span>
                  <Input
                    value={manualVoucherCode}
                    onChange={(e) => setManualVoucherCode(e.target.value.toUpperCase())}
                    onPressEnter={handleManualSaveVoucher}
                    placeholder="Nhập mã voucher tại đây (VD: CHAOBANMOI, VIP15...)"
                    className="max-w-sm!"
                  />
                  <Button
                    type="primary"
                    disabled={!manualVoucherCode.trim()}
                    onClick={handleManualSaveVoucher}
                  >
                    Lưu
                  </Button>
                </div>

                {/* Phần 1: Kho Voucher đã lưu */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium uppercase text-shp-text m-0">
                      Kho Voucher đã lưu ({claimedVouchers.length})
                    </h2>
                    {selectedCode && (
                      <span className="text-xs text-shp-muted">
                        Đang chọn áp dụng: <strong className="text-shp font-mono">{selectedCode}</strong>
                      </span>
                    )}
                  </div>

                  {claimedVouchers.length === 0 ? (
                    <div className="py-10 bg-[#fafafa] border border-dashed border-shp-border rounded-sm text-center">
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="Bạn chưa lưu mã giảm giá nào trong Kho Voucher"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {claimedVouchers.map((v) => renderVoucherTicket(v, true))}
                    </div>
                  )}
                </div>
              </div>

              {/* Phần 2: Săn thêm mã giảm giá */}
              <div className="shp-card p-6 space-y-4">
                <div className="pb-3 border-b border-shp-border flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-medium text-shp m-0 flex items-center gap-2">
                      <GiftOutlined /> Săn thêm mã giảm giá ({unclaimedVouchers.length})
                    </h2>
                    <p className="text-xs text-shp-muted mt-0.5 mb-0">
                      Bấm Lưu để thêm mã vào ví cá nhân và dùng ngay khi thanh toán
                    </p>
                  </div>

                  {unclaimedVouchers.length > 0 && (
                    <Button
                      type="primary"
                      ghost
                      size="small"
                      onClick={() => {
                        const count = claimAllAvailable();
                        if (count > 0) {
                          message.success(`Đã lưu tất cả ${count} mã giảm giá vào Kho Voucher!`);
                        } else {
                          message.info('Bạn đã lưu toàn bộ mã đang mở!');
                        }
                      }}
                    >
                      Lưu tất cả
                    </Button>
                  )}
                </div>

                {unclaimedVouchers.length === 0 ? (
                  <div className="py-8 text-center text-xs text-shp-muted">
                    {availableVouchers.length === 0
                      ? 'Hiện chưa có chương trình khuyến mãi nào đang mở.'
                      : 'Tuyệt vời! Bạn đã lưu toàn bộ mã giảm giá đang mở của ShoeStore.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {unclaimedVouchers.map((v) => renderVoucherTicket(v, false))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== TAB HỒ SƠ ===================== */}
          {activeSection === 'profile' && (
            <div className="shp-card p-6">
              <div className="pb-4 mb-6 border-b border-shp-border">
                <h1 className="text-lg font-medium text-shp-text m-0">Hồ Sơ Của Tôi</h1>
                <p className="text-xs text-shp-muted mt-1 mb-0">
                  Quản lý thông tin hồ sơ để bảo mật tài khoản
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <Form
                  form={profileForm}
                  layout="vertical"
                  className="lg:col-span-7"
                  onFinish={async (vals) => {
                    try {
                      await axiosClient.put('/customer/profile', vals);
                      await refreshMe();
                      message.success('Đã cập nhật hồ sơ');
                    } catch (err) {
                      message.error(err.message);
                    }
                  }}
                >
                  <div className="mb-4 pb-3 border-b border-shp-border/60 text-sm flex items-center justify-between">
                    <span className="text-shp-muted">Email đăng nhập</span>
                    <span className="font-medium text-shp-text">{user.email}</span>
                  </div>

                  <Form.Item
                    name="hoTen"
                    label="Họ và tên"
                    rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                  >
                    <Input placeholder="Nguyễn Văn An" />
                  </Form.Item>

                  <Form.Item
                    name="sdt"
                    label="Số điện thoại"
                    rules={[
                      { required: true, message: 'Vui lòng nhập số điện thoại' },
                      { pattern: VN_MOBILE_REGEX, message: 'SĐT phải là số di động Việt Nam hợp lệ (10 chữ số)' },
                    ]}
                  >
                    <Input placeholder="0901112233" maxLength={10} />
                  </Form.Item>

                  <Button type="primary" htmlType="submit" className="px-8!">
                    Lưu
                  </Button>
                </Form>

                {/* Cột phải tóm tắt thành viên */}
                <div className="lg:col-span-5 lg:border-l lg:border-shp-border lg:pl-8 flex flex-col items-center text-center space-y-3">
                  <div className="w-24 h-24 rounded-full bg-shp-soft border border-shp/20 text-shp flex items-center justify-center text-3xl font-medium overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.hoTen} className="w-full h-full object-cover" />
                    ) : (
                      (user.hoTen || 'U').trim().charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="text-base font-medium text-shp-text">{user.hoTen}</div>
                    <div className="text-xs text-shp-muted mt-0.5">{user.email}</div>
                  </div>

                  {user.maKh && (
                    <div className="w-full p-3.5 bg-shp-bg/70 border border-shp-border rounded-sm text-left space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-shp-muted">Hạng thành viên</span>
                        <Tag color={tierMeta?.color || 'gold'} className="m-0">
                          {tierMeta?.label || user.hangThanhVien || 'Thành viên'}
                        </Tag>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-shp-muted">Điểm tích lũy</span>
                        <strong className="text-shp">{points} điểm</strong>
                      </div>
                      <Progress percent={pct} size="small" strokeColor="#ee4d2d" showInfo={false} />
                      <div className="text-[11px] text-shp-muted">
                        Tự động cộng 1 điểm / 100.000₫ khi đơn hàng HOÀN THÀNH (50: Bạc • 150: Vàng • 300: Kim Cương)
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB ĐỊA CHỈ ===================== */}
          {activeSection === 'addresses' && user.maKh && (
            <div className="shp-card p-6">
              <div className="pb-4 mb-2 border-b border-shp-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-medium text-shp-text m-0">Địa Chỉ Của Tôi</h1>
                  <p className="text-xs text-shp-muted mt-0.5 mb-0">
                    Quản lý sổ địa chỉ giao hàng nhanh tại Thành phố Hà Nội với bản đồ định vị chính xác
                  </p>
                </div>
                <Button type="primary" icon={<PlusOutlined />} onClick={openAddAddressModal}>
                  Thêm địa chỉ mới
                </Button>
              </div>

              {addresses.length === 0 ? (
                <div className="py-12 text-center">
                  <Empty description="Bạn chưa lưu địa chỉ giao hàng nào" />
                </div>
              ) : (
                <div className="divide-y divide-shp-border">
                  {addresses.map((dc) => (
                    <div
                      key={dc.maDc}
                      className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1 text-sm min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-shp-text">{dc.tenNguoiNhan}</span>
                          <span className="text-shp-border">|</span>
                          <span className="text-shp-muted">{dc.sdtNguoiNhan}</span>
                        </div>
                        <div className="text-xs text-shp-muted">
                          {dc.duongSoNha}
                        </div>
                        <div className="text-xs text-shp-muted">
                          {dc.xaPhuong}, {dc.quanHuyen}, {dc.tinhThanh}
                        </div>
                        <div className="flex items-center gap-1.5 pt-1">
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

                      <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => openEditAddressModal(dc)}
                            className="text-[#05a] hover:underline cursor-pointer bg-transparent border-0 p-0"
                          >
                            Cập nhật
                          </button>
                          <Popconfirm
                            title="Xóa địa chỉ này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                            onConfirm={async () => {
                              try {
                                await axiosClient.delete(`/customer/addresses/${dc.maDc}`);
                                message.success('Đã xóa địa chỉ');
                                loadAddresses();
                              } catch (err) {
                                message.error(err.message);
                              }
                            }}
                          >
                            <button
                              type="button"
                              className="text-shp hover:underline cursor-pointer bg-transparent border-0 p-0"
                            >
                              Xóa
                            </button>
                          </Popconfirm>
                        </div>

                        <Button
                          size="small"
                          disabled={dc.macDinh === 1}
                          onClick={async () => {
                            try {
                              await axiosClient.put(`/customer/addresses/${dc.maDc}/default`);
                              message.success('Đã đặt làm địa chỉ mặc định');
                              loadAddresses();
                            } catch (err) {
                              message.error(err.message);
                            }
                          }}
                        >
                          Thiết lập mặc định
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB ĐỔI MẬT KHẨU ===================== */}
          {activeSection === 'password' && (
            <div className="shp-card p-6">
              <div className="pb-4 mb-6 border-b border-shp-border">
                <h1 className="text-lg font-medium text-shp-text m-0">Đổi Mật Khẩu</h1>
                <p className="text-xs text-shp-muted mt-1 mb-0">
                  Để bảo mật tài khoản, vui lòng không chia sẻ mật khẩu cho người khác
                </p>
              </div>

              <Form
                form={passForm}
                layout="vertical"
                className="max-w-md"
                onFinish={async (vals) => {
                  try {
                    await axiosClient.put('/customer/profile/password', {
                      oldPassword: vals.oldPassword,
                      newPassword: vals.newPassword,
                    });
                    passForm.resetFields();
                    message.success('Đổi mật khẩu thành công!');
                  } catch (err) {
                    message.error(err.message);
                  }
                }}
              >
                <Form.Item
                  name="oldPassword"
                  label="Mật khẩu hiện tại"
                  rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                >
                  <Input.Password placeholder="Nhập mật khẩu hiện tại" />
                </Form.Item>
                <Form.Item
                  name="newPassword"
                  label="Mật khẩu mới (tối thiểu 6 ký tự)"
                  rules={[
                    { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                    { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
                  ]}
                >
                  <Input.Password placeholder="Nhập mật khẩu mới" />
                </Form.Item>
                <Form.Item
                  name="confirmPassword"
                  label="Xác nhận mật khẩu mới"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('newPassword') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                      },
                    }),
                  ]}
                >
                  <Input.Password placeholder="Nhập lại mật khẩu mới" />
                </Form.Item>
                <Button type="primary" htmlType="submit" className="px-8!">
                  Xác nhận
                </Button>
              </Form>
            </div>
          )}
        </div>
      </div>

      {/* ===================== ORDER DETAIL & TIMELINE DRAWER ===================== */}
      <Drawer
        title={
          selectedOrder ? (
            <div className="flex items-center justify-between gap-2 pr-4">
              <span className="font-medium text-shp-text">Chi tiết đơn hàng {selectedOrder.order.maCodeDh}</span>
              <span className="text-xs font-medium text-shp uppercase">
                {ORDER_STATUS_META[selectedOrder.order.trangThai]?.label || selectedOrder.order.trangThai}
              </span>
            </div>
          ) : (
            'Chi tiết đơn hàng'
          )
        }
        width={620}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        {selectedOrder && (
          <div className="space-y-5">
            {/* Thông tin giao hàng & thanh toán */}
            <div className="p-4 rounded-sm bg-shp-bg/70 border border-shp-border text-sm space-y-1.5">
              <div>
                <span className="text-shp-muted">Người nhận: </span>
                <strong className="font-medium text-shp-text">
                  {selectedOrder.order.tenNguoiNhan} ({selectedOrder.order.sdtNguoiNhan})
                </strong>
              </div>
              <div>
                <span className="text-shp-muted">Địa chỉ: </span>
                <span className="text-shp-text">{selectedOrder.order.diaChiGiaoHang || 'Mua tại quầy'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-shp-muted">Thanh toán:</span>
                <Tag color={PAYMENT_STATUS_META[selectedOrder.order.trangThaiTt]?.color || 'default'} className="m-0">
                  {PAYMENT_STATUS_META[selectedOrder.order.trangThaiTt]?.label || selectedOrder.order.trangThaiTt}
                </Tag>
                <span className="text-xs text-shp-muted">({selectedOrder.order.phuongThucTt})</span>
                {canPayOrderWithVnpay(selectedOrder.order) && (
                  <Button
                    type="primary"
                    size="small"
                    icon={<CreditCardOutlined />}
                    loading={payingVnpayId === selectedOrder.order.maDh}
                    onClick={() => handlePayVnpay(selectedOrder.order.maDh)}
                    className="ml-auto"
                  >
                    Thanh toán VNPay
                  </Button>
                )}
              </div>
              <div className="pt-2 mt-2 border-t border-dashed border-shp-border space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-shp-muted">Tổng tiền hàng:</span>
                  <span>{formatVnd(selectedOrder.order.tienHang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-shp-muted">Giảm giá Voucher:</span>
                  <span className="text-shp-green">- {formatVnd(selectedOrder.order.tienGiam)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-shp-muted">Phí vận chuyển:</span>
                  <span>{formatVnd(selectedOrder.order.phiVanChuyen)}</span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 text-sm">
                  <span className="font-medium text-shp-text">Tổng thanh toán:</span>
                  <span className="text-lg font-medium text-shp">
                    {formatVnd(selectedOrder.order.tongThanhToan)}
                  </span>
                </div>
              </div>
            </div>

            {/* Sản phẩm trong đơn */}
            <div>
              <h4 className="text-sm font-medium text-shp-text uppercase mb-2.5">Sản phẩm trong đơn</h4>
              <div className="border border-shp-border rounded-sm divide-y divide-shp-border">
                {selectedOrder.items.map(({ item, maSp, slug, daDanhGia }) => (
                  <div key={item.maCtdh} className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <img
                        src={item.anhSnapshot || FALLBACK_SHOE_IMG}
                        alt={item.tenSpSnapshot}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SHOE_IMG;
                        }}
                        className="w-14 h-14 rounded-sm object-cover border border-shp-border shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        {slug ? (
                          <Link
                            to={`/san-pham/${slug}`}
                            className="text-sm font-medium text-shp-text hover:text-shp block truncate"
                          >
                            {item.tenSpSnapshot}
                          </Link>
                        ) : (
                          <div className="text-sm font-medium text-shp-text truncate">{item.tenSpSnapshot}</div>
                        )}
                        <div className="text-xs text-shp-muted">
                          {item.mauSacSnapshot} • Size {item.sizeEuSnapshot} × {item.soLuong}
                        </div>
                        <div className="text-xs font-medium text-shp mt-0.5">{formatVnd(item.thanhTien)}</div>
                      </div>
                    </div>

                    {selectedOrder.order.trangThai === 'HOAN_THANH' && maSp && (
                      daDanhGia ? (
                        <Tag color="success" className="m-0 shrink-0">
                          Đã đánh giá
                        </Tag>
                      ) : (
                        <Button
                          size="small"
                          type="primary"
                          icon={<StarFilled />}
                          onClick={() => openReviewForItem(item, maSp, selectedOrder.order.maDh)}
                          className="shrink-0"
                        >
                          Đánh giá
                        </Button>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline đơn hàng (hiển thị cả người xác nhận & chức vụ từng bước) */}
            <div>
              <h4 className="text-sm font-medium text-shp-text uppercase mb-3">Lịch sử xử lý &amp; xác nhận đơn hàng</h4>
              <Timeline
                items={(selectedOrder.timelineEntries?.length ? selectedOrder.timelineEntries : selectedOrder.timeline || []).map((t) => ({
                  color: t.trangThaiMoi === 'DA_HUY' ? 'red' : t.trangThaiMoi === 'HOAN_THANH' ? 'green' : 'blue',
                  children: (
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium text-shp-text flex flex-wrap items-center gap-1.5">
                        <span>{ORDER_STATUS_META[t.trangThaiMoi]?.label || t.trangThaiMoi}</span>
                        <span className="text-xs font-normal text-shp-muted">• {formatDateTime(t.thoiGian)}</span>
                      </div>
                      {t.tenNguoiThaoTac && (
                        <div className="text-xs text-[#05a]">
                          Người xác nhận: <strong>{t.tenNguoiThaoTac}</strong>
                          {t.chucVuNguoiThaoTac ? ` (${t.chucVuNguoiThaoTac})` : ''}
                        </div>
                      )}
                      {t.ghiChu && <div className="text-xs text-shp-muted">{t.ghiChu}</div>}
                    </div>
                  ),
                }))}
              />
            </div>
          </div>
        )}
      </Drawer>

      {/* ===================== ADD / EDIT ADDRESS MODAL (63 TỈNH THÀNH + OSM) ===================== */}
      <Modal
        title={editingAddr ? 'Cập nhật địa chỉ giao hàng' : 'Thêm địa chỉ giao hàng mới'}
        open={addrModalOpen}
        width={720}
        onCancel={() => {
          setAddrModalOpen(false);
          setEditingAddr(null);
        }}
        onOk={() => addrForm.submit()}
        confirmLoading={savingAddr}
        okText={editingAddr ? 'Lưu thay đổi' : 'Hoàn thành'}
        cancelText="Trở lại"
      >
        <Form form={addrForm} layout="vertical" onFinish={handleSaveAddress}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Form.Item name="tenNguoiNhan" label="Người nhận" rules={[{ required: true, message: 'Nhập họ tên' }]}>
              <Input placeholder="Nguyễn Văn An" />
            </Form.Item>
            <Form.Item
              name="sdtNguoiNhan"
              label="Số điện thoại"
              rules={[
                { required: true, message: 'Nhập SĐT' },
                { pattern: VN_MOBILE_REGEX, message: 'SĐT phải là số di động Việt Nam hợp lệ (10 chữ số)' },
              ]}
            >
              <Input placeholder="0901112233" maxLength={10} />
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
            <Form.Item name="macDinh" label="Đặt mặc định" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>

          {addrModalOpen && (
            <VietnamAddressPicker
              value={addrLoc}
              onChange={setAddrLoc}
              compact={false}
            />
          )}
        </Form>
      </Modal>

      {/* ===================== CANCEL ORDER MODAL ===================== */}
      <Modal
        title="Xác nhận hủy đơn hàng"
        open={cancelModal.open}
        onCancel={() => setCancelModal({ open: false, maDh: null })}
        onOk={() => cancelForm.submit()}
        okButtonProps={{ danger: true }}
        okText="Xác nhận hủy đơn"
        cancelText="Không phải bây giờ"
      >
        <Form
          form={cancelForm}
          layout="vertical"
          onFinish={async (vals) => {
            try {
              await axiosClient.post(`/customer/orders/${cancelModal.maDh}/cancel`, vals);
              message.success('Đã hủy đơn! Trigger Oracle đã tự hoàn lại tồn kho & lượt mã giảm giá.');
              setCancelModal({ open: false, maDh: null });
              cancelForm.resetFields();
              loadOrders();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <Form.Item
            name="lyDoHuy"
            label="Lý do hủy đơn (Bắt buộc theo ràng buộc CK_DH_LYDO_HUY của Oracle)"
            rules={[{ required: true, message: 'Vui lòng nhập lý do hủy đơn' }]}
          >
            <Input.TextArea rows={3} placeholder="VD: Muốn đổi sang màu/size khác, đổi địa chỉ giao hàng..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* ===================== REVIEW MODAL (WITH IMAGE UPLOAD) ===================== */}
      <Modal
        title="Đánh Giá Sản Phẩm"
        open={reviewModal.open}
        onCancel={() => {
          setReviewModal({ open: false, item: null, maSp: null, maDh: null });
          setReviewImageUrl('');
        }}
        onOk={() => reviewForm.submit()}
        okText="Hoàn thành"
        cancelText="Trở lại"
      >
        {reviewModal.item && (
          <div className="flex items-center gap-3 p-3 mb-4 rounded-sm bg-shp-bg border border-shp-border">
            <img
              src={reviewModal.item.anhSnapshot || FALLBACK_SHOE_IMG}
              alt={reviewModal.item.tenSpSnapshot}
              className="w-12 h-12 rounded-sm object-cover border border-shp-border shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-shp-text truncate">{reviewModal.item.tenSpSnapshot}</div>
              <div className="text-xs text-shp-muted">
                Phân loại hàng: {reviewModal.item.mauSacSnapshot}, Size EU {reviewModal.item.sizeEuSnapshot}
              </div>
            </div>
          </div>
        )}

        <Form
          form={reviewForm}
          layout="vertical"
          onFinish={async (vals) => {
            try {
              await axiosClient.post('/customer/reviews', {
                maSp: reviewModal.maSp,
                maCtdh: reviewModal.item.maCtdh,
                soSao: vals.soSao,
                noiDung: vals.noiDung,
                hinhAnhUrl: reviewImageUrl || null,
              });
              message.success('Cảm ơn bạn đã gửi đánh giá xác thực!');
              const targetMaDh = reviewModal.maDh || selectedOrder?.order?.maDh;
              setReviewModal({ open: false, item: null, maSp: null, maDh: null });
              setReviewImageUrl('');
              if (targetMaDh) {
                try {
                  const res = await axiosClient.get(`/customer/orders/${targetMaDh}`);
                  setOrderDetailsMap((prev) => ({ ...prev, [targetMaDh]: res.data }));
                  if (selectedOrder?.order?.maDh === targetMaDh) {
                    setSelectedOrder(res.data);
                  }
                } catch {
                  // ignore refresh failure
                }
              }
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <Form.Item name="soSao" label="Chất lượng sản phẩm" rules={[{ required: true }]}>
            <Rate tooltips={RATE_DESC} />
          </Form.Item>

          <Form.Item name="noiDung" label="Nhận xét thực tế về form giày, chất liệu">
            <Input.TextArea
              rows={3}
              placeholder="Hãy chia sẻ những điều bạn thích về sản phẩm này với những người mua khác nhé!"
            />
          </Form.Item>

          <div className="space-y-2">
            <div className="text-xs text-shp-muted">Thêm hình ảnh thực tế (tùy chọn)</div>
            <div className="flex items-center gap-3">
              <Upload
                accept="image/*"
                showUploadList={false}
                customRequest={handleUploadReviewImage}
                disabled={uploadingImg}
              >
                <Button icon={<CameraOutlined />} loading={uploadingImg}>
                  {reviewImageUrl ? 'Đổi ảnh' : 'Thêm Hình Ảnh'}
                </Button>
              </Upload>

              {reviewImageUrl && (
                <div className="relative inline-block">
                  <img
                    src={reviewImageUrl}
                    alt="Ảnh đánh giá"
                    className="w-16 h-16 rounded-sm object-cover border border-shp-border"
                  />
                  <button
                    type="button"
                    onClick={() => setReviewImageUrl('')}
                    aria-label="Xóa ảnh"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center border-0 cursor-pointer"
                  >
                    <DeleteOutlined />
                  </button>
                </div>
              )}
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
