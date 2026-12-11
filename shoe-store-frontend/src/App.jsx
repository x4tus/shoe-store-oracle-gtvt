import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { App as AntdApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';

import StorefrontLayout from './layouts/StorefrontLayout';
import AdminLayout from './layouts/AdminLayout';

import HomePage from './pages/storefront/HomePage';
import ProductListPage from './pages/storefront/ProductListPage';
import ProductDetailPage from './pages/storefront/ProductDetailPage';
import CartPage from './pages/storefront/CartPage';
import CheckoutPage from './pages/storefront/CheckoutPage';
import OrderLookupPage from './pages/storefront/OrderLookupPage';
import VnpayReturnPage from './pages/storefront/VnpayReturnPage';
import AuthPage from './pages/storefront/AuthPage';
import AccountPage from './pages/storefront/AccountPage';

import DashboardPage from './pages/admin/DashboardPage';
import PosCounterPage from './pages/admin/PosCounterPage';
import OrderManagePage from './pages/admin/OrderManagePage';
import ProductManagePage from './pages/admin/ProductManagePage';
import WarehousePage from './pages/admin/WarehousePage';
import {
  ReviewManagePage,
  StaffCustomerPage,
  VoucherManagePage,
} from './pages/admin/AdminManagementPages';

export default function App() {
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: '#ee4d2d',
          colorLink: '#ee4d2d',
          colorSuccess: '#26aa99',
          colorWarning: '#ffb100',
          colorError: '#ee2c4a',
          colorText: 'rgba(0,0,0,0.87)',
          colorTextSecondary: '#757575',
          colorBgLayout: '#f5f5f5',
          colorBorder: '#e0e0e0',
          colorBorderSecondary: '#efefef',
          borderRadius: 2,
          borderRadiusLG: 4,
          borderRadiusSM: 2,
          controlHeight: 36,
          fontSize: 14,
          fontFamily: "'Roboto', 'Helvetica Neue', Helvetica, Arial, sans-serif",
          boxShadowTertiary: '0 1px 2px 0 rgba(0,0,0,.05)',
        },
        components: {
          Button: { primaryShadow: 'none', defaultShadow: 'none', fontWeight: 400 },
          Layout: { bodyBg: '#f5f5f5', headerBg: '#ffffff', siderBg: '#ffffff' },
          Menu: {
            itemSelectedBg: '#fff1ee',
            itemSelectedColor: '#ee4d2d',
            itemHoverColor: '#ee4d2d',
            itemBorderRadius: 2,
          },
          Card: { headerFontSize: 16, borderRadiusLG: 4 },
          Table: { headerBg: '#fafafa', headerColor: 'rgba(0,0,0,0.65)', rowHoverBg: '#fff8f6' },
          Tabs: { inkBarColor: '#ee4d2d', itemSelectedColor: '#ee4d2d', itemHoverColor: '#ee4d2d' },
          Tag: { defaultBg: '#fafafa' },
          Input: { activeShadow: 'none' },
          Select: { optionSelectedBg: '#fff1ee' },
        },
      }}
    >
      <AntdApp>
        <BrowserRouter>
          <Routes>
            {/* Storefront Public & Customer Routes */}
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/san-pham" element={<ProductListPage />} />
              <Route path="/san-pham/:slug" element={<ProductDetailPage />} />
              <Route path="/gio-hang" element={<CartPage />} />
              <Route path="/thanh-toan" element={<CheckoutPage />} />
              <Route path="/thanh-toan/vnpay-return" element={<VnpayReturnPage />} />
              <Route path="/tra-cuu-don" element={<OrderLookupPage />} />
              <Route path="/dang-nhap" element={<AuthPage />} />
              <Route path="/dang-ky" element={<AuthPage />} />
              <Route path="/tai-khoan" element={<AccountPage />} />
            </Route>

            {/* Admin / POS / Warehouse Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="pos" element={<PosCounterPage />} />
              <Route path="orders" element={<OrderManagePage />} />
              <Route path="products" element={<ProductManagePage />} />
              <Route path="warehouse" element={<WarehousePage />} />
              <Route path="vouchers" element={<VoucherManagePage />} />
              <Route path="staff-customers" element={<StaffCustomerPage />} />
              <Route path="reviews" element={<ReviewManagePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
  );
}
