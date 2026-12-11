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

export const FALLBACK_SHOE_IMG =
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80';
