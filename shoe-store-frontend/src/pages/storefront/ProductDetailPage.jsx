import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { App, Avatar, Breadcrumb, Empty, Image, Modal, Rate, Skeleton, Table, Tag } from 'antd';
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  HeartFilled,
  HeartOutlined,
  InfoCircleOutlined,
  LeftOutlined,
  MinusOutlined,
  PlusOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  ShareAltOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  ThunderboltFilled,
  TruckOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import ProductCard from '../../components/ProductCard';
import VoucherPickerModal from '../../components/VoucherPickerModal';
import { useCartStore } from '../../store/useCartStore';
import { useVoucherStore } from '../../store/useVoucherStore';
import { FALLBACK_SHOE_IMG, formatDateTime, formatVnd, MEMBER_TIER_META } from '../../utils/format';

function useFlashCountdown() {
  const [secLeft, setSecLeft] = useState(1319); // ~21 phút 59 giây kiểu Flash Sale Shopee
  useEffect(() => {
    const t = setInterval(() => setSecLeft((s) => (s > 0 ? s - 1 : 3600)), 1000);
    return () => clearInterval(t);
  }, []);
  return {
    hh: String(Math.floor(secLeft / 3600)).padStart(2, '0'),
    mm: String(Math.floor((secLeft % 3600) / 60)).padStart(2, '0'),
    ss: String(secLeft % 60).padStart(2, '0'),
  };
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { addItem } = useCartStore();
  const { availableVouchers, claimedCodes, fetchAvailableVouchers } = useVoucherStore();
  const countdown = useFlashCountdown();

  const [detail, setDetail] = useState(null);
  const [allSizes, setAllSizes] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [starFilter, setStarFilter] = useState(0);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    setLoading(true);
    setStarFilter(0);
    Promise.all([
      axiosClient.get(`/public/products/${slug}`),
      axiosClient.get('/public/sizes').catch(() => ({ data: [] })),
      fetchAvailableVouchers(),
    ])
      .then(([res, sizeRes]) => {
        const d = res.data;
        setDetail(d);
        setAllSizes(sizeRes.data || []);
        const variants = d.variants || [];
        if (variants.length > 0) {
          const firstAvail = variants.find((v) => v.soLuongTon > 0) || variants[0];
          setSelectedColor(firstAvail.maMau);
          setSelectedVariant(firstAvail);
        }
        // Tải thêm sản phẩm tương tự cùng danh mục / cửa hàng
        const catSlug = d?.summary?.danhMucSlug;
        axiosClient
          .get('/public/products', { params: { danhMucSlug: catSlug || undefined, size: 6 } })
          .then((r) => {
            const list = (r.data?.items || []).filter((p) => p.slug !== slug).slice(0, 5);
            setRelatedProducts(list);
          })
          .catch(() => {});
      })
      .catch((err) => message.error(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  // Nhóm màu kèm ảnh thumbnail nhỏ của từng màu (giống Shopee Mall!)
  const colorOptions = useMemo(() => {
    if (!detail?.variants) return [];
    const imgs = detail.images || [];
    const map = new Map();
    detail.variants.forEach((v) => {
      if (!map.has(v.maMau)) {
        const colorImg =
          imgs.find((i) => i.maMau === v.maMau && Number(i.laAnhChinh) === 1)?.anhUrl ||
          imgs.find((i) => i.maMau === v.maMau)?.anhUrl ||
          v.anhUrl ||
          detail.summary?.anhDaiDien ||
          FALLBACK_SHOE_IMG;
        map.set(v.maMau, {
          maMau: v.maMau,
          tenMau: v.tenMau,
          maHex: v.maHex,
          thumb: colorImg,
        });
      }
    });
    return Array.from(map.values());
  }, [detail]);

  const sizesForColor = useMemo(() => {
    if (!detail?.variants || !selectedColor) return [];
    return detail.variants.filter((v) => v.maMau === selectedColor);
  }, [detail, selectedColor]);

  // Hiển thị toàn bộ gallery ảnh (ưu tiên ảnh của màu đang chọn lên đầu để luôn có nhiều ảnh nhỏ xem góc chụp!)
  const galleryImages = useMemo(() => {
    if (!detail) return [];
    const imgs = detail.images || [];
    if (imgs.length === 0) {
      return [{ maAnh: 0, anhUrl: detail.summary?.anhDaiDien || FALLBACK_SHOE_IMG }];
    }
    const colorImgs = imgs.filter((i) => i.maMau === selectedColor);
    const otherImgs = imgs.filter((i) => i.maMau !== selectedColor);
    return [...colorImgs, ...otherImgs];
  }, [detail, selectedColor]);

  useEffect(() => {
    if (galleryImages.length > 0) {
      setActiveImage(galleryImages[0].anhUrl);
    }
  }, [galleryImages]);

  const activeImgIdx = Math.max(
    0,
    galleryImages.findIndex((i) => i.anhUrl === activeImage)
  );

  const stepImage = (delta) => {
    if (galleryImages.length <= 1) return;
    const nextIdx = (activeImgIdx + delta + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[nextIdx].anhUrl);
  };

  const handleSelectColor = (maMau) => {
    setSelectedColor(maMau);
    const matching = (detail?.variants || []).filter((v) => v.maMau === maMau);
    const nextVar = matching.find((v) => v.soLuongTon > 0) || matching[0] || null;
    setSelectedVariant(nextVar);
    setQty(1);
  };

  const handleAddToCart = async (buyNow = false) => {
    if (!selectedVariant) {
      message.warning('Vui lòng chọn Màu sắc và Kích cỡ giày');
      return;
    }
    if (selectedVariant.soLuongTon <= 0) {
      message.error('Size này hiện đã hết hàng, vui lòng chọn size khác');
      return;
    }

    // Luồng "Mua Ngay" tách biệt hoàn toàn khỏi Giỏ hàng: CHỈ thanh toán đúng sản phẩm này!
    if (buyNow) {
      const colorMeta = colorOptions.find((c) => c.maMau === selectedVariant.maMau);
      const buyNowItem = {
        maCtgh: null,
        maBt: selectedVariant.maBt,
        maSku: selectedVariant.maSku,
        maSp: detail.summary.maSp,
        tenSp: detail.summary.tenSp,
        slug: detail.summary.slug,
        tenMau: selectedVariant.tenMau,
        maHex: selectedVariant.maHex,
        sizeEu: selectedVariant.sizeEu,
        anhUrl: selectedVariant.anhUrl || colorMeta?.thumb || activeImage || detail.summary.anhDaiDien,
        donGiaHienTai: Number(selectedVariant.giaBan ?? detail.summary.giaBanThapNhat ?? 0),
        giaNiemYet: Number(detail.summary.giaNiemYet ?? selectedVariant.giaBan ?? 0),
        soLuong: qty,
        tamTinh: Number(selectedVariant.giaBan ?? detail.summary.giaBanThapNhat ?? 0) * qty,
        soLuongTon: Number(selectedVariant.soLuongTon || 0),
        coTheMua: 1,
        tenTh: detail.summary.tenTh,
        danhMucSlug: detail.summary.danhMucSlug,
      };
      sessionStorage.setItem('shoe_buy_now_item', JSON.stringify(buyNowItem));
      navigate('/thanh-toan?mode=buy-now', { state: { buyNowItem } });
      return;
    }

    setAdding(true);
    try {
      await addItem(selectedVariant.maBt, qty);
      message.success(`Đã thêm ${qty} đôi vào giỏ hàng!`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    message.success('Đã sao chép đường dẫn sản phẩm!');
  };

  if (loading) {
    return (
      <div className="shp-container py-6">
        <div className="shp-card p-6">
          <Skeleton active paragraph={{ rows: 10 }} />
        </div>
      </div>
    );
  }

  if (!detail?.summary) {
    return (
      <div className="shp-container py-12">
        <div className="shp-card py-16">
          <Empty description="Không tìm thấy sản phẩm" />
        </div>
      </div>
    );
  }

  const { summary, chatLieu, moTa, reviews = [] } = detail;
  const displayPrice = Number(selectedVariant ? selectedVariant.giaBan : summary.giaBanThapNhat || 0);
  const rawListPrice = Number(summary.giaNiemYet || displayPrice);
  const strikePrice = rawListPrice > displayPrice ? rawListPrice : Math.round(displayPrice * 1.15);
  const discountPct = Math.round(((strikePrice - displayPrice) / strikePrice) * 100);
  const maxQty = selectedVariant ? Math.min(99, Math.max(1, Number(selectedVariant.soLuongTon || 1))) : 1;
  const filteredReviews = starFilter === 0 ? reviews : reviews.filter((r) => Number(r.soSao) === starFilter);
  const uniqueEuSizes = Array.from(new Set((detail.variants || []).map((v) => v.sizeEu))).sort((a, b) => a - b);

  const isOutOfStock =
    Number(summary.tongTonKho || 0) <= 0 ||
    (selectedVariant && Number(selectedVariant.soLuongTon || 0) <= 0);

  return (
    <div className="shp-container py-4 space-y-4">
      <Breadcrumb
        className="text-xs!"
        items={[
          { title: <Link to="/">ShoeStore</Link> },
          { title: <Link to={`/san-pham?danhMucSlug=${summary.danhMucSlug}`}>{summary.tenDm}</Link> },
          { title: <Link to={`/san-pham?thuongHieuSlug=${summary.thuongHieuSlug}`}>{summary.tenTh}</Link> },
          { title: <span className="text-shp-text">{summary.tenSp}</span> },
        ]}
      />

      {/* ===== KHỐI THÔNG TIN SẢN PHẨM CHÍNH KIỂU SHOPEE MALL ===== */}
      <div className="shp-card p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Cột ảnh 5/12 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative aspect-square bg-[#fafafa] border border-black/[0.06] rounded-[2px] overflow-hidden group">
            <Image.PreviewGroup items={galleryImages.map((g) => g.anhUrl)}>
              <Image
                src={activeImage || FALLBACK_SHOE_IMG}
                alt={summary.tenSp}
                fallback={FALLBACK_SHOE_IMG}
                className={`w-full! h-full! object-cover ${isOutOfStock ? 'opacity-75' : ''}`}
                wrapperClassName="w-full h-full block"
              />
            </Image.PreviewGroup>

            {/* Vòng tròn "Bán hết" kiểu Shopee khi hết hàng */}
            {isOutOfStock && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
                <span className="w-[46%] aspect-square rounded-full bg-black/65 text-white text-xl sm:text-2xl font-medium flex items-center justify-center shadow-lg">
                  Bán hết
                </span>
              </div>
            )}

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-7 h-12 bg-black/25 hover:bg-black/45 text-white border-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <LeftOutlined />
                </button>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-12 bg-black/25 hover:bg-black/45 text-white border-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <RightOutlined />
                </button>
              </>
            )}
          </div>

          {/* Hàng ảnh nhỏ thumbnail có mũi tên */}
          <div className="relative flex items-center gap-2">
            <div className="flex gap-2 overflow-x-auto pb-1 flex-1">
              {galleryImages.map((img) => (
                <button
                  key={`${img.maAnh}-${img.anhUrl}`}
                  type="button"
                  onMouseEnter={() => setActiveImage(img.anhUrl)}
                  onClick={() => setActiveImage(img.anhUrl)}
                  className={`w-[78px] h-[78px] rounded-[2px] overflow-hidden border-2 shrink-0 cursor-pointer p-0 bg-white transition-colors ${
                    activeImage === img.anhUrl ? 'border-shp' : 'border-black/10 hover:border-shp/60'
                  }`}
                >
                  <img
                    src={img.anhUrl}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_SHOE_IMG;
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Chia sẻ & Đã thích kiểu Shopee */}
          <div className="pt-2 flex items-center justify-center divide-x divide-black/10 text-sm text-shp-text">
            <button
              type="button"
              onClick={handleShare}
              className="pr-5 flex items-center gap-1.5 bg-transparent border-0 cursor-pointer text-shp-text hover:text-shp"
            >
              <ShareAltOutlined className="text-base text-[#05a]" />
              <span>Chia sẻ</span>
            </button>
            <button
              type="button"
              onClick={() => setLiked((l) => !l)}
              className="pl-5 flex items-center gap-1.5 bg-transparent border-0 cursor-pointer text-shp-text hover:text-shp"
            >
              {liked ? (
                <HeartFilled className="text-lg text-shp" />
              ) : (
                <HeartOutlined className="text-lg text-shp" />
              )}
              <span>
                {liked ? 'Đã thích' : 'Yêu thích'} ({Number(summary.luotXem || 0) + (liked ? 1 : 0)})
              </span>
            </button>
          </div>
        </div>

        {/* Cột chọn biến thể & mua hàng 7/12 */}
        <div className="lg:col-span-7 flex flex-col">
          {/* Tiêu đề + nhãn Mall */}
          <h1 className="text-xl font-medium text-shp-text leading-7 m-0">
            <span className="inline-block align-middle bg-[#d0011b] text-white text-[11px] font-medium px-1.5 py-[2px] rounded-[2px] mr-2">
              Mall
            </span>
            {summary.tenSp}
          </h1>

          {/* Thanh chỉ số sao / đánh giá / lượt xem */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-sm">
            <div className="flex flex-wrap items-center divide-x divide-black/15">
              <div className="flex items-center gap-1.5 pr-3">
                <span className="text-shp underline font-medium">
                  {Number(summary.diemSaoTb || 5).toFixed(1)}
                </span>
                <Rate disabled allowHalf value={Number(summary.diemSaoTb || 5)} className="text-xs! text-shp!" />
              </div>
              <div className="px-3 text-shp-muted">
                <span className="text-shp-text font-medium underline">{summary.soLuotDanhGia || 0}</span> Đánh Giá
              </div>
              <div className="pl-3 text-shp-muted">
                <span className="text-shp-text font-medium">{summary.luotXem || 0}</span> Lượt Xem
              </div>
            </div>
            {selectedVariant && (
              <span className="text-xs text-black/45 font-mono">SKU: {selectedVariant.maSku}</span>
            )}
          </div>

          {/* Dải FLASH SALE + Khối giá kiểu Shopee Mall */}
          <div className="mt-3.5 rounded-[2px] overflow-hidden border border-shp/15">
            <div className="bg-gradient-to-r from-[#ee4d2d] to-[#ff7337] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm tracking-wide flex items-center gap-1.5 uppercase">
                <ThunderboltFilled className="text-shp-yellow" /> FLASH SALE
              </span>
              <div className="flex items-center gap-1.5 text-xs">
                <ClockCircleOutlined />
                <span className="uppercase tracking-wide opacity-90">Kết thúc trong</span>
                <span className="bg-[#222] text-white font-bold px-1.5 py-0.5 rounded-[2px] font-mono">
                  {countdown.hh}
                </span>
                <span className="bg-[#222] text-white font-bold px-1.5 py-0.5 rounded-[2px] font-mono">
                  {countdown.mm}
                </span>
                <span className="bg-[#222] text-white font-bold px-1.5 py-0.5 rounded-[2px] font-mono">
                  {countdown.ss}
                </span>
              </div>
            </div>

            <div className="bg-[#fff8f6] px-5 py-3.5 flex flex-wrap items-baseline gap-3">
              <span className="text-[30px] font-medium text-shp leading-none">
                {formatVnd(displayPrice)}
              </span>
              <span className="text-base text-black/40 line-through">{formatVnd(strikePrice)}</span>
              <span className="bg-shp text-white text-xs font-bold px-1.5 py-0.5 rounded-[2px]">
                -{discountPct}%
              </span>
            </div>
          </div>

          {/* Bảng thông tin 2 cột chuẩn Shopee */}
          <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-y-4 gap-x-3 items-start text-sm mt-5 px-1">
            {/* Mã Giảm Giá Của Shop (claim ngay tại trang sản phẩm!) */}
            {availableVouchers.length > 0 && (
              <>
                <div className="text-shp-muted pt-1">Mã Giảm Giá Của Shop</div>
                <div className="flex flex-wrap items-center gap-2">
                  {availableVouchers.slice(0, 4).map((v) => {
                    const isClaimed = claimedCodes.includes(String(v.maCode || '').toUpperCase());
                    const label =
                      v.loaiGiam === 'PHAN_TRAM'
                        ? `Giảm ${v.giaTriGiam}%`
                        : `Giảm ${Math.round(Number(v.giaTriGiam || 0) / 1000)}k₫`;
                    return (
                      <button
                        key={v.maKm}
                        type="button"
                        onClick={() => setVoucherModalOpen(true)}
                        className={`px-2.5 py-1 text-xs rounded-[2px] border cursor-pointer transition-colors ${
                          isClaimed
                            ? 'bg-shp-light border-shp text-shp font-medium'
                            : 'bg-[#fff0ec] border-dashed border-shp/60 text-shp hover:bg-shp-soft'
                        }`}
                      >
                        {label} {isClaimed ? '✓' : ''}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setVoucherModalOpen(true)}
                    className="text-xs text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Lưu mã &gt;
                  </button>
                </div>
              </>
            )}

            {/* Vận chuyển & ETA */}
            <div className="text-shp-muted pt-0.5">Vận Chuyển</div>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-shp-text">
                <TruckOutlined className="text-shp-green text-base" />
                <span>
                  Nhận hàng dự kiến <strong>1 – 3 ngày</strong> ·{' '}
                  <strong className="text-shp-green">
                    {displayPrice >= 2000000 ? 'Phí ship 0₫' : 'Freeship đơn từ 2.000.000₫'}
                  </strong>
                </span>
              </div>
              <div className="text-shp-muted pl-5">
                Phí giao chuẩn tính tự động bởi Oracle <code>FN_TINH_PHI_SHIP</code>
              </div>
            </div>

            {/* An tâm mua sắm */}
            <div className="text-shp-muted pt-0.5">An Tâm Mua Sắm</div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-shp-text">
              <span className="inline-flex items-center gap-1">
                <SafetyCertificateOutlined className="text-[#d0011b]" /> Đổi ý miễn phí 15 ngày
              </span>
              <span>· Chính hãng 100%</span>
              <span>· Bảo hành keo chỉ 12 tháng</span>
            </div>

            {/* Màu sắc KÈM ẢNH THUMBNAIL NHỎ (giống Shopee Mall!) */}
            <div className="text-shp-muted pt-1.5">Màu Sắc</div>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((c) => {
                const active = c.maMau === selectedColor;
                return (
                  <button
                    key={c.maMau}
                    type="button"
                    onClick={() => handleSelectColor(c.maMau)}
                    className={`shp-option h-10! pl-1.5! pr-3! ${active ? 'is-active' : ''}`}
                  >
                    <img
                      src={c.thumb}
                      alt={c.tenMau}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_SHOE_IMG;
                      }}
                      className="w-6 h-6 object-cover rounded-[1px] border border-black/10 shrink-0"
                    />
                    <span>{c.tenMau}</span>
                  </button>
                );
              })}
            </div>

            {/* Kích cỡ EU */}
            <div className="text-shp-muted pt-1.5">SIZE (EU)</div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {sizesForColor.map((v) => {
                  const active = selectedVariant?.maBt === v.maBt;
                  const soldOut = Number(v.soLuongTon || 0) <= 0;
                  return (
                    <button
                      key={v.maBt}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedVariant(v);
                        setQty(1);
                      }}
                      className={`shp-option min-w-[68px]! ${active ? 'is-active' : ''}`}
                    >
                      {v.sizeEu}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {selectedVariant ? (
                  <span className="text-shp-muted">
                    EU {selectedVariant.sizeEu} ≈ US {selectedVariant.sizeUs} · Chiều dài chân{' '}
                    {selectedVariant.chieuDaiCm} cm
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer flex items-center gap-1"
                >
                  <InfoCircleOutlined /> Bảng Quy Đổi Kích Cỡ &gt;
                </button>
              </div>
            </div>

            {/* Số lượng */}
            <div className="text-shp-muted pt-1.5">Số Lượng</div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center border border-black/15 rounded-[2px] bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center border-0 border-r border-black/15 bg-transparent cursor-pointer hover:bg-[#fafafa]"
                >
                  <MinusOutlined className="text-[11px]" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxQty}
                  value={qty}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v)) setQty(Math.min(maxQty, Math.max(1, v)));
                  }}
                  className="w-12 h-8 text-center text-sm border-0 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="w-8 h-8 flex items-center justify-center border-0 border-l border-black/15 bg-transparent cursor-pointer hover:bg-[#fafafa]"
                >
                  <PlusOutlined className="text-[11px]" />
                </button>
              </div>
              {selectedVariant && (
                <span className="text-xs text-shp-muted">
                  {selectedVariant.soLuongTon > 0 ? (
                    <span>CÒN HÀNG ({selectedVariant.soLuongTon} đôi có sẵn)</span>
                  ) : (
                    <span className="text-red-500 font-medium">Đã hết hàng</span>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* 2 nút hành động chính kiểu Shopee Mall */}
          <div className="flex flex-wrap items-center gap-3 mt-6 pt-2">
            <button
              type="button"
              disabled={adding || !selectedVariant || selectedVariant.soLuongTon <= 0}
              onClick={() => handleAddToCart(false)}
              className="h-12 px-6 rounded-[2px] border border-shp bg-shp-light hover:bg-shp-soft text-shp text-sm font-normal flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ShoppingCartOutlined className="text-lg" />
              Thêm Vào Giỏ Hàng
            </button>
            <button
              type="button"
              disabled={adding || !selectedVariant || selectedVariant.soLuongTon <= 0}
              onClick={() => handleAddToCart(true)}
              className="h-12 px-12 rounded-[2px] border border-[#d0011b] bg-[#d0011b] hover:bg-[#b50117] text-white text-sm font-normal cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Mua Ngay
            </button>
          </div>
        </div>
      </div>

      {/* ===== THANH THÔNG TIN GIAN HÀNG CHÍNH HÃNG (SHOPEE MALL OFFICIAL STORE BAR) ===== */}
      <div className="shp-card p-5 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-[260px]">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-[#222] text-white flex items-center justify-center text-xl font-bold border border-black/10">
              {summary.tenTh?.slice(0, 2).toUpperCase()}
            </div>
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-[#d0011b] text-white text-[9px] px-1.5 py-[1px] rounded-[2px] whitespace-nowrap">
              ShoeStore Mall
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="text-base font-medium text-shp-text">{summary.tenTh} Official Store</div>
            <div className="text-xs text-shp-green flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-shp-green inline-block" /> Đang hoạt động
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <Link
                to={`/san-pham?thuongHieuSlug=${summary.thuongHieuSlug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs border border-black/15 rounded-[2px] text-shp-text! hover:bg-[#fafafa]"
              >
                <ShopOutlined /> Xem Shop
              </Link>
              <button
                type="button"
                onClick={() => setVoucherModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs border border-shp bg-shp-light text-shp rounded-[2px] cursor-pointer hover:bg-shp-soft"
              >
                Lưu Voucher Shop
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2.5 text-xs border-t lg:border-t-0 lg:border-l border-black/10 pt-4 lg:pt-0 lg:pl-8">
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Đánh Giá</span>
            <span className="text-shp font-medium">{summary.soLuotDanhGia || 1} ({Number(summary.diemSaoTb || 5).toFixed(1)}★)</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Tỉ Lệ Phản Hồi</span>
            <span className="text-shp font-medium">100%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Cam Kết</span>
            <span className="text-shp font-medium">Chính Hãng 100%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Biến Thể Có Sẵn</span>
            <span className="text-shp font-medium">{detail.variants?.length || 0} SKU</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Thời Gian Phản Hồi</span>
            <span className="text-shp font-medium">trong vài phút</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-shp-muted">Bảo Hành</span>
            <span className="text-shp font-medium">12 tháng keo chỉ</span>
          </div>
        </div>
      </div>

      {/* ===== CHI TIẾT & THÔNG SỐ KỸ THUẬT + MÔ TẢ SẢN PHẨM ===== */}
      <div className="shp-card p-5 lg:p-6 space-y-6">
        <div>
          <div className="bg-[#fafafa] px-4 py-3 text-base font-normal uppercase text-shp-text mb-4">
            CHI TIẾT & THÔNG SỐ SẢN PHẨM
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3 text-sm px-4">
            {[
              { label: 'Danh Mục', value: <Link to={`/san-pham?danhMucSlug=${summary.danhMucSlug}`} className="text-[#05a]! hover:underline">{summary.tenDm}</Link> },
              { label: 'Thương Hiệu', value: <Link to={`/san-pham?thuongHieuSlug=${summary.thuongHieuSlug}`} className="text-[#05a]! hover:underline">{summary.tenTh}</Link> },
              { label: 'Mã Sản Phẩm', value: <span className="font-mono">{summary.maCodeSp}</span> },
              { label: 'Giới Tính', value: summary.gioiTinh },
              { label: 'Chất Liệu Upper / Đế', value: chatLieu || 'Vải Mesh thoáng khí kết hợp đế cao su chống trượt' },
              { label: 'Dải Kích Cỡ (EU)', value: uniqueEuSizes.length > 0 ? `EU ${uniqueEuSizes[0]} – EU ${uniqueEuSizes[uniqueEuSizes.length - 1]}` : '36 – 45' },
              { label: 'Phối Màu Hiện Có', value: colorOptions.map((c) => c.tenMau).join(', ') || 'Tiêu chuẩn' },
              { label: 'Tình Trạng Kho', value: `Còn ${summary.tongTonKho} đôi (đồng bộ thời gian thực Oracle)` },
              { label: 'Bảo Hành & Đổi Trả', value: 'Đổi size miễn phí 15 ngày · Bảo hành keo chỉ 12 tháng' },
              { label: 'Gửi Từ', value: 'Kho Hà Nội — ShoeStore GTVT' },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-[145px_1fr] gap-2 py-1 border-b border-black/[0.04]">
                <span className="text-shp-muted">{row.label}</span>
                <span className="text-shp-text">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="bg-[#fafafa] px-4 py-3 text-base font-normal uppercase text-shp-text mb-4">
            MÔ TẢ SẢN PHẨM
          </div>
          <div className="px-4 text-sm text-shp-text leading-7 whitespace-pre-line">
            {moTa || 'Giày thể thao chính hãng được phân phối trực tiếp bởi ShoeStore GTVT. Hộp nguyên seal, đầy đủ tem mác và hóa đơn bán lẻ.'}
          </div>
        </div>
      </div>

      {/* ===== ĐÁNH GIÁ SẢN PHẨM KIỂU SHOPEE ===== */}
      <div className="shp-card p-5 lg:p-6">
        <h2 className="text-base font-normal uppercase text-shp-text mb-4">ĐÁNH GIÁ SẢN PHẨM</h2>

        <div className="bg-[#fffbf8] border border-[#f9ede5] rounded-[2px] p-5 flex flex-wrap items-center gap-6 mb-5">
          <div className="text-center min-w-[130px]">
            <div className="text-shp">
              <span className="text-3xl font-medium">{Number(summary.diemSaoTb || 5).toFixed(1)}</span>
              <span className="text-base ml-1">trên 5</span>
            </div>
            <Rate disabled allowHalf value={Number(summary.diemSaoTb || 5)} className="text-sm! text-shp! mt-1" />
          </div>

          <div className="flex flex-wrap gap-2">
            {[0, 5, 4, 3, 2, 1].map((s) => {
              const count = s === 0 ? reviews.length : reviews.filter((r) => Number(r.soSao) === s).length;
              const active = starFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStarFilter(s)}
                  className={`px-3.5 py-1.5 text-xs rounded-[2px] border cursor-pointer transition-colors ${
                    active
                      ? 'border-shp text-shp bg-white'
                      : 'border-black/10 text-shp-text bg-white hover:border-shp'
                  }`}
                >
                  {s === 0 ? `Tất Cả (${count})` : `${s} Sao (${count})`}
                </button>
              );
            })}
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <Empty description="Chưa có đánh giá nào phù hợp bộ lọc" className="py-8" />
        ) : (
          <div className="divide-y divide-black/[0.06]">
            {filteredReviews.map((rv) => (
              <div key={rv.maDg} className="py-4 flex items-start gap-3">
                <Avatar size={40} icon={<UserOutlined />} className="bg-[#f5f5f5]! text-black/45! shrink-0">
                  {rv.tenKhachHang?.[0]}
                </Avatar>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-shp-text">{rv.tenKhachHang}</span>
                    {rv.hangThanhVien && (
                      <Tag color={MEMBER_TIER_META[rv.hangThanhVien]?.color || 'default'} className="m-0! text-[11px]!">
                        {MEMBER_TIER_META[rv.hangThanhVien]?.label || rv.hangThanhVien}
                      </Tag>
                    )}
                    {rv.maCtdh && (
                      <span className="text-shp-green inline-flex items-center gap-1">
                        <CheckCircleFilled /> Đã mua hàng
                      </span>
                    )}
                  </div>
                  <Rate disabled value={rv.soSao} className="text-xs! text-shp!" />
                  <div className="text-[11px] text-black/45">{formatDateTime(rv.ngayTao)}</div>
                  <p className="text-sm text-shp-text leading-relaxed m-0 pt-1">{rv.noiDung}</p>
                  {rv.hinhAnhUrl && (
                    <Image
                      src={rv.hinhAnhUrl}
                      alt="Ảnh đánh giá"
                      width={80}
                      height={80}
                      className="rounded-[2px] object-cover border border-black/10 mt-2"
                    />
                  )}
                  {rv.phanHoiShop && (
                    <div className="mt-2.5 p-3 bg-[#f5f5f5] rounded-[2px] text-xs space-y-1">
                      <div className="text-shp font-medium">Phản Hồi Của Người Bán</div>
                      <div className="text-black/70 leading-relaxed">{rv.phanHoiShop}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== SẢN PHẨM TƯƠNG TỰ ===== */}
      {relatedProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="shp-section-title m-0">SẢN PHẨM TƯƠNG TỰ</h2>
            <Link to={`/san-pham?danhMucSlug=${summary.danhMucSlug}`} className="text-xs text-shp! hover:underline">
              Xem tất cả &gt;
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {relatedProducts.map((sp) => (
              <ProductCard key={sp.maSp} product={sp} />
            ))}
          </div>
        </section>
      )}

      {/* Modal bảng quy đổi size */}
      <Modal
        title="Bảng quy đổi kích cỡ giày chuẩn (EU - US - Chiều dài bàn chân)"
        open={sizeGuideOpen}
        onCancel={() => setSizeGuideOpen(false)}
        footer={null}
      >
        <Table
          size="small"
          pagination={false}
          rowKey="maSize"
          dataSource={allSizes}
          columns={[
            { title: 'Size EU', dataIndex: 'sizeEu', render: (v) => <strong>{v}</strong> },
            { title: 'Size US', dataIndex: 'sizeUs' },
            { title: 'Chiều dài bàn chân (cm)', dataIndex: 'chieuDaiCm', render: (v) => `${v} cm` },
          ]}
        />
      </Modal>

      {/* Modal lưu mã giảm giá ngay trong trang chi tiết sản phẩm */}
      <VoucherPickerModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        mode="claim"
      />
    </div>
  );
}
