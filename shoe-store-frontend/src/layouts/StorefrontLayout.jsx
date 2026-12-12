import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Dropdown, Spin } from 'antd';
import {
  BellOutlined,
  ClockCircleOutlined,
  CompassOutlined,
  DashboardOutlined,
  DeleteOutlined,
  FacebookFilled,
  FireFilled,
  GiftOutlined,
  InstagramFilled,
  LogoutOutlined,
  QuestionCircleOutlined,
  SearchOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  UserOutlined,
  YoutubeFilled,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useVoucherStore } from '../store/useVoucherStore';
import { FALLBACK_SHOE_IMG } from '../utils/format';

const STAFF_ROLES = ['ADMIN', 'QUAN_LY', 'BAN_HANG', 'THU_KHO'];
const SEARCH_HISTORY_KEY = 'shoe_search_history_v1';
const TRENDING_KEYWORDS = [
  'Nike Pegasus',
  'Adidas Ultraboost',
  'Air Jordan 1',
  'New Balance 574',
  'Puma RS-X',
  'Vans Old Skool',
  'Converse Chuck 70',
];

function readSearchHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveSearchHistory(keyword) {
  const clean = String(keyword || '').trim();
  if (!clean) return readSearchHistory();
  const next = [clean, ...readSearchHistory().filter((k) => k.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  return next;
}

const fmtNum = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n || 0)));

function Logo({ dark = false }) {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0 select-none">
      <span
        className={`w-10 h-10 rounded-md flex items-center justify-center text-2xl ${
          dark ? 'bg-shp text-white' : 'bg-white text-shp'
        }`}
      >
        <ShoppingOutlined />
      </span>
      <span className={`leading-none ${dark ? 'text-shp' : 'text-white'}`}>
        <span className="block text-[26px] font-medium tracking-tight">ShoeStore</span>
        <span className={`block text-[10px] tracking-[0.2em] uppercase ${dark ? 'text-shp/70' : 'text-white/80'}`}>
          Giày chính hãng
        </span>
      </span>
    </Link>
  );
}

export default function StorefrontLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, refreshMe } = useAuthStore();
  const { tongSoLuong, items: cartItems, fetchCart, resetLocalCart } = useCartStore();
  const { syncForUser, claimedCodes, fetchAvailableVouchers } = useVoucherStore();

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [kw, setKw] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState(readSearchHistory);
  const [suggestProducts, setSuggestProducts] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    refreshMe();
    Promise.all([
      axiosClient.get('/public/brands').catch(() => ({ data: [] })),
      axiosClient.get('/public/categories/hierarchy').catch(() => ({ data: [] })),
    ]).then(([bRes, cRes]) => {
      setBrands(bRes.data || []);
      setCategories(cRes.data || []);
    });
  }, []);

  useEffect(() => {
    syncForUser(user?.maTk || null);
    fetchAvailableVouchers();
    if (user?.maKh) {
      fetchCart();
    } else {
      resetLocalCart();
    }
  }, [user?.maTk, user?.maKh]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setKw(params.get('keyword') || '');
    setSearchFocused(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.search]);

  // Đóng dropdown gợi ý tìm kiếm khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live search suggest (debounce 200ms gọi /public/products?keyword=...)
  useEffect(() => {
    const q = kw.trim();
    if (!searchFocused || !q) {
      setSuggestProducts([]);
      setSuggestLoading(false);
      return;
    }
    let active = true;
    setSuggestLoading(true);
    const timer = setTimeout(() => {
      axiosClient
        .get('/public/products', { params: { keyword: q, size: 6 } })
        .then((res) => {
          if (active) setSuggestProducts(res.data?.items || []);
        })
        .catch(() => {
          if (active) setSuggestProducts([]);
        })
        .finally(() => {
          if (active) setSuggestLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kw, searchFocused]);

  const matchingBrands = useMemo(() => {
    const q = kw.trim().toLowerCase();
    if (!q) return [];
    return brands.filter((b) => b.tenTh?.toLowerCase().includes(q)).slice(0, 3);
  }, [kw, brands]);

  const matchingCategories = useMemo(() => {
    const q = kw.trim().toLowerCase();
    if (!q) return [];
    return categories.filter((c) => c.tenDm?.toLowerCase().includes(q)).slice(0, 3);
  }, [kw, categories]);

  const isStaff = user && STAFF_ROLES.includes(user.role);
  const isAuthPage = ['/dang-nhap', '/dang-ky'].includes(location.pathname);
  const staffHome =
    user?.role === 'THU_KHO' ? '/admin/warehouse' : user?.role === 'BAN_HANG' ? '/admin/pos' : '/admin/dashboard';

  const handleSearch = (overrideKw) => {
    const q = String(overrideKw !== undefined ? overrideKw : kw).trim();
    if (q) {
      setSearchHistory(saveSearchHistory(q));
    }
    setSearchFocused(false);
    navigate(q ? `/san-pham?keyword=${encodeURIComponent(q)}` : '/san-pham');
  };

  const clearHistory = () => {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
    setSearchHistory([]);
  };

  const userMenuItems = [
    ...(isStaff
      ? [{ key: 'admin', icon: <DashboardOutlined />, label: 'Kênh Quản Trị', onClick: () => navigate(staffHome) }]
      : []),
    { key: 'account', icon: <UserOutlined />, label: 'Tài khoản của tôi', onClick: () => navigate('/tai-khoan') },
    { key: 'orders', icon: <ShoppingOutlined />, label: 'Đơn mua', onClick: () => navigate('/tai-khoan?tab=orders') },
    {
      key: 'vouchers',
      icon: <GiftOutlined />,
      label: `Kho Voucher (${claimedCodes.length})`,
      onClick: () => navigate('/tai-khoan?tab=vouchers'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: 'Đăng xuất',
      onClick: () => {
        logout();
        resetLocalCart();
        navigate('/', { replace: true });
      },
    },
  ];

  // Popover giỏ hàng mini chuẩn Shopee (có mũi tên trỏ lên, 5 sản phẩm mới thêm, tổng SP + nút Xem Giỏ Hàng)
  const latestCartItems = useMemo(() => [...cartItems].reverse().slice(0, 5), [cartItems]);
  const extraCartRows = Math.max(0, cartItems.length - 5);

  const miniCart = (
    <div className="relative pt-1.5">
      {/* Mũi tên tam giác trắng trỏ lên icon giỏ hàng */}
      <div className="w-3 h-3 bg-white rotate-45 border-l border-t border-black/10 absolute right-5 top-0 z-10" />
      <div className="w-[400px] max-w-[92vw] bg-white rounded-[2px] shadow-[0_4px_20px_rgba(0,0,0,0.16)] border border-black/10 overflow-hidden">
        {!user ? (
          <div className="py-10 px-5 text-center text-sm text-shp-muted">
            <ShoppingCartOutlined style={{ fontSize: 42, color: 'rgba(0,0,0,0.16)' }} className="mb-3" />
            <div className="text-shp-text font-medium mb-1">Vui lòng đăng nhập để sử dụng Giỏ hàng</div>
            <div className="text-xs text-shp-muted mb-4">Đăng nhập hoặc đăng ký tài khoản để thêm sản phẩm và đặt mua</div>
            <Link
              to="/dang-nhap"
              state={{ from: '/gio-hang' }}
              className="inline-block bg-shp hover:bg-shp-dark text-white! text-xs px-5 py-2 rounded-[2px]"
            >
              Đăng Nhập / Đăng Ký
            </Link>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-shp-muted">
            <ShoppingCartOutlined style={{ fontSize: 44, color: 'rgba(0,0,0,0.14)' }} className="mb-3" />
            <div>Chưa Có Sản Phẩm</div>
            <Link
              to="/san-pham"
              className="inline-block mt-3 bg-shp hover:bg-shp-dark text-white! text-xs px-4 py-1.5 rounded-[2px]"
            >
              Mua Sắm Ngay
            </Link>
          </div>
        ) : (
          <>
            <div className="px-3.5 pt-3 pb-2 text-xs text-black/40 font-normal">
              Sản Phẩm Mới Thêm
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-black/[0.04]">
              {latestCartItems.map((it) => {
                const unitPrice = Number(it.donGiaHienTai ?? it.giaBan ?? it.donGia ?? 0);
                return (
                  <Link
                    key={it.maCtgh}
                    to={it.slug ? `/san-pham/${it.slug}` : '/gio-hang'}
                    className="flex items-start gap-2.5 px-3.5 py-2.5 hover:bg-[#f8f8f8] transition-colors"
                  >
                    <img
                      src={it.anhUrl || it.anhDaiDien || FALLBACK_SHOE_IMG}
                      alt={it.tenSp}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_SHOE_IMG;
                      }}
                      className="w-11 h-11 object-cover border border-black/10 rounded-[1px] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] text-shp-text truncate leading-snug">{it.tenSp}</div>
                      <div className="text-[11px] text-shp-muted truncate mt-0.5">
                        {it.tenMau} · Size {it.sizeEu} × {it.soLuong}
                      </div>
                    </div>
                    <div className="text-[13px] text-shp font-normal shrink-0">
                      {fmtNum(unitPrice)}
                      <span className="text-[11px] underline ml-0.5">₫</span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-3 bg-[#fdfdfd] border-t border-black/[0.06]">
              <span className="text-xs text-black/60">
                {extraCartRows > 0
                  ? `${extraCartRows} Thêm Hàng Vào Giỏ (${tongSoLuong} SP)`
                  : `Tổng ${tongSoLuong} sản phẩm trong giỏ`}
              </span>
              <Link
                to="/gio-hang"
                className="bg-shp hover:bg-shp-dark text-white! text-sm font-normal px-4 py-2 rounded-[2px] shrink-0 transition-colors"
              >
                Xem Giỏ Hàng
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-shp-bg">
      {isAuthPage ? (
        <header className="bg-white shadow-sm">
          <div className="shp-container h-21 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Logo dark />
              <span className="text-2xl text-black/85">
                {location.pathname === '/dang-ky' ? 'Đăng ký' : 'Đăng nhập'}
              </span>
            </div>
            <Link to="/tra-cuu-don" className="text-sm text-shp hover:underline">
              Bạn cần giúp đỡ?
            </Link>
          </div>
        </header>
      ) : (
        <header className="shp-header-bg sticky top-0 z-40 text-white">
          {/* Navbar trên cùng */}
          <div className="shp-container h-8.5 flex items-center justify-between text-[13px]">
            <div className="flex items-center divide-x divide-white/40">
              {isStaff && (
                <Link to={staffHome} className="pr-2.5 text-white! hover:text-white/75!">
                  Kênh Quản Trị
                </Link>
              )}
              <Link to="/tra-cuu-don" className="px-2.5 text-white! hover:text-white/75! flex items-center gap-1 first:pl-0">
                <CompassOutlined /> Tra cứu đơn hàng
              </Link>
              <span className="px-2.5 flex items-center gap-2">
                Kết nối
                <FacebookFilled className="text-base" />
                <InstagramFilled className="text-base" />
                <YoutubeFilled className="text-base" />
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/tai-khoan?tab=vouchers" className="hidden sm:flex items-center gap-1 text-white! hover:text-white/75!">
                <GiftOutlined /> Kho Voucher ({claimedCodes.length})
              </Link>
              <span className="hidden md:flex items-center gap-1 hover:text-white/75 cursor-pointer">
                <BellOutlined /> Thông Báo
              </span>
              <span className="hidden md:flex items-center gap-1 hover:text-white/75 cursor-pointer">
                <QuestionCircleOutlined /> Hỗ Trợ
              </span>
              {user ? (
                <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                  <span className="flex items-center gap-1.5 cursor-pointer hover:text-white/75">
                    <span className="w-5 h-5 rounded-full bg-white/90 text-shp flex items-center justify-center text-[11px]">
                      <UserOutlined />
                    </span>
                    <span className="max-w-36 truncate">{user.hoTen}</span>
                  </span>
                </Dropdown>
              ) : (
                <span className="flex items-center divide-x divide-white/40">
                  <Link to="/dang-ky" className="pr-2.5 text-white! hover:text-white/75!">
                    Đăng Ký
                  </Link>
                  <Link to="/dang-nhap" className="pl-2.5 text-white! hover:text-white/75!">
                    Đăng Nhập
                  </Link>
                </span>
              )}
            </div>
          </div>

          {/* Logo + Thanh tìm kiếm có Live Suggest + Giỏ hàng icon trắng chuẩn Shopee */}
          <div className="shp-container pt-3 pb-2.5 flex items-start gap-6 lg:gap-10">
            <div className="pt-1">
              <Logo />
            </div>

            <div className="flex-1 min-w-0 relative" ref={searchBoxRef}>
              <div className="bg-white rounded-[2px] p-[3px] flex items-center shadow-sm">
                <input
                  value={kw}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setKw(e.target.value);
                    setSearchFocused(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearch();
                    if (e.key === 'Escape') setSearchFocused(false);
                  }}
                  placeholder="Tìm giày Nike, Adidas, chạy bộ, sneaker... giảm đến 50%"
                  className="flex-1 min-w-0 px-3 h-9 text-sm text-black/85 outline-none placeholder:text-black/40"
                />
                <button
                  type="button"
                  onClick={() => handleSearch()}
                  className="h-9 px-6 bg-shp hover:bg-shp-dark text-white rounded-[2px] border-0 cursor-pointer"
                  aria-label="Tìm kiếm"
                >
                  <SearchOutlined style={{ color: '#ffffff' }} />
                </button>
              </div>

              {/* Dropdown gợi ý tìm kiếm trực tiếp kiểu Shopee */}
              {searchFocused && (
                <div className="absolute left-0 right-0 top-[44px] z-50 bg-white text-shp-text rounded-[2px] shadow-[0_4px_20px_rgba(0,0,0,0.16)] border border-black/10 overflow-hidden">
                  {kw.trim() ? (
                    <div>
                      {/* Dòng tìm nhanh từ khóa */}
                      <button
                        type="button"
                        onClick={() => handleSearch(kw)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#f8f8f8] flex items-center gap-2 text-sm border-0 border-b border-black/[0.06] bg-white cursor-pointer"
                      >
                        <ShopOutlined className="text-shp" />
                        <span>
                          Tìm giày với từ khóa <strong className="text-shp">"{kw.trim()}"</strong>
                        </span>
                      </button>

                      {/* Gợi ý Thương hiệu / Danh mục khớp */}
                      {(matchingBrands.length > 0 || matchingCategories.length > 0) && (
                        <div className="px-3.5 py-2 bg-[#fafafa] border-b border-black/[0.06] flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-shp-muted mr-1">Lọc nhanh:</span>
                          {matchingBrands.map((b) => (
                            <button
                              key={`b-${b.maTh}`}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                navigate(`/san-pham?thuongHieuSlug=${b.slug}`);
                              }}
                              className="px-2 py-0.5 bg-white hover:border-shp hover:text-shp border border-black/15 rounded-[2px] text-shp-text cursor-pointer"
                            >
                              Thương hiệu {b.tenTh}
                            </button>
                          ))}
                          {matchingCategories.map((c) => (
                            <button
                              key={`c-${c.maDm}`}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                navigate(`/san-pham?danhMucSlug=${c.slug}`);
                              }}
                              className="px-2 py-0.5 bg-white hover:border-shp hover:text-shp border border-black/15 rounded-[2px] text-shp-text cursor-pointer"
                            >
                              Danh mục {c.tenDm}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Danh sách sản phẩm gợi ý trực tiếp từ Oracle */}
                      {suggestLoading ? (
                        <div className="py-5 text-center text-xs text-shp-muted">
                          <Spin size="small" className="mr-2" /> Đang tìm gợi ý...
                        </div>
                      ) : suggestProducts.length > 0 ? (
                        <div className="divide-y divide-black/[0.04] max-h-80 overflow-y-auto">
                          {suggestProducts.map((sp) => {
                            const out = Number(sp.tongTonKho || 0) <= 0;
                            return (
                              <Link
                                key={sp.maSp}
                                to={`/san-pham/${sp.slug}`}
                                onClick={() => setSearchFocused(false)}
                                className="flex items-center gap-3 px-3.5 py-2 hover:bg-[#fff8f6] transition-colors"
                              >
                                <img
                                  src={sp.anhDaiDien || FALLBACK_SHOE_IMG}
                                  alt={sp.tenSp}
                                  onError={(e) => {
                                    e.currentTarget.src = FALLBACK_SHOE_IMG;
                                  }}
                                  className="w-10 h-10 object-cover rounded-[2px] border border-black/10 shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13px] text-shp-text truncate font-normal">{sp.tenSp}</div>
                                  <div className="text-[11px] text-shp-muted flex items-center gap-2">
                                    <span>{sp.tenTh}</span>
                                    <span>·</span>
                                    <span>{sp.tenDm}</span>
                                    {out && <span className="text-red-500 font-medium">· Bán hết</span>}
                                  </div>
                                </div>
                                <div className="text-sm text-shp font-medium shrink-0">
                                  {fmtNum(sp.giaBanThapNhat ?? sp.giaNiemYet)}₫
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-4 px-3.5 text-xs text-shp-muted">
                          Không có mẫu giày khớp trực tiếp — nhấn Enter để xem toàn bộ kết quả.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 space-y-3">
                      {searchHistory.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between text-xs text-shp-muted mb-1.5">
                            <span className="flex items-center gap-1">
                              <ClockCircleOutlined /> Lịch sử tìm kiếm
                            </span>
                            <button
                              type="button"
                              onClick={clearHistory}
                              className="text-black/45 hover:text-shp bg-transparent border-0 p-0 cursor-pointer flex items-center gap-1 text-[11px]"
                            >
                              <DeleteOutlined /> Xóa
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {searchHistory.map((h) => (
                              <button
                                key={h}
                                type="button"
                                onClick={() => handleSearch(h)}
                                className="px-2.5 py-1 text-xs bg-[#f5f5f5] hover:bg-shp-light hover:text-shp rounded-[2px] border-0 text-shp-text cursor-pointer"
                              >
                                {h}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="text-xs text-shp-muted mb-1.5 flex items-center gap-1">
                          <FireFilled className="text-shp" /> Tìm kiếm phổ biến
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {TRENDING_KEYWORDS.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => handleSearch(term)}
                              className="px-2.5 py-1 text-xs bg-white hover:border-shp hover:text-shp border border-black/15 rounded-[2px] text-shp-text cursor-pointer"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-white/90 h-4.5 overflow-hidden">
                {brands.slice(0, 7).map((b) => (
                  <Link
                    key={b.maTh}
                    to={`/san-pham?thuongHieuSlug=${b.slug}`}
                    className="text-white/90! hover:text-white!"
                  >
                    Giày {b.tenTh}
                  </Link>
                ))}
                <Link to="/san-pham?sortBy=price_asc" className="text-white/90! hover:text-white!">
                  Giày giá rẻ
                </Link>
                <Link to="/san-pham?gioiTinh=NU" className="text-white/90! hover:text-white!">
                  Giày nữ
                </Link>
              </div>
            </div>

            {/* Icon Giỏ hàng màu TRẮNG tinh + Badge viên thuốc trắng chữ cam chuẩn Shopee */}
            <Dropdown popupRender={() => miniCart} placement="bottomRight" trigger={['hover']}>
              <Link
                to={user ? '/gio-hang' : '/dang-nhap'}
                state={user ? undefined : { from: '/gio-hang' }}
                className="relative pt-2 px-3 shrink-0 inline-flex items-center justify-center"
                aria-label="Giỏ hàng"
              >
                <ShoppingCartOutlined style={{ fontSize: 28, color: '#ffffff' }} />
                {tongSoLuong > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[22px] h-[18px] px-1.5 rounded-full bg-white text-shp border-[1.5px] border-shp text-[11px] font-semibold leading-none flex items-center justify-center shadow-xs">
                    {tongSoLuong > 99 ? '99+' : tongSoLuong}
                  </span>
                )}
              </Link>
            </Dropdown>
          </div>
        </header>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer kiểu sàn TMĐT */}
      <footer className="bg-[#fbfbfb] border-t-4 border-shp mt-10 text-xs text-black/55">
        <div className="shp-container py-10 grid grid-cols-2 md:grid-cols-5 gap-8">
          <div>
            <div className="font-bold text-black/85 mb-4 uppercase">Chăm sóc khách hàng</div>
            <ul className="space-y-2.5">
              <li><Link to="/tra-cuu-don" className="text-black/55! hover:text-shp!">Tra cứu đơn hàng</Link></li>
              <li><Link to="/gio-hang" className="text-black/55! hover:text-shp!">Giỏ hàng</Link></li>
              <li>Hướng dẫn chọn size giày</li>
              <li>Chính sách đổi trả 15 ngày</li>
              <li>Hotline: 1900 2026</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-black/85 mb-4 uppercase">Về ShoeStore</div>
            <ul className="space-y-2.5">
              <li>Giới thiệu</li>
              <li>Hàng chính hãng 100%</li>
              <li>Hệ thống cửa hàng</li>
              <li>Đồ án Oracle - ĐH GTVT</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-black/85 mb-4 uppercase">Thanh toán</div>
            <div className="grid grid-cols-3 gap-2">
              {['VISA', 'Master', 'VietQR', 'COD', 'VNPay', 'ATM'].map((p) => (
                <span
                  key={p}
                  className="bg-white shadow-sm rounded-sm h-7 flex items-center justify-center font-bold text-[11px] text-black/70"
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="font-bold text-black/85 mt-6 mb-3 uppercase">Đơn vị vận chuyển</div>
            <div className="grid grid-cols-3 gap-2">
              {['GHN', 'GHTK', 'J&T'].map((p) => (
                <span key={p} className="bg-white shadow-sm rounded-sm h-7 flex items-center justify-center font-bold text-[11px] text-black/70">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="font-bold text-black/85 mb-4 uppercase">Theo dõi chúng tôi</div>
            <ul className="space-y-2.5">
              <li className="flex items-center gap-2"><FacebookFilled /> Facebook</li>
              <li className="flex items-center gap-2"><InstagramFilled /> Instagram</li>
              <li className="flex items-center gap-2"><YoutubeFilled /> YouTube</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-black/85 mb-4 uppercase">Tài khoản demo</div>
            <div className="text-black/45 mb-2">Mật khẩu chung: <b className="text-shp">123456</b></div>
            <ul className="space-y-1.5 break-all">
              <li>Admin: admin@shoestore.vn</li>
              <li>Quản lý: minh.tq@shoestore.vn</li>
              <li>Thu ngân: mai.nt@shoestore.vn</li>
              <li>Thủ kho: tuan.dm@shoestore.vn</li>
              <li>Khách: an.nguyen@gmail.com</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-black/10">
          <div className="shp-container py-6 flex flex-wrap items-center justify-between gap-2 text-black/45">
            <span>© 2026 ShoeStore GTVT. Tất cả các quyền được bảo lưu.</span>
            <span className="flex items-center gap-1">
              <ShopOutlined /> Nền tảng Oracle Database 24 bảng 3NF • PL/SQL Package • Spring Boot • React
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
