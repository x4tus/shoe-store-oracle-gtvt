import { create } from 'zustand';
import axiosClient from '../api/axiosClient';

const WALLET_PREFIX = 'shoe_voucher_wallet_';
const SELECTED_KEY = 'shoe_selected_voucher_code';

function getWalletKey(maTk) {
  return `${WALLET_PREFIX}${maTk || 'guest'}`;
}

function readCodes(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(raw) ? raw.map((c) => String(c).toUpperCase()) : [];
  } catch {
    return [];
  }
}

function writeCodes(key, codes) {
  localStorage.setItem(key, JSON.stringify(Array.from(new Set(codes))));
}

function getCurrentUserId() {
  try {
    const u = JSON.parse(localStorage.getItem('shoe_user_info') || 'null');
    return u?.maTk || null;
  } catch {
    return null;
  }
}

export const useVoucherStore = create((set, get) => ({
  availableVouchers: [],
  claimedCodes: readCodes(getWalletKey(getCurrentUserId())),
  selectedCode: localStorage.getItem(SELECTED_KEY) || '',
  loading: false,

  fetchAvailableVouchers: async () => {
    set({ loading: true });
    try {
      const res = await axiosClient.get('/public/vouchers/available');
      set({ availableVouchers: res.data || [], loading: false });
      return res.data || [];
    } catch {
      set({ loading: false });
      return [];
    }
  },

  syncForUser: (maTk) => {
    const userKey = getWalletKey(maTk);
    const userCodes = readCodes(userKey);
    // Xóa mã đang chọn cũ khi đổi tài khoản hoặc đăng xuất để tránh dính mã không hợp lệ của user khác
    localStorage.removeItem(SELECTED_KEY);
    if (maTk) {
      const guestCodes = readCodes(getWalletKey(null));
      const merged = Array.from(new Set([...userCodes, ...guestCodes]));
      writeCodes(userKey, merged);
      set({ claimedCodes: merged, selectedCode: '' });
    } else {
      set({ claimedCodes: userCodes, selectedCode: '' });
    }
  },

  /**
   * Lưu voucher vào ví người dùng. Trả về true nếu mới lưu lần đầu, false nếu đã lưu trước đó.
   */
  claimVoucher: (code) => {
    const norm = String(code || '').trim().toUpperCase();
    if (!norm) return false;
    const current = get().claimedCodes;
    if (current.includes(norm)) {
      return false;
    }
    const next = [...current, norm];
    writeCodes(getWalletKey(getCurrentUserId()), next);
    set({ claimedCodes: next });
    return true;
  },

  claimAllAvailable: () => {
    const { availableVouchers, claimedCodes } = get();
    const newCodes = availableVouchers
      .filter((v) => v.duDieuKien !== false && (v.soLuongConLai === undefined || Number(v.soLuongConLai) > 0))
      .map((v) => String(v.maCode || '').toUpperCase())
      .filter((c) => c && !claimedCodes.includes(c));
    if (newCodes.length === 0) return 0;
    const next = [...claimedCodes, ...newCodes];
    writeCodes(getWalletKey(getCurrentUserId()), next);
    set({ claimedCodes: next });
    return newCodes.length;
  },

  isClaimed: (code) => {
    const norm = String(code || '').trim().toUpperCase();
    return get().claimedCodes.includes(norm);
  },

  selectVoucher: (code) => {
    const norm = String(code || '').trim().toUpperCase();
    if (norm) {
      localStorage.setItem(SELECTED_KEY, norm);
    } else {
      localStorage.removeItem(SELECTED_KEY);
    }
    set({ selectedCode: norm });
  },

  clearSelectedVoucher: () => {
    localStorage.removeItem(SELECTED_KEY);
    set({ selectedCode: '' });
  },
}));
