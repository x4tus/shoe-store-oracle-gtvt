import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, App, Button, Form, Input, Modal, Select, Steps } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  LockOutlined,
  MailOutlined,
  MessageOutlined,
  PhoneOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  ShoppingOutlined,
  TruckOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useVoucherStore } from '../../store/useVoucherStore';
import { VN_MOBILE_REGEX } from '../../utils/format';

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
  const { user, setAuth } = useAuthStore();
  const { fetchCart } = useCartStore();
  const { syncForUser, fetchAvailableVouchers } = useVoucherStore();

  const [mode, setMode] = useState(location.pathname === '/dang-ky' ? 'register' : 'login');
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetInfo, setResetInfo] = useState(null);

  // Luồng đăng ký 2 bước: Step 0 (thông tin + SĐT thật VN) -> Step 1 (xác nhận OTP 6 số)
  const [regStep, setRegStep] = useState(0);
  const [regDraft, setRegDraft] = useState(null);
  const [otpMeta, setOtpMeta] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpExpiryLeft, setOtpExpiryLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendingOtp, setResendingOtp] = useState(false);

  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const [forgotForm] = Form.useForm();
  const [resetForm] = Form.useForm();

  useEffect(() => {
    const nextMode = location.pathname === '/dang-ky' ? 'register' : 'login';
    setMode(nextMode);
    if (nextMode === 'login') {
      setRegStep(0);
      setOtpCode('');
    }
  }, [location.pathname]);

  // Đồng hồ đếm ngược hiệu lực OTP & thời gian chờ gửi lại OTP
  useEffect(() => {
    if (regStep !== 1) return undefined;
    const id = setInterval(() => {
      setOtpExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [regStep]);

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

  const getDefaultPathForRole = (role) => {
    if (['ADMIN', 'QUAN_LY'].includes(role)) return '/admin/dashboard';
    if (role === 'BAN_HANG') return '/admin/pos';
    if (role === 'THU_KHO') return '/admin/warehouse';
    return '/';
  };

  // Chặn Back / truy cập lại /dang-nhap hoặc /dang-ky khi user đã đăng nhập sẵn
  if (user) {
    const from = location.state?.from;
    const target = from && canRoleAccessPath(from, user.role) ? from : getDefaultPathForRole(user.role);
    return <Navigate to={target} replace />;
  }

  const redirectAfterAuth = (loggedInUser) => {
    const from = location.state?.from;
    if (from && canRoleAccessPath(from, loggedInUser.role)) {
      navigate(from, { replace: true });
      return;
    }
    navigate(getDefaultPathForRole(loggedInUser.role), { replace: true });
  };

  const formatMmSs = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const onLogin = async (values) => {
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/auth/login', values);
      setAuth(res.data.accessToken, res.data.user);
      syncForUser(res.data.user.maTk);
      await Promise.allSettled([
        res.data.user?.maKh ? fetchCart() : Promise.resolve(),
        fetchAvailableVouchers(),
      ]);
      message.success(`Xin chào ${res.data.user.hoTen}!`);
      redirectAfterAuth(res.data.user);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Bước 1 Đăng ký: kiểm tra SĐT thật VN & gửi OTP xác thực
  const onSendRegisterOtp = async (values) => {
    setSubmitting(true);
    try {
      const cleanSdt = String(values.sdt || '').replace(/\s+/g, '');
      const cleanEmail = String(values.email || '').trim().toLowerCase();
      const res = await axiosClient.post('/auth/register/send-otp', {
        sdt: cleanSdt,
        email: cleanEmail,
      });
      setRegDraft({
        hoTen: values.hoTen.trim(),
        email: cleanEmail,
        sdt: cleanSdt,
        gioiTinh: values.gioiTinh || 'NAM',
        password: values.password,
      });
      setOtpMeta(res.data);
      setOtpCode('');
      setOtpExpiryLeft(Number(res.data?.expiresInSeconds || 180));
      setResendCooldown(Number(res.data?.resendCooldownSeconds || 60));
      setRegStep(1);
      message.success(`Đã gửi mã OTP 6 số tới SĐT ${res.data?.maskedSdt || cleanSdt}!`);
    } catch (err) {
      message.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Gửi lại OTP ở Bước 2
  const onResendOtp = async () => {
    if (!regDraft || resendCooldown > 0) return;
    setResendingOtp(true);
    try {
      const res = await axiosClient.post('/auth/register/send-otp', {
        sdt: regDraft.sdt,
        email: regDraft.email,
      });
      setOtpMeta(res.data);
      setOtpCode('');
      setOtpExpiryLeft(Number(res.data?.expiresInSeconds || 180));
      setResendCooldown(Number(res.data?.resendCooldownSeconds || 60));
      message.success('Đã gửi lại mã OTP mới!');
    } catch (err) {
      message.error(err.message);
    } finally {
      setResendingOtp(false);
    }
  };

  // Bước 2 Đăng ký: xác thực OTP & tạo tài khoản
  const onVerifyAndRegister = async () => {
    if (!regDraft) {
      setRegStep(0);
      return;
    }
    const cleanOtp = otpCode.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      message.warning('Vui lòng nhập đủ 6 chữ số mã OTP');
      return;
    }
    if (otpExpiryLeft <= 0) {
      message.error('Mã OTP đã hết hạn. Vui lòng bấm Gửi lại mã OTP.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/auth/register', {
        ...regDraft,
        otpCode: cleanOtp,
      });
      setAuth(res.data.accessToken, res.data.user);
      syncForUser(res.data.user.maTk);
      await Promise.allSettled([fetchCart(), fetchAvailableVouchers()]);
      message.success('Xác thực OTP & đăng ký thành công! Bạn đã đủ điều kiện nhận Voucher Khách Mới.');
      redirectAfterAuth(res.data.user);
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
    <div className="bg-shp min-h-[580px] flex items-center py-10">
      <div className="shp-container grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
        {/* Cột trái thương hiệu ShoeStore */}
        <div className="hidden lg:flex lg:col-span-7 flex-col items-center text-center text-white space-y-6 px-6">
          <div className="w-24 h-24 rounded-2xl bg-white text-shp flex items-center justify-center text-5xl shadow-lg">
            <ShoppingOutlined />
          </div>
          <div className="space-y-2">
            <div className="text-4xl font-bold tracking-tight">ShoeStore GTVT</div>
            <p className="text-lg text-white/90 max-w-md m-0">
              Hệ thống bán lẻ giày thể thao chính hãng tại Hà Nội — Bảo mật xác thực SĐT OTP &amp; tích điểm thành viên
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-2 max-w-lg w-full text-xs">
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <SafetyCertificateOutlined className="text-2xl" />
              <span>100% Chính hãng</span>
            </div>
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <TruckOutlined className="text-2xl" />
              <span>Giao nhanh Hà Nội</span>
            </div>
            <div className="bg-white/15 rounded-[3px] p-3 flex flex-col items-center gap-1.5">
              <UserOutlined className="text-2xl" />
              <span>Ưu đãi Khách Mới</span>
            </div>
          </div>
        </div>

        {/* Cột phải form Auth */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="bg-white rounded-[4px] shadow-[0_3px_10px_rgba(0,0,0,0.14)] w-full max-w-[430px] p-7">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-medium text-shp-text m-0">
                {mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
              </h1>
              <span className="text-xs px-2 py-1 bg-shp-light border border-shp/30 text-shp rounded-[2px]">
                ShoeStore ID
              </span>
            </div>

            {location.state?.from && (
              <Alert
                type="info"
                showIcon
                className="mb-4! text-xs!"
                message="Vui lòng đăng nhập hoặc đăng ký tài khoản để tiếp tục mua sắm và thanh toán."
              />
            )}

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
                    Tra cứu đơn hàng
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
                  Bạn chưa có tài khoản ShoeStore?{' '}
                  <Link
                    to="/dang-ky"
                    state={location.state}
                    onClick={() => setMode('register')}
                    className="text-shp! font-medium hover:underline"
                  >
                    Đăng ký ngay
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <Steps
                  size="small"
                  current={regStep}
                  className="mb-5!"
                  items={[
                    { title: 'Thông tin & SĐT' },
                    { title: 'Xác thực OTP' },
                  ]}
                />

                {regStep === 0 ? (
                  <Form
                    form={registerForm}
                    layout="vertical"
                    onFinish={onSendRegisterOtp}
                    requiredMark={false}
                    initialValues={{
                      gioiTinh: 'NAM',
                      ...(regDraft || {}),
                    }}
                  >
                    <Form.Item
                      name="hoTen"
                      rules={[
                        { required: true, message: 'Vui lòng nhập họ và tên' },
                        { min: 2, message: 'Họ tên tối thiểu 2 ký tự' },
                      ]}
                    >
                      <Input
                        prefix={<UserOutlined className="text-black/35" />}
                        placeholder="Họ và tên đầy đủ"
                        size="large"
                      />
                    </Form.Item>
                    <Form.Item
                      name="email"
                      rules={[
                        { required: true, message: 'Vui lòng nhập Email' },
                        { type: 'email', message: 'Địa chỉ Email không hợp lệ' },
                      ]}
                    >
                      <Input
                        prefix={<MailOutlined className="text-black/35" />}
                        placeholder="Email nhận thông báo đơn hàng"
                        size="large"
                      />
                    </Form.Item>
                    <Form.Item
                      name="sdt"
                      extra={
                        <span className="text-[11px] text-shp-muted">
                          Chỉ chấp nhận đầu số di động thật tại Việt Nam (Viettel, Vina, Mobi...) để nhận OTP
                        </span>
                      }
                      rules={[
                        { required: true, message: 'Vui lòng nhập số điện thoại di động' },
                        {
                          pattern: VN_MOBILE_REGEX,
                          message: 'SĐT phải là số di động thật 10 số của nhà mạng VN (VD: 0974566308, 038..., 086...)',
                        },
                      ]}
                    >
                      <Input
                        prefix={<PhoneOutlined className="text-black/35" />}
                        placeholder="Số điện thoại di động VN (10 số)"
                        maxLength={10}
                        size="large"
                      />
                    </Form.Item>
                    <Form.Item name="gioiTinh">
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
                      rules={[
                        { required: true, message: 'Vui lòng nhập mật khẩu' },
                        { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
                      ]}
                    >
                      <Input.Password
                        prefix={<LockOutlined className="text-black/35" />}
                        placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                        size="large"
                      />
                    </Form.Item>
                    <Form.Item
                      name="confirmPassword"
                      dependencies={['password']}
                      rules={[
                        { required: true, message: 'Vui lòng xác nhận lại mật khẩu' },
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (!value || getFieldValue('password') === value) {
                              return Promise.resolve();
                            }
                            return Promise.reject(new Error('Mật khẩu nhập lại không khớp'));
                          },
                        }),
                      ]}
                    >
                      <Input.Password
                        prefix={<LockOutlined className="text-black/35" />}
                        placeholder="Nhập lại mật khẩu"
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
                      Gửi mã OTP xác thực SĐT
                    </Button>
                  </Form>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-[#f8fafc] border border-black/10 rounded-[3px] text-xs space-y-1">
                      <div className="text-shp-text">
                        Mã xác thực OTP 6 chữ số đã được gửi tới số điện thoại{' '}
                        <strong className="text-shp font-mono">{otpMeta?.maskedSdt || regDraft?.sdt}</strong>.
                      </div>
                      <div className="text-shp-muted">
                        Thời hạn mã:{' '}
                        <strong className={otpExpiryLeft <= 30 ? 'text-red-600' : 'text-shp-text'}>
                          {otpExpiryLeft > 0 ? formatMmSs(otpExpiryLeft) : 'Đã hết hạn'}
                        </strong>
                      </div>
                    </div>

                    {/* Khung hiển thị tin nhắn SMS Demo khi chưa bật eSMS thương mại */}
                    {otpMeta?.channel === 'SMS_SANDBOX' && otpMeta?.demoOtp && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[3px] text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                            <MessageOutlined /> Tin nhắn SMS từ ShoeStore (Sandbox)
                          </span>
                          <Button
                            size="small"
                            type="link"
                            className="p-0! h-auto! text-xs! text-emerald-700! font-medium"
                            onClick={() => setOtpCode(otpMeta.demoOtp)}
                          >
                            Điền tự động
                          </Button>
                        </div>
                        <div className="text-emerald-900">
                          Ma OTP dang ky ShoeStore cua ban la:{' '}
                          <span className="inline-block bg-white border border-emerald-300 px-2 py-0.5 rounded font-mono text-base font-bold tracking-[0.25em] text-shp">
                            {otpMeta.demoOtp}
                          </span>
                        </div>
                        <div className="text-[11px] text-emerald-700/80">
                          {otpMeta.note || 'Bật biến môi trường ESMS_API_KEY để gửi SMS thật tới điện thoại.'}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-shp-text block">Nhập mã OTP (6 chữ số)</label>
                      <Input
                        size="large"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        onPressEnter={onVerifyAndRegister}
                        placeholder="• • • • • •"
                        className="text-center! font-mono! text-xl! tracking-[0.45em]! font-bold!"
                      />
                    </div>

                    <Button
                      type="primary"
                      size="large"
                      block
                      icon={<CheckCircleOutlined />}
                      loading={submitting}
                      disabled={otpCode.length !== 6 || otpExpiryLeft <= 0}
                      onClick={onVerifyAndRegister}
                      className="h-10! uppercase text-sm tracking-wide"
                    >
                      Xác nhận OTP &amp; Hoàn tất đăng ký
                    </Button>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => setRegStep(0)}
                        className="text-shp-muted hover:text-shp flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer"
                      >
                        <ArrowLeftOutlined /> Sửa thông tin / SĐT
                      </button>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || resendingOtp}
                        onClick={onResendOtp}
                        className={`flex items-center gap-1 bg-transparent border-0 p-0 ${
                          resendCooldown > 0
                            ? 'text-black/30 cursor-not-allowed'
                            : 'text-[#05a] hover:underline cursor-pointer'
                        }`}
                      >
                        <ReloadOutlined spin={resendingOtp} />
                        {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : 'Gửi lại mã OTP'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="text-center text-sm text-black/45 mt-6">
                  Bạn đã có tài khoản?{' '}
                  <Link
                    to="/dang-nhap"
                    state={location.state}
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
