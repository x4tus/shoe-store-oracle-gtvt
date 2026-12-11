import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Descriptions,
  Drawer,
  Form,
  Input,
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
  CheckOutlined,
  DollarOutlined,
  DownloadOutlined,
  EyeOutlined,
  PrinterOutlined,
  ReloadOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import {
  formatDateTime,
  formatVnd,
  FALLBACK_SHOE_IMG,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../utils/format';
import { exportToCsv } from '../../utils/exportCsv';
import { printPackingSlips } from '../../components/admin/PrintDocuments';
import PageHeader from '../../components/admin/PageHeader';

const STATUS_TABS = [
  { key: '', countKey: 'ALL', label: 'Tất cả' },
  { key: 'CHO_XAC_NHAN', countKey: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
  { key: 'DA_XAC_NHAN', countKey: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { key: 'DANG_GIAO', countKey: 'DANG_GIAO', label: 'Đang giao' },
  { key: 'HOAN_THANH', countKey: 'HOAN_THANH', label: 'Hoàn thành' },
  { key: 'DA_HUY', countKey: 'DA_HUY', label: 'Đã hủy' },
  { key: 'TRA_HANG', countKey: 'TRA_HANG', label: 'Trả hàng' },
];

const normalizeOrderForPrint = (d) => {
  if (!d?.order) return d;
  return {
    ...d,
    order: {
      ...d.order,
      tongTienHang: d.order.tongTienHang ?? d.order.tienHang,
      tienGiamGia: d.order.tienGiamGia ?? d.order.tienGiam,
    },
    items: (d.items || []).map((it) => ({
      ...it,
      item: it.item
        ? {
            ...it.item,
            tenMauSnapshot: it.item.tenMauSnapshot ?? it.item.mauSacSnapshot,
            sizeSnapshot: it.item.sizeSnapshot ?? it.item.sizeEuSnapshot,
          }
        : it.item,
    })),
  };
};

export default function OrderManagePage() {
  const { message } = App.useApp();
  const location = useLocation();
  const [statusFilter, setStatusFilter] = useState(location.state?.statusFilter || '');
  const [payFilter, setPayFilter] = useState(location.state?.payFilter || '');
  const [channelFilter, setChannelFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [pageData, setPageData] = useState({ items: [], totalElements: 0, page: 0 });
  const [orderCounts, setOrderCounts] = useState({});
  const [loading, setLoading] = useState(true);

  // Bulk Selection & Action states
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectedRows, setSelectedRows] = useState([]);
  const [bulkConfirming, setBulkConfirming] = useState(false);
  const [bulkPrinting, setBulkPrinting] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const [detail, setDetail] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [statusModal, setStatusModal] = useState({ open: false, targetStatus: '' });
  const [statusForm] = Form.useForm();

  const loadAlertsSummary = useCallback(() => {
    axiosClient
      .get('/admin/alerts-summary')
      .then((res) => setOrderCounts(res.data?.orderCounts || {}))
      .catch(() => {});
  }, []);

  const loadOrders = useCallback(
    (
      page = 0,
      st = statusFilter,
      pt = payFilter,
      ch = channelFilter,
      kw = keyword
    ) => {
      setLoading(true);
      axiosClient
        .get('/admin/orders', {
          params: {
            trangThai: st || undefined,
            trangThaiTt: pt || undefined,
            hinhThucMua: ch || undefined,
            keyword: kw || undefined,
            page,
            size: 15,
          },
        })
        .then((res) => {
          setPageData(res.data || { items: [], totalElements: 0, page: 0 });
          setSelectedRowKeys([]);
          setSelectedRows([]);
        })
        .finally(() => setLoading(false));
    },
    [statusFilter, payFilter, channelFilter, keyword]
  );

  useEffect(() => {
    if (location.state) {
      if (location.state.statusFilter !== undefined) {
        setStatusFilter(location.state.statusFilter || '');
      }
      if (location.state.payFilter !== undefined) {
        setPayFilter(location.state.payFilter || '');
      }
    }
  }, [location.state]);

  useEffect(() => {
    loadOrders(0);
    loadAlertsSummary();
  }, [statusFilter, payFilter, channelFilter]);

  const refreshAll = (page = pageData.page) => {
    loadOrders(page);
    loadAlertsSummary();
  };

  const openDetail = async (maDh) => {
    try {
      const res = await axiosClient.get(`/admin/orders/${maDh}`);
      setDetail(res.data);
      setDrawerOpen(true);
    } catch (err) {
      message.error(err.message);
    }
  };

  const handleQuickStatus = async (maDh, targetStatus, successMsg) => {
    setBusyOrderId(maDh);
    try {
      await axiosClient.put(`/admin/orders/${maDh}/status`, {
        trangThaiMoi: targetStatus,
      });
      message.success(successMsg);
      refreshAll(pageData.page);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePrintSingle = async (maDh) => {
    setBusyOrderId(maDh);
    try {
      const res = await axiosClient.get(`/admin/orders/${maDh}`);
      printPackingSlips(normalizeOrderForPrint(res.data));
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusyOrderId(null);
    }
  };

  const pendingSelectedOrders = useMemo(
    () => selectedRows.filter((r) => r.trangThai === 'CHO_XAC_NHAN'),
    [selectedRows]
  );

  const handleBulkConfirm = async () => {
    const ids = pendingSelectedOrders.map((r) => r.maDh);
    if (!ids.length) {
      message.warning('Không có đơn hàng ở trạng thái Chờ xác nhận trong danh sách đã chọn');
      return;
    }
    setBulkConfirming(true);
    try {
      const res = await axiosClient.post('/admin/orders/bulk-confirm', { orderIds: ids });
      const { succeeded = 0, skipped = [] } = res.data || {};
      if (succeeded > 0) {
        message.success(
          `Đã xác nhận hàng loạt ${succeeded} đơn hàng${
            skipped.length ? ` (bỏ qua ${skipped.length} đơn)` : ''
          }`
        );
      } else {
        message.warning('Không có đơn hàng nào được xác nhận');
      }
      refreshAll(pageData.page);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBulkConfirming(false);
    }
  };

  const handleBulkPrint = async () => {
    if (!selectedRowKeys.length) return;
    setBulkPrinting(true);
    try {
      const responses = await Promise.all(
        selectedRowKeys.map((id) => axiosClient.get(`/admin/orders/${id}`))
      );
      const details = responses.map((r) => normalizeOrderForPrint(r.data)).filter(Boolean);
      if (!details.length) {
        message.warning('Không tải được chi tiết đơn hàng để in');
        return;
      }
      printPackingSlips(details);
    } catch (err) {
      message.error(err.message);
    } finally {
      setBulkPrinting(false);
    }
  };

  const handleExportCsv = () => {
    const rows = pageData.items || [];
    if (!rows.length) {
      message.info('Không có đơn hàng nào để xuất CSV');
      return;
    }
    exportToCsv(
      'danh_sach_don_hang',
      [
        { title: 'Mã đơn', value: 'maCodeDh' },
        { title: 'Ngày đặt', value: (r) => formatDateTime(r.ngayDat) },
        { title: 'Kênh bán', value: 'hinhThucMua' },
        { title: 'Khách hàng', value: 'tenKhachHang' },
        { title: 'SĐT nhận hàng', value: 'sdtNguoiNhan' },
        { title: 'Tiền hàng (VND)', value: 'tienHang' },
        { title: 'Giảm giá (VND)', value: 'tienGiam' },
        { title: 'Phí vận chuyển (VND)', value: 'phiVanChuyen' },
        { title: 'Tổng thanh toán (VND)', value: 'tongThanhToan' },
        { title: 'Phương thức TT', value: 'phuongThucTt' },
        {
          title: 'Trạng thái TT',
          value: (r) => PAYMENT_STATUS_META[r.trangThaiTt]?.label || r.trangThaiTt,
        },
        {
          title: 'Trạng thái đơn',
          value: (r) => ORDER_STATUS_META[r.trangThai]?.label || r.trangThai,
        },
        { title: 'Nhân viên xử lý', value: 'nhanVienXuLy' },
      ],
      rows
    );
  };

  const tabItems = useMemo(
    () =>
      STATUS_TABS.map((t) => {
        const count = orderCounts[t.countKey];
        return {
          key: t.key,
          label: count !== undefined ? `${t.label} (${count})` : t.label,
        };
      }),
    [orderCounts]
  );

  const triggerStatusTransition = (targetStatus) => {
    statusForm.resetFields();
    statusForm.setFieldsValue({ donViVanChuyen: 'GHN' });
    setStatusModal({ open: true, targetStatus });
  };

  const handleConfirmPayOrRefund = async (loaiGd) => {
    if (!detail) return;
    try {
      const ord = detail.order;
      const res = await axiosClient.post(`/admin/orders/${ord.maDh}/payments`, {
        phuongThuc: ord.phuongThucTt,
        soTien: ord.tongThanhToan,
        loaiGiaoDich: loaiGd,
        maGiaoDich: `${loaiGd === 'HOAN_TIEN' ? 'RF' : 'PAY'}-${Date.now()}`,
        ghiChu:
          loaiGd === 'HOAN_TIEN'
            ? 'Admin xác nhận hoàn tiền cho khách'
            : 'Admin xác nhận đã thu tiền đơn hàng',
      });
      setDetail(res.data);
      refreshAll(pageData.page);
      message.success(
        loaiGd === 'HOAN_TIEN'
          ? 'Đã ghi nhận Hoàn tiền thành công!'
          : 'Đã xác nhận Thu tiền thành công!'
      );
    } catch (err) {
      message.error(err.message);
    }
  };

  const handleResetFilters = () => {
    const onlyKeywordChanged = !statusFilter && !payFilter && !channelFilter;
    setStatusFilter('');
    setPayFilter('');
    setChannelFilter('');
    setKeyword('');
    if (onlyKeywordChanged) {
      loadOrders(0, '', '', '', '');
    }
  };

  const hasActiveFilter = Boolean(statusFilter || payFilter || channelFilter || keyword);
  const ord = detail?.order;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quản lý Đơn hàng"
        subtitle="Theo dõi, xác nhận đơn online/POS, in vận đơn hàng loạt và ghi nhận thanh toán"
        extra={
          <>
            <Button
              size="small"
              icon={<DownloadOutlined />}
              disabled={!pageData.items?.length}
              onClick={handleExportCsv}
            >
              Xuất CSV
            </Button>
            <Button
              size="small"
              icon={<ReloadOutlined />}
              loading={loading}
              onClick={() => refreshAll(pageData.page)}
            >
              Làm mới
            </Button>
          </>
        }
      >
        <Tabs
          activeKey={statusFilter}
          onChange={setStatusFilter}
          items={tabItems}
          className="[&_.ant-tabs-nav]:mb-0!"
        />
      </PageHeader>

      {/* Filter Bar Card */}
      <div className="shp-card border border-shp-border px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Input.Search
              placeholder="Tìm mã đơn, tên KH, SĐT..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={(v) => loadOrders(0, statusFilter, payFilter, channelFilter, v)}
              allowClear
              className="w-60 sm:w-64"
            />
            <Select
              allowClear
              placeholder="Kênh bán"
              value={channelFilter || undefined}
              onChange={(v) => setChannelFilter(v || '')}
              className="w-40"
              options={[
                { value: 'ONLINE', label: 'Online (Web)' },
                { value: 'TAI_QUAY', label: 'Tại quầy (POS)' },
              ]}
            />
            <Select
              allowClear
              placeholder="Trạng thái thanh toán"
              value={payFilter || undefined}
              onChange={(v) => setPayFilter(v || '')}
              className="w-48"
              options={[
                { value: 'CHUA_THANH_TOAN', label: 'Chưa thanh toán' },
                { value: 'DA_THANH_TOAN', label: 'Đã thanh toán' },
                { value: 'CHO_HOAN_TIEN', label: 'Chờ hoàn tiền' },
                { value: 'DA_HOAN_TIEN', label: 'Đã hoàn tiền' },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilter && (
              <Button size="small" onClick={handleResetFilters}>
                Đặt lại bộ lọc
              </Button>
            )}
            <Button
              size="small"
              icon={<ReloadOutlined />}
              loading={loading}
              onClick={() => refreshAll(pageData.page)}
            >
              Tải lại
            </Button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedRowKeys.length > 0 && (
        <div className="shp-card flex flex-wrap items-center justify-between gap-3 border border-[#ffd6cc] bg-shp-light px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-shp-text">
            <span>
              Đã chọn <strong className="font-medium text-shp">{selectedRowKeys.length}</strong> đơn hàng
            </span>
            {pendingSelectedOrders.length > 0 && (
              <span className="text-xs text-shp-muted">
                ({pendingSelectedOrders.length} đơn Chờ xác nhận)
              </span>
            )}
            <Button
              type="link"
              size="small"
              className="px-1! text-xs!"
              onClick={() => {
                setSelectedRowKeys([]);
                setSelectedRows([]);
              }}
            >
              Bỏ chọn
            </Button>
          </div>

          <Space wrap size={8}>
            <Tooltip
              title={
                pendingSelectedOrders.length === 0
                  ? 'Chỉ áp dụng cho các đơn ở trạng thái Chờ xác nhận'
                  : `Xác nhận ${pendingSelectedOrders.length} đơn chờ xác nhận`
              }
            >
              <Button
                size="small"
                type="primary"
                icon={<CheckOutlined />}
                loading={bulkConfirming}
                disabled={pendingSelectedOrders.length === 0}
                onClick={handleBulkConfirm}
              >
                Xác nhận hàng loạt ({pendingSelectedOrders.length})
              </Button>
            </Tooltip>
            <Button
              size="small"
              icon={<PrinterOutlined />}
              loading={bulkPrinting}
              onClick={handleBulkPrint}
            >
              In phiếu giao hàng loạt ({selectedRowKeys.length})
            </Button>
          </Space>
        </div>
      )}

      {/* Dense Orders Table Card */}
      <div className="shp-card border border-shp-border p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-shp-text">
            {pageData.totalElements} Đơn hàng
          </span>
          <span className="text-xs text-shp-muted">
            Trang {pageData.page + 1} · Hiển thị tối đa 15 đơn/trang
          </span>
        </div>

        <Table
          size="small"
          rowKey="maDh"
          loading={loading}
          scroll={{ x: 1080 }}
          dataSource={pageData.items}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys, rows) => {
              setSelectedRowKeys(keys);
              setSelectedRows(rows);
            },
          }}
          pagination={{
            current: pageData.page + 1,
            pageSize: 15,
            total: pageData.totalElements,
            showSizeChanger: false,
            onChange: (p) => loadOrders(p - 1),
          }}
          columns={[
            {
              title: 'Mã đơn',
              dataIndex: 'maCodeDh',
              render: (v, r) => (
                <button
                  type="button"
                  onClick={() => openDetail(r.maDh)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-left font-medium text-shp-text hover:text-shp"
                >
                  {v}
                </button>
              ),
            },
            {
              title: 'Ngày đặt',
              dataIndex: 'ngayDat',
              render: (v) => <span className="text-xs text-shp-muted">{formatDateTime(v)}</span>,
            },
            {
              title: 'Kênh',
              dataIndex: 'hinhThucMua',
              render: (v) => (
                <Tag color={v === 'TAI_QUAY' ? 'purple' : 'cyan'} className="m-0!">
                  {v}
                </Tag>
              ),
            },
            {
              title: 'Khách hàng',
              render: (_, r) => (
                <div>
                  <div className="text-[13px] font-medium text-shp-text">{r.tenKhachHang}</div>
                  <div className="text-xs text-shp-muted">{r.sdtNguoiNhan}</div>
                </div>
              ),
            },
            {
              title: 'Tổng tiền',
              dataIndex: 'tongThanhToan',
              align: 'right',
              render: (v) => <span className="font-medium text-shp">{formatVnd(v)}</span>,
            },
            {
              title: 'Thanh toán',
              render: (_, r) => (
                <div>
                  <Tag
                    color={PAYMENT_STATUS_META[r.trangThaiTt]?.color || 'default'}
                    className="m-0!"
                  >
                    {PAYMENT_STATUS_META[r.trangThaiTt]?.label || r.trangThaiTt}
                  </Tag>
                  <div className="mt-0.5 text-[11px] text-shp-muted">{r.phuongThucTt}</div>
                </div>
              ),
            },
            {
              title: 'Trạng thái đơn',
              dataIndex: 'trangThai',
              render: (v) => (
                <Tag color={ORDER_STATUS_META[v]?.color || 'default'} className="m-0!">
                  {ORDER_STATUS_META[v]?.label || v}
                </Tag>
              ),
            },
            {
              title: 'Thao tác',
              width: 190,
              align: 'right',
              render: (_, r) => {
                const isBusy = busyOrderId === r.maDh;
                if (r.trangThai === 'CHO_XAC_NHAN') {
                  return (
                    <Space size={6}>
                      <Button
                        size="small"
                        type="primary"
                        icon={<CheckOutlined />}
                        loading={isBusy}
                        onClick={() =>
                          handleQuickStatus(
                            r.maDh,
                            'DA_XAC_NHAN',
                            `Đã xác nhận đơn ${r.maCodeDh}`
                          )
                        }
                      >
                        Xác nhận
                      </Button>
                      <Button size="small" onClick={() => openDetail(r.maDh)}>
                        Chi tiết
                      </Button>
                    </Space>
                  );
                }
                if (r.trangThai === 'DA_XAC_NHAN') {
                  return (
                    <Space size={6}>
                      <Button
                        size="small"
                        icon={<PrinterOutlined />}
                        loading={isBusy}
                        onClick={() => handlePrintSingle(r.maDh)}
                      >
                        In phiếu
                      </Button>
                      <Button size="small" type="primary" ghost onClick={() => openDetail(r.maDh)}>
                        Chi tiết
                      </Button>
                    </Space>
                  );
                }
                if (r.trangThai === 'DANG_GIAO') {
                  return (
                    <Space size={6}>
                      <Popconfirm
                        title={`Xác nhận đơn ${r.maCodeDh} đã giao thành công?`}
                        description="Hệ thống sẽ tự động tích điểm cho khách hàng thành viên."
                        okText="Hoàn thành"
                        cancelText="Hủy"
                        onConfirm={() =>
                          handleQuickStatus(
                            r.maDh,
                            'HOAN_THANH',
                            `Đã hoàn thành đơn ${r.maCodeDh}`
                          )
                        }
                      >
                        <Button
                          size="small"
                          type="primary"
                          className="border-0! bg-shp-green! hover:opacity-90!"
                          loading={isBusy}
                        >
                          Hoàn thành
                        </Button>
                      </Popconfirm>
                      <Button size="small" onClick={() => openDetail(r.maDh)}>
                        Chi tiết
                      </Button>
                    </Space>
                  );
                }
                return (
                  <Space size={6}>
                    <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(r.maDh)}>
                      Chi tiết
                    </Button>
                    <Tooltip title="In phiếu giao hàng">
                      <Button
                        size="small"
                        icon={<PrinterOutlined />}
                        loading={isBusy}
                        onClick={() => handlePrintSingle(r.maDh)}
                      >
                        In phiếu
                      </Button>
                    </Tooltip>
                  </Space>
                );
              },
            },
          ]}
        />
      </div>

      {/* Order Action Drawer */}
      <Drawer
        title={
          ord ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[16px] font-medium text-shp-text">
                Đơn hàng {ord.maCodeDh}
              </span>
              <Tag color={ORDER_STATUS_META[ord.trangThai]?.color || 'default'} className="m-0!">
                {ORDER_STATUS_META[ord.trangThai]?.label || ord.trangThai}
              </Tag>
            </div>
          ) : (
            'Chi tiết đơn hàng'
          )
        }
        width={680}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          detail && ord ? (
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => printPackingSlips(normalizeOrderForPrint(detail))}
            >
              In Phiếu Giao Hàng (Packing Slip)
            </Button>
          ) : null
        }
      >
        {detail && ord && (
          <div className="space-y-5">
            {/* Light Seller Centre State Machine Action Bar */}
            <div className="space-y-3 rounded-sm border border-[#ffd6cc] bg-shp-light p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#555]">
                  Chuyển trạng thái (State Machine Oracle Trigger)
                </span>
                <div className="flex items-center gap-1.5">
                  <Tag color={PAYMENT_STATUS_META[ord.trangThaiTt]?.color || 'default'} className="m-0!">
                    {PAYMENT_STATUS_META[ord.trangThaiTt]?.label || ord.trangThaiTt}
                  </Tag>
                  <Tag color={ORDER_STATUS_META[ord.trangThai]?.color || 'default'} className="m-0!">
                    {ORDER_STATUS_META[ord.trangThai]?.label || ord.trangThai}
                  </Tag>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {ord.trangThai === 'CHO_XAC_NHAN' && (
                  <>
                    <Button
                      type="primary"
                      icon={<CheckOutlined />}
                      onClick={() => triggerStatusTransition('DA_XAC_NHAN')}
                    >
                      Xác nhận đơn
                    </Button>
                    <Button danger onClick={() => triggerStatusTransition('DA_HUY')}>
                      Hủy đơn (Hoàn kho)
                    </Button>
                  </>
                )}
                {ord.trangThai === 'DA_XAC_NHAN' && (
                  <>
                    <Button
                      type="primary"
                      onClick={() => triggerStatusTransition('DANG_GIAO')}
                    >
                      Bàn giao vận chuyển
                    </Button>
                    <Button danger onClick={() => triggerStatusTransition('DA_HUY')}>
                      Hủy đơn
                    </Button>
                  </>
                )}
                {ord.trangThai === 'DANG_GIAO' && (
                  <>
                    <Button
                      type="primary"
                      className="border-0! bg-shp-green! hover:opacity-90!"
                      onClick={() => triggerStatusTransition('HOAN_THANH')}
                    >
                      Xác nhận Giao thành công
                    </Button>
                    <Button danger onClick={() => triggerStatusTransition('TRA_HANG')}>
                      Khách trả hàng
                    </Button>
                  </>
                )}
                {ord.trangThai === 'HOAN_THANH' && (
                  <Button
                    danger
                    icon={<RollbackOutlined />}
                    onClick={() => triggerStatusTransition('TRA_HANG')}
                  >
                    Xử lý Khách trả hàng (Hoàn kho & trừ điểm)
                  </Button>
                )}

                {/* Payment Actions */}
                {ord.trangThaiTt === 'CHUA_THANH_TOAN' &&
                  !['DA_HUY', 'TRA_HANG'].includes(ord.trangThai) && (
                    <Button
                      icon={<DollarOutlined />}
                      onClick={() => handleConfirmPayOrRefund('THU_TIEN')}
                      className="border-shp-green! bg-white! text-shp-green! hover:bg-[#e8f7f5]!"
                    >
                      Xác nhận Đã thu tiền ({formatVnd(ord.tongThanhToan)})
                    </Button>
                  )}
                {ord.trangThaiTt === 'CHO_HOAN_TIEN' && (
                  <Button
                    danger
                    type="primary"
                    onClick={() => handleConfirmPayOrRefund('HOAN_TIEN')}
                  >
                    Xác nhận Hoàn tiền cho khách ({formatVnd(ord.tongThanhToan)})
                  </Button>
                )}
              </div>
            </div>

            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Người nhận">{ord.tenNguoiNhan}</Descriptions.Item>
              <Descriptions.Item label="SĐT">{ord.sdtNguoiNhan || '—'}</Descriptions.Item>
              <Descriptions.Item label="Địa chỉ" span={2}>
                {ord.diaChiGiaoHang || 'Mua tại quầy'}
              </Descriptions.Item>
              <Descriptions.Item label="Vận chuyển">
                {ord.donViVanChuyen
                  ? `${ord.donViVanChuyen} - ${ord.maVanDon || ''}`
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Nhân viên xử lý">
                {detail.summary?.nhanVienXuLy || 'Chưa gán'}
              </Descriptions.Item>
              <Descriptions.Item label="Tiền hàng / Giảm / Ship" span={2}>
                {formatVnd(ord.tienHang)} - {formatVnd(ord.tienGiam)} +{' '}
                {formatVnd(ord.phiVanChuyen)} ={' '}
                <strong className="font-medium text-shp">
                  {formatVnd(ord.tongThanhToan)}
                </strong>
              </Descriptions.Item>
              {ord.lyDoHuy && (
                <Descriptions.Item label="Lý do hủy/trả" span={2}>
                  <span className="text-[#ee2c4a]">{ord.lyDoHuy}</span>
                </Descriptions.Item>
              )}
            </Descriptions>

            <div>
              <h4 className="mb-2 text-sm font-medium text-shp-text">Chi tiết sản phẩm</h4>
              <div className="divide-y divide-[#efefef] rounded-sm border border-shp-border bg-white">
                {detail.items.map(({ item, maSku }) => (
                  <div
                    key={item.maCtdh}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={item.anhSnapshot || FALLBACK_SHOE_IMG}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-sm border border-[#efefef] object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-shp-text">
                          {item.tenSpSnapshot}
                        </div>
                        <div className="text-xs text-shp-muted">
                          {maSku} · {item.mauSacSnapshot} · Size {item.sizeEuSnapshot} ×{' '}
                          {item.soLuong}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-medium text-shp-text">
                        {formatVnd(item.thanhTien)}
                      </div>
                      <div className="text-[11px] text-shp-green">
                        Lãi gộp: {formatVnd(item.loiNhuanGop)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-medium text-shp-text">
                Lịch sử giao dịch thanh toán (Bảng THANH_TOAN)
              </h4>
              <Table
                size="small"
                pagination={false}
                rowKey="maTt"
                dataSource={detail.payments || []}
                columns={[
                  {
                    title: 'Loại GD',
                    dataIndex: 'loaiGiaoDich',
                    render: (v) => (
                      <Tag color={v === 'HOAN_TIEN' ? 'volcano' : 'blue'} className="m-0!">
                        {v}
                      </Tag>
                    ),
                  },
                  { title: 'Phương thức', dataIndex: 'phuongThuc' },
                  {
                    title: 'Số tiền',
                    dataIndex: 'soTien',
                    align: 'right',
                    render: (v) => formatVnd(v),
                  },
                  {
                    title: 'Trạng thái',
                    dataIndex: 'trangThai',
                    render: (v) => (
                      <Tag color={v === 'THANH_CONG' ? 'green' : 'default'} className="m-0!">
                        {v}
                      </Tag>
                    ),
                  },
                  { title: 'Mã GD', dataIndex: 'maGiaoDich' },
                ]}
              />
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-shp-text">
                Timeline đơn hàng (Bảng LICH_SU_DON_HANG)
              </h4>
              <Timeline
                items={(detail.timeline || []).map((t) => ({
                  color: t.trangThaiMoi === 'DA_HUY' ? 'red' : '#ee4d2d',
                  children: (
                    <div className="text-xs text-shp-text">
                      <strong className="font-medium">
                        {ORDER_STATUS_META[t.trangThaiMoi]?.label || t.trangThaiMoi}
                      </strong>{' '}
                      <span className="text-shp-muted">({t.trangThaiMoi})</span> ·{' '}
                      <span className="text-shp-muted">{formatDateTime(t.thoiGian)}</span>
                      {t.ghiChu ? ` — ${t.ghiChu}` : ''}
                    </div>
                  ),
                }))}
              />
            </div>
          </div>
        )}
      </Drawer>

      {/* Transition Modal */}
      <Modal
        title={`Xác nhận chuyển trạng thái sang: ${
          ORDER_STATUS_META[statusModal.targetStatus]?.label || statusModal.targetStatus
        }`}
        open={statusModal.open}
        onCancel={() => setStatusModal({ open: false, targetStatus: '' })}
        onOk={() => statusForm.submit()}
        okText="Xác nhận"
        cancelText="Hủy"
      >
        <Form
          form={statusForm}
          layout="vertical"
          onFinish={async (vals) => {
            try {
              const res = await axiosClient.put(`/admin/orders/${ord.maDh}/status`, {
                trangThaiMoi: statusModal.targetStatus,
                lyDo: vals.lyDo || null,
                donViVanChuyen: vals.donViVanChuyen || null,
                maVanDon: vals.maVanDon || null,
              });
              setDetail(res.data);
              setStatusModal({ open: false, targetStatus: '' });
              refreshAll(pageData.page);
              message.success('Đã cập nhật trạng thái đơn hàng!');
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          {statusModal.targetStatus === 'DANG_GIAO' && (
            <>
              <Form.Item
                name="donViVanChuyen"
                label="Đơn vị vận chuyển"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: 'GHN', label: 'Giao Hàng Nhanh (GHN)' },
                    { value: 'GHTK', label: 'Giao Hàng Tiết Kiệm (GHTK)' },
                    { value: 'VIETTEL_POST', label: 'Viettel Post' },
                  ]}
                />
              </Form.Item>
              <Form.Item
                name="maVanDon"
                label="Mã vận đơn"
                rules={[{ required: true, message: 'Nhập mã vận đơn' }]}
              >
                <Input placeholder="VD: GHN8829102" />
              </Form.Item>
            </>
          )}
          {['DA_HUY', 'TRA_HANG'].includes(statusModal.targetStatus) && (
            <Form.Item
              name="lyDo"
              label="Lý do hủy / trả hàng (Bắt buộc)"
              rules={[{ required: true, message: 'Vui lòng nhập lý do' }]}
            >
              <Input.TextArea rows={3} placeholder="Nhập lý do chi tiết..." />
            </Form.Item>
          )}
          {!['DANG_GIAO', 'DA_HUY', 'TRA_HANG'].includes(statusModal.targetStatus) && (
            <p className="text-sm text-[#555]">
              Hệ thống sẽ gọi <code>PKG_BAN_HANG.SP_CAP_NHAT_TRANG_THAI_DH</code> để chuyển
              trạng thái và ghi nhận Timeline (nếu HOAN_THANH sẽ tự động tích điểm cho khách
              hàng thành viên).
            </p>
          )}
        </Form>
      </Modal>
    </div>
  );
}
