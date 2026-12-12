import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App,
  Badge,
  Button,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip,
} from 'antd';
import {
  BarcodeOutlined,
  CheckCircleFilled,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  FileTextOutlined,
  HistoryOutlined,
  InboxOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  ThunderboltOutlined,
  TruckOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useLocation, useOutletContext } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import PageHeader from '../../components/admin/PageHeader';
import {
  printImportReceipt,
  printPackingSlips,
  printPickList,
} from '../../components/admin/PrintDocuments';
import { exportToCsv } from '../../utils/exportCsv';
import {
  FALLBACK_SHOE_IMG,
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../utils/format';

const STOCK_STATUS_META = {
  HET_HANG: { label: 'Hết hàng', color: 'error' },
  SAP_HET: { label: 'Sắp hết hàng', color: 'warning' },
  CON_HANG: { label: 'Còn hàng', color: 'success' },
};

const IMPORT_STATUS_META = {
  DA_NHAP: { label: 'Đã nhập kho', color: 'success' },
  NHAP_TAM: { label: 'Lưu nháp tạm', color: 'warning' },
  DA_HUY: { label: 'Đã hủy', color: 'error' },
};

// Khớp 100% với ràng buộc CHECK ck_lsk_loai trong Oracle 02_schema_tables_indexes.sql
const MOVEMENT_META = {
  NHAP_KHO: { label: 'Nhập kho NCC', color: 'success' },
  XUAT_BAN: { label: 'Xuất bán hàng', color: 'volcano' },
  HOAN_HUY_DON: { label: 'Hoàn kho hủy đơn', color: 'blue' },
  HOAN_TRA_HANG: { label: 'Khách trả hàng', color: 'purple' },
  KIEM_KE: { label: 'Kiểm kê / Điều chỉnh', color: 'gold' },
};

const CARRIERS = [
  { value: 'GHN', label: 'Giao Hàng Nhanh (GHN)' },
  { value: 'GHTK', label: 'Giao Hàng Tiết Kiệm (GHTK)' },
  { value: 'JT', label: 'J&T Express' },
  { value: 'VTP', label: 'Viettel Post' },
  { value: 'SPX', label: 'SPX Express' },
];

function SectionHeader({ title, subtitle, extra }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] px-4 py-3">
      <div>
        <div className="flex items-center gap-2 text-[14px] font-medium text-[#222]">
          <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
          <span>{title}</span>
        </div>
        {subtitle && <div className="mt-0.5 text-[12px] text-[#757575]">{subtitle}</div>}
      </div>
      {extra}
    </div>
  );
}

export default function WarehousePage() {
  const { message } = App.useApp();
  const location = useLocation();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuthStore();
  const canHandoverCarrier = ['ADMIN', 'THU_KHO'].includes(user?.role || '');
  const [auditOrderModal, setAuditOrderModal] = useState({ open: false, detail: null, loading: false });

  const [activeTab, setActiveTab] = useState(location.state?.tab || 'inventory');
  const [inventory, setInventory] = useState([]);
  const [stockFilter, setStockFilter] = useState(location.state?.stockFilter || '');
  const [brandFilter, setBrandFilter] = useState('');
  const [invSearch, setInvSearch] = useState('');

  // Outbound Packing (Đơn DA_XAC_NHAN & DANG_GIAO)
  const [packingSubStatus, setPackingSubStatus] = useState('DA_XAC_NHAN');
  const [packingOrders, setPackingOrders] = useState([]);
  const [shippingOrders, setShippingOrders] = useState([]);
  const [selectedPackIds, setSelectedPackIds] = useState([]);
  const [packingLoading, setPackingLoading] = useState(false);
  const [handoverModal, setHandoverModal] = useState({ open: false, order: null });
  const [handoverForm] = Form.useForm();

  // Imports
  const [imports, setImports] = useState([]);
  const [importStatusFilter, setImportStatusFilter] = useState('');
  const [importSearch, setImportSearch] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importForm] = Form.useForm();
  const watchedImportItems = Form.useWatch('items', importForm);
  const [quickSkuInput, setQuickSkuInput] = useState('');

  // Stocktake (Kiểm kê KIEM_KE)
  const [stocktakeMap, setStocktakeMap] = useState({});
  const [stocktakeSearch, setStocktakeSearch] = useState('');
  const [onlyDiffRows, setOnlyDiffRows] = useState(false);
  const [stocktakeReason, setStocktakeReason] = useState('');
  const [submittingStocktake, setSubmittingStocktake] = useState(false);

  // Audit & History & Suppliers
  const [history, setHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('');
  const [audit, setAudit] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // SKU Detail & Stock Card Drawer
  const [skuDrawer, setSkuDrawer] = useState({ open: false, sku: null, logs: [], loading: false });
  const [editingMinStock, setEditingMinStock] = useState(null);

  // Supplier Modal
  const [supModal, setSupModal] = useState({ open: false, editing: null });
  const [supForm] = Form.useForm();

  useEffect(() => {
    if (location.state?.tab) setActiveTab(location.state.tab);
    if (location.state?.stockFilter !== undefined) setStockFilter(location.state.stockFilter);
  }, [location.state]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [inv, imp, his, aud, sup, packRes, shipRes] = await Promise.all([
        axiosClient.get('/admin/warehouse/inventory'),
        axiosClient.get('/admin/warehouse/imports'),
        axiosClient.get('/admin/warehouse/stock-history'),
        axiosClient.get('/admin/warehouse/stock-audit'),
        axiosClient.get('/admin/warehouse/suppliers'),
        axiosClient.get('/admin/orders', { params: { trangThai: 'DA_XAC_NHAN', hinhThucMua: 'ONLINE', size: 50 } }).catch(() => ({ data: { items: [] } })),
        axiosClient.get('/admin/orders', { params: { trangThai: 'DANG_GIAO', hinhThucMua: 'ONLINE', size: 50 } }).catch(() => ({ data: { items: [] } })),
      ]);
      setInventory(inv.data || []);
      setImports(imp.data || []);
      setHistory(his.data || []);
      setAudit(aud.data || []);
      setSuppliers(sup.data || []);
      setPackingOrders(packRes.data?.items || []);
      setShippingOrders(shipRes.data?.items || []);
      outletCtx.refreshAlerts?.();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // ==================== KPI & FILTER MEMOS ====================
  const kpi = useMemo(() => {
    const totalSku = inventory.length;
    const totalStock = inventory.reduce((sum, i) => sum + Number(i.soLuongTon || 0), 0);
    const totalValue = inventory.reduce(
      (sum, i) => sum + Number(i.soLuongTon || 0) * Number(i.giaNhap || 0),
      0
    );
    const lowStock = inventory.filter((i) => i.tinhTrangKho === 'SAP_HET').length;
    const outOfStock = inventory.filter((i) => i.tinhTrangKho === 'HET_HANG').length;
    return { totalSku, totalStock, totalValue, lowStock, outOfStock };
  }, [inventory]);

  const uniqueBrands = useMemo(
    () => Array.from(new Set(inventory.map((i) => i.tenTh).filter(Boolean))).sort(),
    [inventory]
  );

  const lowOrOutSkus = useMemo(
    () => inventory.filter((i) => i.tinhTrangKho === 'HET_HANG' || i.tinhTrangKho === 'SAP_HET'),
    [inventory]
  );

  const filteredInv = useMemo(() => {
    const kw = invSearch.trim().toLowerCase();
    return inventory.filter((i) => {
      if (stockFilter && i.tinhTrangKho !== stockFilter) return false;
      if (brandFilter && i.tenTh !== brandFilter) return false;
      if (kw) {
        const match =
          (i.maSku || '').toLowerCase().includes(kw) ||
          (i.tenSp || '').toLowerCase().includes(kw) ||
          (i.tenMau || '').toLowerCase().includes(kw) ||
          (i.tenTh || '').toLowerCase().includes(kw);
        if (!match) return false;
      }
      return true;
    });
  }, [inventory, stockFilter, brandFilter, invSearch]);

  const filteredImports = useMemo(() => {
    const kw = importSearch.trim().toLowerCase();
    return imports.filter((r) => {
      if (importStatusFilter && r.receipt?.trangThai !== importStatusFilter) return false;
      if (kw) {
        const mCode = (r.receipt?.soPhieu || '').toLowerCase().includes(kw);
        const mNcc = (r.tenNcc || '').toLowerCase().includes(kw);
        const mNv = (r.tenNhanVien || '').toLowerCase().includes(kw);
        if (!mCode && !mNcc && !mNv) return false;
      }
      return true;
    });
  }, [imports, importStatusFilter, importSearch]);

  const filteredHistory = useMemo(() => {
    const kw = historySearch.trim().toLowerCase();
    return history.filter((r) => {
      if (historyTypeFilter && r.log?.loaiBienDong !== historyTypeFilter) return false;
      if (kw) {
        const mSku = (r.maSku || '').toLowerCase().includes(kw);
        const mDoc = (r.log?.maChungTu || '').toLowerCase().includes(kw);
        const mNote = (r.log?.ghiChu || '').toLowerCase().includes(kw);
        return mSku || mDoc || mNote;
      }
      return true;
    });
  }, [history, historySearch, historyTypeFilter]);

  const filteredSuppliers = useMemo(() => {
    const kw = supplierSearch.trim().toLowerCase();
    if (!kw) return suppliers;
    return suppliers.filter((s) => {
      return (
        (s.tenNcc || '').toLowerCase().includes(kw) ||
        (s.sdt || '').toLowerCase().includes(kw) ||
        (s.maSoThue || '').toLowerCase().includes(kw)
      );
    });
  }, [suppliers, supplierSearch]);

  const auditSummary = useMemo(() => {
    const matched = audit.filter((a) => Number(a.chenhLechKiemToan) === 0).length;
    return { total: audit.length, matched, diff: audit.length - matched };
  }, [audit]);

  // ==================== SMART IMPORT MODAL HELPERS ====================
  const openImportModal = (presetItems = null, defaultNote = '') => {
    importForm.resetFields();
    setQuickSkuInput('');
    const first = inventory[0];
    const items =
      presetItems && presetItems.length > 0
        ? presetItems
        : first
        ? [{ maBt: first.maBt, soLuongNhap: 10, donGiaNhap: Number(first.giaNhap || 1500000) }]
        : [];
    importForm.setFieldsValue({
      maNcc: suppliers[0]?.maNcc,
      trangThai: 'DA_NHAP',
      ghiChu: defaultNote,
      items,
    });
    setImportModalOpen(true);
  };

  const openQuickRestockAllLow = () => {
    if (lowOrOutSkus.length === 0) {
      message.info('Tất cả SKU hiện đều đang trên ngưỡng tồn tối thiểu!');
      return;
    }
    const items = lowOrOutSkus.map((sku) => {
      const target = Math.max(10, Number(sku.tonToiThieu || 5) * 2 - Number(sku.soLuongTon || 0));
      return {
        maBt: sku.maBt,
        soLuongNhap: target,
        donGiaNhap: Number(sku.giaNhap || 1500000),
      };
    });
    openImportModal(items, `Nhập bổ sung tự động ${items.length} SKU hết / sắp hết hàng`);
  };

  const handleQuickAddSkuByBarcode = () => {
    const code = quickSkuInput.trim().toLowerCase();
    if (!code) return;
    const found = inventory.find(
      (i) => (i.maSku || '').toLowerCase() === code || (i.maSku || '').toLowerCase().includes(code)
    );
    if (!found) {
      message.warning(`Không tìm thấy mã SKU khớp với "${quickSkuInput.trim()}"`);
      return;
    }
    const current = importForm.getFieldValue('items') || [];
    const existingIdx = current.findIndex((row) => row?.maBt === found.maBt);
    if (existingIdx >= 0) {
      const updated = current.map((row, idx) =>
        idx === existingIdx ? { ...row, soLuongNhap: Number(row.soLuongNhap || 0) + 1 } : row
      );
      importForm.setFieldValue('items', updated);
      message.success(`Đã cộng +1 SL cho ${found.maSku}`);
    } else {
      importForm.setFieldValue('items', [
        ...current,
        { maBt: found.maBt, soLuongNhap: 10, donGiaNhap: Number(found.giaNhap || 1500000) },
      ]);
      message.success(`Đã thêm ${found.maSku} (Giá vốn: ${formatVnd(found.giaNhap)})`);
    }
    setQuickSkuInput('');
  };

  const importPreview = useMemo(() => {
    if (!Array.isArray(watchedImportItems)) return { qty: 0, total: 0 };
    return watchedImportItems.reduce(
      (acc, row) => ({
        qty: acc.qty + Number(row?.soLuongNhap || 0),
        total: acc.total + Number(row?.soLuongNhap || 0) * Number(row?.donGiaNhap || 0),
      }),
      { qty: 0, total: 0 }
    );
  }, [watchedImportItems]);

  // ==================== SKU DETAIL & STOCK CARD DRAWER ====================
  const openSkuDetailDrawer = async (sku) => {
    setSkuDrawer({ open: true, sku, logs: [], loading: true });
    setEditingMinStock(sku.tonToiThieu ?? 5);
    try {
      const res = await axiosClient.get('/admin/warehouse/stock-history', { params: { maBt: sku.maBt } });
      setSkuDrawer({ open: true, sku, logs: res.data || [], loading: false });
    } catch {
      setSkuDrawer((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSaveMinStock = async (maBt, newMin) => {
    try {
      await axiosClient.patch(`/admin/warehouse/variants/${maBt}/min-stock`, { tonToiThieu: Number(newMin) });
      message.success(`Đã cập nhật ngưỡng tồn tối thiểu = ${newMin}`);
      await loadAll();
      if (skuDrawer.sku?.maBt === maBt) {
        setSkuDrawer((prev) => ({
          ...prev,
          sku: { ...prev.sku, tonToiThieu: Number(newMin) },
        }));
      }
    } catch (err) {
      message.error(err.message);
    }
  };

  // ==================== OUTBOUND PACKING & HANDOVER ====================
  const activeOutboundOrders = packingSubStatus === 'DA_XAC_NHAN' ? packingOrders : shippingOrders;

  const fetchOrderDetailsForIds = async (ids) => {
    setPackingLoading(true);
    try {
      const results = await Promise.all(ids.map((id) => axiosClient.get(`/admin/orders/${id}`)));
      return results.map((r) => r.data).filter(Boolean);
    } catch (err) {
      message.error(err.message);
      return [];
    } finally {
      setPackingLoading(false);
    }
  };

  const handlePrintPickListSelected = async () => {
    const ids = selectedPackIds.length > 0 ? selectedPackIds : packingOrders.map((o) => o.maDh);
    if (ids.length === 0) {
      message.info('Không có đơn hàng nào đang chờ soạn hàng');
      return;
    }
    const details = await fetchOrderDetailsForIds(ids);
    if (details.length > 0) printPickList(details);
  };

  const handlePrintPackingSlipSelected = async (singleId = null) => {
    const ids = singleId ? [singleId] : selectedPackIds;
    if (ids.length === 0) {
      message.warning('Vui lòng chọn ít nhất 1 đơn hàng để in phiếu giao');
      return;
    }
    const details = await fetchOrderDetailsForIds(ids);
    if (details.length > 0) printPackingSlips(details);
  };

  const openHandoverModal = (order) => {
    handoverForm.resetFields();
    handoverForm.setFieldsValue({
      donViVanChuyen: 'GHN',
      maVanDon: `GHN${Date.now().toString().slice(-8)}`,
    });
    setHandoverModal({ open: true, order });
  };

  const openOrderAuditModal = async (maDh) => {
    setAuditOrderModal({ open: true, detail: null, loading: true });
    try {
      const res = await axiosClient.get(`/admin/orders/${maDh}`);
      setAuditOrderModal({ open: true, detail: res.data, loading: false });
    } catch (err) {
      message.error(err.message);
      setAuditOrderModal({ open: false, detail: null, loading: false });
    }
  };

  const submitHandover = async (vals) => {
    if (!handoverModal.order) return;
    try {
      await axiosClient.put(`/admin/orders/${handoverModal.order.maDh}/status`, {
        trangThaiMoi: 'DANG_GIAO',
        donViVanChuyen: vals.donViVanChuyen,
        maVanDon: vals.maVanDon?.trim(),
        lyDo: vals.ghiChu || null,
      });
      message.success(`Đã đóng gói & bàn giao đơn ${handoverModal.order.maCodeDh} cho ${vals.donViVanChuyen}!`);
      setHandoverModal({ open: false, order: null });
      setSelectedPackIds((prev) => prev.filter((id) => id !== handoverModal.order.maDh));
      loadAll();
    } catch (err) {
      message.error(err.message);
    }
  };

  // ==================== STOCKTAKE (KIỂM KÊ KIEM_KE) ====================
  const stocktakeDiffs = useMemo(() => {
    const list = [];
    for (const sku of inventory) {
      if (stocktakeMap[sku.maBt] === undefined || stocktakeMap[sku.maBt] === null) continue;
      const actual = Number(stocktakeMap[sku.maBt]);
      const book = Number(sku.soLuongTon || 0);
      const diff = actual - book;
      if (diff !== 0) {
        list.push({
          sku,
          book,
          actual,
          diff,
          valueDiff: diff * Number(sku.giaNhap || 0),
        });
      }
    }
    return list;
  }, [inventory, stocktakeMap]);

  const filteredStocktakeRows = useMemo(() => {
    const kw = stocktakeSearch.trim().toLowerCase();
    return inventory.filter((sku) => {
      if (onlyDiffRows) {
        const val = stocktakeMap[sku.maBt];
        if (val === undefined || val === null || Number(val) === Number(sku.soLuongTon || 0)) return false;
      }
      if (kw) {
        return (
          (sku.maSku || '').toLowerCase().includes(kw) ||
          (sku.tenSp || '').toLowerCase().includes(kw) ||
          (sku.tenMau || '').toLowerCase().includes(kw)
        );
      }
      return true;
    });
  }, [inventory, stocktakeSearch, onlyDiffRows, stocktakeMap]);

  const handleSubmitStocktake = async () => {
    if (stocktakeDiffs.length === 0) {
      message.warning('Chưa có SKU nào nhập số lượng thực tế khác với tồn sổ sách');
      return;
    }
    const reason = stocktakeReason.trim() || 'Kiểm kê định kỳ & cân bằng tồn kho thực tế';
    setSubmittingStocktake(true);
    try {
      const res = await axiosClient.post('/admin/warehouse/stock-adjust', {
        lyDo: reason,
        items: stocktakeDiffs.map((d) => ({ maBt: d.sku.maBt, tonThucTe: d.actual })),
      });
      const r = res.data;
      message.success(
        `Đã cân bằng ${r.adjustedCount} SKU (Phiếu ${r.maPhieuKiemKe}) & ghi thẻ kho KIEM_KE khớp 100%!`
      );
      setStocktakeMap({});
      setStocktakeReason('');
      await loadAll();
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmittingStocktake(false);
    }
  };

  // ==================== CSV EXPORTS ====================
  const handleExportInventoryCsv = () => {
    exportToCsv(
      'ton_kho_shoestore',
      [
        { title: 'Mã SKU', value: 'maSku' },
        { title: 'Sản phẩm', value: 'tenSp' },
        { title: 'Thương hiệu', value: 'tenTh' },
        { title: 'Màu sắc', value: 'tenMau' },
        { title: 'Size EU', value: 'sizeEu' },
        { title: 'Giá nhập', value: 'giaNhap' },
        { title: 'Giá bán', value: 'giaBan' },
        { title: 'Tồn hiện tại', value: 'soLuongTon' },
        { title: 'Tồn tối thiểu', value: 'tonToiThieu' },
        { title: 'Giá trị vốn tồn', value: (r) => Number(r.soLuongTon || 0) * Number(r.giaNhap || 0) },
        { title: 'Trạng thái', value: (r) => STOCK_STATUS_META[r.tinhTrangKho]?.label || r.tinhTrangKho },
      ],
      filteredInv
    );
  };

  const handleExportHistoryCsv = () => {
    exportToCsv(
      'the_kho_shoestore',
      [
        { title: 'Thời gian', value: (r) => formatDateTime(r.log?.thoiGian) },
        { title: 'Mã SKU', value: 'maSku' },
        { title: 'Sản phẩm', value: 'tenSp' },
        { title: 'Loại biến động', value: (r) => MOVEMENT_META[r.log?.loaiBienDong]?.label || r.log?.loaiBienDong },
        { title: 'Thay đổi', value: (r) => r.log?.soLuongThayDoi },
        { title: 'Tồn trước', value: (r) => r.log?.tonTruoc },
        { title: 'Tồn sau', value: (r) => r.log?.tonSau },
        { title: 'Chứng từ', value: (r) => r.log?.maChungTu || '' },
        { title: 'Ghi chú', value: (r) => r.log?.ghiChu || '' },
      ],
      filteredHistory
    );
  };

  const openSupplierModal = (editing = null) => {
    supForm.resetFields();
    if (editing) {
      supForm.setFieldsValue({
        tenNcc: editing.tenNcc,
        maSoThue: editing.maSoThue,
        nguoiLienHe: editing.nguoiLienHe,
        sdt: editing.sdt,
        email: editing.email,
        diaChi: editing.diaChi,
      });
    }
    setSupModal({ open: true, editing });
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Quản lý Kho hàng (WMS)"
        subtitle="Tồn kho định giá · Đóng gói xuất kho (Pick List & Packing Slip) · Nhập kho thông minh · Kiểm kê cân bằng kho"
        extra={
          <>
            <Button icon={<ReloadOutlined />} onClick={loadAll} loading={loading}>
              Làm mới
            </Button>
            {lowOrOutSkus.length > 0 && activeTab !== 'suppliers' && (
              <Button
                icon={<ThunderboltOutlined />}
                className="border-shp! text-shp! bg-shp-light! hover:bg-shp-soft!"
                onClick={openQuickRestockAllLow}
              >
                Nhập nhanh {lowOrOutSkus.length} SKU sắp hết
              </Button>
            )}
            {activeTab === 'suppliers' ? (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => openSupplierModal(null)}>
                Thêm NCC
              </Button>
            ) : (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => openImportModal()}>
                Tạo phiếu nhập
              </Button>
            )}
          </>
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarStyle={{ marginBottom: 0 }}
          items={[
            {
              key: 'inventory',
              label: `Tồn kho & Định giá (${inventory.length})`,
            },
            {
              key: 'packing',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  Xuất kho & Đóng gói
                  {packingOrders.length > 0 && (
                    <Badge count={packingOrders.length} size="small" color="#ee4d2d" />
                  )}
                </span>
              ),
            },
            {
              key: 'imports',
              label: `Phiếu nhập kho (${imports.length})`,
            },
            {
              key: 'stocktake',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  Kiểm kê & Cân bằng
                  {stocktakeDiffs.length > 0 && (
                    <Badge count={stocktakeDiffs.length} size="small" color="#faad14" />
                  )}
                </span>
              ),
            },
            {
              key: 'audit',
              label: `Thẻ kho & Đối soát (${history.length})`,
            },
            {
              key: 'suppliers',
              label: `Nhà cung cấp (${suppliers.length})`,
            },
          ]}
        />
      </PageHeader>

      {/* ==================== TAB 1: TỒN KHO & ĐỊNH GIÁ ==================== */}
      {activeTab === 'inventory' && (
        <div className="space-y-3">
          {/* 5 KPI Cards chuẩn WMS */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => setStockFilter('')}
              className={`shp-card cursor-pointer border p-4 text-left transition-colors ${
                stockFilter === '' ? 'border-shp bg-shp-light/30' : 'border-[#e8e8e8] hover:border-[#d0d0d0]'
              }`}
            >
              <div className="text-[12px] text-[#757575]">Tổng số SKU</div>
              <div className="mt-1 text-[22px] font-medium leading-7 text-[#222]">{kpi.totalSku}</div>
              <div className="mt-0.5 text-[11px] text-[#999]">Biến thể đang quản lý</div>
            </button>

            <div className="shp-card border border-[#e8e8e8] p-4">
              <div className="text-[12px] text-[#757575]">Tổng đôi sẵn bán</div>
              <div className="mt-1 text-[22px] font-medium leading-7 text-shp-green">
                {new Intl.NumberFormat('vi-VN').format(kpi.totalStock)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#999]">Đôi giày thực tế tại kho</div>
            </div>

            <div className="shp-card border border-[#e8e8e8] p-4">
              <div className="text-[12px] text-[#757575]">Giá trị vốn tồn kho</div>
              <div className="mt-1 text-[19px] font-medium leading-7 text-[#2673dd]">
                {formatVnd(kpi.totalValue)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#999]">Tính theo Tồn × Giá nhập</div>
            </div>

            <button
              type="button"
              onClick={() => setStockFilter(stockFilter === 'SAP_HET' ? '' : 'SAP_HET')}
              className={`shp-card cursor-pointer border p-4 text-left transition-colors ${
                stockFilter === 'SAP_HET' ? 'border-[#ffb100] bg-[#fffbe6]' : 'border-[#e8e8e8] hover:border-[#ffb100]'
              }`}
            >
              <div className="text-[12px] text-[#757575]">Sắp hết hàng</div>
              <div className="mt-1 text-[22px] font-medium leading-7 text-[#d48806]">{kpi.lowStock}</div>
              <div className="mt-0.5 text-[11px] text-[#999]">SKU ≤ ngưỡng tối thiểu</div>
            </button>

            <button
              type="button"
              onClick={() => setStockFilter(stockFilter === 'HET_HANG' ? '' : 'HET_HANG')}
              className={`shp-card cursor-pointer border p-4 text-left transition-colors ${
                stockFilter === 'HET_HANG' ? 'border-[#ee2c4a] bg-[#fff1f0]' : 'border-[#e8e8e8] hover:border-[#ee2c4a]'
              }`}
            >
              <div className="text-[12px] text-[#757575]">Hết hàng</div>
              <div className="mt-1 text-[22px] font-medium leading-7 text-[#ee2c4a]">{kpi.outOfStock}</div>
              <div className="mt-0.5 text-[11px] text-[#999]">SKU có tồn bằng 0</div>
            </button>
          </div>

          {/* Inventory Filter & Rich Table */}
          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efefef] p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Input
                  allowClear
                  prefix={<SearchOutlined className="text-[#999]" />}
                  placeholder="Tìm mã SKU, tên giày, màu, hãng..."
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  className="w-64!"
                />
                <Select
                  allowClear
                  placeholder="Thương hiệu"
                  value={brandFilter || undefined}
                  onChange={(v) => setBrandFilter(v || '')}
                  className="w-40"
                  options={uniqueBrands.map((b) => ({ value: b, label: b }))}
                />
                <Select
                  allowClear
                  placeholder="Tình trạng kho"
                  value={stockFilter || undefined}
                  onChange={(v) => setStockFilter(v || '')}
                  className="w-44"
                  options={[
                    { value: 'HET_HANG', label: 'Hết hàng (0)' },
                    { value: 'SAP_HET', label: 'Sắp hết (≤ min)' },
                    { value: 'CON_HANG', label: 'Còn hàng an toàn' },
                  ]}
                />
                {(stockFilter || brandFilter || invSearch) && (
                  <Button
                    onClick={() => {
                      setStockFilter('');
                      setBrandFilter('');
                      setInvSearch('');
                    }}
                  >
                    Đặt lại
                  </Button>
                )}
              </div>
              <Button icon={<DownloadOutlined />} onClick={handleExportInventoryCsv}>
                Xuất Excel/CSV
              </Button>
            </div>

            <Table
              size="small"
              rowKey="maBt"
              loading={loading}
              dataSource={filteredInv}
              pagination={{ pageSize: 12, showTotal: (t) => `Hiển thị ${t} SKU` }}
              scroll={{ x: 1080 }}
              columns={[
                {
                  title: 'Sản phẩm / SKU',
                  width: 310,
                  render: (_, r) => (
                    <div
                      onClick={() => openSkuDetailDrawer(r)}
                      className="flex items-center gap-2.5 cursor-pointer group"
                    >
                      <img
                        src={r.anhHienThi || FALLBACK_SHOE_IMG}
                        alt={r.tenSp}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_SHOE_IMG;
                        }}
                        className="h-11 w-11 shrink-0 rounded-[2px] border border-[#e8e8e8] object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-[#222] group-hover:text-shp">
                          {r.tenSp}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#757575]">
                          <code className="rounded-[2px] bg-[#fafafa] border border-[#efefef] px-1 text-[#333]">
                            {r.maSku}
                          </code>
                          <span>· {r.tenTh}</span>
                        </div>
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Màu / Size',
                  width: 145,
                  render: (_, r) => (
                    <div className="flex items-center gap-1.5 text-[12.5px]">
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: r.maHex || '#333' }}
                      />
                      <span>{r.tenMau}</span>
                      <span className="text-[#bbb]">·</span>
                      <strong>EU {r.sizeEu}</strong>
                    </div>
                  ),
                },
                {
                  title: 'Giá vốn',
                  dataIndex: 'giaNhap',
                  align: 'right',
                  width: 115,
                  render: (v) => <span className="text-[12.5px] text-[#757575]">{formatVnd(v)}</span>,
                },
                {
                  title: 'Giá bán',
                  dataIndex: 'giaBan',
                  align: 'right',
                  width: 115,
                  render: (v) => <span className="text-[12.5px] font-medium text-shp">{formatVnd(v)}</span>,
                },
                {
                  title: 'Tồn / Min',
                  align: 'center',
                  width: 115,
                  render: (_, r) => {
                    const colorClass =
                      r.tinhTrangKho === 'HET_HANG'
                        ? 'text-[#ee2c4a]'
                        : r.tinhTrangKho === 'SAP_HET'
                        ? 'text-[#d48806]'
                        : 'text-[#222]';
                    return (
                      <div>
                        <span className={`text-[15px] font-medium ${colorClass}`}>{r.soLuongTon}</span>
                        <span className="text-[11px] text-[#999]"> / min {r.tonToiThieu ?? 5}</span>
                      </div>
                    );
                  },
                },
                {
                  title: 'Giá trị tồn',
                  align: 'right',
                  width: 125,
                  render: (_, r) => (
                    <span className="text-[12.5px] text-[#222]">
                      {formatVnd(Number(r.soLuongTon || 0) * Number(r.giaNhap || 0))}
                    </span>
                  ),
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'tinhTrangKho',
                  align: 'center',
                  width: 115,
                  render: (v) => {
                    const meta = STOCK_STATUS_META[v] || { label: v, color: 'default' };
                    return (
                      <Tag color={meta.color} className="m-0!">
                        {meta.label}
                      </Tag>
                    );
                  },
                },
                {
                  title: 'Thao tác',
                  align: 'right',
                  width: 155,
                  render: (_, r) => (
                    <Space size={4}>
                      <Tooltip title="Xem Thẻ kho & sửa ngưỡng tối thiểu">
                        <Button size="small" icon={<HistoryOutlined />} onClick={() => openSkuDetailDrawer(r)}>
                          Thẻ kho
                        </Button>
                      </Tooltip>
                      <Tooltip title="Tạo phiếu nhập bổ sung SKU này">
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          icon={<PlusOutlined />}
                          onClick={() =>
                            openImportModal(
                              [
                                {
                                  maBt: r.maBt,
                                  soLuongNhap: Math.max(10, Number(r.tonToiThieu || 5) * 2),
                                  donGiaNhap: Number(r.giaNhap || 1500000),
                                },
                              ],
                              `Nhập bổ sung nhanh ${r.maSku}`
                            )
                          }
                        >
                          Nhập
                        </Button>
                      </Tooltip>
                    </Space>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* ==================== TAB 2: XUẤT KHO & ĐÓNG GÓI (OUTBOUND WMS) ==================== */}
      {activeTab === 'packing' && (
        <div className="shp-card overflow-hidden border border-[#e8e8e8]">
          <SectionHeader
            title="Xuất kho, Nhặt hàng & Đóng gói đơn Online"
            subtitle="Thủ kho in Phiếu nhặt hàng (Pick List), đóng gói theo Phiếu giao hàng (Packing Slip) và bàn giao ĐVVC"
            extra={
              <Space wrap>
                <Button
                  icon={<FileTextOutlined />}
                  loading={packingLoading}
                  onClick={handlePrintPickListSelected}
                >
                  In Phiếu Nhặt Hàng ({selectedPackIds.length > 0 ? selectedPackIds.length : packingOrders.length} đơn)
                </Button>
                <Button
                  type="primary"
                  icon={<PrinterOutlined />}
                  loading={packingLoading}
                  disabled={selectedPackIds.length === 0}
                  onClick={() => handlePrintPackingSlipSelected()}
                >
                  In Phiếu Giao ({selectedPackIds.length})
                </Button>
              </Space>
            }
          />

          <div className="px-4 pt-3">
            <Alert
              type="info"
              showIcon
              icon={<SafetyCertificateOutlined />}
              className="text-xs!"
              message="Bước 3 (Phân hệ Thủ kho): Chỉ xuất kho & bàn giao ĐVVC các đơn đã qua Bước 2 (Thu ngân / Quản lý duyệt). Tên Thủ kho xuất hàng sẽ được lưu vào LICH_SU_DON_HANG."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] bg-[#fafafa] px-4 py-2.5 mt-3">
            <Space>
              <Button
                size="small"
                type={packingSubStatus === 'DA_XAC_NHAN' ? 'primary' : 'default'}
                onClick={() => {
                  setPackingSubStatus('DA_XAC_NHAN');
                  setSelectedPackIds([]);
                }}
              >
                Chờ soạn & đóng gói ({packingOrders.length})
              </Button>
              <Button
                size="small"
                type={packingSubStatus === 'DANG_GIAO' ? 'primary' : 'default'}
                onClick={() => {
                  setPackingSubStatus('DANG_GIAO');
                  setSelectedPackIds([]);
                }}
              >
                Đã xuất bàn giao ĐVVC ({shippingOrders.length})
              </Button>
            </Space>
            <span className="text-xs text-[#757575]">
              Tick chọn nhiều đơn để gom in 1 Phiếu Nhặt Hàng tổng hợp theo kệ SKU
            </span>
          </div>

          <Table
            size="small"
            rowKey="maDh"
            loading={loading || packingLoading}
            dataSource={activeOutboundOrders}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    packingSubStatus === 'DA_XAC_NHAN'
                      ? 'Hiện không có đơn Online nào đang chờ đóng gói xuất kho'
                      : 'Chưa có đơn hàng nào đang vận chuyển'
                  }
                />
              ),
            }}
            rowSelection={{
              selectedRowKeys: selectedPackIds,
              onChange: (keys) => setSelectedPackIds(keys),
            }}
            pagination={{ pageSize: 12 }}
            scroll={{ x: 920 }}
            columns={[
              {
                title: 'Mã đơn hàng',
                dataIndex: 'maCodeDh',
                render: (v) => <code className="font-medium text-[#222]">{v}</code>,
              },
              {
                title: 'Ngày đặt',
                dataIndex: 'ngayDat',
                render: (v) => <span className="text-xs text-[#757575]">{formatDateTime(v)}</span>,
              },
              {
                title: 'Người nhận & Địa chỉ',
                render: (_, r) => (
                  <div>
                    <div className="text-[13px] font-medium text-[#222]">
                      {r.tenKhachHang} · <span className="font-normal text-[#757575]">{r.sdtNguoiNhan}</span>
                    </div>
                  </div>
                ),
              },
              {
                title: 'Thanh toán / COD',
                render: (_, r) => (
                  <div>
                    <Tag color={PAYMENT_STATUS_META[r.trangThaiTt]?.color || 'default'} className="m-0!">
                      {PAYMENT_STATUS_META[r.trangThaiTt]?.label || r.trangThaiTt}
                    </Tag>
                    <div className="text-[11px] text-[#757575] mt-0.5">
                      {r.phuongThucTt} · <strong className="text-shp">{formatVnd(r.tongThanhToan)}</strong>
                    </div>
                  </div>
                ),
              },
              {
                title: 'Trạng thái',
                dataIndex: 'trangThai',
                render: (v) => (
                  <Tag color={ORDER_STATUS_META[v]?.color || 'default'} className="m-0!">
                    {ORDER_STATUS_META[v]?.label || v}
                  </Tag>
                ),
              },
              {
                title: 'Thao tác xuất kho',
                align: 'right',
                width: 300,
                render: (_, r) => (
                  <Space size={6}>
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => openOrderAuditModal(r.maDh)}
                    >
                      Dấu vết duyệt
                    </Button>
                    <Button
                      size="small"
                      icon={<PrinterOutlined />}
                      onClick={() => handlePrintPackingSlipSelected(r.maDh)}
                    >
                      In vận đơn
                    </Button>
                    {r.trangThai === 'DA_XAC_NHAN' && (
                      canHandoverCarrier ? (
                        <Button
                          size="small"
                          type="primary"
                          icon={<TruckOutlined />}
                          onClick={() => openHandoverModal(r)}
                        >
                          Bàn giao ĐVVC
                        </Button>
                      ) : (
                        <Tag color="blue" className="m-0! text-[11px]!">
                          Chỉ Thủ kho xuất
                        </Tag>
                      )
                    )}
                  </Space>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* ==================== TAB 3: PHIẾU NHẬP KHO ==================== */}
      {activeTab === 'imports' && (
        <div className="shp-card overflow-hidden border border-[#e8e8e8]">
          <SectionHeader
            title={`Chứng từ nhập kho từ nhà cung cấp (${filteredImports.length})`}
            subtitle="Mở rộng từng phiếu để xem chi tiết SKU · Hỗ trợ in Phiếu Nhập Kho chuẩn kế toán"
            extra={
              <Space wrap>
                <Input
                  allowClear
                  prefix={<SearchOutlined className="text-[#999]" />}
                  placeholder="Tìm số phiếu, NCC, người lập..."
                  value={importSearch}
                  onChange={(e) => setImportSearch(e.target.value)}
                  className="w-56!"
                />
                <Select
                  allowClear
                  placeholder="Trạng thái phiếu"
                  value={importStatusFilter || undefined}
                  onChange={(v) => setImportStatusFilter(v || '')}
                  className="w-40"
                  options={[
                    { value: 'DA_NHAP', label: 'Đã nhập kho' },
                    { value: 'NHAP_TAM', label: 'Lưu nháp tạm' },
                    { value: 'DA_HUY', label: 'Đã hủy' },
                  ]}
                />
                <Button type="primary" icon={<PlusOutlined />} onClick={() => openImportModal()}>
                  Tạo phiếu nhập
                </Button>
              </Space>
            }
          />

          <Table
            size="small"
            rowKey={(r) => r.receipt.maPn}
            loading={loading}
            dataSource={filteredImports}
            pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} phiếu nhập` }}
            scroll={{ x: 960 }}
            expandable={{
              expandedRowRender: (record) => (
                <div className="rounded-[2px] border border-[#efefef] bg-[#fafafa] p-2">
                  <Table
                    size="small"
                    pagination={false}
                    rowKey={(i) => i.detail.maCtpn}
                    dataSource={record.items}
                    columns={[
                      { title: 'SKU', dataIndex: 'maSku', render: (v) => <code className="text-[12px] text-[#222]">{v}</code> },
                      { title: 'Sản phẩm', dataIndex: 'tenSp' },
                      { title: 'Màu / Size', render: (_, r) => `${r.tenMau} · EU ${r.sizeEu}` },
                      { title: 'SL Nhập', align: 'center', render: (_, r) => <strong>{r.detail.soLuongNhap}</strong> },
                      { title: 'Đơn giá nhập', align: 'right', render: (_, r) => formatVnd(r.detail.donGiaNhap) },
                      {
                        title: 'Thành tiền',
                        align: 'right',
                        render: (_, r) => <span className="font-medium text-shp">{formatVnd(r.detail.thanhTien)}</span>,
                      },
                    ]}
                  />
                </div>
              ),
            }}
            columns={[
              {
                title: 'Số phiếu',
                render: (_, r) => (
                  <code className="rounded-[2px] border border-[#efefef] bg-[#fafafa] px-1.5 py-0.5 text-[12px] font-medium text-[#222]">
                    {r.receipt.soPhieu}
                  </code>
                ),
              },
              {
                title: 'Nhà cung cấp',
                dataIndex: 'tenNcc',
                render: (v) => <span className="font-medium text-[#222]">{v}</span>,
              },
              { title: 'Người lập', dataIndex: 'tenNhanVien' },
              {
                title: 'Ghi chú & Dấu vết xác nhận',
                render: (_, r) => (
                  <span className="text-[11px] text-[#555] line-clamp-2 max-w-[260px]" title={r.receipt.ghiChu || ''}>
                    {r.receipt.ghiChu || '—'}
                  </span>
                ),
              },
              {
                title: 'Ngày nhập',
                render: (_, r) => <span className="text-[12px] text-[#757575]">{formatDateTime(r.receipt.ngayNhap)}</span>,
              },
              {
                title: 'Tổng tiền nhập',
                align: 'right',
                render: (_, r) => <span className="font-medium text-shp">{formatVnd(r.receipt.tongTienNhap)}</span>,
              },
              {
                title: 'Trạng thái',
                align: 'center',
                render: (_, r) => {
                  const meta = IMPORT_STATUS_META[r.receipt.trangThai] || { label: r.receipt.trangThai, color: 'default' };
                  return (
                    <Tag color={meta.color} className="m-0!">
                      {meta.label}
                    </Tag>
                  );
                },
              },
              {
                title: 'Thao tác',
                align: 'right',
                width: 245,
                render: (_, r) => (
                  <Space size={6}>
                    <Button size="small" icon={<PrinterOutlined />} onClick={() => printImportReceipt(r)}>
                      In phiếu
                    </Button>
                    {r.receipt.trangThai === 'NHAP_TAM' && (
                      <>
                        <Popconfirm
                          title="Chốt xác nhận nhập kho phiếu này?"
                          description="Hệ thống sẽ cộng tồn kho, ghi nhận tên bạn vào chứng từ và khóa chỉnh sửa."
                          okText="Chốt nhập kho"
                          cancelText="Đóng"
                          onConfirm={async () => {
                            try {
                              await axiosClient.put(`/admin/warehouse/imports/${r.receipt.maPn}/status?trangThai=DA_NHAP`);
                              message.success('Đã chốt phiếu nhập kho & lưu dấu vết người xác nhận!');
                              loadAll();
                            } catch (err) {
                              message.error(err.message);
                            }
                          }}
                        >
                          <Button size="small" type="primary">
                            Chốt nhập
                          </Button>
                        </Popconfirm>
                        <Popconfirm
                          title="Hủy phiếu nhập nháp này?"
                          okText="Hủy phiếu nháp"
                          cancelText="Đóng"
                          onConfirm={async () => {
                            try {
                              await axiosClient.put(`/admin/warehouse/imports/${r.receipt.maPn}/status?trangThai=DA_HUY`);
                              message.success('Đã hủy phiếu nhập nháp & lưu dấu vết người thao tác');
                              loadAll();
                            } catch (err) {
                              message.error(err.message);
                            }
                          }}
                        >
                          <Button size="small" danger>
                            Hủy nháp
                          </Button>
                        </Popconfirm>
                      </>
                    )}
                    {r.receipt.trangThai === 'DA_NHAP' && (
                      <Tag color="green" className="m-0! text-[11px]!">
                        Đã chốt sổ
                      </Tag>
                    )}
                  </Space>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* ==================== TAB 4: KIỂM KÊ & CÂN BẰNG KHO (KIEM_KE) ==================== */}
      {activeTab === 'stocktake' && (
        <div className="space-y-3">
          {/* Thanh điều khiển & cân bằng kho */}
          <div className="shp-card border border-[#e8e8e8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[15px] font-medium text-[#222] flex items-center gap-2">
                  <InboxOutlined className="text-shp" />
                  Phiếu Kiểm Kê & Cân Bằng Tồn Kho Thực Tế
                </div>
                <div className="text-xs text-[#757575] mt-0.5">
                  Nhập số lượng đếm thực tế trên kệ cho từng SKU lệch. Hệ thống tự tính chênh lệch và ghi thẻ kho{' '}
                  <code>KIEM_KE</code> đảm bảo kiểm toán Oracle khớp 100%.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  SKU có lệch: <strong className="text-base text-shp">{stocktakeDiffs.length}</strong>
                </div>
                <div>
                  Tổng SL lệch:{' '}
                  <strong
                    className={`text-base ${
                      stocktakeDiffs.reduce((s, d) => s + d.diff, 0) >= 0 ? 'text-shp-green' : 'text-[#ee2c4a]'
                    }`}
                  >
                    {stocktakeDiffs.reduce((s, d) => s + d.diff, 0) > 0 ? '+' : ''}
                    {stocktakeDiffs.reduce((s, d) => s + d.diff, 0)}
                  </strong>
                </div>
                <div>
                  Giá trị lệch:{' '}
                  <strong className="text-base text-[#222]">
                    {formatVnd(stocktakeDiffs.reduce((s, d) => s + d.valueDiff, 0))}
                  </strong>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[#efefef] flex flex-wrap items-center gap-2.5">
              <Input
                allowClear
                prefix={<SearchOutlined className="text-[#999]" />}
                placeholder="Tìm mã SKU / tên giày cần kiểm kê..."
                value={stocktakeSearch}
                onChange={(e) => setStocktakeSearch(e.target.value)}
                className="w-60!"
              />
              <Button
                type={onlyDiffRows ? 'primary' : 'default'}
                ghost={onlyDiffRows}
                onClick={() => setOnlyDiffRows((v) => !v)}
              >
                Chỉ hiện SKU lệch ({stocktakeDiffs.length})
              </Button>
              <Input
                placeholder="Lý do kiểm kê (VD: Kiểm kê cuối tuần, hỏng hộp 1 đôi kệ B2...)"
                value={stocktakeReason}
                onChange={(e) => setStocktakeReason(e.target.value)}
                className="flex-1! min-w-[240px]"
              />
              {stocktakeDiffs.length > 0 && (
                <Button onClick={() => setStocktakeMap({})}>Xóa nháp</Button>
              )}
              <Popconfirm
                title={`Xác nhận cân bằng tồn kho cho ${stocktakeDiffs.length} SKU?`}
                description="Tồn kho BIEN_THE_SP sẽ cập nhật theo số thực tế và ghi nhật ký KIEM_KE."
                okText="Cân bằng kho"
                cancelText="Hủy"
                disabled={stocktakeDiffs.length === 0}
                onConfirm={handleSubmitStocktake}
              >
                <Button
                  type="primary"
                  loading={submittingStocktake}
                  disabled={stocktakeDiffs.length === 0}
                >
                  Cân bằng kho ({stocktakeDiffs.length})
                </Button>
              </Popconfirm>
            </div>
          </div>

          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <Table
              size="small"
              rowKey="maBt"
              loading={loading}
              dataSource={filteredStocktakeRows}
              pagination={{ pageSize: 12 }}
              scroll={{ x: 880 }}
              rowClassName={(r) => {
                const actual = stocktakeMap[r.maBt];
                if (actual !== undefined && actual !== null && Number(actual) !== Number(r.soLuongTon || 0)) {
                  return 'bg-[#fff8f6]';
                }
                return '';
              }}
              columns={[
                {
                  title: 'Mã SKU',
                  dataIndex: 'maSku',
                  width: 170,
                  render: (v) => <code className="text-[12px] text-[#222]">{v}</code>,
                },
                {
                  title: 'Sản phẩm & Phân loại',
                  render: (_, r) => (
                    <div>
                      <span className="font-medium text-[#222]">{r.tenSp}</span>
                      <span className="ml-2 text-xs text-[#757575]">
                        ({r.tenMau} · EU {r.sizeEu})
                      </span>
                    </div>
                  ),
                },
                {
                  title: 'Tồn sổ sách',
                  dataIndex: 'soLuongTon',
                  align: 'center',
                  width: 110,
                  render: (v) => <span className="font-medium text-[#222]">{v}</span>,
                },
                {
                  title: 'Tồn đếm thực tế',
                  align: 'center',
                  width: 150,
                  render: (_, r) => (
                    <InputNumber
                      size="small"
                      min={0}
                      max={99999}
                      placeholder={String(r.soLuongTon)}
                      value={stocktakeMap[r.maBt] !== undefined ? stocktakeMap[r.maBt] : r.soLuongTon}
                      onChange={(val) =>
                        setStocktakeMap((prev) => ({
                          ...prev,
                          [r.maBt]: val === null ? undefined : Number(val),
                        }))
                      }
                      className="w-24!"
                    />
                  ),
                },
                {
                  title: 'Chênh lệch',
                  align: 'center',
                  width: 115,
                  render: (_, r) => {
                    const actual = stocktakeMap[r.maBt] !== undefined ? Number(stocktakeMap[r.maBt]) : Number(r.soLuongTon || 0);
                    const diff = actual - Number(r.soLuongTon || 0);
                    if (diff === 0) return <span className="text-xs text-[#999]">0 (Khớp)</span>;
                    return (
                      <Tag color={diff > 0 ? 'success' : 'error'} className="m-0! font-medium">
                        {diff > 0 ? `+${diff}` : diff}
                      </Tag>
                    );
                  },
                },
                {
                  title: 'Giá trị lệch (₫)',
                  align: 'right',
                  width: 135,
                  render: (_, r) => {
                    const actual = stocktakeMap[r.maBt] !== undefined ? Number(stocktakeMap[r.maBt]) : Number(r.soLuongTon || 0);
                    const diff = actual - Number(r.soLuongTon || 0);
                    if (diff === 0) return <span className="text-xs text-[#999]">—</span>;
                    const val = diff * Number(r.giaNhap || 0);
                    return (
                      <span className={`font-medium ${val > 0 ? 'text-shp-green' : 'text-[#ee2c4a]'}`}>
                        {val > 0 ? '+' : ''}
                        {formatVnd(val)}
                      </span>
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* ==================== TAB 5: THẺ KHO & ĐỐI SOÁT KIỂM TOÁN ==================== */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <SectionHeader
              title="1. Đối soát kiểm toán tồn kho (BIEN_THE_SP vs SUM(LICH_SU_KHO))"
              subtitle="Kiểm tra tự động tính toàn vẹn giữa tồn kho hiện hành và tổng phát sinh thẻ kho"
              extra={
                auditSummary.diff === 0 ? (
                  <Tag color="success" icon={<CheckCircleFilled />} className="m-0!">
                    Khớp 100% ({auditSummary.matched}/{auditSummary.total} SKU)
                  </Tag>
                ) : (
                  <Tag color="error" icon={<ExclamationCircleOutlined />} className="m-0!">
                    Phát hiện {auditSummary.diff} SKU lệch kiểm toán
                  </Tag>
                )
              }
            />
            <Table
              size="small"
              rowKey="maBt"
              loading={loading}
              pagination={{ pageSize: 6 }}
              dataSource={audit}
              scroll={{ x: 760 }}
              columns={[
                { title: 'SKU', dataIndex: 'maSku', width: 170, render: (v) => <code className="text-[12px] text-[#222]">{v}</code> },
                { title: 'Sản phẩm', dataIndex: 'tenSp' },
                { title: 'Tồn thực tế', dataIndex: 'tonHienTai', align: 'center', width: 120, render: (v) => <strong>{v}</strong> },
                { title: 'Tổng biến động thẻ kho', dataIndex: 'tongBienDongLichSu', align: 'center', width: 170 },
                {
                  title: 'Chênh lệch kiểm toán',
                  dataIndex: 'chenhLechKiemToan',
                  align: 'center',
                  width: 170,
                  render: (v) =>
                    Number(v) === 0 ? (
                      <Tag color="success" icon={<CheckCircleFilled />} className="m-0!">
                        Khớp 100% (0)
                      </Tag>
                    ) : (
                      <Tag color="error" className="m-0!">
                        Lệch {v}
                      </Tag>
                    ),
                },
              ]}
            />
          </div>

          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <SectionHeader
              title={`2. Nhật ký biến động kho (LICH_SU_KHO · ${filteredHistory.length} dòng)`}
              subtitle="Ghi nhận tự động mọi giao dịch nhập kho, xuất bán, hoàn hủy và kiểm kê"
              extra={
                <Space wrap>
                  <Select
                    allowClear
                    placeholder="Loại biến động"
                    value={historyTypeFilter || undefined}
                    onChange={(v) => setHistoryTypeFilter(v || '')}
                    className="w-44"
                    options={Object.entries(MOVEMENT_META).map(([k, m]) => ({ value: k, label: m.label }))}
                  />
                  <Input
                    allowClear
                    prefix={<SearchOutlined className="text-[#999]" />}
                    placeholder="Tìm SKU, chứng từ, ghi chú..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-56!"
                  />
                  <Button icon={<DownloadOutlined />} onClick={handleExportHistoryCsv}>
                    Xuất CSV
                  </Button>
                </Space>
              }
            />
            <Table
              size="small"
              rowKey={(r) => r.log.maLs}
              loading={loading}
              pagination={{ pageSize: 10 }}
              dataSource={filteredHistory}
              scroll={{ x: 920 }}
              columns={[
                { title: 'Thời gian', width: 145, render: (_, r) => <span className="text-[12px] text-[#757575]">{formatDateTime(r.log.thoiGian)}</span> },
                { title: 'SKU', dataIndex: 'maSku', width: 160, render: (v) => <code className="text-[12px] text-[#222]">{v}</code> },
                {
                  title: 'Loại biến động',
                  width: 155,
                  render: (_, r) => {
                    const m = MOVEMENT_META[r.log.loaiBienDong] || {
                      label: r.log.loaiBienDong,
                      color: r.log.soLuongThayDoi > 0 ? 'success' : 'volcano',
                    };
                    return (
                      <Tag color={m.color} className="m-0!">
                        {m.label}
                      </Tag>
                    );
                  },
                },
                {
                  title: 'Thay đổi',
                  align: 'right',
                  width: 90,
                  render: (_, r) => (
                    <span className={`font-medium ${r.log.soLuongThayDoi > 0 ? 'text-shp-green' : 'text-[#ee2c4a]'}`}>
                      {r.log.soLuongThayDoi > 0 ? `+${r.log.soLuongThayDoi}` : r.log.soLuongThayDoi}
                    </span>
                  ),
                },
                {
                  title: 'Tồn trước → sau',
                  align: 'center',
                  width: 130,
                  render: (_, r) => (
                    <span className="text-[12px] text-[#555]">
                      {r.log.tonTruoc} → <span className="font-medium text-[#222]">{r.log.tonSau}</span>
                    </span>
                  ),
                },
                {
                  title: 'Chứng từ',
                  width: 150,
                  render: (_, r) => (
                    <code className="rounded-[2px] bg-[#fafafa] px-1.5 py-0.5 text-[11px] text-[#555]">
                      {r.log.maChungTu || '—'}
                    </code>
                  ),
                },
                { title: 'Ghi chú', render: (_, r) => <span className="text-[12px] text-[#555]">{r.log.ghiChu || '—'}</span> },
              ]}
            />
          </div>
        </div>
      )}

      {/* ==================== TAB 6: NHÀ CUNG CẤP ==================== */}
      {activeTab === 'suppliers' && (
        <div className="shp-card overflow-hidden border border-[#e8e8e8]">
          <SectionHeader
            title={`Danh sách Nhà cung cấp (${filteredSuppliers.length})`}
            subtitle="Quản lý đối tác cung ứng nguồn hàng chính hãng cho kho"
            extra={
              <Space wrap>
                <Input
                  allowClear
                  prefix={<SearchOutlined className="text-[#999]" />}
                  placeholder="Tìm tên NCC, SĐT, MST..."
                  value={supplierSearch}
                  onChange={(e) => setSupplierSearch(e.target.value)}
                  className="w-60!"
                />
                <Button type="primary" icon={<PlusOutlined />} onClick={() => openSupplierModal(null)}>
                  Thêm NCC
                </Button>
              </Space>
            }
          />
          <Table
            size="small"
            rowKey="maNcc"
            loading={loading}
            dataSource={filteredSuppliers}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 820 }}
            columns={[
              { title: 'Tên nhà cung cấp', dataIndex: 'tenNcc', render: (v) => <span className="font-medium text-[#222]">{v}</span> },
              { title: 'Mã số thuế', dataIndex: 'maSoThue', width: 130, render: (v) => (v ? <code className="text-[12px] text-[#555]">{v}</code> : '—') },
              { title: 'Người liên hệ', dataIndex: 'nguoiLienHe', render: (v) => v || '—' },
              { title: 'SĐT', dataIndex: 'sdt', width: 120 },
              { title: 'Email', dataIndex: 'email', render: (v) => v || '—' },
              { title: 'Địa chỉ', dataIndex: 'diaChi', render: (v) => v || '—' },
              {
                title: 'Sửa',
                align: 'right',
                width: 72,
                render: (_, r) => <Button size="small" icon={<EditOutlined />} onClick={() => openSupplierModal(r)} />,
              },
            ]}
          />
        </div>
      )}

      {/* ==================== DRAWER THẺ KHO CHI TIẾT 1 SKU ==================== */}
      <Drawer
        title={
          skuDrawer.sku ? (
            <div className="flex items-center gap-2">
              <span>Thẻ kho SKU:</span>
              <code className="text-shp">{skuDrawer.sku.maSku}</code>
            </div>
          ) : (
            'Thẻ kho SKU'
          )
        }
        width={660}
        open={skuDrawer.open}
        onClose={() => setSkuDrawer({ open: false, sku: null, logs: [], loading: false })}
      >
        {skuDrawer.sku && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa]">
              <img
                src={skuDrawer.sku.anhHienThi || FALLBACK_SHOE_IMG}
                alt={skuDrawer.sku.tenSp}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_SHOE_IMG;
                }}
                className="w-16 h-16 rounded-[2px] border border-[#e8e8e8] object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[#222]">{skuDrawer.sku.tenSp}</div>
                <div className="text-xs text-[#757575] mt-0.5">
                  {skuDrawer.sku.tenTh} · {skuDrawer.sku.tenMau} · Size EU {skuDrawer.sku.sizeEu}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <Button
                    size="small"
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      const s = skuDrawer.sku;
                      setSkuDrawer({ open: false, sku: null, logs: [], loading: false });
                      openImportModal(
                        [{ maBt: s.maBt, soLuongNhap: 10, donGiaNhap: Number(s.giaNhap || 1500000) }],
                        `Nhập bổ sung ${s.maSku}`
                      );
                    }}
                  >
                    Nhập thêm SKU này
                  </Button>
                  <Button
                    size="small"
                    icon={<InboxOutlined />}
                    onClick={() => {
                      const s = skuDrawer.sku;
                      setSkuDrawer({ open: false, sku: null, logs: [], loading: false });
                      setStocktakeSearch(s.maSku);
                      setActiveTab('stocktake');
                    }}
                  >
                    Kiểm kê SKU này
                  </Button>
                </div>
              </div>
            </div>

            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Tồn hiện tại">
                <strong className="text-base text-shp">{skuDrawer.sku.soLuongTon} đôi</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Giá trị vốn tồn">
                <strong>{formatVnd(Number(skuDrawer.sku.soLuongTon || 0) * Number(skuDrawer.sku.giaNhap || 0))}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Giá nhập">{formatVnd(skuDrawer.sku.giaNhap)}</Descriptions.Item>
              <Descriptions.Item label="Giá bán">
                <span className="text-shp font-medium">{formatVnd(skuDrawer.sku.giaBan)}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Ngưỡng tồn tối thiểu" span={2}>
                <Space>
                  <InputNumber
                    size="small"
                    min={0}
                    max={9999}
                    value={editingMinStock}
                    onChange={setEditingMinStock}
                  />
                  <Button
                    size="small"
                    type="primary"
                    onClick={() => handleSaveMinStock(skuDrawer.sku.maBt, editingMinStock)}
                  >
                    Lưu ngưỡng cảnh báo
                  </Button>
                </Space>
              </Descriptions.Item>
            </Descriptions>

            <div>
              <div className="text-[13px] font-medium text-[#222] mb-2">
                Lịch sử phát sinh thẻ kho ({skuDrawer.logs.length} giao dịch)
              </div>
              <Table
                size="small"
                rowKey={(r) => r.log.maLs}
                loading={skuDrawer.loading}
                dataSource={skuDrawer.logs}
                pagination={{ pageSize: 8 }}
                columns={[
                  { title: 'Thời gian', width: 130, render: (_, r) => <span className="text-[11px] text-[#757575]">{formatDateTime(r.log.thoiGian)}</span> },
                  {
                    title: 'Loại',
                    render: (_, r) => {
                      const m = MOVEMENT_META[r.log.loaiBienDong] || { label: r.log.loaiBienDong, color: 'default' };
                      return <Tag color={m.color} className="m-0! text-[11px]!">{m.label}</Tag>;
                    },
                  },
                  {
                    title: 'SL',
                    align: 'right',
                    render: (_, r) => (
                      <strong className={r.log.soLuongThayDoi > 0 ? 'text-shp-green' : 'text-[#ee2c4a]'}>
                        {r.log.soLuongThayDoi > 0 ? `+${r.log.soLuongThayDoi}` : r.log.soLuongThayDoi}
                      </strong>
                    ),
                  },
                  { title: 'Trước → Sau', align: 'center', render: (_, r) => `${r.log.tonTruoc} → ${r.log.tonSau}` },
                  { title: 'Chứng từ', render: (_, r) => <code className="text-[11px]">{r.log.maChungTu || '—'}</code> },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>

      {/* ==================== MODAL BÀN GIAO VẬN CHUYỂN (OUTBOUND) ==================== */}
      <Modal
        title={handoverModal.order ? `Đóng gói & Bàn giao ĐVVC — Đơn ${handoverModal.order.maCodeDh}` : 'Bàn giao ĐVVC'}
        open={handoverModal.open}
        okText="Xác nhận đã bàn giao ĐVVC"
        cancelText="Hủy"
        onCancel={() => setHandoverModal({ open: false, order: null })}
        onOk={() => handoverForm.submit()}
      >
        <Form form={handoverForm} layout="vertical" className="mt-3!" onFinish={submitHandover}>
          <Form.Item name="donViVanChuyen" label="Đơn vị vận chuyển" rules={[{ required: true, message: 'Chọn ĐVVC' }]}>
            <Select options={CARRIERS} />
          </Form.Item>
          <Form.Item name="maVanDon" label="Mã vận đơn" rules={[{ required: true, message: 'Nhập mã vận đơn' }]}>
            <Input placeholder="VD: GHN88291042" />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú đóng gói (tùy chọn)">
            <Input placeholder="VD: Đã bọc double-box chống móp hộp giày..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* ==================== MODAL LẬP PHIẾU NHẬP KHO THÔNG MINH ==================== */}
      <Modal
        title="Lập phiếu nhập kho thông minh (PKG_BAN_HANG.SP_TAO_PHIEU_NHAP)"
        width={820}
        open={importModalOpen}
        okText="Tạo phiếu nhập"
        cancelText="Hủy"
        onCancel={() => setImportModalOpen(false)}
        onOk={() => importForm.submit()}
      >
        <Form
          form={importForm}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            try {
              await axiosClient.post('/admin/warehouse/imports', vals);
              message.success('Đã tạo phiếu nhập kho! Trigger Oracle đã tự cộng tồn kho & ghi thẻ kho.');
              setImportModalOpen(false);
              loadAll();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <div className="mb-3 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] p-4">
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="maNcc" label="Nhà cung cấp" rules={[{ required: true, message: 'Chọn nhà cung cấp' }]}>
                <Select
                  placeholder="Chọn nhà cung cấp..."
                  options={suppliers.map((s) => ({ value: s.maNcc, label: s.tenNcc }))}
                />
              </Form.Item>
              <Form.Item name="trangThai" label="Trạng thái phiếu" initialValue="DA_NHAP">
                <Select
                  options={[
                    { value: 'DA_NHAP', label: 'Chốt nhập kho ngay (Cộng tồn ngay)' },
                    { value: 'NHAP_TAM', label: 'Lưu nháp tạm (Chưa cộng tồn)' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="ghiChu" label="Ghi chú lô hàng" className="mb-0! sm:col-span-2">
                <Input placeholder="VD: Nhập bổ sung lô giày chạy bộ Q4..." />
              </Form.Item>
            </div>
          </div>

          <div className="rounded-[2px] border border-[#e8e8e8] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Input
                  size="small"
                  prefix={<BarcodeOutlined className="text-shp" />}
                  placeholder="Quét / gõ mã SKU rồi Enter để thêm nhanh..."
                  value={quickSkuInput}
                  onChange={(e) => setQuickSkuInput(e.target.value)}
                  onPressEnter={(e) => {
                    e.preventDefault();
                    handleQuickAddSkuByBarcode();
                  }}
                  className="w-72!"
                />
                <Button size="small" onClick={handleQuickAddSkuByBarcode}>
                  Thêm SKU
                </Button>
              </div>
              <div className="text-[13px] text-[#757575]">
                Tổng <strong>{importPreview.qty}</strong> đôi ·{' '}
                <span className="text-[15px] font-medium text-shp">{formatVnd(importPreview.total)}</span>
              </div>
            </div>

            <div className="mb-1.5 grid grid-cols-12 gap-2 px-1 text-[11px] font-medium uppercase text-[#757575]">
              <div className="col-span-6">Biến thể SKU (tự điền giá vốn cũ)</div>
              <div className="col-span-2">Số lượng</div>
              <div className="col-span-3">Đơn giá nhập (₫)</div>
              <div className="col-span-1 text-center">Xóa</div>
            </div>

            <Form.List name="items">
              {(fields, { add, remove }) => (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {fields.map(({ key, name }) => (
                    <div key={key} className="grid grid-cols-12 items-center gap-2">
                      <Form.Item name={[name, 'maBt']} rules={[{ required: true, message: 'Chọn SKU' }]} className="col-span-6 mb-0!">
                        <Select
                          showSearch
                          optionFilterProp="label"
                          placeholder="Chọn SKU..."
                          onChange={(maBt) => {
                            const sku = inventory.find((x) => x.maBt === maBt);
                            if (sku?.giaNhap) {
                              const items = [...(importForm.getFieldValue('items') || [])];
                              if (items[name]) {
                                items[name] = { ...items[name], donGiaNhap: Number(sku.giaNhap) };
                                importForm.setFieldValue('items', items);
                              }
                            }
                          }}
                          options={inventory.map((i) => ({
                            value: i.maBt,
                            label: `${i.maSku} — ${i.tenSp} (${i.tenMau}/EU ${i.sizeEu}) [Tồn: ${i.soLuongTon}]`,
                          }))}
                        />
                      </Form.Item>
                      <Form.Item name={[name, 'soLuongNhap']} rules={[{ required: true, message: 'SL' }]} className="col-span-2 mb-0!">
                        <InputNumber min={1} placeholder="SL" className="w-full!" />
                      </Form.Item>
                      <Form.Item name={[name, 'donGiaNhap']} rules={[{ required: true, message: 'Giá' }]} className="col-span-3 mb-0!">
                        <InputNumber
                          min={0}
                          step={100000}
                          formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={(v) => v.replace(/,/g, '')}
                          placeholder="Giá nhập"
                          className="w-full!"
                        />
                      </Form.Item>
                      <div className="col-span-1 flex justify-center">
                        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </div>
                    </div>
                  ))}
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() => add({ soLuongNhap: 10, donGiaNhap: Number(inventory[0]?.giaNhap || 1500000) })}
                    block
                    className="mt-2!"
                  >
                    Thêm dòng SKU
                  </Button>
                </div>
              )}
            </Form.List>
          </div>
        </Form>
      </Modal>

      {/* ==================== MODAL THÊM / SỬA NHÀ CUNG CẤP ==================== */}
      <Modal
        title={supModal.editing ? `Cập nhật nhà cung cấp: ${supModal.editing.tenNcc}` : 'Thêm nhà cung cấp mới'}
        open={supModal.open}
        width={600}
        okText={supModal.editing ? 'Lưu thay đổi' : 'Thêm NCC'}
        cancelText="Hủy"
        onCancel={() => setSupModal({ open: false, editing: null })}
        onOk={() => supForm.submit()}
      >
        <Form
          form={supForm}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            try {
              if (supModal.editing) {
                await axiosClient.put(`/admin/warehouse/suppliers/${supModal.editing.maNcc}`, vals);
                message.success('Đã cập nhật nhà cung cấp');
              } else {
                await axiosClient.post('/admin/warehouse/suppliers', vals);
                message.success('Đã thêm nhà cung cấp');
              }
              setSupModal({ open: false, editing: null });
              supForm.resetFields();
              loadAll();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="tenNcc"
              label="Tên công ty nhà cung cấp"
              rules={[{ required: true, message: 'Nhập tên nhà cung cấp' }]}
              className="sm:col-span-2"
            >
              <Input placeholder="VD: Công ty TNHH Phân Phối Thể Thao Việt" />
            </Form.Item>
            <Form.Item name="maSoThue" label="Mã số thuế">
              <Input placeholder="VD: 0108123456" />
            </Form.Item>
            <Form.Item name="nguoiLienHe" label="Người liên hệ">
              <Input placeholder="Họ tên đại diện" />
            </Form.Item>
            <Form.Item name="sdt" label="Số điện thoại" rules={[{ required: true, message: 'Nhập SĐT' }]}>
              <Input placeholder="0243123456" />
            </Form.Item>
            <Form.Item name="email" label="Email">
              <Input placeholder="contact@supplier.vn" />
            </Form.Item>
            <Form.Item name="diaChi" label="Địa chỉ" className="mb-0! sm:col-span-2">
              <Input placeholder="Địa chỉ trụ sở / kho giao nhận" />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      {/* ==================== MODAL XEM DẤU VẾT PHÊ DUYỆT ĐƠN TRƯỚC KHI XUẤT KHO ==================== */}
      <Modal
        title={
          auditOrderModal.detail?.order
            ? `Dấu vết phê duyệt & SKU xuất kho — ${auditOrderModal.detail.order.maCodeDh}`
            : 'Dấu vết phê duyệt đơn hàng'
        }
        open={auditOrderModal.open}
        width={620}
        footer={
          <Button type="primary" onClick={() => setAuditOrderModal({ open: false, detail: null, loading: false })}>
            Đóng
          </Button>
        }
        onCancel={() => setAuditOrderModal({ open: false, detail: null, loading: false })}
      >
        {auditOrderModal.loading ? (
          <div className="py-10 text-center text-xs text-[#757575]">Đang tải dấu vết phê duyệt...</div>
        ) : auditOrderModal.detail?.order ? (
          <div className="space-y-4 mt-3">
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Người nhận">{auditOrderModal.detail.order.tenNguoiNhan}</Descriptions.Item>
              <Descriptions.Item label="SĐT">{auditOrderModal.detail.order.sdtNguoiNhan}</Descriptions.Item>
              <Descriptions.Item label="Địa chỉ giao" span={2}>
                {auditOrderModal.detail.order.diaChiGiaoHang || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Thanh toán">
                <Tag color={PAYMENT_STATUS_META[auditOrderModal.detail.order.trangThaiTt]?.color || 'default'} className="m-0!">
                  {PAYMENT_STATUS_META[auditOrderModal.detail.order.trangThaiTt]?.label || auditOrderModal.detail.order.trangThaiTt}
                </Tag>{' '}
                ({auditOrderModal.detail.order.phuongThucTt})
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">
                <strong className="text-shp">{formatVnd(auditOrderModal.detail.order.tongThanhToan)}</strong>
              </Descriptions.Item>
            </Descriptions>

            <div>
              <div className="text-xs font-medium text-[#222] mb-2">Danh sách SKU cần soạn &amp; đóng gói</div>
              <div className="divide-y divide-[#efefef] border border-[#e8e8e8] rounded-[2px]">
                {(auditOrderModal.detail.items || []).map(({ item, maSku }) => (
                  <div key={item.maCtdh} className="px-3 py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-[#222]">{item.tenSpSnapshot}</div>
                      <div className="text-[#757575]">
                        <code>{maSku}</code> · {item.mauSacSnapshot} · Size {item.sizeEuSnapshot}
                      </div>
                    </div>
                    <Tag color="volcano" className="m-0! font-medium">
                      SL: {item.soLuong}
                    </Tag>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#222] mb-2.5">
                Lịch sử phê duyệt &amp; Người chịu trách nhiệm (LICH_SU_DON_HANG)
              </div>
              <Timeline
                items={(auditOrderModal.detail.timelineEntries?.length
                  ? auditOrderModal.detail.timelineEntries
                  : auditOrderModal.detail.timeline || []
                ).map((t) => ({
                  color: t.trangThaiMoi === 'DA_HUY' ? 'red' : t.trangThaiMoi === 'HOAN_THANH' ? 'green' : '#ee4d2d',
                  children: (
                    <div className="space-y-1 text-xs">
                      <div>
                        <strong>{ORDER_STATUS_META[t.trangThaiMoi]?.label || t.trangThaiMoi}</strong>{' '}
                        <span className="text-[#757575]">· {formatDateTime(t.thoiGian)}</span>
                      </div>
                      {t.tenNguoiThaoTac && (
                        <div className="inline-flex items-center gap-1 rounded-[2px] border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] text-blue-800">
                          <UserOutlined />
                          <span>
                            Người xác nhận: <strong>{t.tenNguoiThaoTac}</strong>
                            {t.chucVuNguoiThaoTac ? ` · ${t.chucVuNguoiThaoTac}` : ''}
                          </span>
                        </div>
                      )}
                      {t.ghiChu && <div className="text-[#555]">{t.ghiChu}</div>}
                    </div>
                  ),
                }))}
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
