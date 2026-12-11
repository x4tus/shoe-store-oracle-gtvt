import React, { useCallback, useEffect, useState } from 'react';
import { Button, Empty, Skeleton, Table, Tag, Tooltip } from 'antd';
import {
  AlertOutlined,
  ArrowRightOutlined,
  BarChartOutlined,
  CrownOutlined,
  DollarOutlined,
  DownloadOutlined,
  InboxOutlined,
  ReloadOutlined,
  RiseOutlined,
  ShoppingCartOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { FALLBACK_SHOE_IMG, formatVnd } from '../../utils/format';
import { exportToCsv } from '../../utils/exportCsv';
import PageHeader from '../../components/admin/PageHeader';

const formatShortVnd = (value) => {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}tỷ`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}tr`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return `${Math.round(num)}`;
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(() => {
    setLoading(true);
    Promise.all([
      axiosClient.get('/admin/reports/dashboard'),
      axiosClient.get('/admin/alerts-summary').catch(() => ({ data: null })),
    ])
      .then(([dashRes, alertsRes]) => {
        setData(dashRes.data);
        setAlerts(alertsRes?.data || null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Phân tích bán hàng"
          subtitle="Tổng hợp trực tiếp từ Oracle Views (V_DOANH_THU_LOI_NHUAN_THANG) & GROUP BY ROLLUP"
        />
        <div className="shp-card border border-shp-border p-5">
          <Skeleton active paragraph={{ rows: 10 }} />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Phân tích bán hàng"
          subtitle="Tổng hợp trực tiếp từ Oracle Views (V_DOANH_THU_LOI_NHUAN_THANG) & GROUP BY ROLLUP"
        />
        <div className="shp-card border border-shp-border p-8">
          <Empty description="Không thể tải dữ liệu báo cáo" />
        </div>
      </div>
    );
  }

  const monthlyProfits = data.monthlyProfits || [];
  const topProducts = data.topProducts || [];
  const maxMonthlyRev = Math.max(
    1,
    ...monthlyProfits.map((m) =>
      Math.max(Number(m.doanhThuThuan || 0), Number(m.loiNhuanGop || 0))
    )
  );
  const yTicks = [1, 0.75, 0.5, 0.25, 0];

  const orderCounts = alerts?.orderCounts || {};
  const pendingOrdersCount = Number(orderCounts.CHO_XAC_NHAN ?? data.donChoXacNhan ?? 0);
  const packingOrdersCount = Number(orderCounts.DA_XAC_NHAN ?? 0);
  const shippingOrdersCount = Number(orderCounts.DANG_GIAO ?? data.donDangGiao ?? 0);
  const pendingRefundCount = Number(alerts?.pendingRefundCount ?? 0);
  const lowStockCount = Number(
    data.soSkuSapHetHang ??
      (Number(alerts?.lowStockCount || 0) + Number(alerts?.outOfStockCount || 0))
  );
  const unrepliedReviewCount = Number(alerts?.unrepliedReviewCount ?? 0);

  const completedOrders = Number(data.tongDonHoanThanh || 0);
  const aov = completedOrders > 0 ? Number(data.tongDoanhThuThuan || 0) / completedOrders : 0;
  const totalInventoryValue = Number(alerts?.totalInventoryValue || 0);
  const totalStockQty = Number(alerts?.totalStockQty || 0);
  const totalSkuCount = Number(alerts?.totalSkuCount || 0);

  const todoItems = [
    {
      key: 'pending',
      label: 'Chờ xác nhận',
      value: pendingOrdersCount,
      tone: pendingOrdersCount > 0 ? 'shp' : 'blue',
      onClick: () => navigate('/admin/orders', { state: { statusFilter: 'CHO_XAC_NHAN' } }),
    },
    {
      key: 'packing',
      label: 'Chờ đóng gói xuất kho',
      value: packingOrdersCount,
      tone: packingOrdersCount > 0 ? 'shp' : 'blue',
      onClick: () => navigate('/admin/warehouse', { state: { tab: 'packing' } }),
    },
    {
      key: 'shipping',
      label: 'Đang giao hàng',
      value: shippingOrdersCount,
      tone: 'blue',
      onClick: () => navigate('/admin/orders', { state: { statusFilter: 'DANG_GIAO' } }),
    },
    {
      key: 'refund',
      label: 'Chờ hoàn tiền',
      value: pendingRefundCount,
      tone: pendingRefundCount > 0 ? 'danger' : 'blue',
      onClick: () => navigate('/admin/orders', { state: { payFilter: 'CHO_HOAN_TIEN' } }),
    },
    {
      key: 'low-stock',
      label: 'SKU hết / sắp hết',
      value: lowStockCount,
      tone: lowStockCount > 0 ? 'shp' : 'blue',
      onClick: () => navigate('/admin/warehouse', { state: { tab: 'inventory', stockFilter: 'SAP_HET' } }),
    },
    {
      key: 'unreplied-reviews',
      label: 'Đánh giá chưa trả lời',
      value: unrepliedReviewCount,
      tone: unrepliedReviewCount > 0 ? 'shp' : 'blue',
      onClick: () => navigate('/admin/reviews'),
    },
  ];

  const handleExportRollupCsv = () => {
    const rows = data.salesRollup || [];
    if (!rows.length) return;
    exportToCsv(
      'bao_cao_da_chieu_rollup',
      [
        { title: 'Thương hiệu', value: 'thuongHieu' },
        { title: 'Danh mục', value: 'danhMuc' },
        {
          title: 'Cấp tổng hợp',
          value: (r) =>
            Number(r.isGrandTotal) === 1
              ? 'Tổng toàn hệ thống'
              : Number(r.isSubTotal) === 1
              ? 'Tổng theo thương hiệu'
              : 'Chi tiết',
        },
        { title: 'Số đôi đã bán', value: 'tongDoiBan' },
        { title: 'Doanh số hàng (VND)', value: 'doanhSoHang' },
        { title: 'Lợi nhuận gộp (VND)', value: 'loiNhuanGop' },
      ],
      rows
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Phân tích bán hàng"
        subtitle="Tổng hợp trực tiếp từ Oracle Views (V_DOANH_THU_LOI_NHUAN_THANG) & GROUP BY ROLLUP"
        extra={
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={fetchDashboard}
          >
            Làm mới dữ liệu
          </Button>
        }
      />

      {/* Danh sách cần làm (Shopee Seller Centre To-Do List) */}
      <div className="shp-card border border-shp-border p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="m-0 text-[16px] font-medium text-shp-text">Danh sách cần làm</h2>
            <p className="m-0 mt-0.5 text-xs text-shp-muted">
              Những việc bạn cần xử lý ngay để duy trì hiệu suất vận hành cửa hàng
            </p>
          </div>
          <span className="text-xs text-shp-muted">Nhấp vào từng mục để chuyển nhanh</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {todoItems.map((item) => {
            const isDanger = item.tone === 'danger';
            const valueColor = isDanger
              ? 'text-[#ee2c4a]'
              : item.tone === 'shp'
              ? 'text-shp'
              : 'text-[#2673dd]';
            const tileStyle = isDanger
              ? 'border-[#ffccc7] bg-[#fff2f0] hover:border-[#ee2c4a]/60 hover:bg-[#ffe7e4]'
              : 'border-[#efefef] bg-[#fcfcfc] hover:border-shp/40 hover:bg-[#fffaf8]';

            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-sm border px-3 py-3.5 text-center transition-colors ${tileStyle}`}
              >
                <span className={`text-2xl font-medium leading-8 ${valueColor}`}>
                  {item.value}
                </span>
                <span
                  className={`mt-1 text-xs leading-4 ${
                    isDanger
                      ? 'font-medium text-[#cf1322]'
                      : 'text-shp-muted group-hover:text-shp-text'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chỉ số kinh doanh */}
      <div className="shp-card border border-shp-border p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="m-0 text-[16px] font-medium text-shp-text">Chỉ số kinh doanh</h2>
            <p className="m-0 mt-0.5 text-xs text-shp-muted">
              Tổng quan hiệu quả doanh thu, biên lợi nhuận gộp, AOV, vốn tồn kho và tệp khách hàng
            </p>
          </div>
          <Tag color="volcano" className="m-0!">
            Oracle CTE Views
          </Tag>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-shp/40">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Doanh thu thuần</span>
              <DollarOutlined className="text-sm text-shp" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp">
              {formatVnd(data.tongDoanhThuThuan)}
            </div>
            <div className="mt-1 text-xs text-shp-muted">
              Đã trừ giảm giá & hoàn hủy
            </div>
          </div>

          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-shp-green/50">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Lợi nhuận gộp</span>
              <RiseOutlined className="text-sm text-shp-green" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp-green">
              {formatVnd(data.tongLoiNhuanGop)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-shp-muted">
              <span>Biên lợi nhuận TB:</span>
              <span className="rounded-sm bg-[#e8f7f5] px-1.5 py-0.5 font-medium text-shp-green">
                {data.bienLoiNhuanTrungBinhPct}%
              </span>
            </div>
          </div>

          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-[#2673dd]/40">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Giá trị đơn TB (AOV)</span>
              <BarChartOutlined className="text-sm text-[#2673dd]" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp-text">
              {formatVnd(aov)}
            </div>
            <div className="mt-1 text-xs text-shp-muted">
              Trên <strong className="font-medium text-shp-text">{completedOrders}</strong> đơn hoàn thành
            </div>
          </div>

          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-shp/40">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Giá trị vốn tồn kho</span>
              <InboxOutlined className="text-sm text-shp" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp-text">
              {formatVnd(totalInventoryValue)}
            </div>
            <div className="mt-1 text-xs text-shp-muted">
              <strong className="font-medium text-shp-text">
                {new Intl.NumberFormat('vi-VN').format(totalStockQty)}
              </strong>{' '}
              đôi · {totalSkuCount} mã SKU đang quản lý
            </div>
          </div>

          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-[#2673dd]/40">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Đơn hoàn thành</span>
              <ShoppingCartOutlined className="text-sm text-[#2673dd]" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp-text">
              {data.tongDonHoanThanh}
            </div>
            <div className="mt-1 text-xs text-shp-muted">
              Chờ duyệt: <strong className="font-medium text-shp">{pendingOrdersCount}</strong> · Đang giao:{' '}
              <strong className="font-medium text-[#2673dd]">{shippingOrdersCount}</strong>
            </div>
          </div>

          <div className="rounded-sm border border-shp-border bg-white p-4 transition-colors hover:border-shp/40">
            <div className="flex items-center justify-between text-xs text-shp-muted">
              <span>Khách hàng thành viên</span>
              <UserOutlined className="text-sm text-shp" />
            </div>
            <div className="mt-2 text-xl font-medium text-shp-text">
              {data.tongKhachHang}
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-shp-muted">
              <AlertOutlined
                className={lowStockCount > 0 ? 'text-shp' : 'text-shp-green'}
              />
              <span>
                SKU cần nhập:{' '}
                <strong
                  className={`font-medium ${
                    lowStockCount > 0 ? 'text-shp' : 'text-shp-green'
                  }`}
                >
                  {lowStockCount}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Revenue vs Profit Chart */}
      <div className="shp-card border border-shp-border p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="m-0 text-[16px] font-medium text-shp-text">
                Biểu đồ Doanh thu thuần & Lợi nhuận gộp theo tháng
              </h2>
              <p className="m-0 mt-0.5 text-xs text-shp-muted">
                Di chuột lên từng cột tháng để xem số đơn, số đôi bán và biên lợi nhuận chi tiết
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-shp-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-[1px] bg-[#ee4d2d]" />
                Doanh thu thuần
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-[1px] bg-[#26aa99]" />
                Lợi nhuận gộp
              </span>
            </div>
          </div>

          {monthlyProfits.length === 0 ? (
            <div className="py-12">
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có dữ liệu doanh thu theo tháng" />
            </div>
          ) : (
            <div className="shp-scroll-x pt-2">
              <div className="flex min-w-[420px] items-start gap-3">
                {/* Y-axis scale */}
                <div className="flex h-48 w-12 shrink-0 flex-col justify-between text-right text-[11px] text-shp-muted">
                  {yTicks.map((t) => (
                    <span key={t} className="leading-none">
                      {formatShortVnd(maxMonthlyRev * t)}
                    </span>
                  ))}
                </div>

                {/* Plot area */}
                <div className="relative flex-1">
                  {/* Horizontal dashed guide lines */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex h-48 flex-col justify-between">
                    {yTicks.map((t) => (
                      <div
                        key={t}
                        className={`w-full ${
                          t === 0 ? 'border-b border-[#d9d9d9]' : 'border-t border-dashed border-[#efefef]'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Paired vertical bars */}
                  <div className="relative z-10 flex items-end justify-around gap-2 px-2">
                    {monthlyProfits.map((m) => {
                      const revVal = Number(m.doanhThuThuan || 0);
                      const profVal = Number(m.loiNhuanGop || 0);
                      const revPct = revVal > 0 ? Math.max(3, Math.round((revVal / maxMonthlyRev) * 100)) : 0;
                      const profPct =
                        profVal > 0 ? Math.max(3, Math.round((profVal / maxMonthlyRev) * 100)) : 0;

                      return (
                        <Tooltip
                          key={m.thang}
                          placement="top"
                          title={
                            <div className="space-y-1 text-xs">
                              <div className="font-medium text-white">
                                Tháng {m.thang} ({m.soDonHoanThanh} đơn · {m.tongSoDoiBan} đôi)
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-white/80">Doanh thu thuần:</span>
                                <span className="font-medium text-[#ff9f89]">{formatVnd(revVal)}</span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-white/80">Lợi nhuận gộp:</span>
                                <span className="font-medium text-[#6de0d0]">
                                  {formatVnd(profVal)} ({m.bienLoiNhuanPct}%)
                                </span>
                              </div>
                            </div>
                          }
                        >
                          <div className="group flex min-w-[54px] flex-1 cursor-pointer flex-col items-center">
                            <div className="flex h-48 w-full items-end justify-center gap-1 pb-px">
                              <div
                                className="w-4 rounded-t-[2px] bg-[#ee4d2d] transition-opacity group-hover:opacity-85 sm:w-5"
                                style={{ height: `${revPct}%` }}
                              />
                              <div
                                className="w-4 rounded-t-[2px] bg-[#26aa99] transition-opacity group-hover:opacity-85 sm:w-5"
                                style={{ height: `${profPct}%` }}
                              />
                            </div>
                            <div className="mt-1.5 text-[11px] font-medium text-shp-muted group-hover:text-shp-text">
                              {m.thang}
                            </div>
                          </div>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
      </div>

      {/* Top Selling Products + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Top Products Selling Card (V_TOP_SAN_PHAM_BAN_CHAY) */}
        <div className="shp-card border border-shp-border p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CrownOutlined className="text-base text-shp" />
              <h2 className="m-0 text-[16px] font-medium text-shp-text">
                Top sản phẩm bán chạy
              </h2>
              <Tag color="volcano" className="m-0! text-[11px]">
                Top {topProducts.length}
              </Tag>
            </div>
            <Button
              type="link"
              size="small"
              className="px-0! text-xs!"
              onClick={() => navigate('/admin/products')}
            >
              Sản phẩm <ArrowRightOutlined />
            </Button>
          </div>

          {topProducts.length === 0 ? (
            <div className="py-10">
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có dữ liệu sản phẩm bán chạy" />
            </div>
          ) : (
            <div className="divide-y divide-[#efefef]">
              {topProducts.slice(0, 6).map((p, idx) => {
                const rank = Number(p.xepHang ?? idx + 1);
                const rankStyle =
                  rank === 1
                    ? 'bg-shp text-white'
                    : rank === 2
                    ? 'bg-[#fa8c16] text-white'
                    : rank === 3
                    ? 'bg-shp-green text-white'
                    : 'bg-[#f0f0f0] text-shp-muted';

                return (
                  <div
                    key={p.maSp ?? idx}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[11px] font-medium ${rankStyle}`}
                      >
                        {rank}
                      </span>
                      <img
                        src={p.anhDaiDien || FALLBACK_SHOE_IMG}
                        alt={p.tenSp}
                        className="h-10 w-10 shrink-0 rounded-[2px] border border-[#e8e8e8] bg-[#fafafa] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-shp-text" title={p.tenSp}>
                          {p.tenSp}
                        </div>
                        <div className="truncate text-[11px] text-shp-muted">
                          {p.tenTh || '—'}
                          {p.tenDm ? ` · ${p.tenDm}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-[13px] font-medium text-shp">
                        {formatVnd(p.tongDoanhSo)}
                      </div>
                      <div className="text-[11px] text-shp-muted">
                        Đã bán <strong className="font-medium text-shp-text">{p.tongSoLuongBan || 0}</strong> đôi
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Alert Table */}
        <div className="shp-card border border-shp-border p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="m-0 text-[16px] font-medium text-shp-text">
                Cảnh báo SKU sắp hết hàng
              </h2>
              <Tag color={lowStockCount > 0 ? 'error' : 'green'} className="m-0!">
                {lowStockCount}
              </Tag>
            </div>
            <Button
              type="link"
              size="small"
              className="px-0! text-xs!"
              onClick={() =>
                navigate('/admin/warehouse', {
                  state: { tab: 'inventory', stockFilter: 'SAP_HET' },
                })
              }
            >
              Nhập kho <ArrowRightOutlined />
            </Button>
          </div>

          <Table
            size="small"
            rowKey="maBt"
            pagination={{ pageSize: 5, size: 'small', hideOnSinglePage: true }}
            dataSource={data.lowStockAlerts || []}
            locale={{ emptyText: 'Tất cả SKU đều đang đủ tồn kho an toàn' }}
            columns={[
              {
                title: 'SKU',
                dataIndex: 'maSku',
                width: 118,
                render: (v) => (
                  <code className="rounded-sm bg-[#f5f5f5] px-1.5 py-0.5 text-[11px] font-medium text-shp-text">
                    {v}
                  </code>
                ),
              },
              {
                title: 'Sản phẩm',
                dataIndex: 'tenSp',
                ellipsis: true,
                render: (v) => <span className="text-[13px] text-shp-text">{v}</span>,
              },
              {
                title: 'Tồn kho',
                dataIndex: 'soLuongTon',
                width: 108,
                align: 'right',
                render: (v, r) => (
                  <Tag
                    color={r.tinhTrangKho === 'HET_HANG' ? 'error' : 'warning'}
                    className="m-0!"
                  >
                    {v} / min {r.tonToiThieu}
                  </Tag>
                ),
              },
            ]}
          />
        </div>
      </div>

      {/* Oracle GROUP BY ROLLUP Multi-dimensional Report */}
      <div className="shp-card border border-shp-border p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-[16px] font-medium text-shp-text">
              Báo cáo đa chiều Thương hiệu × Danh mục
            </h2>
            <p className="m-0 mt-0.5 text-xs text-shp-muted">
              Tổng hợp theo cấp Thương hiệu, Danh mục và Tổng toàn hệ thống bằng Oracle{' '}
              <code>GROUP BY ROLLUP</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Tag className="m-0! border-shp-border text-xs text-shp-muted">GROUP BY ROLLUP</Tag>
            <Button
              size="small"
              icon={<DownloadOutlined />}
              disabled={!(data.salesRollup || []).length}
              onClick={handleExportRollupCsv}
            >
              Xuất CSV
            </Button>
          </div>
        </div>

        <Table
          size="small"
          pagination={false}
          scroll={{ x: 640 }}
          rowKey={(r, idx) => `${r.thuongHieu}-${r.danhMuc}-${idx}`}
          dataSource={data.salesRollup || []}
          rowClassName={(r) =>
            Number(r.isGrandTotal) === 1
              ? 'bg-shp-light font-medium [&>td]:bg-shp-light!'
              : Number(r.isSubTotal) === 1
              ? 'bg-[#fafafa] font-medium [&>td]:bg-[#fafafa]!'
              : ''
          }
          columns={[
            {
              title: 'Thương hiệu',
              dataIndex: 'thuongHieu',
              render: (v, r) => (
                <span className={Number(r.isGrandTotal) === 1 ? 'text-shp font-medium' : 'text-shp-text'}>
                  {v}
                </span>
              ),
            },
            {
              title: 'Danh mục',
              dataIndex: 'danhMuc',
              render: (v, r) => (
                <span
                  className={
                    Number(r.isGrandTotal) === 1
                      ? 'text-shp font-medium'
                      : Number(r.isSubTotal) === 1
                      ? 'text-shp-muted'
                      : 'text-shp-text'
                  }
                >
                  {v}
                </span>
              ),
            },
            {
              title: 'Số đôi đã bán',
              dataIndex: 'tongDoiBan',
              align: 'right',
            },
            {
              title: 'Doanh số hàng',
              dataIndex: 'doanhSoHang',
              align: 'right',
              render: (v, r) => (
                <span className={Number(r.isGrandTotal) === 1 ? 'text-shp font-medium' : ''}>
                  {formatVnd(v)}
                </span>
              ),
            },
            {
              title: 'Lợi nhuận gộp',
              dataIndex: 'loiNhuanGop',
              align: 'right',
              render: (v) => <span className="font-medium text-shp-green">{formatVnd(v)}</span>,
            },
          ]}
        />
      </div>
    </div>
  );
}
