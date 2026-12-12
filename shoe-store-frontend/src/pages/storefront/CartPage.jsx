import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Alert, App, Button, Checkbox, Popconfirm, Popover, Spin } from 'antd';
import {
  CarOutlined,
  CaretDownOutlined,
  GiftOutlined,
  MinusOutlined,
  PlusOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  TagOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import VoucherPickerModal from '../../components/VoucherPickerModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useVoucherStore } from '../../store/useVoucherStore';
import { FALLBACK_SHOE_IMG, formatVnd } from '../../utils/format';

const FREESHIP_THRESHOLD = 2000000;

function QtyStepper({ value, max, disabled, onChange }) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const safeMax = Math.max(1, Math.min(99, Number(max) || 1));

  const commit = (raw) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(safeMax, Math.max(1, parsed));
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <div className="inline-flex items-center border border-shp-border rounded-sm bg-white h-8">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        aria-label="Giảm số lượng"
        className="w-8 h-full flex items-center justify-center border-r border-shp-border text-shp-text hover:bg-shp-bg disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer bg-transparent"
      >
        <MinusOutlined className="text-[11px]" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ''))}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          }
        }}
        aria-label="Số lượng sản phẩm"
        className="w-12 h-full text-center text-sm text-shp-text outline-none bg-transparent"
      />
      <button
        type="button"
        disabled={disabled || value >= safeMax}
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        aria-label="Tăng số lượng"
        className="w-8 h-full flex items-center justify-center border-l border-shp-border text-shp-text hover:bg-shp-bg disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer bg-transparent"
      >
        <PlusOutlined className="text-[11px]" />
      </button>
    </div>
  );
}

function VariantSwitcherPopover({
  item,
  cachedDetail,
  loadingSlug,
  onEnsureProduct,
  onSwitchVariant,
  disabled,
}) {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [saving, setSaving] = useState(false);

  const isLoading = loadingSlug === item.slug && !cachedDetail;

  useEffect(() => {
    if (!open || !cachedDetail?.variants?.length) return;
    const variants = cachedDetail.variants;
    const current =
      variants.find((v) => Number(v.maBt) === Number(item.maBt)) ||
      variants.find((v) => v.tenMau === item.tenMau && Number(v.soLuongTon || 0) > 0) ||
      variants.find((v) => Number(v.soLuongTon || 0) > 0) ||
      variants[0];
    if (current) {
      setSelectedColor(current.maMau);
      setSelectedVariant(current);
    }
  }, [open, cachedDetail, item.maBt, item.tenMau]);

  const colorOptions = useMemo(() => {
    if (!cachedDetail?.variants) return [];
    const imgs = cachedDetail.images || [];
    const map = new Map();
    cachedDetail.variants.forEach((v) => {
      if (!map.has(v.maMau)) {
        const thumb =
          imgs.find((i) => i.maMau === v.maMau && Number(i.laAnhChinh) === 1)?.anhUrl ||
          imgs.find((i) => i.maMau === v.maMau)?.anhUrl ||
          v.anhUrl ||
          null;
        map.set(v.maMau, {
          maMau: v.maMau,
          tenMau: v.tenMau,
          maHex: v.maHex,
          thumb,
        });
      }
    });
    return Array.from(map.values());
  }, [cachedDetail]);

  const sizesForColor = useMemo(() => {
    if (!cachedDetail?.variants || !selectedColor) return [];
    return cachedDetail.variants.filter((v) => v.maMau === selectedColor);
  }, [cachedDetail, selectedColor]);

  const handleOpenChange = (nextOpen) => {
    if (disabled) return;
    setOpen(nextOpen);
    if (nextOpen && !cachedDetail) {
      onEnsureProduct(item.slug);
    }
  };

  const handleSelectColor = (maMau) => {
    setSelectedColor(maMau);
    const matching = (cachedDetail?.variants || []).filter((v) => v.maMau === maMau);
    const sameSize = matching.find(
      (v) => Number(v.sizeEu) === Number(selectedVariant?.sizeEu) && Number(v.soLuongTon || 0) > 0
    );
    const nextVar = sameSize || matching.find((v) => Number(v.soLuongTon || 0) > 0) || matching[0] || null;
    setSelectedVariant(nextVar);
  };

  const handleConfirm = async () => {
    if (!selectedVariant) {
      message.warning('Vui lòng chọn Màu sắc và Kích cỡ');
      return;
    }
    if (Number(selectedVariant.soLuongTon || 0) <= 0) {
      message.warning('Phân loại này hiện đã hết hàng');
      return;
    }
    if (Number(selectedVariant.maBt) === Number(item.maBt)) {
      setOpen(false);
      return;
    }
    setSaving(true);
    try {
      const nextQty = Math.min(Number(item.soLuong || 1), Math.max(1, Number(selectedVariant.soLuongTon || 1)));
      await onSwitchVariant(item.maCtgh, selectedVariant.maBt, nextQty);
      message.success('Đã đổi phân loại sản phẩm');
      setOpen(false);
    } catch (err) {
      message.error(err.message || 'Không thể đổi phân loại hàng');
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <div className="w-[330px] max-w-[82vw] space-y-3.5 p-1">
      {isLoading ? (
        <div className="py-8 text-center">
          <Spin size="small" />
          <div className="text-xs text-shp-muted mt-2">Đang tải phân loại hàng...</div>
        </div>
      ) : !cachedDetail?.variants?.length ? (
        <div className="py-4 text-xs text-shp-muted text-center">
          Không tìm thấy thông tin phân loại cho sản phẩm này.
        </div>
      ) : (
        <>
          {/* Màu sắc */}
          <div>
            <div className="text-xs text-shp-muted mb-1.5">Màu Sắc:</div>
            <div className="flex flex-wrap gap-1.5">
              {colorOptions.map((c) => {
                const active = c.maMau === selectedColor;
                return (
                  <button
                    key={c.maMau}
                    type="button"
                    onClick={() => handleSelectColor(c.maMau)}
                    className={`shp-option h-8! min-w-0! px-2! text-xs! ${active ? 'is-active' : ''}`}
                  >
                    {c.thumb ? (
                      <img
                        src={c.thumb}
                        alt={c.tenMau}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SHOE_IMG;
                        }}
                        className="w-5 h-5 object-cover rounded-[1px] border border-black/10 shrink-0"
                      />
                    ) : (
                      <span
                        className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: c.maHex || '#111' }}
                      />
                    )}
                    <span>{c.tenMau}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size EU */}
          <div>
            <div className="text-xs text-shp-muted mb-1.5">Size (EU):</div>
            <div className="flex flex-wrap gap-1.5">
              {sizesForColor.map((v) => {
                const active = Number(selectedVariant?.maBt) === Number(v.maBt);
                const soldOut = Number(v.soLuongTon || 0) <= 0;
                return (
                  <button
                    key={v.maBt}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedVariant(v)}
                    className={`shp-option h-8! min-w-[52px]! px-2.5! text-xs! ${active ? 'is-active' : ''}`}
                  >
                    {v.sizeEu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tồn kho trực tiếp & giá */}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-shp-border">
            <span className="text-shp-muted">
              Kho:{' '}
              <strong className={Number(selectedVariant?.soLuongTon || 0) > 0 ? 'text-shp-text' : 'text-red-500'}>
                {selectedVariant ? selectedVariant.soLuongTon : 0}
              </strong>
            </span>
            {selectedVariant?.giaBan != null && (
              <span className="text-shp font-medium">{formatVnd(selectedVariant.giaBan)}</span>
            )}
          </div>

          {/* Nút TRỞ LẠI / XÁC NHẬN */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button size="small" onClick={() => setOpen(false)} className="px-4!">
              TRỞ LẠI
            </Button>
            <Button
              type="primary"
              size="small"
              loading={saving}
              disabled={!selectedVariant || Number(selectedVariant.soLuongTon || 0) <= 0}
              onClick={handleConfirm}
              className="px-4!"
            >
              XÁC NHẬN
            </Button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      open={open}
      onOpenChange={handleOpenChange}
      content={content}
    >
      <button
        type="button"
        disabled={disabled}
        className="text-left group cursor-pointer bg-transparent border-0 p-0 disabled:opacity-50"
      >
        <div className="inline-flex items-center gap-1 text-xs text-shp-muted group-hover:text-shp transition-colors">
          <span>Phân Loại Hàng:</span>
          <CaretDownOutlined className="text-[11px]" />
        </div>
        <div className="mt-0.5 inline-flex items-center gap-1.5 px-2 py-0.5 bg-shp-bg border border-shp-border group-hover:border-shp/50 rounded-sm text-xs text-shp-text transition-colors">
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
            style={{ backgroundColor: item.maHex || '#111' }}
          />
          <span>
            {item.tenMau}, Size {item.sizeEu}
          </span>
        </div>
      </button>
    </Popover>
  );
}

export default function CartPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    items,
    selectedIds,
    loading,
    loaded,
    coSanPhamKhongHopLe,
    fetchCart,
    toggleSelectItem,
    selectAllValid,
    setSelectedIds,
    updateQty,
    switchVariant,
    removeItem,
    removeBatch,
  } = useCartStore();

  const {
    availableVouchers,
    selectedCode,
    fetchAvailableVouchers,
    selectVoucher,
  } = useVoucherStore();

  const [busyId, setBusyId] = useState(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [productCache, setProductCache] = useState({});
  const [loadingSlug, setLoadingSlug] = useState(null);

  useEffect(() => {
    if (user?.maKh) {
      fetchCart();
    }
    fetchAvailableVouchers();
  }, [user?.maKh]);

  const ensureProductDetail = async (slug) => {
    if (!slug || productCache[slug]) return;
    setLoadingSlug(slug);
    try {
      const res = await axiosClient.get(`/public/products/${slug}`);
      setProductCache((prev) => ({ ...prev, [slug]: res.data }));
    } catch (err) {
      message.error(err.message || 'Không tải được thông tin phân loại sản phẩm');
    } finally {
      setLoadingSlug((prev) => (prev === slug ? null : prev));
    }
  };

  const validItems = useMemo(
    () => items.filter((i) => Number(i.coTheMua) === 1),
    [items]
  );

  const invalidItems = useMemo(
    () => items.filter((i) => Number(i.coTheMua) !== 1),
    [items]
  );

  const selectedIdSet = useMemo(
    () => new Set((selectedIds || []).map(Number)),
    [selectedIds]
  );

  const selectedItems = useMemo(
    () => validItems.filter((i) => selectedIdSet.has(Number(i.maCtgh))),
    [validItems, selectedIdSet]
  );

  const selectedQty = useMemo(
    () => selectedItems.reduce((sum, i) => sum + Number(i.soLuong || 0), 0),
    [selectedItems]
  );

  const selectedSubtotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + Number(i.tamTinh || 0), 0),
    [selectedItems]
  );

  const allValidSelected =
    validItems.length > 0 && validItems.every((i) => selectedIdSet.has(Number(i.maCtgh)));
  const someValidSelected = selectedItems.length > 0 && !allValidSelected;

  // Nhóm sản phẩm trong giỏ theo thương hiệu (Official Store)
  const brandGroups = useMemo(() => {
    const map = new Map();
    items.forEach((item) => {
      const brandName = item.tenTh || 'ShoeStore';
      if (!map.has(brandName)) {
        map.set(brandName, {
          brandName,
          thuongHieuSlug: item.thuongHieuSlug || '',
          items: [],
        });
      }
      map.get(brandName).items.push(item);
    });
    return Array.from(map.values());
  }, [items]);

  const appliedVoucherObj = useMemo(
    () =>
      availableVouchers.find(
        (v) => String(v.maCode || '').toUpperCase() === String(selectedCode || '').toUpperCase()
      ) || null,
    [availableVouchers, selectedCode]
  );

  const handleQtyChange = async (maCtgh, val) => {
    if (!val || val < 1) return;
    setBusyId(maCtgh);
    try {
      await updateQty(maCtgh, val);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (maCtgh) => {
    setBusyId(maCtgh);
    try {
      await removeItem(maCtgh);
      message.success('Đã xóa sản phẩm khỏi giỏ');
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchDeleteSelected = async () => {
    const idsToDelete = selectedItems.map((i) => i.maCtgh);
    if (idsToDelete.length === 0) return;
    setBatchBusy(true);
    try {
      await removeBatch(idsToDelete);
      message.success(`Đã xóa ${idsToDelete.length} sản phẩm đã chọn`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBatchBusy(false);
    }
  };

  const handleRemoveInvalid = async () => {
    const idsToDelete = invalidItems.map((i) => i.maCtgh);
    if (idsToDelete.length === 0) return;
    setBatchBusy(true);
    try {
      await removeBatch(idsToDelete);
      message.success(`Đã bỏ ${idsToDelete.length} sản phẩm không hoạt động`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBatchBusy(false);
    }
  };

  const toggleBrandGroup = (groupItems, checked) => {
    const groupValidIds = groupItems
      .filter((i) => Number(i.coTheMua) === 1)
      .map((i) => Number(i.maCtgh));
    if (groupValidIds.length === 0) return;
    const groupSet = new Set(groupValidIds);
    if (checked) {
      setSelectedIds([...selectedIds, ...groupValidIds]);
    } else {
      setSelectedIds(selectedIds.filter((id) => !groupSet.has(Number(id))));
    }
  };

  const isFreeShip = selectedSubtotal >= FREESHIP_THRESHOLD;
  const remainingForFreeShip = Math.max(0, FREESHIP_THRESHOLD - selectedSubtotal);

  if (!user) {
    return <Navigate to="/dang-nhap" replace state={{ from: '/gio-hang' }} />;
  }

  if (loading && !loaded) {
    return (
      <div className="shp-container py-20 text-center">
        <Spin size="large" tip="Đang tải giỏ hàng..." />
      </div>
    );
  }

  return (
    <div className="shp-container py-5">
      {!loading && items.length === 0 ? (
        <div className="shp-card py-20 px-4 text-center">
          <div className="w-24 h-24 rounded-full bg-shp-bg mx-auto flex items-center justify-center mb-4">
            <ShoppingCartOutlined className="text-5xl text-black/20" />
          </div>
          <div className="text-base font-medium text-shp-text mb-1">Giỏ hàng của bạn còn trống</div>
          <p className="text-xs text-shp-muted mb-6">
            Khám phá hàng trăm mẫu giày chính hãng Nike, Adidas, New Balance với nhiều ưu đãi hấp dẫn
          </p>
          <Button
            type="primary"
            size="large"
            onClick={() => navigate('/san-pham')}
            className="h-10! px-10! text-sm!"
          >
            Mua Ngay
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Thanh thông báo miễn phí vận chuyển */}
          <div className="shp-card px-5 py-2.5 border border-shp-green/25 bg-[#fffefb] flex items-center gap-2.5 text-xs">
            <CarOutlined className="text-shp-green text-base shrink-0" />
            {selectedItems.length === 0 ? (
              <span className="text-shp-text">
                Chọn sản phẩm trong giỏ để tính ưu đãi{' '}
                <span className="text-shp-green font-medium">Miễn phí vận chuyển</span> cho đơn từ{' '}
                {formatVnd(FREESHIP_THRESHOLD)}.
              </span>
            ) : isFreeShip ? (
              <span className="text-shp-text">
                Các sản phẩm đã chọn đủ điều kiện{' '}
                <span className="text-shp-green font-medium">Miễn phí vận chuyển</span> (tiết kiệm 30.000 ₫).
              </span>
            ) : (
              <span className="text-shp-text">
                Mua thêm <strong className="text-shp font-medium">{formatVnd(remainingForFreeShip)}</strong> để được{' '}
                <span className="text-shp-green font-medium">Freeship 0 ₫</span> (đơn từ {formatVnd(FREESHIP_THRESHOLD)})!
              </span>
            )}
          </div>

          {(coSanPhamKhongHopLe || invalidItems.length > 0) && (
            <Alert
              type="warning"
              showIcon
              message="Có sản phẩm trong giỏ vượt quá tồn kho hiện tại hoặc đã ngừng bán. Bạn có thể bỏ chọn, đổi size/số lượng hoặc xóa các sản phẩm không hoạt động."
            />
          )}

          {/* Thanh tiêu đề cột (Shopee Cart Header) */}
          <div className="shp-card px-5 py-3 text-xs text-shp-muted hidden md:grid md:grid-cols-12 md:items-center md:gap-4">
            <div className="md:col-span-5 flex items-center gap-3 text-shp-text font-medium">
              <Checkbox
                checked={allValidSelected}
                indeterminate={someValidSelected}
                disabled={validItems.length === 0}
                onChange={(e) => selectAllValid(e.target.checked)}
              />
              <span>Sản phẩm</span>
            </div>
            <div className="md:col-span-2 text-center">Đơn giá</div>
            <div className="md:col-span-2 text-center">Số lượng</div>
            <div className="md:col-span-2 text-right">Số tiền</div>
            <div className="md:col-span-1 text-center">Thao tác</div>
          </div>

          {/* Danh sách thẻ theo từng thương hiệu (Brand Grouping) */}
          {brandGroups.map((group) => {
            const brandValidItems = group.items.filter((i) => Number(i.coTheMua) === 1);
            const brandAllSelected =
              brandValidItems.length > 0 &&
              brandValidItems.every((i) => selectedIdSet.has(Number(i.maCtgh)));
            const brandSomeSelected =
              brandValidItems.some((i) => selectedIdSet.has(Number(i.maCtgh))) && !brandAllSelected;

            return (
              <div key={group.brandName} className="shp-card overflow-hidden">
                {/* Brand Store Header */}
                <div className="px-5 py-3 border-b border-shp-border flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      checked={brandAllSelected}
                      indeterminate={brandSomeSelected}
                      disabled={brandValidItems.length === 0}
                      onChange={(e) => toggleBrandGroup(group.items, e.target.checked)}
                    />
                    <span className="bg-shp/10 text-shp text-[11px] px-2 py-0.5 rounded-[2px] font-medium leading-none">
                      Thương hiệu
                    </span>
                    {group.thuongHieuSlug ? (
                      <Link
                        to={`/san-pham?thuongHieuSlug=${group.thuongHieuSlug}`}
                        className="font-medium text-shp-text hover:text-shp"
                      >
                        {group.brandName}
                      </Link>
                    ) : (
                      <span className="font-medium text-shp-text">{group.brandName}</span>
                    )}
                  </div>
                  <span className="text-xs text-shp-muted">
                    {group.items.length} sản phẩm
                  </span>
                </div>

                {/* Item Rows */}
                <div className="divide-y divide-shp-border">
                  {group.items.map((item) => {
                    const isInvalid = Number(item.coTheMua) !== 1;
                    const isChecked = !isInvalid && selectedIdSet.has(Number(item.maCtgh));
                    const hasListPrice =
                      Number(item.giaNiemYet || 0) > Number(item.donGiaHienTai || 0);

                    return (
                      <div
                        key={item.maCtgh}
                        className={`px-5 py-4 grid grid-cols-1 md:grid-cols-12 md:items-center gap-4 ${
                          isInvalid ? 'bg-shp-light/40' : ''
                        }`}
                      >
                        {/* Cột 1: Checkbox + Ảnh 80x80 + Tên 2 dòng + Inline Variant Switcher */}
                        <div className="md:col-span-5 flex items-start gap-3 min-w-0">
                          <Checkbox
                            checked={isChecked}
                            disabled={isInvalid}
                            onChange={() => toggleSelectItem(item.maCtgh)}
                            className="mt-7 shrink-0"
                          />

                          <Link
                            to={`/san-pham/${item.slug}`}
                            className="w-20 h-20 rounded-sm overflow-hidden bg-shp-bg border border-shp-border shrink-0"
                          >
                            <img
                              src={item.anhUrl || FALLBACK_SHOE_IMG}
                              alt={item.tenSp}
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_SHOE_IMG;
                              }}
                              className="w-full h-full object-cover"
                            />
                          </Link>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <Link
                              to={`/san-pham/${item.slug}`}
                              className="text-sm text-shp-text hover:text-shp leading-snug line-clamp-2 block"
                            >
                              {item.tenSp}
                            </Link>

                            <div>
                              <VariantSwitcherPopover
                                item={item}
                                cachedDetail={productCache[item.slug]}
                                loadingSlug={loadingSlug}
                                onEnsureProduct={ensureProductDetail}
                                onSwitchVariant={switchVariant}
                                disabled={busyId === item.maCtgh}
                              />
                            </div>

                            {isInvalid && (
                              <div className="inline-flex items-center gap-1.5 text-xs text-shp bg-shp-soft border border-shp/30 px-2 py-1 rounded-sm">
                                <WarningOutlined />
                                <span>
                                  {Number(item.soLuongTon || 0) > 0
                                    ? `Chỉ còn ${item.soLuongTon} đôi trong kho — vui lòng giảm số lượng`
                                    : 'Sản phẩm tạm hết hàng hoặc đã ngừng bán'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Cột 2: Đơn giá (có giá niêm yết gạch ngang nếu cao hơn) */}
                        <div className="md:col-span-2 flex items-center justify-between md:flex-col md:justify-center gap-0.5 text-sm">
                          <span className="md:hidden text-xs text-shp-muted">Đơn giá:</span>
                          <div className="flex items-center md:flex-col gap-1.5 md:gap-0.5">
                            {hasListPrice && (
                              <span className="text-xs text-black/40 line-through">
                                {formatVnd(item.giaNiemYet)}
                              </span>
                            )}
                            <span className="text-shp-text">{formatVnd(item.donGiaHienTai)}</span>
                          </div>
                        </div>

                        {/* Cột 3: Số lượng */}
                        <div className="md:col-span-2 flex items-center justify-between md:flex-col md:justify-center gap-1">
                          <span className="md:hidden text-xs text-shp-muted">Số lượng:</span>
                          <div className="flex flex-col items-end md:items-center gap-1">
                            <QtyStepper
                              value={item.soLuong}
                              max={item.soLuongTon}
                              disabled={busyId === item.maCtgh || Number(item.soLuongTon || 0) <= 0}
                              onChange={(nextVal) => handleQtyChange(item.maCtgh, nextVal)}
                            />
                            {Number(item.soLuongTon || 0) > 0 && Number(item.soLuongTon) <= 10 && (
                              <span className="text-[11px] text-shp">Còn {item.soLuongTon} sản phẩm</span>
                            )}
                          </div>
                        </div>

                        {/* Cột 4: Số tiền */}
                        <div className="md:col-span-2 flex items-center justify-between md:justify-end text-sm">
                          <span className="md:hidden text-xs text-shp-muted">Số tiền:</span>
                          <span className="text-shp font-medium">{formatVnd(item.tamTinh)}</span>
                        </div>

                        {/* Cột 5: Thao tác */}
                        <div className="md:col-span-1 flex md:flex-col items-center justify-end md:justify-center gap-2 md:gap-1 text-center">
                          <button
                            type="button"
                            disabled={busyId === item.maCtgh}
                            onClick={() => handleRemove(item.maCtgh)}
                            className="text-sm text-shp-text hover:text-shp cursor-pointer bg-transparent border-0 disabled:opacity-40"
                          >
                            Xóa
                          </button>
                          <Link
                            to={`/san-pham?danhMucSlug=${item.danhMucSlug || ''}`}
                            className="text-[11px] text-shp hover:underline leading-tight"
                          >
                            Tìm sản phẩm tương tự
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Freeship hint bar dưới mỗi nhóm thương hiệu */}
                <div className="px-5 py-2.5 border-t border-dashed border-shp-border bg-[#fffefb] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-shp-text">
                    <CarOutlined className="text-shp-green text-sm shrink-0" />
                    <span>
                      Miễn phí vận chuyển cho đơn từ {formatVnd(FREESHIP_THRESHOLD)} tại <strong>ShoeStore</strong>
                    </span>
                  </div>
                  {group.thuongHieuSlug && (
                    <Link
                      to={`/san-pham?thuongHieuSlug=${group.thuongHieuSlug}`}
                      className="text-[#05a] hover:underline"
                    >
                      Tìm hiểu thêm
                    </Link>
                  )}
                </div>
              </div>
            );
          })}

          {/* Sticky Bottom Checkout Bar kiểu Shopee */}
          <div className="sticky bottom-0 z-20 shp-card mt-3 border-t border-shp-border shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
            {/* Hàng 1: ShoeStore Voucher */}
            <div className="px-5 py-3 border-b border-dashed border-shp-border flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 text-shp-text">
                <TagOutlined className="text-shp text-base" />
                <span className="font-medium">ShoeStore Voucher</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {selectedCode && (
                  <span className="inline-flex items-center gap-1.5 bg-shp-soft border border-shp/40 text-shp px-2 py-0.5 rounded-[2px] text-xs font-medium">
                    <GiftOutlined />
                    <span className="font-mono">{selectedCode}</span>
                    {appliedVoucherObj && (
                      <span className="text-shp-text font-normal">
                        (
                        {appliedVoucherObj.loaiGiam === 'PHAN_TRAM'
                          ? `-${appliedVoucherObj.giaTriGiam}%`
                          : `-${formatVnd(appliedVoucherObj.giaTriGiam)}`}
                        )
                      </span>
                    )}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setVoucherModalOpen(true)}
                  className="text-sm text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer font-medium"
                >
                  {selectedCode ? 'Thay đổi hoặc nhập mã' : 'Chọn hoặc nhập mã'}
                </button>
              </div>
            </div>

            {/* Hàng 2: Chọn tất cả / Xóa batch / Tổng cộng / Mua Hàng */}
            <div className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <Checkbox
                  checked={allValidSelected}
                  indeterminate={someValidSelected}
                  disabled={validItems.length === 0}
                  onChange={(e) => selectAllValid(e.target.checked)}
                >
                  <span className="text-shp-text">Chọn Tất Cả ({validItems.length})</span>
                </Checkbox>

                <Popconfirm
                  title={`Xóa ${selectedItems.length} sản phẩm đã chọn?`}
                  description="Các sản phẩm đang được tick chọn sẽ bị xóa khỏi giỏ hàng."
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  disabled={selectedItems.length === 0}
                  onConfirm={handleBatchDeleteSelected}
                >
                  <button
                    type="button"
                    disabled={batchBusy || selectedItems.length === 0}
                    className="text-sm text-shp-text hover:text-shp cursor-pointer bg-transparent border-0 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Xóa
                  </button>
                </Popconfirm>

                {invalidItems.length > 0 && (
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={handleRemoveInvalid}
                    className="text-sm text-shp hover:underline cursor-pointer bg-transparent border-0 disabled:opacity-40"
                  >
                    Bỏ sản phẩm không hoạt động ({invalidItems.length})
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="text-left sm:text-right">
                  <div className="flex items-baseline sm:justify-end gap-2">
                    <span className="text-sm text-shp-text">
                      Tổng cộng ({selectedQty} sản phẩm):
                    </span>
                    <span className="text-shp text-2xl font-medium">{formatVnd(selectedSubtotal)}</span>
                  </div>
                  <div className="text-xs text-shp-muted">
                    {selectedCode ? (
                      <span className="text-shp">
                        Mã <strong className="font-mono">{selectedCode}</strong> sẽ được tự động áp dụng ở bước Thanh toán
                      </span>
                    ) : isFreeShip && selectedItems.length > 0 ? (
                      <span className="text-shp-green">Miễn phí vận chuyển (0 ₫)</span>
                    ) : (
                      <span>Phí giao hàng dự kiến sẽ được tính chính xác ở bước Thanh toán</span>
                    )}
                  </div>
                </div>

                <Button
                  type="primary"
                  size="large"
                  disabled={selectedItems.length === 0}
                  onClick={() => navigate('/thanh-toan')}
                  className="h-10! px-10! text-sm! font-medium shrink-0"
                >
                  Mua Hàng ({selectedItems.length})
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal chọn / lưu ShoeStore Voucher */}
      <VoucherPickerModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        subtotal={selectedSubtotal}
        appliedCode={selectedCode}
        onApply={(code) => {
          selectVoucher(code);
          if (code) {
            message.success(`Đã chọn mã giảm giá ${code}`);
          } else {
            message.info('Đã bỏ chọn mã giảm giá');
          }
        }}
        mode="select"
      />
    </div>
  );
}
