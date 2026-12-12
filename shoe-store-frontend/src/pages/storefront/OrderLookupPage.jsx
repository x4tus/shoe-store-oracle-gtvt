import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Empty, Form, Input, Steps, Tag, Timeline } from 'antd';
import {
  CarOutlined,
  CheckCircleOutlined,
  CompassOutlined,
  EnvironmentFilled,
  FileTextOutlined,
  InboxOutlined,
  PhoneOutlined,
  SearchOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import {
  FALLBACK_SHOE_IMG,
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../utils/format';

const STEP_FLOW = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO', 'HOAN_THANH'];

export default function OrderLookupPage() {
  const { message } = App.useApp();
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);

  const doLookup = async (maCodeDh, sdt) => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/public/orders/lookup', { params: { maCodeDh, sdt } });
      setDetail(res.data);
    } catch (err) {
      message.error(err.message);
      setDetail(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const code = searchParams.get('maCodeDh');
    const sdt = searchParams.get('sdt');
    if (code && sdt) {
      form.setFieldsValue({ maCodeDh: code, sdt });
      doLookup(code, sdt);
    }
  }, []);

  const ord = detail?.order;
  const stepIdx = ord ? STEP_FLOW.indexOf(ord.trangThai) : -1;

  return (
    <div className="shp-container py-6 space-y-3">
      {/* Khối tìm kiếm đơn hàng */}
      <div className="shp-card p-6 border-t-2 border-shp">
        <div className="mb-4">
          <h1 className="text-lg font-medium text-shp-text flex items-center gap-2 m-0">
            <CompassOutlined className="text-shp text-xl" />
            <span>Tra Cứu Đơn Hàng &amp; Hành Trình Vận Chuyển</span>
          </h1>
          <p className="text-xs text-shp-muted mt-1 mb-0">
            Nhập Mã đơn hàng và Số điện thoại nhận hàng để kiểm tra lịch sử phê duyệt và tiến trình giao hàng theo thời gian thực.
          </p>
        </div>

        <Form
          form={form}
          onFinish={(v) => doLookup(v.maCodeDh.trim(), v.sdt.trim())}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
        >
          <Form.Item
            name="maCodeDh"
            rules={[{ required: true, message: 'Vui lòng nhập mã đơn hàng' }]}
            className="sm:col-span-5 mb-0!"
          >
            <Input
              size="large"
              prefix={<FileTextOutlined className="text-shp-muted" />}
              placeholder="Mã đơn hàng (VD: HD261015-0001)"
            />
          </Form.Item>

          <Form.Item
            name="sdt"
            rules={[{ required: true, message: 'Vui lòng nhập SĐT nhận hàng' }]}
            className="sm:col-span-4 mb-0!"
          >
            <Input
              size="large"
              prefix={<PhoneOutlined className="text-shp-muted" />}
              placeholder="SĐT nhận hàng (VD: 0901112233)"
            />
          </Form.Item>

          <div className="sm:col-span-3">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              icon={<SearchOutlined />}
              className="font-medium"
            >
              Tra cứu ngay
            </Button>
          </div>
        </Form>
      </div>

      {detail && ord ? (
        <>
          {/* 1. Header trạng thái & Stepper tiến trình kiểu Shopee */}
          <div className="shp-card overflow-hidden">
            <div className="px-6 py-4 border-b border-shp-border flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-shp-muted">MÃ ĐƠN HÀNG:</span>
                <strong className="font-medium text-shp-text">{ord.maCodeDh}</strong>
                {ord.ngayDat && (
                  <>
                    <span className="text-shp-border">|</span>
                    <span className="text-xs text-shp-muted">Đặt lúc {formatDateTime(ord.ngayDat)}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <Tag color={PAYMENT_STATUS_META[ord.trangThaiTt]?.color || 'default'} className="m-0">
                  {PAYMENT_STATUS_META[ord.trangThaiTt]?.label || ord.trangThaiTt}
                </Tag>
                <span className="text-shp-border">|</span>
                <span className="text-shp font-medium uppercase text-sm">
                  {ORDER_STATUS_META[ord.trangThai]?.label || ord.trangThai}
                </span>
              </div>
            </div>

            {stepIdx >= 0 ? (
              <div className="px-6 py-7">
                <Steps
                  current={stepIdx}
                  items={[
                    { title: 'Đơn Hàng Đã Đặt', description: 'Chờ xác nhận', icon: <FileTextOutlined /> },
                    { title: 'Đã Xác Nhận', description: 'Chuẩn bị hàng', icon: <CheckCircleOutlined /> },
                    { title: 'Đang Giao Hàng', description: 'Đã giao cho ĐVVC', icon: <CarOutlined /> },
                    { title: 'Hoàn Thành', description: 'Đã nhận hàng', icon: <InboxOutlined /> },
                  ]}
                />
              </div>
            ) : (
              <div className="p-6">
                <Alert
                  type={ord.trangThai === 'DA_HUY' ? 'error' : 'warning'}
                  showIcon
                  message={`Đơn hàng hiện ở trạng thái: ${ORDER_STATUS_META[ord.trangThai]?.label || ord.trangThai}`}
                  description={ord.lyDoHuy ? `Lý do: ${ord.lyDoHuy}` : undefined}
                />
              </div>
            )}
          </div>

          {/* 2. Thông tin người nhận / thanh toán & Timeline lịch sử đơn hàng */}
          <div className="shp-card overflow-hidden">
            <div className="shp-airmail" />

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-shp-border">
              {/* Cột trái: Địa chỉ & thông tin vận chuyển/thanh toán */}
              <div className="lg:col-span-5 p-6 space-y-5">
                <div>
                  <h2 className="text-base font-medium text-shp-text flex items-center gap-1.5 mb-3 mt-0">
                    <EnvironmentFilled className="text-shp" />
                    <span>Địa Chỉ Nhận Hàng</span>
                  </h2>
                  <div className="space-y-1 text-sm">
                    <div className="font-medium text-shp-text">{ord.tenNguoiNhan}</div>
                    <div className="text-xs text-shp-muted">{ord.sdtNguoiNhan}</div>
                    <div className="text-xs text-shp-muted leading-relaxed">
                      {ord.diaChiGiaoHang || 'Nhận tại cửa hàng'}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-dashed border-shp-border space-y-2 text-xs">
                  <div className="text-sm font-medium text-shp-text mb-2">Vận Chuyển &amp; Thanh Toán</div>
                  <div className="flex justify-between gap-3">
                    <span className="text-shp-muted">Đơn vị vận chuyển:</span>
                    <span className="text-shp-text text-right font-medium">
                      {ord.donViVanChuyen ? `${ord.donViVanChuyen} (${ord.maVanDon || '—'})` : 'Chưa bàn giao ĐVVC'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-shp-muted">Phương thức thanh toán:</span>
                    <span className="text-shp-text font-medium">{ord.phuongThucTt || '—'}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-shp-muted">Trạng thái thanh toán:</span>
                    <span className="text-shp-text font-medium">
                      {PAYMENT_STATUS_META[ord.trangThaiTt]?.label || ord.trangThaiTt}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cột phải: Timeline từ LICH_SU_DON_HANG */}
              <div className="lg:col-span-7 p-6">
                <h2 className="text-base font-medium text-shp-text mb-4 mt-0">
                  Lịch Sử Tiến Trình &amp; Người Xác Nhận
                </h2>
                {(detail.timelineEntries?.length || detail.timeline?.length) > 0 ? (
                  <Timeline
                    items={(detail.timelineEntries?.length ? detail.timelineEntries : detail.timeline).map((t) => ({
                      color:
                        t.trangThaiMoi === 'DA_HUY'
                          ? 'red'
                          : t.trangThaiMoi === 'HOAN_THANH'
                            ? 'green'
                            : '#ee4d2d',
                      children: (
                        <div className="pb-1 space-y-0.5">
                          <div className="text-sm font-medium text-shp-text">
                            {ORDER_STATUS_META[t.trangThaiMoi]?.label || t.trangThaiMoi}{' '}
                            <span className="text-xs font-normal text-shp-muted">
                              • {formatDateTime(t.thoiGian)}
                            </span>
                          </div>
                          {t.tenNguoiThaoTac && (
                            <div className="text-xs text-[#05a]">
                              Xác nhận bởi: <strong>{t.tenNguoiThaoTac}</strong>
                              {t.chucVuNguoiThaoTac ? ` (${t.chucVuNguoiThaoTac})` : ''}
                            </div>
                          )}
                          {t.ghiChu && <div className="text-xs text-shp-muted mt-0.5">{t.ghiChu}</div>}
                        </div>
                      ),
                    }))}
                  />
                ) : (
                  <div className="text-xs text-shp-muted">Chưa có cập nhật lịch sử vận chuyển.</div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Bảng sản phẩm trong đơn & Tổng kết thanh toán */}
          <div className="shp-card overflow-hidden">
            <div className="px-6 py-3.5 border-b border-shp-border flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <SafetyCertificateOutlined className="text-shp text-sm" />
                <span className="font-medium text-shp-text text-sm">Sản phẩm trong đơn hàng ShoeStore</span>
              </div>
              <span className="text-shp-muted">{detail.items?.length || 0} sản phẩm</span>
            </div>

            <div className="px-6 divide-y divide-shp-border/70">
              {(detail.items || []).map(({ item, slug }) => (
                <div key={item.maCtdh} className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <img
                      src={item.anhSnapshot || FALLBACK_SHOE_IMG}
                      alt={item.tenSpSnapshot}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_SHOE_IMG;
                      }}
                      className="w-16 h-16 rounded-sm object-cover border border-shp-border shrink-0 bg-shp-bg"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      {slug ? (
                        <Link
                          to={`/san-pham/${slug}`}
                          className="text-sm font-medium text-shp-text hover:text-shp block truncate"
                        >
                          {item.tenSpSnapshot}
                        </Link>
                      ) : (
                        <div className="text-sm font-medium text-shp-text truncate">{item.tenSpSnapshot}</div>
                      )}
                      <div className="text-xs text-shp-muted">
                        Phân loại hàng: {item.mauSacSnapshot}, Size EU {item.sizeEuSnapshot}
                      </div>
                      <div className="text-xs text-shp-text">x{item.soLuong}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {item.donGia && (
                      <div className="text-xs text-shp-muted">{formatVnd(item.donGia)} / đôi</div>
                    )}
                    <div className="text-sm font-medium text-shp">{formatVnd(item.thanhTien)}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tổng tiền căn phải */}
            <div className="bg-[#fffefb] border-t border-dashed border-shp-border px-6 py-4">
              <div className="max-w-xs ml-auto space-y-2 text-sm">
                <div className="flex justify-between text-shp-muted">
                  <span>Tổng tiền hàng</span>
                  <span className="text-shp-text">{formatVnd(ord.tienHang)}</span>
                </div>
                <div className="flex justify-between text-shp-muted">
                  <span>Phí vận chuyển</span>
                  <span className={Number(ord.phiVanChuyen || 0) === 0 ? 'text-shp-green' : 'text-shp-text'}>
                    {Number(ord.phiVanChuyen || 0) === 0 ? 'Miễn phí (0 ₫)' : formatVnd(ord.phiVanChuyen)}
                  </span>
                </div>
                {Number(ord.tienGiam || 0) > 0 && (
                  <div className="flex justify-between text-shp-muted">
                    <span>Voucher giảm giá</span>
                    <span className="text-shp-green">- {formatVnd(ord.tienGiam)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-shp-border">
                  <span className="text-shp-muted">Tổng thanh toán</span>
                  <span className="text-xl text-shp font-medium">{formatVnd(ord.tongThanhToan)}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="shp-card py-16 text-center">
          <Empty description="Nhập Mã đơn hàng và Số điện thoại nhận hàng ở trên để xem tiến trình giao hàng" />
        </div>
      )}
    </div>
  );
}
