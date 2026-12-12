import { create } from 'zustand';
import axiosClient, { TOKEN_KEY } from '../api/axiosClient';

const SELECTED_ITEMS_KEY = 'shoe_cart_selected_ids';

function readSelectedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(SELECTED_ITEMS_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(Number) : [];
  } catch {
    return [];
  }
}

function saveSelectedIds(ids) {
  localStorage.setItem(SELECTED_ITEMS_KEY, JSON.stringify(ids));
}

function syncSelectionWithItems(items, prevSelected) {
  const validIds = items.filter((i) => Number(i.coTheMua) === 1).map((i) => i.maCtgh);
  const kept = prevSelected.filter((id) => validIds.includes(id));
  // Nếu lần đầu hoặc danh sách cũ rỗng mà giỏ có hàng hợp lệ -> tự chọn sẵn toàn bộ sản phẩm hợp lệ
  const next = kept.length > 0 ? kept : validIds;
  saveSelectedIds(next);
  return next;
}

export const useCartStore = create((set, get) => ({
  items: [],
  selectedIds: readSelectedIds(),
  tongSoLuong: 0,
  tongTamTinh: 0,
  coSanPhamKhongHopLe: false,
  loading: false,
  loaded: false,

  setSelectedIds: (ids) => {
    const unique = Array.from(new Set(ids.map(Number)));
    saveSelectedIds(unique);
    set({ selectedIds: unique });
  },

  toggleSelectItem: (maCtgh) => {
    const cur = get().selectedIds;
    const next = cur.includes(maCtgh) ? cur.filter((id) => id !== maCtgh) : [...cur, maCtgh];
    saveSelectedIds(next);
    set({ selectedIds: next });
  },

  selectAllValid: (checked) => {
    if (!checked) {
      saveSelectedIds([]);
      set({ selectedIds: [] });
      return;
    }
    const validIds = get()
      .items.filter((i) => Number(i.coTheMua) === 1)
      .map((i) => i.maCtgh);
    saveSelectedIds(validIds);
    set({ selectedIds: validIds });
  },

  fetchCart: async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      saveSelectedIds([]);
      set({ items: [], selectedIds: [], tongSoLuong: 0, tongTamTinh: 0, coSanPhamKhongHopLe: false, loading: false, loaded: true });
      return;
    }
    set({ loading: true });
    try {
      const res = await axiosClient.get('/cart');
      const d = res.data || {};
      const items = d.items || [];
      const selectedIds = syncSelectionWithItems(items, get().selectedIds);
      set({
        items,
        selectedIds,
        tongSoLuong: d.tongSoLuong || 0,
        tongTamTinh: d.tongTamTinh || 0,
        coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
        loading: false,
        loaded: true,
      });
    } catch {
      set({ loading: false, loaded: true });
    }
  },

  addItem: async (maBt, soLuong = 1) => {
    const res = await axiosClient.post('/cart/items', { maBt, soLuong });
    const d = res.data || {};
    const items = d.items || [];
    const newlyAdded = items.find((i) => i.maBt === maBt);
    const mergedSel = newlyAdded
      ? Array.from(new Set([...get().selectedIds, newlyAdded.maCtgh]))
      : get().selectedIds;
    const selectedIds = syncSelectionWithItems(items, mergedSel);
    set({
      items,
      selectedIds,
      tongSoLuong: d.tongSoLuong || 0,
      tongTamTinh: d.tongTamTinh || 0,
      coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
    });
    return res;
  },

  updateQty: async (maCtgh, soLuong) => {
    const res = await axiosClient.put(`/cart/items/${maCtgh}`, { soLuong });
    const d = res.data || {};
    const items = d.items || [];
    const selectedIds = syncSelectionWithItems(items, get().selectedIds);
    set({
      items,
      selectedIds,
      tongSoLuong: d.tongSoLuong || 0,
      tongTamTinh: d.tongTamTinh || 0,
      coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
    });
  },

  switchVariant: async (maCtgh, maBt, soLuong) => {
    const res = await axiosClient.put(`/cart/items/${maCtgh}/variant`, { maBt, soLuong });
    const d = res.data || {};
    const items = d.items || [];
    const targetItem = items.find((i) => i.maBt === maBt);
    const nextSel = targetItem
      ? Array.from(new Set([...get().selectedIds.filter((id) => id !== maCtgh), targetItem.maCtgh]))
      : get().selectedIds;
    const selectedIds = syncSelectionWithItems(items, nextSel);
    set({
      items,
      selectedIds,
      tongSoLuong: d.tongSoLuong || 0,
      tongTamTinh: d.tongTamTinh || 0,
      coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
    });
    return res;
  },

  removeItem: async (maCtgh) => {
    const res = await axiosClient.delete(`/cart/items/${maCtgh}`);
    const d = res.data || {};
    const items = d.items || [];
    const remainingSel = get().selectedIds.filter((id) => id !== maCtgh);
    const validIds = items.filter((i) => Number(i.coTheMua) === 1).map((i) => i.maCtgh);
    const nextSel = remainingSel.filter((id) => validIds.includes(id));
    saveSelectedIds(nextSel);
    set({
      items,
      selectedIds: nextSel,
      tongSoLuong: d.tongSoLuong || 0,
      tongTamTinh: d.tongTamTinh || 0,
      coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
    });
  },

  removeBatch: async (ids) => {
    if (!ids || ids.length === 0) return;
    const res = await axiosClient.post('/cart/items/remove-batch', { ids });
    const d = res.data || {};
    const items = d.items || [];
    const idSet = new Set(ids);
    const validIds = items.filter((i) => Number(i.coTheMua) === 1).map((i) => i.maCtgh);
    const nextSel = get().selectedIds.filter((id) => !idSet.has(id) && validIds.includes(id));
    saveSelectedIds(nextSel);
    set({
      items,
      selectedIds: nextSel,
      tongSoLuong: d.tongSoLuong || 0,
      tongTamTinh: d.tongTamTinh || 0,
      coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
    });
  },

  clearCart: async () => {
    await axiosClient.delete('/cart');
    saveSelectedIds([]);
    set({ items: [], selectedIds: [], tongSoLuong: 0, tongTamTinh: 0, coSanPhamKhongHopLe: false });
  },

  mergeAfterLogin: async () => {
    try {
      const res = await axiosClient.post('/cart/merge');
      const d = res.data || {};
      const items = d.items || [];
      const selectedIds = syncSelectionWithItems(items, get().selectedIds);
      set({
        items,
        selectedIds,
        tongSoLuong: d.tongSoLuong || 0,
        tongTamTinh: d.tongTamTinh || 0,
        coSanPhamKhongHopLe: !!d.coSanPhamKhongHopLe,
      });
    } catch {
      // ignore if empty
    }
  },

  resetLocalCart: () => {
    saveSelectedIds([]);
    set({ items: [], selectedIds: [], tongSoLuong: 0, tongTamTinh: 0, coSanPhamKhongHopLe: false, loaded: true });
  },
}));
