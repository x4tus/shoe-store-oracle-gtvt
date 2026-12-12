import dayjs from 'dayjs';

export const formatVnd = (value) => {
  const num = Number(value || 0);
  return new Intl.NumberFormat('vi-VN').format(Math.round(num)) + ' ₫';
};

export const formatDateTime = (val) => {
  if (!val) return '—';
  return dayjs(val).format('DD/MM/YYYY HH:mm');
};

export const formatDate = (val) => {
  if (!val) return '—';
  return dayjs(val).format('DD/MM/YYYY');
};

export const ORDER_STATUS_META = {
  CHO_XAC_NHAN: { label: 'Chờ xác nhận', color: 'gold' },
  DA_XAC_NHAN: { label: 'Đã xác nhận', color: 'blue' },
  DANG_GIAO: { label: 'Đang giao hàng', color: 'processing' },
  HOAN_THANH: { label: 'Hoàn thành', color: 'success' },
  DA_HUY: { label: 'Đã hủy', color: 'error' },
  TRA_HANG: { label: 'Trả hàng', color: 'volcano' },
};

export const PAYMENT_STATUS_META = {
  CHUA_THANH_TOAN: { label: 'Chưa thanh toán', color: 'default' },
  DA_THANH_TOAN: { label: 'Đã thanh toán', color: 'green' },
  CHO_HOAN_TIEN: { label: 'Chờ hoàn tiền', color: 'red' },
  DA_HOAN_TIEN: { label: 'Đã hoàn tiền', color: 'purple' },
};

export const MEMBER_TIER_META = {
  THANH_VIEN: { label: 'Thành viên', color: 'default' },
  BAC: { label: 'Hạng Bạc', color: 'cyan' },
  VANG: { label: 'Hạng Vàng', color: 'gold' },
  KIM_CUONG: { label: 'Kim Cương', color: 'geekblue' },
};

export const FALLBACK_SHOE_IMG = '/images/shoes/den.jpg';

/**
 * Regex kiểm tra đầu số di động thật tại Việt Nam (10 chữ số):
 * Viettel (032-039, 086, 096-098), Vinaphone (081-085, 088, 091, 094),
 * Mobifone (070, 076-079, 089, 090, 093), Vietnamobile/Gmobile/Wintel (052, 055, 056, 058, 059, 092, 099).
 */
export const VN_MOBILE_REGEX = /^(03[2-9]|05[25689]|07[06-9]|08[1-9]|09[0-9])[0-9]{7}$/;

/**
 * Tính đồng hồ đếm ngược thời gian thực tới thời điểm hết hạn voucher.
 */
export const formatVoucherCountdown = (hetHanLuc, ngayKetThuc, nowMs = Date.now()) => {
  let targetMs = null;
  if (hetHanLuc) {
    targetMs = dayjs(hetHanLuc).valueOf();
  } else if (ngayKetThuc) {
    targetMs = dayjs(ngayKetThuc).endOf('day').valueOf();
  }
  if (!targetMs || Number.isNaN(targetMs)) {
    return { expired: false, urgent: false, text: 'Đang áp dụng' };
  }
  const diffSec = Math.floor((targetMs - nowMs) / 1000);
  if (diffSec <= 0) {
    return { expired: true, urgent: true, text: 'Đã hết hạn' };
  }
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  const hms = `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  if (days >= 1) {
    return {
      expired: false,
      urgent: days <= 2,
      text: `Còn ${days} ngày ${hms}`,
    };
  }
  return {
    expired: false,
    urgent: true,
    text: `Còn ${hms}`,
  };
};
