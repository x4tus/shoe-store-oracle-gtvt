import React, { useCallback, useEffect, useState } from 'react';
import { Avatar, Badge, Button, Dropdown, Empty, Layout, Menu, Popover, Tag } from 'antd';
import {
  AlertOutlined,
  AppstoreOutlined,
  BellOutlined,
  CheckCircleOutlined,
  CommentOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DownOutlined,
  ExclamationCircleFilled,
  GiftOutlined,
  InfoCircleFilled,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ReloadOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  UserOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useVoucherStore } from '../store/useVoucherStore';

const { Header, Sider, Content } = Layout;

const INTERNAL_ROLES = ['ADMIN', 'QUAN_LY', 'BAN_HANG', 'THU_KHO'];

const ROLE_LABEL = {
  ADMIN: 'Quản trị viên',
  QUAN_LY: 'Quản lý',
  BAN_HANG: 'Thu ngân POS',
  THU_KHO: 'Thủ kho',
};

function MenuLabelWithBadge({ text, count, color = '#ee4d2d' }) {
  return (
    <span className="flex items-center justify-between gap-2 w-full pr-1">
      <span className="truncate">{text}</span>
      {Number(count || 0) > 0 && (
        <span
          className="px-1.5 py-[1px] rounded-full text-[10px] font-medium leading-4 text-white shrink-0"
          style={{ backgroundColor: color }}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </span>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [alertsData, setAlertsData] = useState(null);
  const [bellOpen, setBellOpen] = useState(false);

  const loadAlerts = useCallback(() => {
    if (!user || !INTERNAL_ROLES.includes(user.role)) return;
    axiosClient
      .get('/admin/alerts-summary')
      .then((res) => setAlertsData(res.data || null))
      .catch(() => {});
  }, [user?.maTk, user?.role]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts, location.pathname]);

  // Bảo vệ auth + phân quyền không gây vòng lặp
  if (!user) {
    return <Navigate to="/dang-nhap" replace />;
  }
  if (!INTERNAL_ROLES.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  const role = user.role;
  const isManager = ['ADMIN', 'QUAN_LY'].includes(role);
  const canSales = ['ADMIN', 'QUAN_LY', 'BAN_HANG'].includes(role);
  const canWarehouse = ['ADMIN', 'QUAN_LY', 'THU_KHO'].includes(role);

  const defaultHome = isManager
    ? '/admin/dashboard'
    : role === 'THU_KHO'
    ? '/admin/warehouse'
    : '/admin/pos';

  const p = location.pathname;
  if (
    ((p.startsWith('/admin/dashboard') ||
      p.startsWith('/admin/products') ||
      p.startsWith('/admin/vouchers') ||
      p.startsWith('/admin/staff-customers')) &&
      !isManager) ||
    ((p.startsWith('/admin/pos') || p.startsWith('/admin/orders') || p.startsWith('/admin/reviews')) && !canSales) ||
    (p.startsWith('/admin/warehouse') && !canWarehouse)
  ) {
    return <Navigate to={defaultHome} replace />;
  }

  const pendingOrdersCount = Number(alertsData?.orderCounts?.CHO_XAC_NHAN || 0);
  const packingOrdersCount = Number(alertsData?.orderCounts?.DA_XAC_NHAN || 0);
  const warehouseAttentionCount =
    Number(alertsData?.outOfStockCount || 0) +
    Number(alertsData?.lowStockCount || 0) +
    (role === 'THU_KHO' ? packingOrdersCount : 0);
  const unrepliedReviewsCount = Number(alertsData?.unrepliedReviewCount || 0);
  const alertsList = alertsData?.alerts || [];

  const groups = [
    {
      label: 'Tổng quan',
      children: [
        isManager && {
          key: '/admin/dashboard',
          icon: <DashboardOutlined />,
          label: 'Phân tích bán hàng',
        },
      ],
    },
    {
      label: 'Bán hàng',
      children: [
        canSales && { key: '/admin/pos', icon: <ShopOutlined />, label: 'Quầy Thu Ngân POS' },
        canSales && {
          key: '/admin/orders',
          icon: <ShoppingCartOutlined />,
          label: collapsed ? (
            'Quản lý Đơn hàng'
          ) : (
            <MenuLabelWithBadge text="Quản lý Đơn hàng" count={pendingOrdersCount} />
          ),
        },
      ],
    },
    {
      label: 'Sản phẩm',
      children: [
        isManager && { key: '/admin/products', icon: <AppstoreOutlined />, label: 'Sản phẩm, SKU & Ảnh' },
        canSales && {
          key: '/admin/reviews',
          icon: <CommentOutlined />,
          label: collapsed ? (
            'Quản lý Đánh giá'
          ) : (
            <MenuLabelWithBadge text="Quản lý Đánh giá" count={unrepliedReviewsCount} color="#faad14" />
          ),
        },
      ],
    },
    {
      label: 'Kho hàng (WMS)',
      children: [
        canWarehouse && {
          key: '/admin/warehouse',
          icon: <DatabaseOutlined />,
          label: collapsed ? (
            'Kho, Nhập & Xuất'
          ) : (
            <MenuLabelWithBadge text="Kho, Nhập & Xuất" count={warehouseAttentionCount} color="#ee2c4a" />
          ),
        },
      ],
    },
    {
      label: 'Kênh Marketing',
      children: [
        isManager && { key: '/admin/vouchers', icon: <GiftOutlined />, label: 'Mã khuyến mãi' },
      ],
    },
    {
      label: 'Tài khoản & Khách',
      children: [
        isManager && { key: '/admin/staff-customers', icon: <TeamOutlined />, label: 'Nhân sự & Khách hàng' },
      ],
    },
  ];

  const items = groups
    .map((g) => ({ ...g, children: g.children.filter(Boolean) }))
    .filter((g) => g.children.length > 0)
    .map((g) => ({
      type: 'group',
      key: g.label,
      label: collapsed ? null : g.label,
      children: g.children,
    }));

  const handleAlertClick = (alert) => {
    setBellOpen(false);
    if (alert.targetPath === '/admin/warehouse') {
      if (alert.statusFilter === 'PACKING') {
        navigate('/admin/warehouse', { state: { tab: 'packing' } });
      } else {
        navigate('/admin/warehouse', { state: { tab: 'inventory', stockFilter: alert.statusFilter } });
      }
      return;
    }
    if (alert.targetPath === '/admin/orders') {
      if (alert.key === 'pending-refund') {
        navigate('/admin/orders', { state: { payFilter: 'CHO_HOAN_TIEN' } });
      } else {
        navigate('/admin/orders', { state: { statusFilter: alert.statusFilter } });
      }
      return;
    }
    navigate(alert.targetPath || defaultHome);
  };

  const bellContent = (
    <div className="w-[360px] max-w-[90vw]">
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#efefef]">
        <span className="text-[13px] font-medium text-[#222] flex items-center gap-1.5">
          <AlertOutlined className="text-shp" />
          Cảnh báo vận hành ({alertsList.length})
        </span>
        <Button size="small" type="text" icon={<ReloadOutlined />} onClick={loadAlerts}>
          Làm mới
        </Button>
      </div>
      {alertsList.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <span className="text-xs text-shp-green flex items-center justify-center gap-1">
              <CheckCircleOutlined /> Mọi chỉ số đều ổn định, không có cảnh báo nóng
            </span>
          }
          className="my-4!"
        />
      ) : (
        <div className="divide-y divide-[#f2f2f2] max-h-80 overflow-y-auto">
          {alertsList.map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => handleAlertClick(a)}
              className="w-full text-left py-2.5 px-2 hover:bg-[#fff8f6] flex items-start gap-2.5 bg-transparent border-0 cursor-pointer transition-colors rounded-[2px]"
            >
              {a.severity === 'error' ? (
                <ExclamationCircleFilled className="text-[#ee2c4a] text-base mt-0.5 shrink-0" />
              ) : a.severity === 'warning' ? (
                <WarningFilled className="text-[#faad14] text-base mt-0.5 shrink-0" />
              ) : (
                <InfoCircleFilled className="text-[#1677ff] text-base mt-0.5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-[#222] leading-snug">{a.title}</div>
                <div className="text-[11px] text-[#757575] mt-0.5 leading-snug">{a.description}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const userMenu = {
    items: [
      {
        key: 'info',
        disabled: true,
        label: (
          <div className="py-1">
            <div className="text-[13px] font-medium text-[#222]">{user.hoTen}</div>
            <div className="text-[12px] text-[#999]">{user.email}</div>
          </div>
        ),
      },
      { type: 'divider' },
      { key: 'store', icon: <ShopOutlined />, label: 'Xem trang bán hàng' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true },
    ],
    onClick: ({ key }) => {
      if (key === 'logout') {
        logout();
        useCartStore.getState().resetLocalCart?.();
        useVoucherStore.getState().syncForUser(null);
        navigate('/dang-nhap', { replace: true, state: null });
      } else if (key === 'store') {
        navigate('/');
      }
    },
  };

  return (
    <Layout className="min-h-screen!" style={{ background: '#f6f6f6' }}>
      <Header
        className="no-print"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          height: 56,
          lineHeight: '56px',
          padding: '0 20px 0 16px',
          background: '#fff',
          borderBottom: '1px solid #e8e8e8',
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-[16px] text-[#555] hover:bg-[#f5f5f5]"
            aria-label="Thu gọn menu"
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>
          <Link to={defaultHome} className="flex items-center gap-2 no-underline">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[#ee4d2d] text-[17px] font-bold leading-none text-white">
              S
            </span>
            <span className="text-[18px] font-medium text-[#ee4d2d]">ShoeStore</span>
          </Link>
          <span className="mx-1 h-5 w-px bg-[#d9d9d9]" />
          <span className="text-[15px] text-[#222] font-normal">
            {role === 'THU_KHO' ? 'Kênh Quản Lý Kho (WMS)' : 'Kênh Quản Trị'}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="hidden items-center gap-1.5 text-[13px] text-[#555]! no-underline hover:text-[#ee4d2d]! sm:flex"
          >
            <ShopOutlined /> Xem cửa hàng
          </Link>
          <span className="hidden h-4 w-px bg-[#e8e8e8] sm:block" />

          {/* Chuông cảnh báo vận hành thật */}
          <Popover
            content={bellContent}
            trigger="click"
            placement="bottomRight"
            open={bellOpen}
            onOpenChange={(open) => {
              setBellOpen(open);
              if (open) loadAlerts();
            }}
          >
            <button
              type="button"
              className="flex items-center justify-center bg-transparent border-0 cursor-pointer p-1"
              aria-label="Cảnh báo vận hành"
            >
              <Badge count={alertsList.length} size="small" color="#ee4d2d" offset={[-1, 2]}>
                <BellOutlined className="text-[18px] text-[#555] hover:text-[#ee4d2d]" />
              </Badge>
            </button>
          </Popover>

          <Dropdown menu={userMenu} placement="bottomRight" trigger={['click']}>
            <div className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 leading-none hover:bg-[#f5f5f5]">
              <Avatar size={28} style={{ background: '#ee4d2d' }} icon={<UserOutlined />}>
                {user.hoTen?.[0]}
              </Avatar>
              <span className="hidden max-w-[140px] truncate text-[13px] text-[#222] md:inline">
                {user.hoTen}
              </span>
              <Tag color="volcano" className="m-0! hidden md:inline-block">
                {ROLE_LABEL[role] || role}
              </Tag>
              <DownOutlined className="text-[10px] text-[#999]" />
            </div>
          </Dropdown>
        </div>
      </Header>

      <Layout style={{ marginTop: 56, background: '#f6f6f6' }}>
        <Sider
          className="no-print"
          width={230}
          collapsedWidth={64}
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          breakpoint="lg"
          trigger={null}
          theme="light"
          style={{
            position: 'fixed',
            top: 56,
            bottom: 0,
            left: 0,
            overflowY: 'auto',
            background: '#fff',
            borderRight: '1px solid #e8e8e8',
            zIndex: 90,
          }}
        >
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={items}
            onClick={({ key }) => navigate(key)}
            style={{ borderInlineEnd: 'none', fontSize: 13.5, paddingTop: 8, paddingBottom: 20 }}
          />
          {!collapsed && (
            <div className="px-5 pb-4 text-[11px] text-[#bbb]">© ShoeStore · Oracle 23ai</div>
          )}
        </Sider>

        <Content
          style={{
            marginLeft: collapsed ? 64 : 230,
            transition: 'margin-left 0.2s',
            padding: '16px 24px 28px',
            minHeight: 'calc(100vh - 56px)',
            background: '#f6f6f6',
          }}
        >
          <Outlet context={{ refreshAlerts: loadAlerts, alertsData }} />
        </Content>
      </Layout>
    </Layout>
  );
}
