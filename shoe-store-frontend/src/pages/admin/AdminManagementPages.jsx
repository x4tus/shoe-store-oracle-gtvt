import React, { useEffect, useMemo, useState } from 'react';
import {
  App,
  Avatar,
  Badge,
  Button,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Progress,
  Rate,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
} from 'antd';
import {
  CheckCircleOutlined,
  CommentOutlined,
  CopyOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  IdcardOutlined,
  LockOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  ShoppingOutlined,
  StarFilled,
  UnlockOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/admin/PageHeader';
import { exportToCsv } from '../../utils/exportCsv';
import {
  formatDate,
  formatDateTime,
  formatVnd,
  MEMBER_TIER_META,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../utils/format';

const CHUC_VU_LABEL = {
  QUAN_LY: 'Quản lý',
  TRUONG_CA: 'Trưởng ca',
  BAN_HANG: 'Nhân viên bán hàng',
  THU_NGAN: 'Thu ngân POS',
  THU_KHO: 'Thủ kho',
};

const formatShortMoney = (value) => {
  const num = Number(value || 0);
  if (num >= 1000000) {
    const m = num / 1000000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}Tr`;
  }
  if (num >= 1000) {
    return `${Math.round(num / 1000)}K`;
  }
  return `${num}₫`;
};

function SectionBar({ title, subtitle, extra }) {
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

// ============================================================================
// 1. TRANG QUẢN LÝ MÃ KHUYẾN MÃI (BẢNG KHUYEN_MAI)
// ============================================================================
export function VoucherManagePage() {
  const { message } = App.useApp();
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [togglingVoucherId, setTogglingVoucherId] = useState(null);
  const [form] = Form.useForm();

  const load = () => {
    setLoading(true);
    axiosClient
      .get('/admin/vouchers')
      .then((res) => setVouchers(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const isVoucherActive = (v) => {
    if (v.trangThai !== 1) return false;
    if (v.ngayKetThuc && dayjs(v.ngayKetThuc).endOf('day').isBefore(dayjs())) return false;
    return true;
  };

  const openCreateModal = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      loaiGiam: 'PHAN_TRAM',
      giaTriGiam: 10,
      giamToiDa: 300000,
      donToiThieu: 2000000,
      gioiHanMoiKhach: 1,
      soLuongToiDa: 50,
      trangThai: true,
      dateRange: [dayjs(), dayjs().add(3, 'month')],
    });
    setOpen(true);
  };

  const openEditModal = (r) => {
    setEditing(r);
    form.setFieldsValue({
      ...r,
      trangThai: r.trangThai === 1,
      dateRange: [dayjs(r.ngayBatDau), dayjs(r.ngayKetThuc)],
    });
    setOpen(true);
  };

  const openCloneModal = (r) => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      maCode: `${r.maCode}_COPY`,
      tenKm: r.tenKm,
      moTa: r.moTa || '',
      loaiGiam: r.loaiGiam,
      giaTriGiam: r.giaTriGiam,
      giamToiDa: r.giamToiDa,
      donToiThieu: r.donToiThieu,
      gioiHanMoiKhach: r.gioiHanMoiKhach,
      soLuongToiDa: r.soLuongToiDa,
      trangThai: true,
      dateRange: [dayjs(r.ngayBatDau), dayjs(r.ngayKetThuc)],
    });
    setOpen(true);
  };

  const handleToggleVoucherStatus = async (r, checked) => {
    setTogglingVoucherId(r.maKm);
    try {
      await axiosClient.put(`/admin/vouchers/${r.maKm}`, {
        maCode: r.maCode,
        tenKm: r.tenKm,
        moTa: r.moTa || '',
        loaiGiam: r.loaiGiam,
        giaTriGiam: r.giaTriGiam,
        giamToiDa: r.giamToiDa,
        donToiThieu: r.donToiThieu,
        gioiHanMoiKhach: r.gioiHanMoiKhach,
        ngayBatDau: dayjs(r.ngayBatDau).format('YYYY-MM-DD'),
        ngayKetThuc: dayjs(r.ngayKetThuc).format('YYYY-MM-DD'),
        soLuongToiDa: r.soLuongToiDa,
        trangThai: checked ? 1 : 0,
      });
      message.success(
        checked ? `Đã kích hoạt voucher ${r.maCode}` : `Đã tạm tắt voucher ${r.maCode}`
      );
      load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setTogglingVoucherId(null);
    }
  };

  const activeVouchers = useMemo(() => vouchers.filter(isVoucherActive), [vouchers]);
  const inactiveVouchers = useMemo(() => vouchers.filter((v) => !isVoucherActive(v)), [vouchers]);

  const filteredVouchers = useMemo(() => {
    const kw = searchText.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (statusTab === 'ACTIVE' && !isVoucherActive(v)) return false;
      if (statusTab === 'INACTIVE' && isVoucherActive(v)) return false;
      if (kw) {
        const matchCode = (v.maCode || '').toLowerCase().includes(kw);
        const matchName = (v.tenKm || '').toLowerCase().includes(kw);
        if (!matchCode && !matchName) return false;
      }
      return true;
    });
  }, [vouchers, statusTab, searchText]);

  return (
    <div className="space-y-3">
      <PageHeader
        title="Mã khuyến mãi (Voucher)"
        subtitle="Thiết lập voucher giảm giá theo phần trăm hoặc tiền mặt, kiểm soát lượt sử dụng & thời hạn áp dụng"
        extra={
          <>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
              Làm mới
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              Tạo mã giảm giá
            </Button>
          </>
        }
      >
        <Tabs
          activeKey={statusTab}
          onChange={setStatusTab}
          tabBarStyle={{ marginBottom: 0 }}
          items={[
            { key: 'ALL', label: `Tất cả (${vouchers.length})` },
            { key: 'ACTIVE', label: `Đang hoạt động (${activeVouchers.length})` },
            { key: 'INACTIVE', label: `Đã tắt / Hết hạn (${inactiveVouchers.length})` },
          ]}
        />
      </PageHeader>

      {/* Active Vouchers Ticket Cards */}
      {statusTab !== 'INACTIVE' && activeVouchers.length > 0 && (
        <div className="shp-card border border-[#e8e8e8] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-medium text-[#222]">
              <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
              <span>Voucher đang hoạt động ({activeVouchers.length})</span>
            </div>
            <span className="text-[12px] text-[#757575]">Hiển thị trực tiếp trên trang Thanh toán & Giỏ hàng</span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeVouchers.map((v) => {
              const used = Number(v.soLuongDaDung || 0);
              const total = Math.max(Number(v.soLuongToiDa || 1), 1);
              const pct = Math.min(100, Math.round((used / total) * 100));
              const isOut = used >= total;
              return (
                <div key={v.maKm} className="shp-voucher border border-[#e8e8e8]">
                  <div className="shp-voucher-left">
                    <div className="text-[18px] font-medium leading-tight">
                      {v.loaiGiam === 'PHAN_TRAM' ? `-${v.giaTriGiam}%` : `-${formatShortMoney(v.giaTriGiam)}`}
                    </div>
                    <div className="mt-0.5 text-[10px] leading-tight opacity-90">
                      {v.loaiGiam === 'PHAN_TRAM'
                        ? `Tối đa ${formatShortMoney(v.giamToiDa)}`
                        : 'Giảm trực tiếp'}
                    </div>
                    <div className="mt-1.5 rounded-[2px] bg-white/20 px-1.5 py-0.5 text-[10px] font-medium tracking-wide">
                      {v.maCode}
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="line-clamp-1 text-[13px] font-medium text-[#222]" title={v.tenKm}>
                          {v.tenKm}
                        </div>
                        <Tag color={isOut ? 'warning' : 'success'} className="m-0! shrink-0 text-[11px]">
                          {isOut ? 'Hết lượt' : 'Đang bật'}
                        </Tag>
                      </div>
                      <div className="mt-1 text-[12px] text-[#757575]">
                        Đơn tối thiểu <span className="text-[#222]">{formatVnd(v.donToiThieu)}</span>
                      </div>
                      <div className="text-[11px] text-[#999]">
                        HSD: {formatDate(v.ngayBatDau)} → {formatDate(v.ngayKetThuc)}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 flex items-center justify-between text-[11px] text-[#757575]">
                          <span>
                            Đã dùng <strong className="text-[#222]">{used}</strong>/{total}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <Progress
                          percent={pct}
                          size="small"
                          showInfo={false}
                          strokeColor={pct >= 90 ? '#ee2c4a' : '#ee4d2d'}
                          trailColor="#f0f0f0"
                          className="mb-0!"
                        />
                      </div>
                      <Space size={4}>
                        <Tooltip title="Nhân bản voucher">
                          <Button size="small" icon={<CopyOutlined />} onClick={() => openCloneModal(v)} />
                        </Tooltip>
                        <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(v)}>
                          Sửa
                        </Button>
                      </Space>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Voucher Table Card */}
      <div className="shp-card overflow-hidden border border-[#e8e8e8]">
        <SectionBar
          title={`Danh sách chương trình khuyến mãi (${filteredVouchers.length})`}
          extra={
            <Input
              allowClear
              prefix={<SearchOutlined className="text-[#999]" />}
              placeholder="Tìm mã voucher, tên chương trình..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-64!"
            />
          }
        />

        <Table
          size="small"
          rowKey="maKm"
          loading={loading}
          dataSource={filteredVouchers}
          pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} mã giảm giá` }}
          scroll={{ x: 920 }}
          columns={[
            {
              title: 'Mã Voucher',
              dataIndex: 'maCode',
              width: 140,
              render: (v) => (
                <Tag color="volcano" className="m-0! font-medium">
                  {v}
                </Tag>
              ),
            },
            {
              title: 'Tên chương trình',
              dataIndex: 'tenKm',
              render: (v) => <span className="font-medium text-[#222]">{v}</span>,
            },
            {
              title: 'Mức giảm',
              width: 180,
              render: (_, r) => (
                <div>
                  <div className="font-medium text-shp">
                    {r.loaiGiam === 'PHAN_TRAM' ? `Giảm ${r.giaTriGiam}%` : formatVnd(r.giaTriGiam)}
                  </div>
                  {r.loaiGiam === 'PHAN_TRAM' && r.giamToiDa && (
                    <div className="text-[11px] text-[#757575]">Tối đa {formatVnd(r.giamToiDa)}</div>
                  )}
                </div>
              ),
            },
            {
              title: 'Đơn tối thiểu',
              dataIndex: 'donToiThieu',
              align: 'right',
              width: 130,
              render: (v) => formatVnd(v),
            },
            {
              title: 'Lượt sử dụng',
              width: 170,
              render: (_, r) => {
                const used = Number(r.soLuongDaDung || 0);
                const total = Math.max(Number(r.soLuongToiDa || 1), 1);
                const pct = Math.min(100, Math.round((used / total) * 100));
                return (
                  <div className="w-36">
                    <div className="flex justify-between text-[11px] text-[#757575]">
                      <span>
                        <strong className="text-[#222]">{used}</strong> / {total}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <Progress
                      percent={pct}
                      size="small"
                      showInfo={false}
                      strokeColor="#ee4d2d"
                      trailColor="#f0f0f0"
                      className="mb-0!"
                    />
                  </div>
                );
              },
            },
            {
              title: 'Hiệu lực',
              width: 175,
              render: (_, r) => (
                <span className="text-[12px] text-[#555]">
                  {formatDate(r.ngayBatDau)} → {formatDate(r.ngayKetThuc)}
                </span>
              ),
            },
            {
              title: 'Trạng thái',
              align: 'center',
              width: 155,
              render: (_, r) => {
                const expired = r.ngayKetThuc && dayjs(r.ngayKetThuc).endOf('day').isBefore(dayjs());
                const isOn = r.trangThai === 1;
                return (
                  <Space size={6}>
                    <Switch
                      size="small"
                      checked={isOn}
                      loading={togglingVoucherId === r.maKm}
                      onChange={(checked) => handleToggleVoucherStatus(r, checked)}
                    />
                    {!isOn ? (
                      <Tag className="m-0!">Đã tắt</Tag>
                    ) : expired ? (
                      <Tag color="default" className="m-0!">Hết hạn</Tag>
                    ) : (
                      <Tag color="success" className="m-0!">Đang bật</Tag>
                    )}
                  </Space>
                );
              },
            },
            {
              title: 'Thao tác',
              align: 'right',
              width: 175,
              render: (_, r) => (
                <Space size={6}>
                  <Tooltip title="Nhân bản mã khuyến mãi này">
                    <Button size="small" icon={<CopyOutlined />} onClick={() => openCloneModal(r)}>
                      Nhân bản
                    </Button>
                  </Tooltip>
                  <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(r)}>
                    Sửa
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </div>

      {/* Create / Edit Voucher Modal */}
      <Modal
        title={editing ? `Cập nhật mã khuyến mãi: ${editing.maCode}` : 'Tạo mã khuyến mãi mới'}
        open={open}
        width={620}
        okText={editing ? 'Lưu thay đổi' : 'Tạo mã'}
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            try {
              const payload = {
                ...vals,
                ngayBatDau: vals.dateRange[0].format('YYYY-MM-DD'),
                ngayKetThuc: vals.dateRange[1].format('YYYY-MM-DD'),
                trangThai: vals.trangThai ? 1 : 0,
              };
              if (editing) await axiosClient.put(`/admin/vouchers/${editing.maKm}`, payload);
              else await axiosClient.post('/admin/vouchers', payload);
              message.success('Đã lưu mã khuyến mãi');
              setOpen(false);
              load();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <div className="mb-4 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-[#222]">
              <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
              <span>Thông tin cơ bản</span>
            </div>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="maCode" label="Mã Code (IN HOA)" rules={[{ required: true, message: 'Nhập mã code' }]}>
                <Input placeholder="GTVT2026" />
              </Form.Item>
              <Form.Item name="loaiGiam" label="Loại giảm" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'PHAN_TRAM', label: 'Phần trăm (%)' },
                    { value: 'TIEN_MAT', label: 'Tiền mặt (₫)' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="tenKm" label="Tên chương trình" rules={[{ required: true, message: 'Nhập tên chương trình' }]} className="mb-0! sm:col-span-2">
                <Input placeholder="VD: Giảm 10% chào năm học mới" />
              </Form.Item>
            </div>
          </div>

          <div className="rounded-[2px] border border-[#e8e8e8] bg-white p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-[#222]">
              <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
              <span>Giá trị giảm & Điều kiện áp dụng</span>
            </div>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item name="giaTriGiam" label="Giá trị giảm" rules={[{ required: true }]}>
                <InputNumber min={1} className="w-full!" />
              </Form.Item>
              <Form.Item name="giamToiDa" label="Giảm tối đa (nếu giảm %)">
                <InputNumber
                  min={1000}
                  step={50000}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  className="w-full!"
                />
              </Form.Item>
              <Form.Item name="donToiThieu" label="Đơn tối thiểu (₫)">
                <InputNumber
                  min={0}
                  step={100000}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  className="w-full!"
                />
              </Form.Item>
              <Form.Item name="soLuongToiDa" label="Tổng lượt phát hành" rules={[{ required: true }]}>
                <InputNumber min={1} className="w-full!" />
              </Form.Item>
              <Form.Item name="gioiHanMoiKhach" label="Giới hạn lượt / khách">
                <InputNumber min={1} className="w-full!" />
              </Form.Item>
              <Form.Item name="trangThai" label="Kích hoạt ngay" valuePropName="checked">
                <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
              </Form.Item>
              <Form.Item name="dateRange" label="Thời gian áp dụng" rules={[{ required: true, message: 'Chọn thời gian áp dụng' }]} className="mb-0! sm:col-span-2">
                <DatePicker.RangePicker className="w-full" format="DD/MM/YYYY" />
              </Form.Item>
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 2. TRANG QUẢN LÝ NHÂN SỰ (CONNECT BY) & THỐNG KÊ KHÁCH HÀNG
// ============================================================================
export function StaffCustomerPage() {
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState('staff');
  const [staff, setStaff] = useState([]);
  const [hierarchy, setHierarchy] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [staffSearch, setStaffSearch] = useState('');
  const [staffStatusFilter, setStaffStatusFilter] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');

  const [staffModal, setStaffModal] = useState({ open: false, editing: null });
  const [staffForm] = Form.useForm();

  // Customer 360° Profile Drawer
  const [activeCustomer, setActiveCustomer] = useState(null);
  const [customerDrawerOpen, setCustomerDrawerOpen] = useState(false);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [customerOrdersLoading, setCustomerOrdersLoading] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      axiosClient.get('/admin/staff'),
      axiosClient.get('/admin/staff/hierarchy'),
      axiosClient.get('/admin/customers'),
    ])
      .then(([s, h, c]) => {
        setStaff(s.data || []);
        setHierarchy(h.data || []);
        setCustomers(c.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreateStaff = () => {
    setStaffModal({ open: true, editing: null });
    staffForm.resetFields();
    staffForm.setFieldsValue({
      chucVu: 'BAN_HANG',
      luongCoBan: 8500000,
      trangThai: 'DANG_LAM',
    });
  };

  const openEditStaff = (record) => {
    const nv = record.staff;
    setStaffModal({ open: true, editing: nv });
    staffForm.setFieldsValue({
      maCodeNv: nv.maCodeNv,
      chucVu: nv.chucVu,
      hoTen: nv.hoTen,
      email: nv.email,
      sdt: nv.sdt,
      luongCoBan: nv.luongCoBan,
      maQuanLy: nv.maQuanLy,
      trangThai: nv.trangThai || 'DANG_LAM',
    });
  };

  const handleToggleStaffStatus = async (record, checked) => {
    const nv = record.staff;
    const nextStatus = checked ? 'DANG_LAM' : 'DA_NGHI';
    try {
      await axiosClient.put(`/admin/staff/${nv.maNv}`, {
        maCodeNv: nv.maCodeNv,
        hoTen: nv.hoTen,
        gioiTinh: nv.gioiTinh,
        ngaySinh: nv.ngaySinh,
        sdt: nv.sdt,
        email: nv.email,
        cccd: nv.cccd,
        chucVu: nv.chucVu,
        luongCoBan: nv.luongCoBan,
        ngayVaoLam: nv.ngayVaoLam,
        maQuanLy: nv.maQuanLy,
        trangThai: nextStatus,
      });
      message.success(
        checked ? `Đã kích hoạt lại nhân viên ${nv.hoTen}` : `Đã chuyển ${nv.hoTen} sang trạng thái Đã nghỉ`
      );
      load();
    } catch (err) {
      message.error(err.message);
    }
  };

  const handleToggleCustomerStatus = async (kh, nextTrangThai) => {
    try {
      await axiosClient.put(`/admin/customers/${kh.maKh}/status?trangThai=${nextTrangThai}`);
      message.success(
        nextTrangThai === 1 ? `Đã mở khóa khách hàng ${kh.hoTen}` : `Đã khóa tài khoản khách hàng ${kh.hoTen}`
      );
      load();
    } catch (err) {
      message.error(err.message);
    }
  };

  const openCustomer360 = async (kh) => {
    setActiveCustomer(kh);
    setCustomerDrawerOpen(true);
    setCustomerOrders([]);
    setCustomerOrdersLoading(true);
    try {
      const res = await axiosClient.get(`/admin/customers/${kh.maKh}/orders`);
      setCustomerOrders(res.data || []);
    } catch (err) {
      message.error(err.message);
    } finally {
      setCustomerOrdersLoading(false);
    }
  };

  const handleExportCustomersCsv = () => {
    if (!filteredCustomers.length) {
      message.info('Không có dữ liệu khách hàng để xuất CSV');
      return;
    }
    exportToCsv(
      'danh_sach_khach_hang',
      [
        { title: 'Mã KH', value: 'maKh' },
        { title: 'Họ tên', value: 'hoTen' },
        { title: 'Số điện thoại', value: 'sdt' },
        { title: 'Email', value: 'email' },
        { title: 'Tài khoản Web', value: (r) => (r.daCoTkWeb === 1 ? 'Đã liên kết' : 'Khách POS') },
        {
          title: 'Hạng thành viên',
          value: (r) => MEMBER_TIER_META[r.hangThanhVien]?.label || r.hangThanhVien || '',
        },
        { title: 'Điểm tích lũy', value: 'diemTichLuy' },
        { title: 'Số đơn hoàn thành', value: (r) => r.soDonHoanThanh ?? r.soDonHang ?? 0 },
        { title: 'Tổng chi tiêu (VND)', value: 'tongChiTieu' },
        {
          title: 'Đơn hàng gần nhất',
          value: (r) => formatDateTime(r.lanMuaGanNhat || r.donHangGanNhat),
        },
      ],
      filteredCustomers
    );
  };

  const filteredStaff = useMemo(() => {
    const kw = staffSearch.trim().toLowerCase();
    return staff.filter((r) => {
      const nv = r.staff || {};
      if (staffStatusFilter && nv.trangThai !== staffStatusFilter) return false;
      if (kw) {
        const mCode = (nv.maCodeNv || '').toLowerCase().includes(kw);
        const mName = (nv.hoTen || '').toLowerCase().includes(kw);
        const mEmail = (nv.email || '').toLowerCase().includes(kw);
        const mPhone = (nv.sdt || '').toLowerCase().includes(kw);
        if (!mCode && !mName && !mEmail && !mPhone) return false;
      }
      return true;
    });
  }, [staff, staffSearch, staffStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const kw = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (tierFilter && c.hangThanhVien !== tierFilter) return false;
      if (kw) {
        const mName = (c.hoTen || '').toLowerCase().includes(kw);
        const mPhone = (c.sdt || '').toLowerCase().includes(kw);
        const mEmail = (c.email || '').toLowerCase().includes(kw);
        if (!mName && !mPhone && !mEmail) return false;
      }
      return true;
    });
  }, [customers, customerSearch, tierFilter]);

  const tierCounts = useMemo(() => {
    const counts = { KIM_CUONG: 0, VANG: 0, BAC: 0, THANH_VIEN: 0 };
    customers.forEach((c) => {
      if (counts[c.hangThanhVien] !== undefined) counts[c.hangThanhVien] += 1;
    });
    return counts;
  }, [customers]);

  return (
    <div className="space-y-3">
      <PageHeader
        title="Nhân sự & Khách hàng"
        subtitle="Quản lý đội ngũ vận hành, cây phân cấp Oracle CONNECT BY & hồ sơ khách hàng thành viên"
        extra={
          <>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
              Làm mới
            </Button>
            {activeTab === 'staff' && (
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreateStaff}>
                Thêm nhân viên mới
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
            { key: 'staff', label: `Nhân sự & Cây quản lý CONNECT BY (${staff.length})` },
            { key: 'customers', label: `Khách hàng thành viên (${customers.length})` },
          ]}
        />
      </PageHeader>

      {/* TAB 1: NHÂN SỰ & CÂY QUẢN LÝ CONNECT BY */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <SectionBar
              title={`Danh sách nhân sự cửa hàng (${filteredStaff.length})`}
              subtitle="Bật/tắt trạng thái sẽ tự đồng bộ trạng thái tài khoản đăng nhập hệ thống"
              extra={
                <Space wrap>
                  <Input
                    allowClear
                    prefix={<SearchOutlined className="text-[#999]" />}
                    placeholder="Tìm mã NV, tên, SĐT, email..."
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    className="w-60!"
                  />
                  <Select
                    allowClear
                    placeholder="Trạng thái"
                    value={staffStatusFilter || undefined}
                    onChange={(v) => setStaffStatusFilter(v || '')}
                    className="w-36"
                    options={[
                      { value: 'DANG_LAM', label: 'Đang làm việc' },
                      { value: 'DA_NGHI', label: 'Đã nghỉ' },
                    ]}
                  />
                </Space>
              }
            />

            <Table
              size="small"
              rowKey={(r) => r.staff.maNv}
              loading={loading}
              dataSource={filteredStaff}
              pagination={{ pageSize: 10 }}
              scroll={{ x: 960 }}
              columns={[
                {
                  title: 'Mã NV',
                  width: 100,
                  render: (_, r) => (
                    <code className="rounded-[2px] border border-[#efefef] bg-[#fafafa] px-1.5 py-0.5 text-[12px] text-[#222]">
                      {r.staff.maCodeNv}
                    </code>
                  ),
                },
                {
                  title: 'Nhân viên',
                  render: (_, r) => (
                    <div>
                      <div className="text-[13px] font-medium text-[#222]">{r.staff.hoTen}</div>
                      <div className="text-[12px] text-[#757575]">
                        {r.staff.email} · {r.staff.sdt}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Chức vụ',
                  width: 155,
                  render: (_, r) => (
                    <Tag color="blue" className="m-0!">
                      {CHUC_VU_LABEL[r.staff.chucVu] || r.staff.chucVu}
                    </Tag>
                  ),
                },
                {
                  title: 'Role Web',
                  dataIndex: 'roleCode',
                  width: 115,
                  render: (v) => (
                    <Tag color="volcano" className="m-0!">
                      {v || '—'}
                    </Tag>
                  ),
                },
                {
                  title: 'Lương cơ bản',
                  align: 'right',
                  width: 135,
                  render: (_, r) => <span className="font-medium text-[#222]">{formatVnd(r.staff.luongCoBan)}</span>,
                },
                {
                  title: 'Trạng thái',
                  align: 'center',
                  width: 145,
                  render: (_, r) => {
                    const isActive = r.staff.trangThai === 'DANG_LAM';
                    return (
                      <Space size={6}>
                        <Switch
                          size="small"
                          checked={isActive}
                          onChange={(checked) => handleToggleStaffStatus(r, checked)}
                        />
                        <Tag color={isActive ? 'success' : 'error'} className="m-0!">
                          {isActive ? 'Đang làm' : 'Đã nghỉ'}
                        </Tag>
                      </Space>
                    );
                  },
                },
                {
                  title: 'Sửa',
                  align: 'right',
                  width: 72,
                  render: (_, r) => (
                    <Button size="small" icon={<EditOutlined />} onClick={() => openEditStaff(r)} />
                  ),
                },
              ]}
            />
          </div>

          {/* Oracle CONNECT BY Hierarchy */}
          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <SectionBar
              title="Cây phân cấp quản lý (Oracle START WITH ... CONNECT BY PRIOR)"
              subtitle="Truy vấn đệ quy phân cấp tổ chức & đường dẫn báo cáo SYS_CONNECT_BY_PATH trực tiếp từ Oracle DB"
            />
            <Table
              size="small"
              pagination={false}
              rowKey="maNv"
              loading={loading}
              dataSource={hierarchy}
              scroll={{ x: 760 }}
              columns={[
                {
                  title: 'Cấp',
                  dataIndex: 'capBac',
                  align: 'center',
                  width: 80,
                  render: (v) => (
                    <Tag color={Number(v) === 1 ? 'volcano' : Number(v) === 2 ? 'blue' : 'default'} className="m-0!">
                      Cấp {v}
                    </Tag>
                  ),
                },
                {
                  title: 'Cấp bậc tổ chức',
                  render: (_, r) => (
                    <div
                      style={{ paddingLeft: `${(Number(r.capBac) - 1) * 24}px` }}
                      className="flex items-center gap-2 text-[13px]"
                    >
                      {Number(r.capBac) > 1 && <span className="text-[#bbb]">└─</span>}
                      <span className="font-medium text-[#222]">{r.hoTen}</span>
                      <Tag className="m-0! text-[11px]">{CHUC_VU_LABEL[r.chucVu] || r.chucVu}</Tag>
                    </div>
                  ),
                },
                {
                  title: 'Chuỗi báo cáo (SYS_CONNECT_BY_PATH)',
                  dataIndex: 'chuoiQuanLy',
                  render: (v) => <span className="text-[12px] text-[#757575]">{v}</span>,
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 2: KHÁCH HÀNG THÀNH VIÊN */}
      {activeTab === 'customers' && (
        <div className="space-y-3">
          {/* Tier summary cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { key: '', label: 'Tất cả khách hàng', count: customers.length, accent: 'text-[#222]' },
              { key: 'KIM_CUONG', label: 'Hạng Kim Cương', count: tierCounts.KIM_CUONG, accent: 'text-[#1d39c4]' },
              { key: 'VANG', label: 'Hạng Vàng', count: tierCounts.VANG, accent: 'text-[#d48806]' },
              { key: 'BAC', label: 'Hạng Bạc', count: tierCounts.BAC, accent: 'text-[#08979c]' },
            ].map((item) => (
              <button
                key={item.key || 'all'}
                type="button"
                onClick={() => setTierFilter(tierFilter === item.key ? '' : item.key)}
                className={`shp-card cursor-pointer border p-3.5 text-left transition-colors ${
                  tierFilter === item.key ? 'border-shp bg-shp-light/30' : 'border-[#e8e8e8] hover:border-[#d0d0d0]'
                }`}
              >
                <div className="text-[12px] text-[#757575]">{item.label}</div>
                <div className={`mt-1 text-[20px] font-medium ${item.accent}`}>{item.count}</div>
              </button>
            ))}
          </div>

          <div className="shp-card overflow-hidden border border-[#e8e8e8]">
            <SectionBar
              title={`Hồ sơ khách hàng thành viên (${filteredCustomers.length})`}
              subtitle="Thống kê hạng thành viên, điểm tích lũy & tổng chi tiêu từ view V_THONG_KE_KHACH_HANG"
              extra={
                <Space wrap>
                  <Input
                    allowClear
                    prefix={<SearchOutlined className="text-[#999]" />}
                    placeholder="Tìm tên KH, SĐT, email..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-60!"
                  />
                  <Select
                    allowClear
                    placeholder="Lọc hạng thành viên"
                    value={tierFilter || undefined}
                    onChange={(v) => setTierFilter(v || '')}
                    className="w-44"
                    options={Object.entries(MEMBER_TIER_META).map(([k, v]) => ({
                      value: k,
                      label: v.label,
                    }))}
                  />
                  <Button
                    icon={<DownloadOutlined />}
                    disabled={!filteredCustomers.length}
                    onClick={handleExportCustomersCsv}
                  >
                    Xuất CSV
                  </Button>
                </Space>
              }
            />

            <Table
              size="small"
              rowKey="maKh"
              loading={loading}
              dataSource={filteredCustomers}
              pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} khách hàng` }}
              scroll={{ x: 1040 }}
              onRow={(record) => ({
                onClick: () => openCustomer360(record),
                className: 'cursor-pointer',
              })}
              columns={[
                {
                  title: 'Khách hàng',
                  render: (_, r) => (
                    <div>
                      <div className="text-[13px] font-medium text-[#222] hover:text-shp">{r.hoTen}</div>
                      <div className="text-[12px] text-[#757575]">
                        {r.sdt || '—'} {r.email ? `· ${r.email}` : ''}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Tài khoản Web',
                  dataIndex: 'daCoTkWeb',
                  align: 'center',
                  width: 120,
                  render: (v) => (
                    <Tag color={v === 1 ? 'blue' : 'default'} className="m-0!">
                      {v === 1 ? 'Đã liên kết' : 'Khách POS'}
                    </Tag>
                  ),
                },
                {
                  title: 'Hạng thành viên',
                  dataIndex: 'hangThanhVien',
                  align: 'center',
                  width: 130,
                  render: (v) => (
                    <Tag color={MEMBER_TIER_META[v]?.color || 'default'} className="m-0!">
                      {MEMBER_TIER_META[v]?.label || v}
                    </Tag>
                  ),
                },
                {
                  title: 'Điểm tích lũy',
                  dataIndex: 'diemTichLuy',
                  align: 'right',
                  width: 115,
                  render: (v) => <span className="font-medium text-[#222]">{new Intl.NumberFormat('vi-VN').format(v || 0)}</span>,
                },
                {
                  title: 'Số đơn HT',
                  dataIndex: 'soDonHoanThanh',
                  align: 'center',
                  width: 100,
                },
                {
                  title: 'Tổng chi tiêu',
                  dataIndex: 'tongChiTieu',
                  align: 'right',
                  width: 140,
                  render: (v) => <span className="font-medium text-shp">{formatVnd(v)}</span>,
                },
                {
                  title: 'Thao tác',
                  align: 'right',
                  width: 205,
                  render: (_, r) => (
                    <Space size={4} onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="small"
                        icon={<IdcardOutlined />}
                        className="border-shp! bg-shp-light! text-shp! hover:bg-shp! hover:text-white!"
                        onClick={() => openCustomer360(r)}
                      >
                        Hồ sơ 360°
                      </Button>
                      <Tooltip title="Mở khóa tài khoản">
                        <Popconfirm
                          title={`Mở khóa tài khoản cho ${r.hoTen}?`}
                          okText="Mở khóa"
                          cancelText="Hủy"
                          onConfirm={() => handleToggleCustomerStatus(r, 1)}
                        >
                          <Button size="small" icon={<UnlockOutlined />} />
                        </Popconfirm>
                      </Tooltip>
                      <Tooltip title="Khóa tài khoản">
                        <Popconfirm
                          title={`Khóa tài khoản khách hàng ${r.hoTen}?`}
                          okText="Khóa"
                          cancelText="Hủy"
                          onConfirm={() => handleToggleCustomerStatus(r, 0)}
                        >
                          <Button size="small" danger icon={<LockOutlined />} />
                        </Popconfirm>
                      </Tooltip>
                    </Space>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* Create / Edit Staff Modal */}
      <Modal
        title={
          staffModal.editing
            ? `Cập nhật nhân viên: ${staffModal.editing.hoTen}`
            : 'Thêm nhân viên & Tự động cấp tài khoản đăng nhập'
        }
        open={staffModal.open}
        width={620}
        okText={staffModal.editing ? 'Lưu thay đổi' : 'Tạo nhân viên'}
        cancelText="Hủy"
        onCancel={() => setStaffModal({ open: false, editing: null })}
        onOk={() => staffForm.submit()}
      >
        <Form
          form={staffForm}
          layout="vertical"
          className="mt-3!"
          onFinish={async (vals) => {
            try {
              if (staffModal.editing) {
                const nv = staffModal.editing;
                await axiosClient.put(`/admin/staff/${nv.maNv}`, {
                  gioiTinh: nv.gioiTinh,
                  ngaySinh: nv.ngaySinh,
                  cccd: nv.cccd,
                  ngayVaoLam: nv.ngayVaoLam,
                  ...vals,
                });
                message.success('Đã cập nhật thông tin nhân viên');
              } else {
                await axiosClient.post('/admin/staff', vals);
                message.success('Đã tạo nhân viên & tài khoản đăng nhập (mật khẩu mặc định 123456)');
              }
              setStaffModal({ open: false, editing: null });
              load();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Form.Item name="maCodeNv" label="Mã NV" rules={[{ required: true, message: 'Nhập mã NV' }]}>
              <Input placeholder="NV007" />
            </Form.Item>
            <Form.Item name="chucVu" label="Chức vụ" rules={[{ required: true, message: 'Chọn chức vụ' }]}>
              <Select
                options={[
                  { value: 'QUAN_LY', label: 'Quản lý' },
                  { value: 'TRUONG_CA', label: 'Trưởng ca' },
                  { value: 'BAN_HANG', label: 'Nhân viên bán hàng' },
                  { value: 'THU_NGAN', label: 'Thu ngân POS' },
                  { value: 'THU_KHO', label: 'Thủ kho' },
                ]}
              />
            </Form.Item>
            <Form.Item name="hoTen" label="Họ và tên" rules={[{ required: true, message: 'Nhập họ tên' }]} className="sm:col-span-2">
              <Input placeholder="VD: Nguyễn Văn An" />
            </Form.Item>
            <Form.Item name="email" label="Email đăng nhập" rules={[{ required: true, type: 'email', message: 'Email không hợp lệ' }]}>
              <Input placeholder="an.nv@shoestore.vn" />
            </Form.Item>
            <Form.Item name="sdt" label="Số điện thoại" rules={[{ required: true, message: 'Nhập SĐT' }]}>
              <Input placeholder="0901234567" />
            </Form.Item>
            <Form.Item name="luongCoBan" label="Lương cơ bản (₫)" rules={[{ required: true, message: 'Nhập lương cơ bản' }]}>
              <InputNumber
                min={0}
                step={500000}
                formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(v) => v.replace(/,/g, '')}
                className="w-full!"
              />
            </Form.Item>
            <Form.Item name="maQuanLy" label="Quản lý trực tiếp">
              <Select
                allowClear
                placeholder="Chọn quản lý..."
                options={staff
                  .filter((s) => !staffModal.editing || s.staff.maNv !== staffModal.editing.maNv)
                  .map((s) => ({
                    value: s.staff.maNv,
                    label: `${s.staff.hoTen} (${CHUC_VU_LABEL[s.staff.chucVu] || s.staff.chucVu})`,
                  }))}
              />
            </Form.Item>
            {staffModal.editing && (
              <Form.Item name="trangThai" label="Trạng thái làm việc" className="mb-0! sm:col-span-2">
                <Select
                  options={[
                    { value: 'DANG_LAM', label: 'Đang làm việc' },
                    { value: 'DA_NGHI', label: 'Đã nghỉ việc (Khóa tài khoản)' },
                  ]}
                />
              </Form.Item>
            )}
          </div>
        </Form>
      </Modal>

      {/* Customer 360° Profile & Order History Drawer */}
      <Drawer
        title={
          activeCustomer ? (
            <div className="flex items-center gap-3">
              <Avatar
                size={36}
                style={{ background: '#fff1ee', color: '#ee4d2d', border: '1px solid #ffd8cd' }}
              >
                {(activeCustomer.hoTen || 'K')[0]}
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-medium text-[#222]">{activeCustomer.hoTen}</span>
                  <Tag
                    color={MEMBER_TIER_META[activeCustomer.hangThanhVien]?.color || 'default'}
                    className="m-0! text-[11px]"
                  >
                    {MEMBER_TIER_META[activeCustomer.hangThanhVien]?.label || activeCustomer.hangThanhVien}
                  </Tag>
                </div>
                <div className="text-[12px] font-normal text-[#757575]">
                  Hồ sơ khách hàng 360° · Mã KH #{activeCustomer.maKh}
                </div>
              </div>
            </div>
          ) : (
            'Hồ sơ khách hàng 360°'
          )
        }
        width={760}
        open={customerDrawerOpen}
        onClose={() => setCustomerDrawerOpen(false)}
        styles={{ body: { background: '#f6f6f6', padding: 16 } }}
      >
        {activeCustomer && (
          <div className="space-y-4">
            {/* Lifetime Stats Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="shp-card border border-[#e8e8e8] p-3">
                <div className="text-[11px] text-[#757575]">Tổng chi tiêu</div>
                <div className="mt-1 text-[16px] font-medium text-shp">
                  {formatVnd(activeCustomer.tongChiTieu)}
                </div>
              </div>
              <div className="shp-card border border-[#e8e8e8] p-3">
                <div className="text-[11px] text-[#757575]">Đơn hoàn thành / Tổng</div>
                <div className="mt-1 text-[16px] font-medium text-[#222]">
                  {activeCustomer.soDonHoanThanh ?? activeCustomer.soDonHang ?? 0}
                  <span className="text-[12px] font-normal text-[#757575]">
                    {' '}
                    / {customerOrders.length} đơn
                  </span>
                </div>
              </div>
              <div className="shp-card border border-[#e8e8e8] p-3">
                <div className="text-[11px] text-[#757575]">Điểm tích lũy</div>
                <div className="mt-1 text-[16px] font-medium text-shp-green">
                  {new Intl.NumberFormat('vi-VN').format(activeCustomer.diemTichLuy || 0)} điểm
                </div>
              </div>
              <div className="shp-card border border-[#e8e8e8] p-3">
                <div className="text-[11px] text-[#757575]">Đơn hàng gần nhất</div>
                <div className="mt-1 text-[13px] font-medium text-[#222]">
                  {formatDateTime(
                    activeCustomer.lanMuaGanNhat ||
                      activeCustomer.donHangGanNhat ||
                      customerOrders[0]?.ngayDat
                  )}
                </div>
              </div>
            </div>

            {/* Customer Profile Info */}
            <div className="shp-card border border-[#e8e8e8] p-4">
              <div className="mb-3 flex items-center gap-2 text-[14px] font-medium text-[#222]">
                <span className="inline-block h-3.5 w-[3px] rounded-[1px] bg-shp" />
                <span>Thông tin thành viên</span>
              </div>
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item label="Họ và tên">{activeCustomer.hoTen}</Descriptions.Item>
                <Descriptions.Item label="Số điện thoại">{activeCustomer.sdt || '—'}</Descriptions.Item>
                <Descriptions.Item label="Email">{activeCustomer.email || '—'}</Descriptions.Item>
                <Descriptions.Item label="Tài khoản Web">
                  <Tag color={activeCustomer.daCoTkWeb === 1 ? 'blue' : 'default'} className="m-0!">
                    {activeCustomer.daCoTkWeb === 1 ? 'Đã liên kết Web' : 'Khách mua tại quầy (POS)'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Hạng thành viên">
                  <Tag
                    color={MEMBER_TIER_META[activeCustomer.hangThanhVien]?.color || 'default'}
                    className="m-0!"
                  >
                    {MEMBER_TIER_META[activeCustomer.hangThanhVien]?.label || activeCustomer.hangThanhVien}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Điểm tích lũy hiện tại">
                  <strong className="font-medium text-shp">
                    {new Intl.NumberFormat('vi-VN').format(activeCustomer.diemTichLuy || 0)} điểm
                  </strong>
                </Descriptions.Item>
              </Descriptions>
            </div>

            {/* Customer Complete Order History */}
            <div className="shp-card overflow-hidden border border-[#e8e8e8]">
              <SectionBar
                title={`Lịch sử đơn hàng (${customerOrders.length})`}
                subtitle="Toàn bộ đơn hàng online và tại quầy (POS) từ V_DON_HANG_TONG_HOP"
                extra={
                  <Tag color="volcano" className="m-0! text-[11px]">
                    <ShoppingOutlined className="mr-1" />
                    {customerOrders.length} đơn
                  </Tag>
                }
              />
              <Table
                size="small"
                rowKey="maDh"
                loading={customerOrdersLoading}
                dataSource={customerOrders}
                pagination={{ pageSize: 8, size: 'small', hideOnSinglePage: true }}
                scroll={{ x: 640 }}
                locale={{ emptyText: 'Khách hàng chưa phát sinh đơn hàng nào' }}
                columns={[
                  {
                    title: 'Mã đơn',
                    dataIndex: 'maCodeDh',
                    width: 130,
                    render: (v) => <span className="font-medium text-[#222]">{v}</span>,
                  },
                  {
                    title: 'Ngày đặt',
                    dataIndex: 'ngayDat',
                    width: 130,
                    render: (v) => <span className="text-[12px] text-[#757575]">{formatDateTime(v)}</span>,
                  },
                  {
                    title: 'Kênh',
                    dataIndex: 'hinhThucMua',
                    width: 90,
                    render: (v) => (
                      <Tag color={v === 'TAI_QUAY' ? 'purple' : 'cyan'} className="m-0! text-[11px]">
                        {v}
                      </Tag>
                    ),
                  },
                  {
                    title: 'Tổng tiền',
                    dataIndex: 'tongThanhToan',
                    align: 'right',
                    width: 120,
                    render: (v) => <span className="font-medium text-shp">{formatVnd(v)}</span>,
                  },
                  {
                    title: 'Thanh toán',
                    width: 135,
                    render: (_, r) => (
                      <div>
                        <Tag
                          color={PAYMENT_STATUS_META[r.trangThaiTt]?.color || 'default'}
                          className="m-0! text-[11px]"
                        >
                          {PAYMENT_STATUS_META[r.trangThaiTt]?.label || r.trangThaiTt}
                        </Tag>
                        <div className="text-[10px] text-[#757575]">{r.phuongThucTt}</div>
                      </div>
                    ),
                  },
                  {
                    title: 'Trạng thái',
                    dataIndex: 'trangThai',
                    width: 120,
                    render: (v) => (
                      <Tag color={ORDER_STATUS_META[v]?.color || 'default'} className="m-0! text-[11px]">
                        {ORDER_STATUS_META[v]?.label || v}
                      </Tag>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

// ============================================================================
// 3. TRANG QUẢN LÝ & PHẢN HỒI ĐÁNH GIÁ SẢN PHẨM
// ============================================================================
export function ReviewManagePage() {
  const { message } = App.useApp();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyTab, setReplyTab] = useState('ALL');
  const [starFilter, setStarFilter] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [replyModal, setReplyModal] = useState({ open: false, item: null });
  const [form] = Form.useForm();

  const load = () => {
    setLoading(true);
    axiosClient
      .get('/admin/reviews')
      .then((res) => setReviews(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const total = reviews.length;
    const unreplied = reviews.filter((r) => !r.phanHoiShop || !r.phanHoiShop.trim()).length;
    const replied = total - unreplied;
    const hidden = reviews.filter((r) => r.trangThai !== 1).length;
    const avg = total > 0 ? (reviews.reduce((s, r) => s + Number(r.soSao || 0), 0) / total).toFixed(1) : '0.0';
    const byStar = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const s = Number(r.soSao);
      if (byStar[s] !== undefined) byStar[s] += 1;
    });
    return { total, unreplied, replied, hidden, avg, byStar };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const kw = searchText.trim().toLowerCase();
    return reviews.filter((r) => {
      const hasReply = Boolean(r.phanHoiShop && r.phanHoiShop.trim());
      if (replyTab === 'UNREPLIED' && hasReply) return false;
      if (replyTab === 'REPLIED' && !hasReply) return false;
      if (replyTab === 'HIDDEN' && r.trangThai === 1) return false;
      if (starFilter > 0 && Number(r.soSao) !== starFilter) return false;
      if (kw) {
        const mSp = (r.tenSp || '').toLowerCase().includes(kw);
        const mKh = (r.tenKhachHang || '').toLowerCase().includes(kw);
        const mNd = (r.noiDung || '').toLowerCase().includes(kw);
        if (!mSp && !mKh && !mNd) return false;
      }
      return true;
    });
  }, [reviews, replyTab, starFilter, searchText]);

  const pageSize = 8;
  const pagedReviews = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredReviews.slice(start, start + pageSize);
  }, [filteredReviews, page]);

  const handleQuickToggleVisibility = async (r) => {
    const nextStatus = r.trangThai === 1 ? 0 : 1;
    try {
      await axiosClient.put(`/admin/reviews/${r.maDg}`, {
        phanHoiShop: r.phanHoiShop || '',
        trangThai: nextStatus,
      });
      message.success(nextStatus === 1 ? 'Đã hiển thị lại đánh giá' : 'Đã ẩn đánh giá khỏi trang sản phẩm');
      load();
    } catch (err) {
      message.error(err.message);
    }
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Quản lý Đánh giá"
        subtitle="Theo dõi điểm đánh giá sản phẩm, phản hồi khách hàng nhanh chóng & kiểm duyệt hiển thị"
        extra={
          <Space wrap size={8}>
            {stats.unreplied > 0 && (
              <Button
                size="small"
                className="border-[#ffd6cc]! bg-shp-light! font-medium! text-shp! hover:border-shp!"
                onClick={() => {
                  setReplyTab('UNREPLIED');
                  setPage(1);
                }}
              >
                <Badge count={stats.unreplied} size="small" color="#ee4d2d" className="mr-1.5!" />
                Chưa phản hồi
              </Button>
            )}
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
              Làm mới
            </Button>
          </Space>
        }
      >
        <Tabs
          activeKey={replyTab}
          onChange={(k) => {
            setReplyTab(k);
            setPage(1);
          }}
          tabBarStyle={{ marginBottom: 0 }}
          items={[
            { key: 'ALL', label: `Tất cả (${stats.total})` },
            {
              key: 'UNREPLIED',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>Chưa phản hồi</span>
                  <Badge
                    count={stats.unreplied}
                    showZero
                    size="small"
                    color={stats.unreplied > 0 ? '#ee4d2d' : '#bfbfbf'}
                  />
                </span>
              ),
            },
            { key: 'REPLIED', label: `Đã phản hồi (${stats.replied})` },
            { key: 'HIDDEN', label: `Đã ẩn (${stats.hidden})` },
          ]}
        />
      </PageHeader>

      {/* Rating Summary & Star Filter Card */}
      <div className="shp-card border border-[#e8e8e8] p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-[2px] border border-[#ffd8cd] bg-shp-light px-4 py-2 text-center">
              <div className="text-[24px] font-medium leading-none text-shp">
                {stats.avg}
                <span className="text-[13px] font-normal text-[#757575]"> / 5</span>
              </div>
              <div className="mt-1">
                <Rate disabled allowHalf value={Number(stats.avg)} className="text-[12px]!" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setStarFilter(0);
                  setPage(1);
                }}
                className={`shp-option h-8! min-w-0! px-3! text-[12px]! ${starFilter === 0 ? 'is-active' : ''}`}
              >
                Tất cả ({stats.total})
              </button>
              {[5, 4, 3, 2, 1].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStarFilter(starFilter === s ? 0 : s);
                    setPage(1);
                  }}
                  className={`shp-option h-8! min-w-0! px-3! text-[12px]! ${starFilter === s ? 'is-active' : ''}`}
                >
                  <span>{s}</span>
                  <StarFilled className="text-[11px] text-shp-yellow" />
                  <span className="text-[#757575]">({stats.byStar[s]})</span>
                </button>
              ))}
            </div>
          </div>

          <Input
            allowClear
            prefix={<SearchOutlined className="text-[#999]" />}
            placeholder="Tìm sản phẩm, khách hàng, nội dung..."
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            className="w-full! lg:w-72!"
          />
        </div>
      </div>

      {/* Review List Card */}
      <div className="shp-card overflow-hidden border border-[#e8e8e8]">
        <SectionBar
          title={`Danh sách đánh giá (${filteredReviews.length})`}
          subtitle="Ưu tiên phản hồi các đánh giá chưa trả lời để nâng cao uy tín cửa hàng"
        />

        {pagedReviews.length === 0 ? (
          <div className="py-10">
            <Empty description="Không có đánh giá nào khớp bộ lọc" />
          </div>
        ) : (
          <div className="divide-y divide-[#efefef]">
            {pagedReviews.map((r) => {
              const hasReply = Boolean(r.phanHoiShop && r.phanHoiShop.trim());
              return (
                <div key={r.maDg} className="p-4 transition-colors hover:bg-[#fffaf8]">
                  <div className="flex flex-col justify-between gap-3 md:flex-row">
                    {/* Left: Customer + Content */}
                    <div className="flex min-w-0 flex-1 gap-3">
                      <Avatar
                        size={36}
                        style={{ background: '#fff1ee', color: '#ee4d2d', border: '1px solid #ffd8cd' }}
                        className="shrink-0!"
                      >
                        {(r.tenKhachHang || 'K')[0]}
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium text-[#222]">{r.tenKhachHang || 'Khách hàng'}</span>
                          {r.hangThanhVien && (
                            <Tag color={MEMBER_TIER_META[r.hangThanhVien]?.color || 'default'} className="m-0! text-[11px]">
                              {MEMBER_TIER_META[r.hangThanhVien]?.label || r.hangThanhVien}
                            </Tag>
                          )}
                          {r.maCtdh && (
                            <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#b7ebdf] bg-[#e6f7f4] px-1.5 py-0.5 text-[11px] text-shp-green">
                              <CheckCircleOutlined /> Đã mua hàng
                            </span>
                          )}
                          <span className="text-[12px] text-[#999]">· {formatDateTime(r.ngayTao)}</span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Rate disabled value={r.soSao} className="text-[13px]!" />
                          <span className="text-[12px] text-[#757575]">
                            Sản phẩm: <strong className="font-medium text-[#222]">{r.tenSp}</strong>
                          </span>
                        </div>

                        <div className="mt-2 text-[13px] leading-relaxed text-[#222]">
                          {r.noiDung || <span className="italic text-[#999]">Khách hàng không để lại nhận xét văn bản.</span>}
                        </div>

                        {r.hinhAnhUrl && (
                          <div className="mt-2">
                            <Image
                              src={r.hinhAnhUrl}
                              alt="Ảnh đánh giá"
                              width={68}
                              height={68}
                              className="rounded-[2px] border border-[#e8e8e8] object-cover"
                            />
                          </div>
                        )}

                        {hasReply && (
                          <div className="mt-2.5 rounded-[2px] border border-[#efefef] border-l-[3px] border-l-shp bg-[#fafafa] px-3 py-2 text-[13px]">
                            <div className="text-[12px] font-medium text-shp">Phản hồi của Cửa hàng</div>
                            <div className="mt-0.5 text-[#444]">{r.phanHoiShop}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Status & Actions */}
                    <div className="flex shrink-0 flex-row items-center justify-between gap-2 md:flex-col md:items-end md:justify-start">
                      <Space size={4}>
                        {!hasReply && (
                          <Tag color="volcano" className="m-0!">
                            Chưa trả lời
                          </Tag>
                        )}
                        <Tag color={r.trangThai === 1 ? 'success' : 'error'} className="m-0!">
                          {r.trangThai === 1 ? 'Đang hiển thị' : 'Đã ẩn'}
                        </Tag>
                      </Space>
                      <Space size={6}>
                        <Button
                          size="small"
                          type={hasReply ? 'default' : 'primary'}
                          icon={<CommentOutlined />}
                          onClick={() => {
                            form.setFieldsValue({ phanHoiShop: r.phanHoiShop || '', trangThai: r.trangThai });
                            setReplyModal({ open: true, item: r });
                          }}
                        >
                          {hasReply ? 'Sửa phản hồi' : 'Phản hồi'}
                        </Button>
                        <Tooltip title={r.trangThai === 1 ? 'Ẩn đánh giá' : 'Hiển thị lại'}>
                          <Button
                            size="small"
                            icon={r.trangThai === 1 ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                            onClick={() => handleQuickToggleVisibility(r)}
                          />
                        </Tooltip>
                      </Space>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredReviews.length > pageSize && (
          <div className="flex justify-end border-t border-[#efefef] px-4 py-3">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={filteredReviews.length}
              onChange={setPage}
              showSizeChanger={false}
              showTotal={(t) => `Tổng ${t} đánh giá`}
            />
          </div>
        )}
      </div>

      {/* Reply Modal */}
      <Modal
        title="Phản hồi đánh giá khách hàng"
        open={replyModal.open}
        width={560}
        okText="Lưu phản hồi"
        cancelText="Hủy"
        onCancel={() => setReplyModal({ open: false, item: null })}
        onOk={() => form.submit()}
      >
        {replyModal.item && (
          <div className="mt-3 mb-4 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] p-3 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#222]">{replyModal.item.tenKhachHang}</span>
              <Rate disabled value={replyModal.item.soSao} className="text-[12px]!" />
            </div>
            <div className="mt-0.5 text-[12px] text-[#757575]">{replyModal.item.tenSp}</div>
            {replyModal.item.noiDung && (
              <div className="mt-1.5 text-[#333]">“{replyModal.item.noiDung}”</div>
            )}
          </div>
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={async (vals) => {
            try {
              await axiosClient.put(`/admin/reviews/${replyModal.item.maDg}`, vals);
              message.success('Đã lưu phản hồi đánh giá');
              setReplyModal({ open: false, item: null });
              load();
            } catch (err) {
              message.error(err.message);
            }
          }}
        >
          <Form.Item name="phanHoiShop" label="Nội dung phản hồi của cửa hàng">
            <Input.TextArea rows={4} placeholder="Cảm ơn quý khách đã tin tưởng ủng hộ Shoe Store..." />
          </Form.Item>
          <Form.Item name="trangThai" label="Trạng thái hiển thị" className="mb-0!">
            <Select
              options={[
                { value: 1, label: 'Hiển thị công khai' },
                { value: 0, label: 'Ẩn đánh giá' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
