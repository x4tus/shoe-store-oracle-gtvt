import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { App, Button, Form, Input, Modal, Select } from 'antd';
import {
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  ShoppingOutlined,
  TruckOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';

const DEMO_ACCOUNTS = [
  { label: 'Khách VIP', email: 'an.nguyen@gmail.com' },
  { label: 'Admin', email: 'admin@shoestore.vn' },
  { label: 'Quản lý', email: 'minh.tq@shoestore.vn' },
  { label: 'Thu ngân POS', email: 'mai.nt@shoestore.vn' },
  { label: 'Thủ kho', email: 'tuan.dm@shoestore.vn' },
];

export default function AuthPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const { mergeAfterLogin } = useCartStore();

  const [mode, setMode] = useState(location.pathname === '/dang-ky' ? 'register' : 'login');
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetInfo, setResetInfo] = useState(null);
  const [loginForm] = Form.useForm();
  const [forgotForm] = Form.useForm();
  const [resetForm] = Form.useForm();

  useEffect(() => {
    setMode(location.pathname === '/dang-ky' ? 'register' : 'login');
  }, [location.pathname]);

  const canRoleAccessPath = (path, role) => {
    if (!path || path === '/dang-nhap' || path === '/dang-ky') return false;
    if (path.startsWith('/admin')) {
      const isManager = ['ADMIN', 'QUAN_LY'].includes(role);
      const canSales = ['ADMIN', 'QUAN_LY', 'BAN_HANG'].includes(role);
      const canWarehouse = ['ADMIN', 'QUAN_LY', 'THU_KHO'].includes(role);
      if (path.startsWith('/admin/pos') || path.startsWith('/admin/orders') || path.startsWith('/admin/reviews')) {
        return canSales;
      }
      if (path.startsWith('/admin/warehouse')) {
        return canWarehouse;
      }
      return isManager;
    }
    return true;
  };

  const redirectAfterAuth = (user) => {
    const from = location.state?.from;
    if (from && canRoleAccessPath(from, user.role)) {
      navigate(from, { replace: true });
      return;
    }
    if (['ADMIN', 'QUAN_LY'].includes(user.role)) navigate('/admin/dashboard', { replace: true });
    else if (user.role === 'BAN_HANG') navigate('/admin/pos', { replace: true });
    else if (user.role === 'THU_KHO') navigate('/admin/warehouse', { replace: true });
    else navigate('/', { replace: true });
  };

  const onLogin = async (values) => {
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/auth/login', values);
      setAuth(res.data.accessToken, res.data.user);
      await mergeAfterLogin();
      message.success(`Xin chào ${res.data.user.hoTen}!`);
      redirectAfterAuth(res.data.user);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const onRegister = async (values) => {
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/auth/register', values);
      setAuth(res.data.accessToken, res.data.user);
      await mergeAfterLogin();
      message.success('Đăng ký thành công! Nếu SĐT từng mua tại quầy, điểm tích lũy đã được giữ nguyên.');
      navigate('/');
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (email) => {
    setMode('login');
    loginForm.setFieldsValue({ identifier: email, password: '123456' });
  };

  return (
    <div className="bg-shp min-h-[560px] flex items-center py-10">
      <div className="shp-container grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
        {/* Cột trái thương hiệu kiểu Shopee Auth */}
        <div className="hidden lg:flex lg:col-span-7 flex-col items-center text-center text-white space-y-6 px-6">
          <div className="w-24 h-24 rounded-2xl bg-white text-shp flex items-center justify-center text-5xl shadow-lg">
            <ShoppingOutlined />
          </div>
          <div className="space-y-2">
            <div className="text-4xl font-bold tracking-tight">ShoeStore GTVT</div>
            <p className="text-lg text-white/90 max-w-md m-0">
              Nền tảng mua sắm giày thể thao chính hãng & quản trị bán lẻ đồng bộ trên Oracle Database
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-2 max-w-lg w-full text-xs">
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <SafetyCertificateOutlined className="text-2xl" />
              <span>100% Chính hãng</span>
            </div>
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <TruckOutlined className="text-2xl" />
              <span>Freeship từ 2TR</span>
            </div>
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <UserOutlined className="text-2xl" />
              <span>Tích điểm VIP</span>
            </div>
          </div>
        </div>

        {/* Cột phải form trắng gọn gàng */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="bg-white rounded-[4px] shadow-[0_3px_10px_rgba(0,0,0,0.14)] w-full max-w-[410px] p-7">
            <div className="flex items-center justify-between mb-5">
              <h1 className="text-xl font-normal text-shp-text m-0">
                {mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </h1>
              <span className="text-xs px-2 py-1 bg-shp-light border border-shp/30 text-shp rounded-[2px]">
                ShoeStore ID
              </span>
            </div>

            {mode === 'login' ? (
              <div>
                <Form form={loginForm} layout="vertical" onFinish={onLogin} requiredMark={false}>
                  <Form.Item
                    name="identifier"
                    rules={[{ required: true, message: 'Vui lòng nhập Email hoặc Số điện thoại' }]}
                  >
                    <Input
                      prefix={<UserOutlined className="text-black/35" />}
                      placeholder="Email / Số điện thoại"
                      size="large"
                    />
                  </Form.Item>
                  <Form.Item
                    name="password"
                    rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
                  >
                    <Input.Password
                      prefix={<LockOutlined className="text-black/35" />}
                      placeholder="Mật khẩu"
                      size="large"
                    />
                  </Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={submitting}
                    size="large"
                    block
                    className="h-10! uppercase text-sm tracking-wide"
                  >
                    Đăng nhập
                  </Button>
                </Form>

                <div className="flex items-center justify-between text-xs mt-3">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-[#05a] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Quên mật khẩu
                  </button>
                  <Link to="/tra-cuu-don" className="text-[#05a]! hover:underline">
                    Tra cứu đơn khách vãng lai
                  </Link>
                </div>

                {/* Tài khoản demo nhanh */}
                <div className="mt-5 pt-4 border-t border-black/[0.08]">
                  <div className="text-[11px] text-shp-muted mb-2">
                    Điền nhanh tài khoản Demo (mật khẩu: <strong className="text-shp">123456</strong>):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_ACCOUNTS.map((d) => (
                      <button
                        key={d.email}
                        type="button"
                        onClick={() => quickFill(d.email)}
                        className="px-2.5 py-1 text-xs bg-[#fafafa] hover:bg-shp-light hover:text-shp hover:border-shp border border-black/15 rounded-[2px] text-shp-text cursor-pointer transition-colors"
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-center text-sm text-black/45 mt-6">
                  Bạn mới biết đến ShoeStore?{' '}
                  <Link
                    to="/dang-ky"
                    onClick={() => setMode('register')}
                    className="text-shp! font-medium hover:underline"
                  >
                    Đăng ký
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <Form layout="vertical" onFinish={onRegister} requiredMark={false}>
                  <Form.Item name="hoTen" rules={[{ required: true, message: 'Nhập họ và tên' }]}>
                    <Input prefix={<UserOutlined className="text-black/35" />} placeholder="Họ và tên" size="large" />
                  </Form.Item>
                  <Form.Item
                    name="email"
                    rules={[
                      { required: true, message: 'Nhập Email' },
                      { type: 'email', message: 'Email không hợp lệ' },
                    ]}
                  >
                    <Input prefix={<MailOutlined className="text-black/35" />} placeholder="Email" size="large" />
                  </Form.Item>
                  <Form.Item
                    name="sdt"
                    rules={[
                      { required: true, message: 'Nhập số điện thoại' },
                      { pattern: /^0[0-9]{9,10}$/, message: 'SĐT gồm 10-11 số bắt đầu bằng 0' },
                    ]}
                  >
                    <Input prefix={<PhoneOutlined className="text-black/35" />} placeholder="Số điện thoại (VD: 0901234567)" size="large" />
                  </Form.Item>
                  <Form.Item name="gioiTinh" initialValue="NAM">
                    <Select
                      size="large"
                      options={[
                        { value: 'NAM', label: 'Giới tính: Nam' },
                        { value: 'NU', label: 'Giới tính: Nữ' },
                        { value: 'KHAC', label: 'Giới tính: Khác' },
                      ]}
                    />
                  </Form.Item>
                  <Form.Item
                    name="password"
                    rules={[{ required: true, min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' }]}
                  >
                    <Input.Password
                      prefix={<LockOutlined className="text-black/35" />}
                      placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                      size="large"
                    />
                  </Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={submitting}
                    size="large"
                    block
                    className="h-10! uppercase text-sm tracking-wide"
                  >
                    Đăng ký
                  </Button>
                </Form>

                <div className="text-center text-sm text-black/45 mt-6">
                  Bạn đã có tài khoản?{' '}
                  <Link
                    to="/dang-nhap"
                    onClick={() => setMode('login')}
                    className="text-shp! font-medium hover:underline"
                  >
                    Đăng nhập
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Quên mật khẩu */}
      <Modal
        title="Đặt lại mật khẩu"
        open={forgotOpen}
        onCancel={() => {
          setForgotOpen(false);
          setResetInfo(null);
        }}
        footer={null}
      >
        {!resetInfo ? (
          <Form
            form={forgotForm}
            layout="vertical"
            onFinish={async (vals) => {
              try {
                const res = await axiosClient.post('/auth/forgot-password', vals);
                setResetInfo(res.data);
                resetForm.setFieldsValue({ resetToken: res.data.resetToken });
                message.success('Đã tạo mã khôi phục!');
              } catch (err) {
                message.error(err.message);
              }
            }}
          >
            <Form.Item name="email" label="Nhập Email đã đăng ký" rules={[{ required: true, type: 'email' }]}>
              <Input placeholder="an.nguyen@gmail.com" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block>
              Lấy mã xác thực khôi phục
            </Button>
          </Form>
        ) : (
          <Form
            form={resetForm}
            layout="vertical"
            onFinish={async (vals) => {
              try {
                await axiosClient.post('/auth/reset-password', vals);
                message.success('Đặt lại mật khẩu thành công! Hãy đăng nhập lại.');
                setForgotOpen(false);
                setResetInfo(null);
              } catch (err) {
                message.error(err.message);
              }
            }}
          >
            <div className="p-3 bg-shp-light border border-shp/30 rounded-[2px] text-xs text-shp-text mb-3">
              Mã khôi phục Demo từ bảng <code>TAI_KHOAN.RESET_TOKEN</code>:{' '}
              <strong className="text-sm text-shp">{resetInfo.resetToken}</strong>
            </div>
            <Form.Item name="resetToken" label="Mã xác thực" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ required: true, min: 6 }]}>
              <Input.Password />
            </Form.Item>
            <Button type="primary" htmlType="submit" block>
              Xác nhận đổi mật khẩu mới
            </Button>
          </Form>
        )}
      </Modal>
    </div>
  );
}
