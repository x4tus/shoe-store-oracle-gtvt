import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { App, Skeleton } from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CompassOutlined,
  CrownFilled,
  FireFilled,
  GiftOutlined,
  LeftOutlined,
  LockOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  TagOutlined,
  ThunderboltFilled,
  TruckOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import ProductCard from '../../components/ProductCard';
import VoucherPickerModal from '../../components/VoucherPickerModal';
import { useVoucherStore } from '../../store/useVoucherStore';
import { useCartStore } from '../../store/useCartStore';
import { FALLBACK_SHOE_IMG, formatVnd, formatVoucherCountdown } from '../../utils/format';

const HERO_SLIDES = [
  {
    id: 1,
    badge: 'SIÊU SALE THỂ THAO 2026',
    title: 'GIÀY CHÍNH HÃNG GIẢM ĐẾN 50%',
    subtitle: 'Lưu voucher trực tiếp vào Kho Voucher · Miễn phí vận chuyển toàn quốc từ 2.000.000₫',
    cta: 'Mua Ngay',
    to: '/san-pham',
    bg: 'from-[#ee4d2d] via-[#f53d2d] to-[#ff7337]',
    img: '/images/shoes/do.jpg',
  },
  {
    id: 2,
    badge: 'RUNNING COLLECTION',
    title: 'CHẠY BỘ ÊM ÁI — BỨT PHÁ TỐC ĐỘ',
    subtitle: 'Nike Pegasus, Adidas Ultraboost, ASICS Gel-Kayano đủ size chuẩn EU 36 - 45',
    cta: 'Xem Giày Chạy Bộ',
    to: '/san-pham?danhMucSlug=giay-chay-bo',
    bg: 'from-[#1a3c6e] via-[#205295] to-[#2c74b3]',
    img: '/images/shoes/xanh-duong.jpg',
  },
  {
    id: 3,
    badge: 'SNEAKER STREETWEAR',
    title: 'PHỐI MÀU HOT TREND HÀNG NGÀY',
    subtitle: 'New Balance 574, Puma RS-X, Jordan Low — Đổi size miễn phí trong 15 ngày',
    cta: 'Khám Phá Sneaker',
    to: '/san-pham?danhMucSlug=sneaker-thuong-ngay',
    bg: 'from-[#b8292f] via-[#d73211] to-[#ee4d2d]',
    img: '/images/shoes/kem.jpg',
  },
];

const QUICK_LINKS = [
  { label: 'Chạy Bộ', icon: <ThunderboltFilled />, color: 'text-shp bg-shp-light', to: '/san-pham?danhMucSlug=giay-chay-bo' },
  { label: 'Sneaker', icon: <FireFilled />, color: 'text-amber-600 bg-amber-50', to: '/san-pham?danhMucSlug=sneaker-thuong-ngay' },
  { label: 'Bóng Rổ', icon: <CrownFilled />, color: 'text-rose-600 bg-rose-50', to: '/san-pham?danhMucSlug=giay-bong-ro' },
  { label: 'Freeship 2TR', icon: <TruckOutlined />, color: 'text-shp-green bg-teal-50', to: '/san-pham?minPrice=2000000' },
  { label: 'Hàng Chính Hãng', icon: <SafetyCertificateOutlined />, color: 'text-red-600 bg-red-50', to: '/san-pham?sortBy=rating' },
  { label: 'Săn Voucher', icon: <GiftOutlined />, color: 'text-orange-600 bg-orange-50', action: 'open_voucher' },
  { label: 'Giày Nữ', icon: <TagOutlined />, color: 'text-pink-600 bg-pink-50', to: '/san-pham?gioiTinh=NU' },
  { label: 'Tra Cứu Đơn', icon: <CompassOutlined />, color: 'text-blue-600 bg-blue-50', to: '/tra-cuu-don' },
];

function useFlashCountdown() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [secLeft, setSecLeft] = useState(() => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  });
  useEffect(() => {
    const t = setInterval(() => {
      setSecLeft((s) => (s > 0 ? s - 1 : 7200));
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const hh = String(Math.floor(secLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secLeft % 60).padStart(2, '0');
  return { hh, mm, ss, nowMs };
}

export default function HomePage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const {
    availableVouchers,
    claimedCodes,
    fetchAvailableVouchers,
    claimVoucher,
    claimAllAvailable,
    selectVoucher,
  } = useVoucherStore();
  const { items: cartItems } = useCartStore();
  const countdown = useFlashCountdown();

  const [slideIdx, setSlideIdx] = useState(0);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      axiosClient.get('/public/brands').catch(() => ({ data: [] })),
      axiosClient.get('/public/categories/hierarchy').catch(() => ({ data: [] })),
      axiosClient.get('/public/products?size=15').catch(() => ({ data: { items: [] } })),
      axiosClient.get('/public/products/top-selling').catch(() => ({ data: [] })),
      fetchAvailableVouchers(),
    ]).then(([bRes, cRes, pRes, tRes]) => {
      setBrands(bRes.data || []);
      setCategories(cRes.data || []);
      setProducts(pRes.data?.items || []);
      setTopSelling(tRes.data || []);
      setLoading(false);
    });
  }, []);

  const handleVoucherAction = (code) => {
    const norm = String(code || '').toUpperCase();
    if (claimedCodes.includes(norm)) {
      selectVoucher(norm);
      navigate(cartItems.length > 0 ? '/gio-hang' : '/san-pham');
      return;
    }
    const added = claimVoucher(norm);
    if (added) {
      message.success({
        key: `claim-${norm}`,
        content: `Đã lưu mã ${norm} vào Kho Voucher của bạn!`,
      });
    }
  };

  const handleClaimAll = () => {
    const count = claimAllAvailable();
    if (count > 0) {
      message.success({
        key: 'claim-all',
        content: `Đã lưu toàn bộ ${count} mã giảm giá vào Kho Voucher!`,
      });
    } else {
      message.info({
        key: 'claim-all',
        content: 'Tất cả mã giảm giá đang mở đều đã nằm trong Kho Voucher của bạn!',
      });
    }
  };

  const slide = HERO_SLIDES[slideIdx];
  const unclaimedCount = availableVouchers.filter(
    (v) => !claimedCodes.includes(String(v.maCode || '').toUpperCase())
  ).length;

  return (
    <div className="pb-10">
      {/* ===== KHỐI BANNER TRÊN CÙNG (NỀN TRẮNG KIỂU SHOPEE) ===== */}
      <section className="bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] pt-4 pb-5">
        <div className="shp-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-1.5">
            {/* Carousel chính 8 cột */}
            <div className="lg:col-span-8 relative h-[235px] sm:h-[260px] rounded-[2px] overflow-hidden group select-none">
              <div
                className={`w-full h-full bg-gradient-to-r ${slide.bg} text-white px-6 sm:px-9 py-6 flex items-center justify-between gap-4 transition-all duration-300`}
              >
                <div className="max-w-md z-10 space-y-2.5">
                  <span className="inline-block bg-shp-yellow text-[#222] text-[11px] font-bold px-2 py-0.5 rounded-[2px]">
                    {slide.badge}
                  </span>
                  <h1 className="text-xl sm:text-[28px] font-bold leading-tight m-0 text-white">
                    {slide.title}
                  </h1>
                  <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed m-0">
                    {slide.subtitle}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <Link
                      to={slide.to}
                      className="inline-flex items-center gap-1.5 bg-white text-shp! hover:bg-shp-light! font-medium text-sm px-5 py-2 rounded-[2px] shadow-sm transition-colors"
                    >
                      {slide.cta} <RightOutlined className="text-[11px]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setVoucherModalOpen(true)}
                      className="inline-flex items-center gap-1.5 bg-black/20 hover:bg-black/30 text-white border border-white/40 font-medium text-sm px-4 py-2 rounded-[2px] cursor-pointer transition-colors"
                    >
                      <GiftOutlined /> Săn Voucher
                    </button>
                  </div>
                </div>
                <div className="hidden sm:flex items-center justify-center shrink-0">
                  <img
                    src={slide.img}
                    alt={slide.title}
                    className="w-52 h-44 object-cover rounded-[3px] shadow-lg border-2 border-white/25 -rotate-3"
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label="Banner trước"
                onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-14 bg-black/20 hover:bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border-0"
              >
                <LeftOutlined />
              </button>
              <button
                type="button"
                aria-label="Banner sau"
                onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-14 bg-black/20 hover:bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border-0"
              >
                <RightOutlined />
              </button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`w-2.5 h-2.5 rounded-full border border-white/60 cursor-pointer transition-all ${
                      idx === slideIdx ? 'bg-shp border-shp scale-110' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* 2 banner phụ bên phải 4 cột (click trực tiếp mở Săn Voucher!) */}
            <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => setVoucherModalOpen(true)}
                className="h-[115px] lg:h-[127px] rounded-[2px] bg-gradient-to-r from-[#ff7a00] to-[#ee4d2d] text-white p-4 flex items-center justify-between text-left border-0 overflow-hidden hover:brightness-105 transition-all cursor-pointer"
              >
                <div>
                  <div className="text-[11px] font-medium bg-white/20 inline-block px-1.5 py-0.5 rounded-[2px] mb-1">
                    VOUCHER ĐỘC QUYỀN
                  </div>
                  <div className="text-base font-bold leading-snug">Giảm Đến 800K</div>
                  <div className="text-xs text-white/90 mt-0.5">
                    {unclaimedCount > 0 ? `Còn ${unclaimedCount} mã chưa lưu · Bấm nhận ngay` : 'Xem Kho Voucher của bạn →'}
                  </div>
                </div>
                <GiftOutlined className="text-4xl text-white/30 shrink-0" />
              </button>
              <Link
                to="/tra-cuu-don"
                className="h-[115px] lg:h-[127px] rounded-[2px] bg-gradient-to-r from-[#0f766e] to-[#26aa99] text-white! p-4 flex items-center justify-between overflow-hidden hover:brightness-105 transition-all"
              >
                <div>
                  <div className="text-[11px] font-medium bg-white/20 inline-block px-1.5 py-0.5 rounded-[2px] mb-1">
                    FREESHIP TOÀN QUỐC
                  </div>
                  <div className="text-base font-bold leading-snug">Đơn Từ 2.000.000₫</div>
                  <div className="text-xs text-white/90 mt-0.5">Tra cứu đơn hàng & Tích điểm VIP</div>
                </div>
                <TruckOutlined className="text-4xl text-white/30 shrink-0" />
              </Link>
            </div>
          </div>

          {/* Hàng 8 icon tiện ích nhanh dưới banner */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-5">
            {QUICK_LINKS.map((item) => {
              const inner = (
                <div className="flex flex-col items-center text-center gap-1.5 py-1 hover:-translate-y-0.5 transition-transform">
                  <span
                    className={`w-11 h-11 rounded-xl border border-black/[0.06] flex items-center justify-center text-xl ${item.color}`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-xs text-shp-text leading-tight">{item.label}</span>
                </div>
              );
              if (item.action === 'open_voucher') {
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setVoucherModalOpen(true)}
                    className="bg-transparent border-0 p-0 cursor-pointer"
                  >
                    {inner}
                  </button>
                );
              }
              return (
                <Link key={item.label} to={item.to} className="text-inherit!">
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <div className="shp-container space-y-4 mt-4">
        {/* ===== DANH MỤC ===== */}
        {categories.length > 0 && (
          <section className="shp-card">
            <div className="px-5 py-4 border-b border-black/[0.05] flex items-center justify-between">
              <h2 className="shp-section-title m-0">DANH MỤC</h2>
              <Link to="/san-pham" className="text-xs text-shp! hover:underline flex items-center gap-1">
                Xem tất cả <RightOutlined className="text-[10px]" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
              {categories.map((cat) => (
                <button
                  key={cat.maDm}
                  type="button"
                  onClick={() => navigate(`/san-pham?danhMucSlug=${cat.slug}`)}
                  className="p-4 border-r border-b border-black/[0.05] hover:shadow-[0_0_10px_rgba(0,0,0,0.08)] hover:z-10 bg-white flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-shadow"
                >
                  <span className="w-12 h-12 rounded-full bg-[#f5f5f5] text-shp flex items-center justify-center text-lg font-bold">
                    {cat.tenDm?.slice(0, 1)}
                  </span>
                  <span className="text-[13px] text-shp-text leading-tight line-clamp-2">
                    {cat.tenDm}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ===== MÃ GIẢM GIÁ SHOESTORE (CLAIM TRỰC TIẾP VÀO KHO VOUCHER — KHÔNG SPAM!) ===== */}
        {availableVouchers.length > 0 && (
          <section id="vouchers" className="shp-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-black/[0.05]">
              <div className="flex items-center gap-2.5">
                <span className="text-base font-medium text-shp uppercase flex items-center gap-1.5">
                  <GiftOutlined /> MÃ GIẢM GIÁ ĐANG MỞ
                </span>
                <span className="hidden sm:inline text-xs text-shp-muted">
                  Lưu trực tiếp vào Kho Voucher cá nhân ({claimedCodes.length} mã đã lưu)
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {unclaimedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClaimAll}
                    className="bg-shp-light hover:bg-shp-soft text-shp border border-shp/40 px-2.5 py-1 rounded-[2px] font-medium cursor-pointer"
                  >
                    Lưu tất cả ({unclaimedCount})
                  </button>
                )}
                <Link to="/tai-khoan?tab=vouchers" className="text-shp! hover:underline">
                  Kho Voucher <RightOutlined className="text-[10px]" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {availableVouchers.map((v) => {
                const normCode = String(v.maCode || '').toUpperCase();
                const remaining =
                  v.soLuongConLai !== undefined && v.soLuongConLai !== null
                    ? Math.max(0, Number(v.soLuongConLai))
                    : Math.max(0, Number(v.soLuongToiDa || 0) - Number(v.soLuongDaDung || 0));
                const usedPct =
                  Number(v.soLuongToiDa || 0) > 0
                    ? Math.min(100, Math.round((Number(v.soLuongDaDung || 0) / Number(v.soLuongToiDa)) * 100))
                    : 0;
                const isClaimed = claimedCodes.includes(normCode);
                const vCountdown = formatVoucherCountdown(v.hetHanLuc, v.ngayKetThuc, countdown.nowMs);
                const isEligible = v.duDieuKien !== false && !vCountdown.expired && remaining > 0;
                const badgeText =
                  v.loaiGiam === 'PHAN_TRAM'
                    ? `-${v.giaTriGiam}%`
                    : `-${Math.round(Number(v.giaTriGiam || 0) / 1000)}K`;

                return (
                  <div
                    key={v.maKm}
                    className={`shp-voucher border border-black/[0.08] ${!isEligible ? 'opacity-65 bg-[#fafafa]' : ''}`}
                  >
                    <div className={`shp-voucher-left ${!isEligible ? 'grayscale opacity-75' : ''}`}>
                      <span className="text-[10px] uppercase tracking-wider text-white/90">ShoeStore</span>
                      <span className="text-lg font-bold leading-tight mt-0.5">{badgeText}</span>
                      <span className="text-[10px] bg-white/20 px-1.5 py-[1px] rounded-[2px] mt-1 font-mono">
                        {v.maCode}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 p-2.5 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-medium text-shp-text line-clamp-1" title={v.tenKm}>
                          {v.tenKm}
                        </div>
                        <div className="text-[11px] text-shp-muted mt-0.5">
                          Đơn từ {formatVnd(v.donToiThieu)} · {v.gioiHanMoiKhach || 1} lượt/khách
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {v.chiDanhChoKhachMoi && (
                            <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-[1px] rounded-[2px]">
                              Khách mới (≤{v.soNgayTaiKhoanToiDa || 7} ngày)
                            </span>
                          )}
                          <span className={`text-[10px] inline-flex items-center gap-0.5 ${vCountdown.urgent ? 'text-shp font-medium' : 'text-black/50'}`}>
                            <ClockCircleOutlined /> {vCountdown.text}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-shp-muted">
                          <span>Còn {remaining} lượt</span>
                          <span>Đã dùng {usedPct}%</span>
                        </div>
                        <div className="h-1 bg-black/10 rounded-full overflow-hidden">
                          <div className="h-full bg-shp" style={{ width: `${Math.max(8, usedPct)}%` }} />
                        </div>
                        {!isEligible ? (
                          <div
                            title={v.lyDoKhongDuDieuKien || 'Không đủ điều kiện'}
                            className="w-full py-1 px-1.5 text-[11px] text-center bg-black/5 text-black/50 rounded-[2px] flex items-center justify-center gap-1 line-clamp-1"
                          >
                            <LockOutlined /> {v.chiDanhChoKhachMoi ? 'Chỉ cho TK mới' : 'Không đủ ĐK'}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleVoucherAction(v.maCode)}
                            className={`w-full py-1 text-xs font-medium rounded-[2px] cursor-pointer transition-colors ${
                              isClaimed
                                ? 'bg-white hover:bg-shp-light text-shp border border-shp'
                                : 'bg-shp hover:bg-shp-dark text-white border border-shp'
                            }`}
                          >
                            {isClaimed ? 'Dùng ngay' : 'Lưu vào ví'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ===== FLASH SALE & TOP BÁN CHẠY ===== */}
        {topSelling.length > 0 && (
          <section className="shp-card">
            <div className="px-5 py-3.5 border-b border-black/[0.05] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-lg font-bold text-shp tracking-tight flex items-center gap-1">
                  <ThunderboltFilled /> FLASH SALE · TOP BÁN CHẠY
                </span>
                <div className="flex items-center gap-1 text-xs font-bold">
                  <span className="bg-[#222] text-white px-1.5 py-0.5 rounded-[2px] font-mono">{countdown.hh}</span>
                  <span className="text-[#222]">:</span>
                  <span className="bg-[#222] text-white px-1.5 py-0.5 rounded-[2px] font-mono">{countdown.mm}</span>
                  <span className="text-[#222]">:</span>
                  <span className="bg-[#222] text-white px-1.5 py-0.5 rounded-[2px] font-mono">{countdown.ss}</span>
                </div>
                <span className="hidden md:inline text-xs text-shp-muted">
                  Xếp hạng tự động từ Oracle RANK() OVER
                </span>
              </div>
              <Link to="/san-pham?sortBy=popular" className="text-xs text-shp! hover:underline flex items-center gap-1">
                Xem tất cả <RightOutlined className="text-[10px]" />
              </Link>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {topSelling.slice(0, 6).map((item) => {
                const maxSold = Math.max(1, ...topSelling.map((t) => Number(t.tongSoLuongBan || 0)));
                const barPct = Math.min(100, Math.max(24, Math.round((Number(item.tongSoLuongBan || 0) / maxSold) * 100)));
                return (
                  <Link
                    key={item.maSp}
                    to={`/san-pham/${item.slug}`}
                    className="group flex flex-col bg-white hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="relative aspect-square bg-[#fafafa] border border-black/[0.05] overflow-hidden rounded-[2px]">
                      <img
                        src={item.anhDaiDien || FALLBACK_SHOE_IMG}
                        alt={item.tenSp}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SHOE_IMG;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-0 left-0 bg-shp text-white text-[11px] font-bold px-2 py-0.5 rounded-br-[4px]">
                        TOP {item.xepHang}
                      </span>
                      {item.tongTonKho !== undefined && Number(item.tongTonKho) <= 0 && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/15">
                          <span className="w-[56%] aspect-square rounded-full bg-black/65 text-white text-sm font-medium flex items-center justify-center shadow-md">
                            Bán hết
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="pt-2 space-y-1.5 text-center">
                      <div className="text-xs text-shp-text line-clamp-1 font-normal">{item.tenSp}</div>
                      <div className="text-shp font-medium text-sm">
                        {formatVnd(item.tongDoanhSo)}
                      </div>
                      <div className="relative h-4 rounded-full bg-[#ffbda6] overflow-hidden flex items-center justify-center">
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ee4d2d] to-[#ff7337]"
                          style={{ width: `${barPct}%` }}
                        />
                        <span className="relative z-10 text-[10px] font-bold text-white uppercase">
                          Đã bán {item.tongSoLuongBan} đôi
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* ===== SHOESTORE MALL ===== */}
        {brands.length > 0 && (
          <section className="shp-card">
            <div className="px-5 py-3.5 border-b border-black/[0.05] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-base font-bold text-[#d0011b] flex items-center gap-1.5">
                  <SafetyCertificateOutlined /> THƯƠNG HIỆU CHÍNH HÃNG TẠI SHOESTORE
                </span>
                <span className="hidden md:inline-flex items-center gap-1 text-xs text-shp-text">
                  <CheckCircleOutlined className="text-[#d0011b]" /> Đổi ý miễn phí 15 ngày
                </span>
                <span className="hidden md:inline-flex items-center gap-1 text-xs text-shp-text">
                  <SafetyCertificateOutlined className="text-[#d0011b]" /> Hàng chính hãng 100%
                </span>
                <span className="hidden lg:inline-flex items-center gap-1 text-xs text-shp-text">
                  <TruckOutlined className="text-[#d0011b]" /> Miễn phí vận chuyển
                </span>
              </div>
              <Link to="/san-pham" className="text-xs text-[#d0011b]! hover:underline flex items-center gap-1">
                Xem tất cả <RightOutlined className="text-[10px]" />
              </Link>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {brands.map((b) => (
                <button
                  key={b.maTh}
                  type="button"
                  onClick={() => navigate(`/san-pham?thuongHieuSlug=${b.slug}`)}
                  className="bg-white border border-black/[0.08] hover:border-shp rounded-[2px] py-3.5 px-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors group"
                >
                  <span className="text-sm font-bold text-shp-text group-hover:text-shp">{b.tenTh}</span>
                  <span className="text-[11px] text-shp-muted">{b.quocGia || 'Chính hãng'}</span>
                  <span className="text-[10px] text-[#d0011b] mt-0.5">Phân phối chính hãng</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ===== GỢI Ý HÔM NAY (5 CỘT) ===== */}
        <section>
          <div className="shp-card sticky top-[116px] z-20 border-b-4 border-shp py-3.5 text-center mb-2.5">
            <h2 className="text-base font-medium text-shp uppercase tracking-wide m-0">
              GỢI Ý HÔM NAY
            </h2>
          </div>

          {loading ? (
            <div className="shp-card p-6">
              <Skeleton active paragraph={{ rows: 6 }} />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {products.map((sp) => (
                  <ProductCard key={sp.maSp} product={sp} />
                ))}
              </div>
              <div className="flex justify-center mt-6">
                <Link
                  to="/san-pham"
                  className="bg-white hover:bg-[#fafafa] border border-black/10 text-shp-text! text-sm px-24 py-2.5 rounded-[2px] shadow-xs transition-colors"
                >
                  Xem Thêm
                </Link>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modal Săn Voucher đa điểm */}
      <VoucherPickerModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        mode="claim"
      />
    </div>
  );
}
