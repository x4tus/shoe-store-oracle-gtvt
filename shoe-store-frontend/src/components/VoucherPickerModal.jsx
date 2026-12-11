import React, { useEffect, useState } from 'react';
import { App, Button, Empty, Input, Modal, Tag } from 'antd';
import { CheckCircleFilled, GiftOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useVoucherStore } from '../store/useVoucherStore';
import { formatDate, formatVnd } from '../utils/format';

/**
 * Modal Ví Voucher kiểu Shopee — dùng chung ở Trang chủ, Giỏ hàng, Thanh toán & Chi tiết SP.
 * - Hiển thị Voucher đã lưu (trong Kho Voucher) trước, kèm kiểm tra điều kiện đơn tối thiểu.
 * - Cho phép Lưu (Claim) các voucher chưa lưu ngay tại chỗ, hoặc nhập mã thủ công.
 */
export default function VoucherPickerModal({
  open,
  onClose,
  subtotal = 0,
  appliedCode = '',
  onApply,
  mode = 'select', // 'select' (Cart/Checkout) | 'claim' (Home/ProductDetail)
}) {
  const { message } = App.useApp();
  const {
    availableVouchers,
    claimedCodes,
    fetchAvailableVouchers,
    claimVoucher,
    claimAllAvailable,
  } = useVoucherStore();

  const [manualCode, setManualCode] = useState('');
  const [pickedCode, setPickedCode] = useState(appliedCode || '');

  useEffect(() => {
    if (open) {
      fetchAvailableVouchers();
      setPickedCode(appliedCode || '');
      setManualCode('');
    }
  }, [open, appliedCode]);

  const claimedVouchers = availableVouchers.filter((v) =>
    claimedCodes.includes(String(v.maCode || '').toUpperCase())
  );
  const unclaimedVouchers = availableVouchers.filter(
    (v) => !claimedCodes.includes(String(v.maCode || '').toUpperCase())
  );

  const handleManualApply = () => {
    const code = manualCode.trim().toUpperCase();
    if (!code) {
      message.warning('Vui lòng nhập mã giảm giá');
      return;
    }
    claimVoucher(code);
    if (mode === 'select' && onApply) {
      onApply(code);
      onClose();
    } else {
      message.success(`Đã lưu mã ${code} vào Kho Voucher của bạn`);
      setManualCode('');
    }
  };

  const handleConfirmSelect = () => {
    if (onApply) {
      onApply(pickedCode);
    }
    onClose();
  };

  const renderTicket = (v, isClaimed) => {
    const minOrder = Number(v.donToiThieu || 0);
    const remaining = Math.max(0, Number(v.soLuongToiDa || 0) - Number(v.soLuongDaDung || 0));
    const eligible = mode === 'claim' || (subtotal >= minOrder && remaining > 0);
    const missing = Math.max(0, minOrder - subtotal);
    const isSelected = pickedCode === v.maCode;

    const badgeText =
      v.loaiGiam === 'PHAN_TRAM'
        ? `-${v.giaTriGiam}%`
        : `-${Math.round(Number(v.giaTriGiam || 0) / 1000)}K`;

    return (
      <div
        key={v.maKm}
        onClick={() => {
          if (mode === 'select' && isClaimed && eligible) {
            setPickedCode(isSelected ? '' : v.maCode);
          }
        }}
        className={`shp-voucher border transition-all ${
          isSelected
            ? 'border-shp ring-1 ring-shp/30'
            : 'border-black/10'
        } ${mode === 'select' && isClaimed && !eligible ? 'opacity-60' : ''} ${
          mode === 'select' && isClaimed && eligible ? 'cursor-pointer hover:border-shp/60' : ''
        }`}
      >
        <div className="shp-voucher-left w-[92px]!">
          <span className="text-[10px] uppercase tracking-wider text-white/85">ShoeStore</span>
          <span className="text-lg font-bold leading-tight mt-0.5">{badgeText}</span>
          <span className="text-[10px] bg-white/20 px-1.5 py-[1px] rounded-[2px] mt-1 font-mono">
            {v.maCode}
          </span>
        </div>

        <div className="flex-1 min-w-0 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-medium text-shp-text line-clamp-1">{v.tenKm}</div>
            <div className="text-xs text-shp-muted">
              Đơn tối thiểu {formatVnd(minOrder)}
              {v.giamToiDa ? ` · Giảm tối đa ${formatVnd(v.giamToiDa)}` : ''}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-black/45">
              <span>HSD: {formatDate(v.ngayKetThuc)}</span>
              <span>· Còn {remaining} lượt</span>
            </div>
            {mode === 'select' && isClaimed && !eligible && missing > 0 && (
              <div className="text-[11px] text-shp flex items-center gap-1 pt-0.5">
                <InfoCircleOutlined /> Mua thêm {formatVnd(missing)} để dùng mã này
              </div>
            )}
          </div>

          <div className="shrink-0">
            {!isClaimed ? (
              <Button
                type="primary"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  const added = claimVoucher(v.maCode);
                  if (added) {
                    message.success(`Đã lưu mã ${v.maCode} vào Kho Voucher!`);
                  }
                  if (mode === 'select' && eligible) {
                    setPickedCode(v.maCode);
                  }
                }}
              >
                Lưu
              </Button>
            ) : mode === 'claim' ? (
              <Tag color="green" className="m-0!">
                <CheckCircleFilled /> Đã lưu
              </Tag>
            ) : (
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  isSelected
                    ? 'border-shp bg-shp text-white text-[11px]'
                    : eligible
                    ? 'border-black/25 bg-white'
                    : 'border-black/15 bg-[#f5f5f5]'
                }`}
              >
                {isSelected ? '✓' : ''}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={540}
      title={
        <div className="flex items-center gap-2 font-medium text-base text-shp-text">
          <GiftOutlined className="text-shp" />
          {mode === 'claim' ? 'Săn Mã Giảm Giá ShoeStore' : 'Chọn ShoeStore Voucher'}
        </div>
      }
      footer={
        mode === 'select' ? (
          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="text-xs text-shp-muted">
              {pickedCode ? (
                <span>
                  Đang chọn: <strong className="text-shp font-mono">{pickedCode}</strong>
                </span>
              ) : (
                <span>Chưa chọn mã giảm giá</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={onClose}>Trở lại</Button>
              <Button type="primary" onClick={handleConfirmSelect}>
                OK
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <Button
              type="link"
              className="text-shp! px-0!"
              onClick={() => {
                const count = claimAllAvailable();
                if (count > 0) message.success(`Đã lưu thêm ${count} mã giảm giá vào Kho Voucher!`);
                else message.info('Bạn đã lưu toàn bộ mã giảm giá đang mở rồi!');
              }}
            >
              Lưu tất cả mã đang mở
            </Button>
            <Button type="primary" onClick={onClose}>
              Đóng
            </Button>
          </div>
        )
      }
    >
      {/* Thanh nhập mã thủ công */}
      <div className="bg-[#f8f8f8] p-3 rounded-[2px] flex items-center gap-2 mb-4">
        <span className="text-xs text-shp-muted shrink-0">Mã Voucher</span>
        <Input
          placeholder="Nhập mã giảm giá (VD: CHAOBANMOI, VIP15...)"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value.toUpperCase())}
          onPressEnter={handleManualApply}
        />
        <Button onClick={handleManualApply} disabled={!manualCode.trim()}>
          Áp Dụng
        </Button>
      </div>

      <div className="max-h-[420px] overflow-y-auto space-y-4 pr-1">
        {/* Nhóm 1: Voucher đã lưu trong Kho Voucher của người dùng */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase text-shp-text">
              Kho Voucher của bạn ({claimedVouchers.length})
            </span>
            {mode === 'select' && subtotal > 0 && (
              <span className="text-[11px] text-shp-muted">
                Tạm tính đơn: <strong>{formatVnd(subtotal)}</strong>
              </span>
            )}
          </div>
          {claimedVouchers.length === 0 ? (
            <div className="text-xs text-shp-muted bg-[#fafafa] border border-dashed border-black/15 rounded-[2px] py-4 text-center">
              Bạn chưa lưu mã giảm giá nào — bấm <strong>Lưu</strong> ở danh sách bên dưới để thêm vào ví!
            </div>
          ) : (
            <div className="space-y-2.5">{claimedVouchers.map((v) => renderTicket(v, true))}</div>
          )}
        </div>

        {/* Nhóm 2: Săn thêm Voucher chưa lưu */}
        {unclaimedVouchers.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium uppercase text-shp">
                Mã giảm giá có thể lưu thêm ({unclaimedVouchers.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const n = claimAllAvailable();
                  if (n > 0) message.success(`Đã lưu ${n} mã vào Kho Voucher!`);
                }}
                className="text-xs text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer"
              >
                Lưu tất cả
              </button>
            </div>
            <div className="space-y-2.5">{unclaimedVouchers.map((v) => renderTicket(v, false))}</div>
          </div>
        )}

        {availableVouchers.length === 0 && (
          <Empty description="Hiện chưa có chương trình khuyến mãi nào đang mở" />
        )}
      </div>
    </Modal>
  );
}
