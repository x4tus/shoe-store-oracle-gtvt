import React, { useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Upload,
} from 'antd';
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  ExportOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StarFilled,
  UploadOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/admin/PageHeader';
import { FALLBACK_SHOE_IMG, formatVnd } from '../../utils/format';
import { exportToCsv } from '../../utils/exportCsv';

const PRODUCT_STATUS_META = {
  DANG_BAN: { label: 'Đang bán', color: 'success' },
  TAM_NGUNG: { label: 'Tạm ngưng', color: 'warning' },
  NGUNG_KINH_DOANH: { label: 'Ngừng kinh doanh', color: 'default' },
};

const GENDER_LABEL = {
  UNISEX: 'Unisex',
  NAM: 'Nam',
  NU: 'Nữ',
  TRE_EM: 'Trẻ em',
};

function SectionTitle({ title, subtitle, extra }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] pb-2">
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

const COLOR_PRESET_IMAGES = [
  { key: 'den', label: 'Đen', match: ['đen', 'den', 'black'], url: '/images/shoes/den.jpg', hex: '#111111' },
  { key: 'trang', label: 'Trắng', match: ['trắng', 'trang', 'white'], url: '/images/shoes/trang.jpg', hex: '#FFFFFF' },
  { key: 'do', label: 'Đỏ', match: ['đỏ', 'do', 'red'], url: '/images/shoes/do.jpg', hex: '#D92D20' },
  { key: 'xanh-navy', label: 'Xanh Navy', match: ['navy'], url: '/images/shoes/xanh-navy.jpg', hex: '#1D3557' },
  { key: 'xam', label: 'Xám', match: ['xám', 'xam', 'gray', 'grey'], url: '/images/shoes/xam.jpg', hex: '#6B7280' },
  { key: 'kem', label: 'Kem', match: ['kem', 'cream', 'beige'], url: '/images/shoes/kem.jpg', hex: '#F5F0E6' },
  { key: 'xanh-la', label: 'Xanh Lá', match: ['lá', 'la', 'green'], url: '/images/shoes/xanh-la.jpg', hex: '#16A34A' },
  { key: 'cam', label: 'Cam', match: ['cam', 'orange'], url: '/images/shoes/cam.jpg', hex: '#EA580C' },
  { key: 'xanh-duong', label: 'Xanh Dương', match: ['dương', 'duong', 'blue'], url: '/images/shoes/xanh-duong.jpg', hex: '#2563EB' },
  { key: 'hong', label: 'Hồng Pastel', match: ['hồng', 'hong', 'pink'], url: '/images/shoes/hong.jpg', hex: '#F472B6' },
];

export default function ProductManagePage() {
  const { message } = App.useApp();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active tab & product filters
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const [brandFilter, setBrandFilter] = useState(undefined);
  const [categoryFilter, setCategoryFilter] = useState(undefined);

  // Product Create/Edit Modal
  const [prodModal, setProdModal] = useState({ open: false, editing: null });
  const [prodForm] = Form.useForm();
  const [togglingKey, setTogglingKey] = useState(null);

  // SKU & Images Drawer
  const [activeProd, setActiveProd] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [matrixForm] = Form.useForm();
  const [uploadColor, setUploadColor] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Variant Edit Modal
  const [variantModal, setVariantModal] = useState({ open: false, editing: null });
  const [variantForm] = Form.useForm();

  // Sub-entities Forms
  const [brandForm] = Form.useForm();
  const [catForm] = Form.useForm();
  const [colorForm] = Form.useForm();
  const [sizeForm] = Form.useForm();

  const loadMaster = async () => {
    setLoading(true);
    try {
      const [p, b, c, m, s] = await Promise.all([
        axiosClient.get('/admin/products?size=50'),
        axiosClient.get('/admin/brands'),
        axiosClient.get('/admin/categories'),
        axiosClient.get('/public/colors'),
        axiosClient.get('/public/sizes'),
      ]);
      setProducts(p.data?.items || []);
      setBrands(b.data || []);
      setCategories(c.data || []);
      setColors(m.data || []);
      setSizes(s.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaster();
  }, []);

  const openCreateProduct = () => {
    prodForm.resetFields();
    prodForm.setFieldsValue({ gioiTinh: 'UNISEX', noiBat: false, trangThai: 'DANG_BAN' });
    setProdModal({ open: true, editing: null });
  };

  const openEditProduct = async (maSp) => {
    try {
      const res = await axiosClient.get(`/admin/products/${maSp}`);
      const s = res.data.summary;
      prodForm.setFieldsValue({
        maCodeSp: s.maCodeSp,
        tenSp: s.tenSp,
        slug: s.slug,
        maTh: s.maTh,
        maDm: s.maDm,
        gioiTinh: s.gioiTinh,
        chatLieu: res.data.chatLieu,
        giaNiemYet: s.giaNiemYet,
        noiBat: s.noiBat === 1,
        moTa: res.data.moTa,
        trangThai: s.trangThai,
      });
      setProdModal({ open: true, editing: s });
    } catch (err) {
      message.error(err.message);
    }
  };

  const openSkuDrawer = async (maSp) => {
    try {
      const res = await axiosClient.get(`/admin/products/${maSp}`);
      setActiveProd(res.data);
      matrixForm.setFieldsValue({
        giaBan: res.data.summary?.giaNiemYet || 2500000,
        tonToiThieu: 5,
      });
      setDrawerOpen(true);
    } catch (err) {
      message.error(err.message);
    }
  };

  const handleUsePresetImage = async (preset) => {
    if (!activeProd) return;
    setUploading(true);
    try {
      const resp = await fetch(preset.url);
      const blob = await resp.blob();
      const file = new File([blob], `${preset.key}.jpg`, { type: 'image/jpeg' });
      const fd = new FormData();
      fd.append('files', file);
      const targetColor =
        uploadColor ||
        colors.find((c) => preset.match.some((m) => (c.tenMau || '').toLowerCase().includes(m)))?.maMau;
      if (targetColor) fd.append('maMau', targetColor);
      await axiosClient.post(`/admin/products/${activeProd.summary.maSp}/images`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success(`Đã gắn ảnh mẫu màu ${preset.label} & đồng bộ biến thể!`);
      await openSkuDrawer(activeProd.summary.maSp);
      loadMaster();
    } catch (err) {
      message.error(err.message || 'Không thể gắn ảnh mẫu');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadFiles = async ({ file, onSuccess, onError }) => {
    if (!activeProd) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('files', file);
      if (uploadColor) fd.append('maMau', uploadColor);
      await axiosClient.post(`/admin/products/${activeProd.summary.maSp}/images`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success('Đã tải ảnh lên & đồng bộ ảnh biến thể theo màu!');
      await openSkuDrawer(activeProd.summary.maSp);
      loadMaster();
      onSuccess?.();
    } catch (err) {
      message.error(err.message);
      onError?.(err);
    } finally {
      setUploading(false);
    }
  };

  const statusCounts = useMemo(() => {
    const active = products.filter((p) => p.trangThai === 'DANG_BAN').length;
    const hidden = products.filter((p) => p.trangThai !== 'DANG_BAN').length;
    return { all: products.length, active, hidden };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const kw = searchText.trim().toLowerCase();
    return products.filter((p) => {
      if (activeTab === 'DANG_BAN' && p.trangThai !== 'DANG_BAN') return false;
      if (activeTab === 'TAM_AN' && p.trangThai === 'DANG_BAN') return false;
      if (brandFilter != null && p.maTh !== brandFilter) return false;
      if (categoryFilter != null && p.maDm !== categoryFilter) return false;
      if (kw) {
        const matchName = (p.tenSp || '').toLowerCase().includes(kw);
        const matchCode = (p.maCodeSp || '').toLowerCase().includes(kw);
        if (!matchName && !matchCode) return false;
      }
      return true;
    });
  }, [products, activeTab, searchText, brandFilter, categoryFilter]);

  const hasFilter = Boolean(searchText.trim() || brandFilter != null || categoryFilter != null);
  const isProductListTab = ['ALL', 'DANG_BAN', 'TAM_AN'].includes(activeTab);

  const resetFilters = () => {
    setSearchText('');
    setBrandFilter(undefined);
    setCategoryFilter(undefined);
  };

  const handleQuickToggleProduct = async (record, field, value) => {
    const key = `${record.maSp}-${field}`;
    setTogglingKey(key);
    try {
      const res = await axiosClient.get(`/admin/products/${record.maSp}`);
      const s = res.data.summary;
      const payload = {
        maCodeSp: s.maCodeSp,
        tenSp: s.tenSp,
        slug: s.slug,
        maTh: s.maTh,
        maDm: s.maDm,
        gioiTinh: s.gioiTinh,
        chatLieu: res.data.chatLieu,
        giaNiemYet: s.giaNiemYet,
        noiBat: field === 'noiBat' ? (value ? 1 : 0) : s.noiBat,
        moTa: res.data.moTa,
        trangThai: field === 'trangThai' ? (value ? 'DANG_BAN' : 'TAM_NGUNG') : s.trangThai,
      };
      await axiosClient.put(`/admin/products/${record.maSp}`, payload);
      setProducts((prev) =>
        prev.map((p) =>
          p.maSp === record.maSp
            ? {
                ...p,
                noiBat: payload.noiBat,
                trangThai: payload.trangThai,
              }
            : p
        )
      );
      if (field === 'noiBat') {
        message.success(
          value
            ? `Đã bật nhãn Nổi bật cho ${record.tenSp}`
            : `Đã tắt nhãn Nổi bật cho ${record.tenSp}`
        );
      } else {
        message.success(
          value
            ? `Đã mở bán trở lại ${record.tenSp}`
            : `Đã chuyển ${record.tenSp} sang Tạm ngưng`
        );
      }
    } catch (err) {
      message.error(err.message);
    } finally {
      setTogglingKey(null);
    }
  };

  const handleExportProductsCsv = () => {
    if (!filteredProducts.length) {
      message.info('Không có sản phẩm nào để xuất CSV');
      return;
    }
    exportToCsv(
      'danh_sach_san_pham',
      [
        { title: 'Mã SP', value: 'maCodeSp' },
        { title: 'Tên sản phẩm', value: 'tenSp' },
        { title: 'Thương hiệu', value: 'tenTh' },
        { title: 'Danh mục', value: 'tenDm' },
        { title: 'Giới tính', value: (r) => GENDER_LABEL[r.gioiTinh] || r.gioiTinh || '' },
        { title: 'Giá niêm yết (VND)', value: 'giaNiemYet' },
        { title: 'Số biến thể SKU', value: 'soBienThe' },
        { title: 'Tổng tồn kho', value: 'tongTonKho' },
        { title: 'Nổi bật', value: (r) => (r.noiBat === 1 ? 'Có' : 'Không') },
        {
          title: 'Trạng thái',
          value: (r) => PRODUCT_STATUS_META[r.trangThai]?.label || r.trangThai,
        },
        { title: 'Slug', value: 'slug' },
      ],
      filteredProducts
    );
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Quản lý Sản phẩm, SKU & Ảnh"
        subtitle="Danh mục sản phẩm, biến thể màu × size, đồng bộ ảnh theo phối màu & dữ liệu danh mục chuẩn 3NF"
        extra={
          <>
            <Button icon={<ReloadOutlined />} onClick={loadMaster} loading={loading}>
              Làm mới
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateProduct}>
              Thêm sản phẩm mới
            </Button>
          </>
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarStyle={{ marginBottom: 0 }}
          items={[
            { key: 'ALL', label: `Tất cả (${statusCounts.all})` },
            { key: 'DANG_BAN', label: `Đang bán (${statusCounts.active})` },
            { key: 'TAM_AN', label: `Tạm ẩn / Ngừng bán (${statusCounts.hidden})` },
            { key: 'brands', label: `Thương hiệu (${brands.length})` },
            { key: 'categories', label: `Danh mục (${categories.length})` },
            { key: 'colors-sizes', label: `Màu sắc & Kích cỡ (${colors.length}/${sizes.length})` },
          ]}
        />
      </PageHeader>

      {/* TAB: SẢN PHẨM (Tất cả | Đang bán | Tạm ẩn / Ngừng bán) */}
      {isProductListTab && (
        <>
          {/* Filter Bar Card */}
          <div className="shp-card border border-[#e8e8e8] p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
              <div className="md:col-span-5">
                <Input
                  allowClear
                  prefix={<SearchOutlined className="text-[#999]" />}
                  placeholder="Tìm theo tên sản phẩm hoặc mã SP..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
              </div>
              <div className="md:col-span-3">
                <Select
                  allowClear
                  className="w-full"
                  placeholder="Lọc thương hiệu"
                  value={brandFilter}
                  onChange={setBrandFilter}
                  options={brands.map((b) => ({ value: b.maTh, label: b.tenTh }))}
                />
              </div>
              <div className="md:col-span-3">
                <Select
                  allowClear
                  className="w-full"
                  placeholder="Lọc danh mục"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={categories.map((c) => ({ value: c.maDm, label: c.tenDm }))}
                />
              </div>
              <div className="flex justify-end md:col-span-1">
                <Button onClick={resetFilters} disabled={!hasFilter} block>
                  Đặt lại
                </Button>
              </div>
            </div>
          </div>

          {/* Product Table Card */}
          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efefef] px-4 py-3">
              <div className="text-[14px] font-medium text-[#222]">
                {filteredProducts.length} Sản phẩm
                {hasFilter && (
                  <span className="ml-1.5 text-[12px] font-normal text-[#757575]">
                    (lọc từ {products.length} mẫu)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[12px] text-[#757575]">
                  Nhấn <span className="font-medium text-shp">Biến thể & Ảnh</span> để sinh ma trận SKU và tải ảnh theo màu
                </span>
                <Button
                  size="small"
                  icon={<DownloadOutlined />}
                  disabled={!filteredProducts.length}
                  onClick={handleExportProductsCsv}
                >
                  Xuất CSV
                </Button>
              </div>
            </div>

            <Table
              rowKey="maSp"
              size="middle"
              loading={loading}
              dataSource={filteredProducts}
              pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (t) => `Tổng ${t} sản phẩm` }}
              scroll={{ x: 1120 }}
              columns={[
                {
                  title: 'Sản phẩm',
                  dataIndex: 'tenSp',
                  width: 340,
                  render: (_, r) => (
                    <div className="flex items-start gap-3">
                      <img
                        src={r.anhDaiDien || FALLBACK_SHOE_IMG}
                        alt={r.tenSp}
                        className="h-14 w-14 shrink-0 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-[13px] font-medium leading-snug text-[#222]">
                          {r.tenSp}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#757575]">
                          <code className="rounded-[2px] border border-[#efefef] bg-[#fafafa] px-1.5 py-0.5 text-[11px] text-[#555]">
                            {r.maCodeSp}
                          </code>
                          {r.gioiTinh && (
                            <span className="text-[11px] text-[#757575]">
                              · {GENDER_LABEL[r.gioiTinh] || r.gioiTinh}
                            </span>
                          )}
                          {r.noiBat === 1 && (
                            <span className="rounded-[2px] border border-[#ffd8cd] bg-shp-soft px-1.5 py-0.5 text-[10px] font-medium text-shp">
                              Nổi bật
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Thương hiệu / Danh mục',
                  width: 190,
                  render: (_, r) => (
                    <div>
                      <div className="text-[13px] font-medium text-[#222]">{r.tenTh || '—'}</div>
                      <div className="mt-0.5 text-[12px] text-[#757575]">{r.tenDm || '—'}</div>
                    </div>
                  ),
                },
                {
                  title: 'Giá niêm yết',
                  dataIndex: 'giaNiemYet',
                  align: 'right',
                  width: 140,
                  render: (v) => <span className="text-[14px] font-medium text-shp">{formatVnd(v)}</span>,
                },
                {
                  title: 'SKU & Tồn kho',
                  align: 'center',
                  width: 150,
                  render: (_, r) => {
                    const ton = Number(r.tongTonKho || 0);
                    const tagColor = ton <= 0 ? 'error' : ton <= 5 ? 'warning' : 'success';
                    const stockText = ton <= 0 ? 'Hết hàng (0)' : ton <= 5 ? `Sắp hết (${ton})` : `Tồn: ${ton}`;
                    return (
                      <div className="flex flex-col items-center gap-1">
                        <Tag color={tagColor} className="m-0! text-[12px]">
                          {stockText}
                        </Tag>
                        <span className="text-[11px] text-[#757575]">{r.soBienThe || 0} biến thể SKU</span>
                      </div>
                    );
                  },
                },
                {
                  title: 'Nổi bật',
                  dataIndex: 'noiBat',
                  align: 'center',
                  width: 92,
                  render: (v, r) => (
                    <Tooltip title={v === 1 ? 'Đang gắn nhãn Nổi bật (HOT)' : 'Bật nhãn Nổi bật'}>
                      <Switch
                        size="small"
                        checked={v === 1}
                        loading={togglingKey === `${r.maSp}-noiBat`}
                        onChange={(checked) => handleQuickToggleProduct(r, 'noiBat', checked)}
                      />
                    </Tooltip>
                  ),
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'trangThai',
                  align: 'center',
                  width: 155,
                  render: (v, r) => {
                    const meta = PRODUCT_STATUS_META[v] || { label: v, color: 'default' };
                    const isSelling = v === 'DANG_BAN';
                    return (
                      <div className="flex flex-col items-center gap-1">
                        <Switch
                          size="small"
                          checked={isSelling}
                          loading={togglingKey === `${r.maSp}-trangThai`}
                          checkedChildren="Bán"
                          unCheckedChildren="Ẩn"
                          onChange={(checked) => handleQuickToggleProduct(r, 'trangThai', checked)}
                        />
                        <Tag color={meta.color} className="m-0! text-[11px]">
                          {meta.label}
                        </Tag>
                      </div>
                    );
                  },
                },
                {
                  title: 'Thao tác',
                  align: 'right',
                  width: 230,
                  render: (_, r) => (
                    <Space size={6}>
                      <Button
                        size="small"
                        icon={<PictureOutlined />}
                        className="border-shp! bg-shp-light! text-shp! hover:bg-shp! hover:text-white!"
                        onClick={() => openSkuDrawer(r.maSp)}
                      >
                        Biến thể & Ảnh
                      </Button>
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEditProduct(r.maSp)}
                      >
                        Sửa
                      </Button>
                      <Tooltip title="Xem trên trang Web bán hàng">
                        <Button
                          size="small"
                          icon={<ExportOutlined />}
                          disabled={!r.slug}
                          href={r.slug ? `/san-pham/${r.slug}` : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      </Tooltip>
                    </Space>
                  ),
                },
              ]}
            />
          </div>
        </>
      )}

      {/* TAB: THƯƠNG HIỆU */}
      {activeTab === 'brands' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="shp-card h-fit border border-[#e8e8e8] p-4">
            <SectionTitle title="Thêm thương hiệu mới" subtitle="Dùng để phân loại sản phẩm theo hãng" />
            <Form
              form={brandForm}
              layout="vertical"
              onFinish={async (vals) => {
                try {
                  await axiosClient.post('/admin/brands', { ...vals, trangThai: 1 });
                  brandForm.resetFields();
                  message.success('Đã thêm thương hiệu');
                  loadMaster();
                } catch (err) {
                  message.error(err.message);
                }
              }}
            >
              <Form.Item name="tenTh" label="Tên thương hiệu" rules={[{ required: true, message: 'Nhập tên thương hiệu' }]}>
                <Input placeholder="VD: Mizuno" />
              </Form.Item>
              <Form.Item name="quocGia" label="Quốc gia">
                <Input placeholder="VD: Nhật Bản" />
              </Form.Item>
              <Form.Item name="moTa" label="Mô tả">
                <Input.TextArea rows={3} placeholder="Mô tả ngắn về thương hiệu..." />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />} block>
                Lưu thương hiệu
              </Button>
            </Form>
          </div>

          <div className="shp-card overflow-hidden border border-[#e8e8e8] lg:col-span-2">
            <div className="border-b border-[#efefef] px-4 py-3 text-[14px] font-medium text-[#222]">
              Danh sách thương hiệu ({brands.length})
            </div>
            <Table
              size="small"
              rowKey="maTh"
              loading={loading}
              dataSource={brands}
              pagination={{ pageSize: 10 }}
              columns={[
                { title: 'ID', dataIndex: 'maTh', width: 70 },
                { title: 'Tên thương hiệu', dataIndex: 'tenTh', render: (v) => <span className="font-medium text-[#222]">{v}</span> },
                { title: 'Slug', dataIndex: 'slug', render: (v) => <code className="text-[12px] text-[#757575]">{v}</code> },
                { title: 'Quốc gia', dataIndex: 'quocGia', render: (v) => v || '—' },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB: DANH MỤC */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="shp-card h-fit border border-[#e8e8e8] p-4">
            <SectionTitle title="Thêm danh mục giày" subtitle="Hỗ trợ phân cấp cha – con theo cây danh mục" />
            <Form
              form={catForm}
              layout="vertical"
              onFinish={async (vals) => {
                try {
                  await axiosClient.post('/admin/categories', { ...vals, trangThai: 1 });
                  catForm.resetFields();
                  message.success('Đã thêm danh mục');
                  loadMaster();
                } catch (err) {
                  message.error(err.message);
                }
              }}
            >
              <Form.Item name="tenDm" label="Tên danh mục" rules={[{ required: true, message: 'Nhập tên danh mục' }]}>
                <Input placeholder="VD: Tennis / Pickleball" />
              </Form.Item>
              <Form.Item name="maDmCha" label="Danh mục cha (để trống nếu là cấp gốc)">
                <Select
                  allowClear
                  placeholder="Chọn danh mục cha..."
                  options={categories.map((c) => ({ value: c.maDm, label: c.tenDm }))}
                />
              </Form.Item>
              <Form.Item name="thuTu" label="Thứ tự hiển thị" initialValue={1}>
                <InputNumber min={1} className="w-full!" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />} block>
                Lưu danh mục
              </Button>
            </Form>
          </div>

          <div className="shp-card overflow-hidden border border-[#e8e8e8] lg:col-span-2">
            <div className="border-b border-[#efefef] px-4 py-3 text-[14px] font-medium text-[#222]">
              Danh sách danh mục ({categories.length})
            </div>
            <Table
              size="small"
              rowKey="maDm"
              loading={loading}
              dataSource={categories}
              pagination={{ pageSize: 10 }}
              columns={[
                { title: 'ID', dataIndex: 'maDm', width: 70 },
                { title: 'Tên danh mục', dataIndex: 'tenDm', render: (v) => <span className="font-medium text-[#222]">{v}</span> },
                { title: 'Slug', dataIndex: 'slug', render: (v) => <code className="text-[12px] text-[#757575]">{v}</code> },
                {
                  title: 'Danh mục cha',
                  dataIndex: 'maDmCha',
                  render: (v) => {
                    if (!v) return <Tag className="m-0!">Cấp gốc</Tag>;
                    const parent = categories.find((c) => c.maDm === v);
                    return <Tag color="blue" className="m-0!">{parent ? `${parent.tenDm} (#${v})` : `#${v}`}</Tag>;
                  },
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB: MÀU SẮC & KÍCH CỠ (3NF) */}
      {activeTab === 'colors-sizes' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="shp-card border border-[#e8e8e8] p-4">
            <SectionTitle title={`Bảng Màu sắc (${colors.length})`} subtitle="Thuộc tính màu chuẩn hóa 3NF cho biến thể SKU" />
            <Form
              form={colorForm}
              layout="inline"
              className="mb-4! flex flex-wrap gap-2"
              onFinish={async (vals) => {
                try {
                  await axiosClient.post('/admin/colors', vals);
                  colorForm.resetFields();
                  message.success('Đã thêm màu');
                  loadMaster();
                } catch (err) {
                  message.error(err.message);
                }
              }}
            >
              <Form.Item name="tenMau" rules={[{ required: true, message: 'Nhập tên màu' }]} className="mb-0!">
                <Input placeholder="Tên màu (VD: Tím)" />
              </Form.Item>
              <Form.Item name="maHex" initialValue="#7C3AED" rules={[{ required: true, message: 'Nhập mã HEX' }]} className="mb-0!">
                <Input placeholder="#7C3AED" className="w-28!" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                Thêm màu
              </Button>
            </Form>
            <Table
              size="small"
              rowKey="maMau"
              pagination={false}
              dataSource={colors}
              columns={[
                {
                  title: 'Mã HEX',
                  dataIndex: 'maHex',
                  width: 150,
                  render: (v) => (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border border-[#d9d9d9]" style={{ backgroundColor: v }} />
                      <code className="text-[12px] text-[#555]">{v}</code>
                    </span>
                  ),
                },
                { title: 'Tên màu', dataIndex: 'tenMau', render: (v) => <span className="font-medium text-[#222]">{v}</span> },
              ]}
            />
          </div>

          <div className="shp-card border border-[#e8e8e8] p-4">
            <SectionTitle title={`Bảng Kích cỡ (${sizes.length})`} subtitle="Quy đổi size EU / US / chiều dài bàn chân (cm)" />
            <Form
              form={sizeForm}
              layout="inline"
              className="mb-4! flex flex-wrap gap-2"
              onFinish={async (vals) => {
                try {
                  await axiosClient.post('/admin/sizes', vals);
                  sizeForm.resetFields();
                  message.success('Đã thêm size');
                  loadMaster();
                } catch (err) {
                  message.error(err.message);
                }
              }}
            >
              <Form.Item name="sizeEu" rules={[{ required: true, message: 'Nhập EU' }]} className="mb-0!">
                <InputNumber placeholder="EU (41.5)" step={0.5} min={35} max={50} className="w-28!" />
              </Form.Item>
              <Form.Item name="sizeUs" className="mb-0!">
                <InputNumber placeholder="US (8.5)" step={0.5} className="w-24!" />
              </Form.Item>
              <Form.Item name="chieuDaiCm" className="mb-0!">
                <InputNumber placeholder="CM (26.2)" step={0.5} className="w-28!" />
              </Form.Item>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                Thêm size
              </Button>
            </Form>
            <Table
              size="small"
              rowKey="maSize"
              pagination={false}
              dataSource={sizes}
              columns={[
                { title: 'Size EU', dataIndex: 'sizeEu', render: (v) => <span className="font-medium text-[#222]">EU {v}</span> },
                { title: 'Size US', dataIndex: 'sizeUs', render: (v) => (v != null ? `US ${v}` : '—') },
                { title: 'Chiều dài (cm)', dataIndex: 'chieuDaiCm', render: (v) => (v != null ? `${v} cm` : '—') },
              ]}
            />
          </div>
        </div>
      )}

      {/* Product Create / Edit Modal */}
      <Modal
        title={prodModal.editing ? `Cập nhật sản phẩm: ${prodModal.editing.tenSp}` : 'Thêm sản phẩm mới'}
        open={prodModal.open}
        width={680}
        okText={prodModal.editing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
        cancelText="Hủy"
        onCancel={() => setProdModal({ open: false, editing: null })}
        onOk={() => prodForm.submit()}
      >
        <Form
          form={prodForm}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            try {
              const payload = { ...vals, noiBat: vals.noiBat ? 1 : 0 };
              if (prodModal.editing) {
                await axiosClient.put(`/admin/products/${prodModal.editing.maSp}`, payload);
                message.success('Đã cập nhật sản phẩm');
              } else {
                await axiosClient.post('/admin/products', payload);
                message.success('Đã tạo mẫu giày mới');
              }
              setProdModal({ open: false, editing: null });
              loadMaster();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          {/* Section 1: Thông tin cơ bản */}
          <div className="mb-4 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] p-4">
            <SectionTitle title="Thông tin cơ bản" />
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="maCodeSp" label="Mã Code SP" rules={[{ required: true, message: 'Nhập mã sản phẩm' }]}>
                <Input placeholder="VD: NK-VAPOR3" />
              </Form.Item>
              <Form.Item name="giaNiemYet" label="Giá niêm yết (₫)" rules={[{ required: true, message: 'Nhập giá niêm yết' }]}>
                <InputNumber
                  min={1000}
                  step={100000}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  className="w-full!"
                />
              </Form.Item>
              <Form.Item name="tenSp" label="Tên sản phẩm" rules={[{ required: true, message: 'Nhập tên sản phẩm' }]} className="sm:col-span-2">
                <Input placeholder="VD: Nike ZoomX Vaporfly Next% 3" />
              </Form.Item>
              <Form.Item name="maTh" label="Thương hiệu" rules={[{ required: true, message: 'Chọn thương hiệu' }]} className="mb-0!">
                <Select placeholder="Chọn thương hiệu" options={brands.map((b) => ({ value: b.maTh, label: b.tenTh }))} />
              </Form.Item>
              <Form.Item name="maDm" label="Danh mục" rules={[{ required: true, message: 'Chọn danh mục' }]} className="mb-0!">
                <Select placeholder="Chọn danh mục" options={categories.map((c) => ({ value: c.maDm, label: c.tenDm }))} />
              </Form.Item>
            </div>
          </div>

          {/* Section 2: Thông tin chi tiết & Trạng thái */}
          <div className="rounded-[2px] border border-[#e8e8e8] bg-white p-4">
            <SectionTitle title="Thuộc tính & Hiển thị" />
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="gioiTinh" label="Giới tính">
                <Select
                  options={[
                    { value: 'UNISEX', label: 'Unisex' },
                    { value: 'NAM', label: 'Nam' },
                    { value: 'NU', label: 'Nữ' },
                    { value: 'TRE_EM', label: 'Trẻ em' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="trangThai" label="Trạng thái kinh doanh">
                <Select
                  options={[
                    { value: 'DANG_BAN', label: 'Đang mở bán' },
                    { value: 'TAM_NGUNG', label: 'Tạm ngưng' },
                    { value: 'NGUNG_KINH_DOANH', label: 'Ngừng kinh doanh' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="chatLieu" label="Chất liệu">
                <Input placeholder="Mesh / Primeknit / Da tổng hợp" />
              </Form.Item>
              <Form.Item name="noiBat" label="Gắn nhãn Nổi bật (HOT)" valuePropName="checked">
                <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
              </Form.Item>
              <Form.Item name="moTa" label="Mô tả chi tiết" className="mb-0! sm:col-span-2">
                <Input.TextArea rows={3} placeholder="Nhập mô tả thiết kế, công nghệ đế giày, form dáng..." />
              </Form.Item>
            </div>
          </div>
        </Form>
      </Modal>

      {/* SKU Matrix & Color Images Drawer */}
      <Drawer
        title={
          activeProd ? (
            <div className="flex items-center gap-3">
              <img
                src={activeProd.summary?.anhDaiDien || FALLBACK_SHOE_IMG}
                alt=""
                className="h-10 w-10 rounded-[2px] border border-[#e8e8e8] object-cover"
              />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium text-[#222]">{activeProd.summary?.tenSp}</div>
                <div className="flex items-center gap-2 text-[12px] font-normal text-[#757575]">
                  <span>Mã SP: {activeProd.summary?.maCodeSp}</span>
                  <span>·</span>
                  <span className="font-medium text-shp">{formatVnd(activeProd.summary?.giaNiemYet)}</span>
                  <span>·</span>
                  <span>{activeProd.variants?.length || 0} SKU</span>
                </div>
              </div>
            </div>
          ) : (
            'Biến thể & Hình ảnh'
          )
        }
        width={940}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { background: '#f6f6f6', padding: 16 } }}
      >
        {activeProd && (
          <div className="space-y-4">
            {/* 1. Hình ảnh theo màu sắc */}
            <div className="shp-card border border-[#e8e8e8] p-4">
              <SectionTitle
                title="Hình ảnh theo màu sắc"
                subtitle="Tối đa 8 ảnh/màu · Trigger Oracle trg_anh_dong_bo_compound tự đồng bộ ảnh chính sang BIEN_THE_SP.anh_url"
                extra={
                  <Space wrap>
                    <Select
                      allowClear
                      placeholder="Chọn màu gắn ảnh"
                      value={uploadColor}
                      onChange={(v) => setUploadColor(v || null)}
                      className="w-40"
                      options={colors.map((c) => ({
                        value: c.maMau,
                        label: (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="inline-block h-3 w-3 rounded-full border border-[#d9d9d9]"
                              style={{ backgroundColor: c.maHex }}
                            />
                            {c.tenMau}
                          </span>
                        ),
                      }))}
                    />
                    <Upload customRequest={handleUploadFiles} showUploadList={false} accept="image/*">
                      <Button type="primary" icon={<UploadOutlined />} loading={uploading}>
                        Tải ảnh lên
                      </Button>
                    </Upload>
                  </Space>
                }
              />

              <div className="mb-3 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] p-2.5">
                <div className="mb-2 text-[12px] font-medium text-[#555]">
                  Hoặc chọn nhanh ảnh giày mẫu 1 màu (tự khớp màu đang chọn):
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESET_IMAGES.map((p) => (
                    <Tooltip key={p.key} title={`Gắn ảnh mẫu màu ${p.label}`}>
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => handleUsePresetImage(p)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#e0e0e0] bg-white px-2 py-1 text-[11px] text-[#333] transition hover:border-shp hover:text-shp disabled:opacity-50"
                      >
                        <img src={p.url} alt={p.label} className="h-6 w-6 rounded-[2px] object-cover" />
                        <span>{p.label}</span>
                      </button>
                    </Tooltip>
                  ))}
                </div>
              </div>

              {(activeProd.images || []).length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có ảnh nào cho sản phẩm này" />
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(activeProd.images || []).map((img) => {
                    const colorObj = colors.find((c) => c.maMau === img.maMau);
                    const colorName = colorObj?.tenMau || 'Ảnh chung';
                    return (
                      <div
                        key={img.maAnh}
                        className={`rounded-[2px] border bg-white p-2 transition-colors ${
                          img.laAnhChinh === 1 ? 'border-shp' : 'border-[#e8e8e8]'
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden rounded-[2px] bg-[#fafafa]">
                          <img src={img.anhUrl} alt="" className="h-full w-full object-cover" />
                          {img.laAnhChinh === 1 && (
                            <span className="absolute top-1 left-1 rounded-[2px] bg-shp px-1.5 py-0.5 text-[10px] font-medium text-white">
                              Ảnh chính
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-1 text-[12px]">
                          <Tag className="m-0! max-w-[90px] truncate text-[11px]">{colorName}</Tag>
                          <Space size={4}>
                            {img.laAnhChinh !== 1 && (
                              <Tooltip title="Đặt làm ảnh chính">
                                <Button
                                  size="small"
                                  icon={<StarFilled className="text-shp-yellow!" />}
                                  onClick={async () => {
                                    await axiosClient.put(`/admin/images/${img.maAnh}/primary`);
                                    message.success('Đã đặt ảnh chính & đồng bộ sang biến thể!');
                                    openSkuDrawer(activeProd.summary.maSp);
                                    loadMaster();
                                  }}
                                />
                              </Tooltip>
                            )}
                            <Popconfirm
                              title="Xóa ảnh này?"
                              okText="Xóa"
                              cancelText="Hủy"
                              onConfirm={async () => {
                                await axiosClient.delete(`/admin/images/${img.maAnh}`);
                                message.success('Đã xóa ảnh');
                                openSkuDrawer(activeProd.summary.maSp);
                                loadMaster();
                              }}
                            >
                              <Button size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          </Space>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Biến thể & Ma trận SKU */}
            <div className="shp-card border border-[#e8e8e8] p-4">
              <SectionTitle
                title="Biến thể & Ma trận SKU"
                subtitle="Chọn nhiều màu sắc và kích cỡ EU để sinh hàng loạt các SKU chưa tồn tại"
              />
              <Form
                form={matrixForm}
                layout="vertical"
                onFinish={async (vals) => {
                  try {
                    const res = await axiosClient.post(
                      `/admin/products/${activeProd.summary.maSp}/variants/matrix`,
                      vals
                    );
                    message.success(res.message || 'Đã tạo biến thể');
                    openSkuDrawer(activeProd.summary.maSp);
                    loadMaster();
                  } catch (err) {
                    message.error(err.message);
                  }
                }}
              >
                <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                  <Form.Item name="maMaus" label="Chọn các Màu sắc" rules={[{ required: true, message: 'Chọn ít nhất 1 màu' }]}>
                    <Select
                      mode="multiple"
                      placeholder="Chọn nhiều màu..."
                      options={colors.map((c) => ({ value: c.maMau, label: c.tenMau }))}
                    />
                  </Form.Item>
                  <Form.Item name="maSizes" label="Chọn các Size EU" rules={[{ required: true, message: 'Chọn ít nhất 1 size' }]}>
                    <Select
                      mode="multiple"
                      placeholder="Chọn nhiều size..."
                      options={sizes.map((s) => ({ value: s.maSize, label: `EU ${s.sizeEu}` }))}
                    />
                  </Form.Item>
                  <Form.Item name="giaBan" label="Giá bán mặc định (₫)" rules={[{ required: true, message: 'Nhập giá bán' }]}>
                    <InputNumber
                      min={1000}
                      step={100000}
                      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={(v) => v.replace(/,/g, '')}
                      className="w-full!"
                    />
                  </Form.Item>
                  <Form.Item name="tonToiThieu" label="Ngưỡng cảnh báo tồn tối thiểu">
                    <InputNumber min={0} className="w-full!" />
                  </Form.Item>
                </div>
                <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                  Sinh tự động các SKU chưa có
                </Button>
              </Form>
            </div>

            {/* 3. Danh sách biến thể hiện tại */}
            <div className="shp-card overflow-hidden border border-[#e8e8e8]">
              <div className="border-b border-[#efefef] px-4 py-3">
                <div className="flex items-center gap-2 text-[14px] font-medium text-[#222]">
                  <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
                  <span>Danh sách biến thể hiện tại ({activeProd.variants?.length || 0} SKU)</span>
                </div>
              </div>
              <Table
                size="small"
                rowKey="maBt"
                pagination={false}
                dataSource={activeProd.variants || []}
                scroll={{ x: 820 }}
                columns={[
                  {
                    title: 'Ảnh màu',
                    dataIndex: 'anhUrl',
                    width: 68,
                    render: (v) => (
                      <img
                        src={v || FALLBACK_SHOE_IMG}
                        alt=""
                        className="h-10 w-10 rounded-[2px] border border-[#e8e8e8] object-cover"
                      />
                    ),
                  },
                  {
                    title: 'Mã SKU',
                    dataIndex: 'maSku',
                    render: (v) => <code className="text-[12px] font-medium text-[#222]">{v}</code>,
                  },
                  {
                    title: 'Màu sắc',
                    render: (_, r) => (
                      <span className="inline-flex items-center gap-1.5 text-[13px]">
                        {r.maHex && (
                          <span
                            className="inline-block h-3 w-3 rounded-full border border-[#d9d9d9]"
                            style={{ backgroundColor: r.maHex }}
                          />
                        )}
                        {r.tenMau}
                      </span>
                    ),
                  },
                  {
                    title: 'Size EU',
                    dataIndex: 'sizeEu',
                    align: 'center',
                    render: (v) => <span className="font-medium text-[#222]">{v}</span>,
                  },
                  {
                    title: 'Giá nhập',
                    dataIndex: 'giaNhap',
                    align: 'right',
                    render: (v) => <span className="text-[#757575]">{formatVnd(v)}</span>,
                  },
                  {
                    title: 'Giá bán',
                    dataIndex: 'giaBan',
                    align: 'right',
                    render: (v) => <span className="font-medium text-shp">{formatVnd(v)}</span>,
                  },
                  {
                    title: 'Lãi gộp / Biên %',
                    align: 'right',
                    width: 138,
                    render: (_, r) => {
                      const giaBan = Number(r.giaBan || 0);
                      const giaNhap = Number(r.giaNhap || 0);
                      const grossProfit = giaBan - giaNhap;
                      const marginPct = giaBan > 0 ? (grossProfit / giaBan) * 100 : 0;
                      const isHigh = marginPct >= 20;
                      const isMid = marginPct >= 10 && marginPct < 20;
                      const tagColor = isHigh ? 'success' : isMid ? 'warning' : 'error';
                      const textClass = isHigh
                        ? 'text-shp-green'
                        : isMid
                        ? 'text-[#d48806]'
                        : 'text-[#ee2c4a]';
                      return (
                        <div className="flex flex-col items-end">
                          <span className={`text-[12px] font-medium ${textClass}`}>
                            {formatVnd(grossProfit)}
                          </span>
                          <Tag color={tagColor} className="m-0! mt-0.5 text-[11px] leading-4">
                            {marginPct.toFixed(1)}%
                          </Tag>
                        </div>
                      );
                    },
                  },
                  {
                    title: 'Tồn kho',
                    dataIndex: 'soLuongTon',
                    align: 'center',
                    render: (v, r) => {
                      const ton = Number(v || 0);
                      const min = Number(r.tonToiThieu ?? 5);
                      const color = ton <= 0 ? 'error' : ton <= min ? 'warning' : 'success';
                      return (
                        <Tag color={color} className="m-0!">
                          {ton}
                        </Tag>
                      );
                    },
                  },
                  {
                    title: 'Sửa',
                    align: 'right',
                    width: 72,
                    render: (_, r) => (
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => {
                          variantForm.setFieldsValue({
                            maSku: r.maSku,
                            maMau: r.maMau,
                            maSize: r.maSize,
                            giaBan: r.giaBan,
                            tonToiThieu: r.tonToiThieu ?? 5,
                            trangThai: r.trangThai === 1,
                          });
                          setVariantModal({ open: true, editing: r });
                        }}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>

      {/* Variant Edit Modal */}
      <Modal
        title={variantModal.editing ? `Cập nhật biến thể: ${variantModal.editing.maSku}` : 'Cập nhật biến thể'}
        open={variantModal.open}
        width={520}
        okText="Lưu biến thể"
        cancelText="Hủy"
        onCancel={() => setVariantModal({ open: false, editing: null })}
        onOk={() => variantForm.submit()}
      >
        <Form
          form={variantForm}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            if (!activeProd || !variantModal.editing) return;
            try {
              const payload = {
                ...vals,
                trangThai: vals.trangThai ? 1 : 0,
              };
              await axiosClient.put(
                `/admin/products/${activeProd.summary.maSp}/variants/${variantModal.editing.maBt}`,
                payload
              );
              message.success('Đã cập nhật biến thể SKU');
              setVariantModal({ open: false, editing: null });
              openSkuDrawer(activeProd.summary.maSp);
              loadMaster();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="maSku" label="Mã SKU" rules={[{ required: true, message: 'Nhập mã SKU' }]} className="col-span-2">
              <Input />
            </Form.Item>
            <Form.Item name="maMau" label="Màu sắc" rules={[{ required: true }]}>
              <Select options={colors.map((c) => ({ value: c.maMau, label: c.tenMau }))} />
            </Form.Item>
            <Form.Item name="maSize" label="Kích cỡ EU" rules={[{ required: true }]}>
              <Select options={sizes.map((s) => ({ value: s.maSize, label: `EU ${s.sizeEu}` }))} />
            </Form.Item>
            <Form.Item name="giaBan" label="Giá bán (₫)" rules={[{ required: true }]}>
              <InputNumber
                min={1000}
                step={50000}
                formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(v) => v.replace(/,/g, '')}
                className="w-full!"
              />
            </Form.Item>
            <Form.Item name="tonToiThieu" label="Tồn tối thiểu">
              <InputNumber min={0} className="w-full!" />
            </Form.Item>
            <Form.Item name="trangThai" label="Trạng thái bán" valuePropName="checked" className="col-span-2 mb-0!">
              <Switch checkedChildren="Đang bán" unCheckedChildren="Tạm ẩn" />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
