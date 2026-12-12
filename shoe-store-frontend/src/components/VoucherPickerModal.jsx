import React, { useEffect, useState } from 'react';
import { App, Button, Empty, Input, Modal, Tag } from 'antd';
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  GiftOutlined,
  InfoCircleOutlined,
  LockOutlined,
  StarFilled,
} from '@ant-design/icons';
import { useVoucherStore } from '../store/useVoucherStore';
import { formatDate, formatVnd, formatVoucherCountdown } from '../utils/format';

/**
 * Modal Ví Voucher thời gian thực — dùng chung ở Trang chủ, Giỏ hàng, Thanh toán & Chi tiết SP.
 * - Hiển thị đếm ngược thời gian thực tới lúc hết hạn (hetHanLuc).
 * - Hiển thị giới hạn số lượng toàn hệ thống, số lượt/khách và điều kiện tài khoản mới (tính theo TAI_KHOAN.ngay_tao).
 * - Khóa các mã không đủ điều kiện kèm lý do rõ ràng.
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
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (open) {
      fetchAvailableVouchers();
      setPickedCode(appliedCode || '');
      setManualCode('');
      setNowMs(Date.now());
    }
  }, [open, appliedCode]);

  // Đồng hồ đếm ngược thời gian thực từng giây
  useEffect(() => {
    if (!open) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [open]);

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
    const matched = availableVouchers.find((v) => String(v.maCode || '').toUpperCase() === code);
    if (matched && matched.duDieuKien === false) {
      message.warning(matched.lyDoKhongDuDieuKien || 'Tài khoản của bạn không đủ điều kiện dùng mã này');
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
    const totalQuota = Number(v.soLuongToiDa || 0);
    const usedQuota = Number(v.soLuongDaDung || 0);
    const remaining =
      v.soLuongConLai !== undefined && v.soLuongConLai !== null
        ? Math.max(0, Number(v.soLuongConLai))
        : Math.max(0, totalQuota - usedQuota);
    const usedPct = totalQuota > 0 ? Math.min(100, Math.round((usedQuota / totalQuota) * 100)) : 0;

    const countdown = formatVoucherCountdown(v.hetHanLuc, v.ngayKetThuc, nowMs);
    const serverEligible = v.duDieuKien !== false;
    const accountEligible = serverEligible && !countdown.expired && remaining > 0;
    const missing = Math.max(0, minOrder - subtotal);
    const orderEligible = mode === 'claim' || subtotal >= minOrder;
    const canSelect = accountEligible && orderEligible;
    const isSelected = pickedCode === v.maCode;

    let blockedReason = '';
    if (countdown.expired) blockedReason = 'Mã giảm giá đã hết hạn sử dụng';
    else if (remaining <= 0) blockedReason = 'Mã giảm giá đã hết lượt phát hành';
    else if (!serverEligible) blockedReason = v.lyDoKhongDuDieuKien || 'Tài khoản không đủ điều kiện áp dụng mã này';
    else if (mode === 'select' && missing > 0) blockedReason = `Mua thêm ${formatVnd(missing)} để đạt đơn tối thiểu`;

    const badgeText =
      v.loaiGiam === 'PHAN_TRAM'
        ? `-${v.giaTriGiam}%`
        : `-${Math.round(Number(v.giaTriGiam || 0) / 1000)}K`;

    return (
      <div
        key={v.maKm}
        onClick={() => {
          if (mode === 'select' && isClaimed && canSelect) {
            setPickedCode(isSelected ? '' : v.maCode);
          }
        }}
        className={`shp-voucher border transition-all ${
          isSelected ? 'border-shp ring-1 ring-shp/30' : 'border-black/10'
        } ${!accountEligible || (mode === 'select' && isClaimed && !canSelect) ? 'opacity-65 bg-[#fafafa]' : ''} ${
          mode === 'select' && isClaimed && canSelect ? 'cursor-pointer hover:border-shp/60' : ''
        }`}
      >
        <div className={`shp-voucher-left w-[94px]! ${!accountEligible ? 'grayscale opacity-75' : ''}`}>
          <span className="text-[10px] uppercase tracking-wider text-white/85">ShoeStore</span>
          <span className="text-lg font-bold leading-tight mt-0.5">{badgeText}</span>
          <span className="text-[10px] bg-white/20 px-1.5 py-[1px] rounded-[2px] mt-1 font-mono">
            {v.maCode}
          </span>
        </div>

        <div className="flex-1 min-w-0 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium text-shp-text line-clamp-1">{v.tenKm}</span>
              {v.chiDanhChoKhachMoi && (
                <Tag color="gold" className="m-0! text-[10px]! leading-tight px-1.5!">
                  <StarFilled className="mr-0.5" /> Khách mới (TK ≤ {v.soNgayTaiKhoanToiDa || 7} ngày)
                </Tag>
              )}
              {Number(v.gioiHanMoiKhach || 0) > 0 && (
                <Tag color="cyan" className="m-0! text-[10px]! leading-tight px-1.5!">
                  Tối đa {v.gioiHanMoiKhach} lượt/khách
                </Tag>
              )}
            </div>

            <div className="text-xs text-shp-muted">
              Đơn tối thiểu <strong>{formatVnd(minOrder)}</strong>
              {v.giamToiDa ? ` · Giảm tối đa ${formatVnd(v.giamToiDa)}` : ''}
            </div>

            {/* Thanh tiến trình & đếm ngược thời gian thực */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              <span className={`font-medium flex items-center gap-1 ${countdown.urgent ? 'text-shp' : 'text-black/55'}`}>
                <ClockCircleOutlined /> {countdown.text}
              </span>
              <span className="text-black/45">
                Còn <strong>{remaining}</strong>/{totalQuota} lượt
              </span>
              {v.conLuotCuaToi !== undefined && v.conLuotCuaToi !== null && (
                <span className={v.conLuotCuaToi > 0 ? 'text-emerald-700' : 'text-red-600'}>
                  Lượt của bạn: {v.conLuotCuaToi}/{v.gioiHanMoiKhach || 1}
                </span>
              )}
            </div>

            <div className="h-1 bg-black/10 rounded-full overflow-hidden max-w-[200px]">
              <div className="h-full bg-shp transition-all" style={{ width: `${Math.max(5, usedPct)}%` }} />
            </div>

            {blockedReason && (
              <div className="text-[11px] text-shp flex items-start gap-1 pt-0.5 leading-snug">
                <InfoCircleOutlined className="mt-0.5 shrink-0" />
                <span>{blockedReason}</span>
              </div>
            )}
            {!blockedReason && (
              <div className="text-[10px] text-black/40">HSD: {formatDate(v.ngayKetThuc)}</div>
            )}
          </div>

          <div className="shrink-0">
            {!accountEligible ? (
              <Tag icon={<LockOutlined />} color="default" className="m-0! text-[11px]!">
                Không đủ ĐK
              </Tag>
            ) : !isClaimed ? (
              <Button
                type="primary"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  const added = claimVoucher(v.maCode);
                  if (added) {
                    message.success(`Đã lưu mã ${v.maCode} vào Kho Voucher!`);
                  }
                  if (mode === 'select' && canSelect) {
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
                    : canSelect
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
      width={600}
      title={
        <div className="flex items-center gap-2 font-medium text-base text-shp-text">
          <GiftOutlined className="text-shp" />
          {mode === 'claim' ? 'Săn Mã Giảm Giá ShoeStore (Thời Gian Thực)' : 'Chọn ShoeStore Voucher'}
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
                Áp dụng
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
                if (count > 0) message.success(`Đã lưu thêm ${count} mã đủ điều kiện vào Kho Voucher!`);
                else message.info('Không còn mã đủ điều kiện mới để lưu!');
              }}
            >
              Lưu tất cả mã đủ điều kiện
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
          placeholder="Nhập mã giảm giá (VD: CHAOBANMOI, NEWMEM100K, HANOI12...)"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value.toUpperCase())}
          onPressEnter={handleManualApply}
        />
        <Button onClick={handleManualApply} disabled={!manualCode.trim()}>
          Áp Dụng
        </Button>
      </div>

      <div className="max-h-[440px] overflow-y-auto space-y-4 pr-1">
        {/* Nhóm 1: Voucher đã lưu */}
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

        {/* Nhóm 2: Săn thêm Voucher */}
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
                  if (n > 0) message.success(`Đã lưu ${n} mã đủ điều kiện vào Kho Voucher!`);
                  else message.info('Không còn mã đủ điều kiện nào để lưu thêm.');
                }}
                className="text-xs text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer"
              >
                Lưu tất cả đủ ĐK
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
