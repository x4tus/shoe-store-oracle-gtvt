import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { App, Button, Descriptions, Result, Skeleton, Tag } from 'antd';
import {
  CheckCircleFilled,
  CloseCircleFilled,
  CreditCardOutlined,
  SafetyCertificateFilled,
  ShoppingOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useCartStore } from '../../store/useCartStore';
import { formatVnd } from '../../utils/format';

function formatVnpPayDate(raw) {
  if (!raw || raw.length !== 14) return raw || '—';
  return `${raw.slice(6, 8)}/${raw.slice(4, 6)}/${raw.slice(0, 4)} ${raw.slice(8, 10)}:${raw.slice(10, 12)}:${raw.slice(12, 14)}`;
}

export default function VnpayReturnPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { fetchCart } = useCartStore();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [retrying, setRetrying] = useState(false);

  const hasVnpParams = Boolean(location.search && (location.search.includes('vnp_TxnRef') || location.search.includes('vnp_ResponseCode')));

  useEffect(() => {
    if (!hasVnpParams) {
      setLoading(false);
      return;
    }
    axiosClient
      .get(`/public/payments/vnpay-return${location.search}`)
      .then((res) => {
        setResult(res.data);
        fetchCart();
      })
      .catch((err) => {
        setResult({
          verified: false,
          paid: false,
          responseCode: 'ERR',
          message: err.message || 'Không xác thực được phản hồi từ cổng VNPay',
        });
      })
      .finally(() => setLoading(false));
  }, [location.search, hasVnpParams]);

  if (!hasVnpParams) {
    return <Navigate to="/tai-khoan?tab=orders" replace />;
  }

  const handleRetryVnpay = async () => {
    if (!result?.maDh) return;
    setRetrying(true);
    try {
      const res = await axiosClient.post(`/public/payments/vnpay-url/${result.maDh}`);
      if (res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      }
    } catch (err) {
      message.error(err.message);
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="shp-container py-10">
        <div className="shp-card p-8 max-w-2xl mx-auto">
          <Skeleton active paragraph={{ rows: 6 }} />
          <div className="text-center text-xs text-shp-muted mt-4">
            Đang xác thực chữ ký HMAC-SHA512 từ cổng thanh toán VNPay...
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="shp-container py-10">
        <div className="shp-card p-8 max-w-2xl mx-auto">
          <Result
            status="warning"
            title="Không có dữ liệu giao dịch VNPay"
            subTitle="Đường dẫn không chứa tham số phản hồi từ cổng thanh toán VNPay."
            extra={
              <Button type="primary" onClick={() => navigate('/')}>
                Về trang chủ
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const isSuccess = result.verified && result.paid;

  return (
    <div className="shp-container py-8">
      <div className="shp-card max-w-2xl mx-auto overflow-hidden">
        <div className="shp-airmail" />
        <div className="p-6 sm:p-8">
          <Result
            icon={
              isSuccess ? (
                <CheckCircleFilled className="text-shp-green!" />
              ) : (
                <CloseCircleFilled className="text-red-500!" />
              )
            }
            title={
              <span className="text-xl font-medium text-shp-text">
                {isSuccess ? 'Thanh toán VNPay thành công!' : 'Thanh toán VNPay chưa hoàn tất'}
              </span>
            }
            subTitle={
              <div className="space-y-1.5 mt-1">
                <div className="text-sm text-shp-muted">{result.message}</div>
                <div className="inline-flex items-center gap-1.5 text-xs">
                  <SafetyCertificateFilled className={result.verified ? 'text-shp-green' : 'text-red-500'} />
                  <span>
                    Xác thực chữ ký HMAC-SHA512:{' '}
                    <strong className={result.verified ? 'text-shp-green' : 'text-red-500'}>
                      {result.verified ? 'Hợp lệ' : 'Không hợp lệ'}
                    </strong>
                  </span>
                </div>
              </div>
            }
          />

          <Descriptions
            bordered
            size="small"
            column={1}
            className="mt-2"
            labelStyle={{ width: 180, background: '#fafafa', color: '#757575' }}
          >
            <Descriptions.Item label="Mã đơn hàng">
              <strong className="font-mono text-shp">{result.maCodeDh || '—'}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="Số tiền thanh toán">
              <strong className="text-base text-shp">{formatVnd(result.amount)}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="Ngân hàng">
              {result.bankCode ? <Tag color="blue">{result.bankCode}</Tag> : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Mã giao dịch VNPay">
              <span className="font-mono">{result.transactionNo || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian thanh toán">
              {formatVnpPayDate(result.payDate)}
            </Descriptions.Item>
            <Descriptions.Item label="Mã phản hồi VNPay">
              <Tag color={isSuccess ? 'green' : 'error'}>{result.responseCode || '—'}</Tag>
            </Descriptions.Item>
          </Descriptions>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            {!isSuccess && result.maDh && (
              <Button
                type="primary"
                icon={<CreditCardOutlined />}
                loading={retrying}
                onClick={handleRetryVnpay}
              >
                Thanh toán lại qua VNPay
              </Button>
            )}
            <Link to="/tai-khoan?tab=orders">
              <Button type={isSuccess ? 'primary' : 'default'} icon={<ShoppingOutlined />}>
                Xem đơn mua của tôi
              </Button>
            </Link>
            <Link to="/san-pham">
              <Button>Tiếp tục mua sắm</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
