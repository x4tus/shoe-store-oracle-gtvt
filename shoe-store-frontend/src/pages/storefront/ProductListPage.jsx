import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Empty, InputNumber, Pagination, Select, Skeleton, Tag } from 'antd';
import { CaretRightOutlined, FilterOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import ProductCard from '../../components/ProductCard';

const GENDER_OPTIONS = [
  { value: 'UNISEX', label: 'Unisex (Nam & Nữ)' },
  { value: 'NAM', label: 'Giày Nam' },
  { value: 'NU', label: 'Giày Nữ' },
  { value: 'TRE_EM', label: 'Trẻ em' },
];

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [sizes, setSizes] = useState([]);

  const [data, setData] = useState({ items: [], totalElements: 0, page: 0, size: 12 });
  const [loading, setLoading] = useState(true);
  const [minInput, setMinInput] = useState(null);
  const [maxInput, setMaxInput] = useState(null);

  const filters = {
    keyword: searchParams.get('keyword') || '',
    thuongHieuSlug: searchParams.get('thuongHieuSlug') || '',
    danhMucSlug: searchParams.get('danhMucSlug') || '',
    gioiTinh: searchParams.get('gioiTinh') || '',
    maMau: searchParams.get('maMau') ? Number(searchParams.get('maMau')) : null,
    maSize: searchParams.get('maSize') ? Number(searchParams.get('maSize')) : null,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : null,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null,
    sortBy: searchParams.get('sortBy') || 'newest',
    page: searchParams.get('page') ? Number(searchParams.get('page')) : 0,
  };

  useEffect(() => {
    setMinInput(filters.minPrice);
    setMaxInput(filters.maxPrice);
  }, [filters.minPrice, filters.maxPrice]);

  useEffect(() => {
    Promise.all([
      axiosClient.get('/public/brands').catch(() => ({ data: [] })),
      axiosClient.get('/public/categories/hierarchy').catch(() => ({ data: [] })),
      axiosClient.get('/public/colors').catch(() => ({ data: [] })),
      axiosClient.get('/public/sizes').catch(() => ({ data: [] })),
    ]).then(([b, c, m, s]) => {
      setBrands(b.data || []);
      setCategories(c.data || []);
      setColors(m.data || []);
      setSizes(s.data || []);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) params[k] = v;
    });
    params.size = 12;

    axiosClient
      .get('/public/products', { params })
      .then((res) => setData(res.data || { items: [], totalElements: 0, page: 0, size: 12 }))
      .finally(() => setLoading(false));
  }, [searchParams.toString()]);

  const updateFilter = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in patch)) next.set('page', '0');
    setSearchParams(next);
  };

  const resetAll = () => setSearchParams(new URLSearchParams());

  const totalPages = Math.max(1, Math.ceil((data.totalElements || 0) / 12));
  const currentPage = filters.page + 1;
  const priceSortValue =
    filters.sortBy === 'price_asc' || filters.sortBy === 'price_desc' ? filters.sortBy : undefined;

  return (
    <div className="shp-container py-5">
      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-5 items-start">
        {/* ===== CỘT BỘ LỌC TRÁI PHẲNG KIỂU SHOPEE ===== */}
        <aside className="text-[13px] text-shp-text">
          <div className="flex items-center gap-1.5 font-bold uppercase text-sm pb-3 border-b border-black/10">
            <FilterOutlined className="text-xs" /> Bộ Lọc Tìm Kiếm
          </div>

          {/* Theo Danh Mục */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Theo Danh Mục</div>
            <ul className="space-y-1.5 m-0 p-0 list-none">
              <li>
                <button
                  type="button"
                  onClick={() => updateFilter({ danhMucSlug: '' })}
                  className={`w-full text-left flex items-center gap-1 py-0.5 bg-transparent border-0 cursor-pointer ${
                    !filters.danhMucSlug ? 'text-shp font-medium' : 'text-shp-text hover:text-shp'
                  }`}
                >
                  {!filters.danhMucSlug && <CaretRightOutlined className="text-[10px]" />}
                  Tất cả danh mục
                </button>
              </li>
              {categories.map((c) => {
                const active = filters.danhMucSlug === c.slug;
                const isChild = Number(c.cap) > 1;
                return (
                  <li key={c.maDm}>
                    <button
                      type="button"
                      onClick={() => updateFilter({ danhMucSlug: active ? '' : c.slug })}
                      className={`w-full text-left flex items-center gap-1 py-0.5 bg-transparent border-0 cursor-pointer ${
                        isChild ? 'pl-3' : ''
                      } ${active ? 'text-shp font-medium' : 'text-shp-text hover:text-shp'}`}
                    >
                      {active && <CaretRightOutlined className="text-[10px]" />}
                      <span className="truncate">{c.tenDm}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Thương Hiệu */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Thương Hiệu</div>
            <div className="space-y-1.5">
              {brands.map((b) => {
                const active = filters.thuongHieuSlug === b.slug;
                return (
                  <label
                    key={b.maTh}
                    onClick={() => updateFilter({ thuongHieuSlug: active ? '' : b.slug })}
                    className="flex items-center gap-2 cursor-pointer select-none py-0.5 hover:text-shp"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center text-[10px] shrink-0 ${
                        active ? 'bg-shp border-shp text-white' : 'bg-white border-black/25'
                      }`}
                    >
                      {active ? '✓' : ''}
                    </span>
                    <span className={active ? 'text-shp font-medium' : ''}>{b.tenTh}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Giới Tính */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Giới Tính</div>
            <div className="space-y-1.5">
              {GENDER_OPTIONS.map((g) => {
                const active = filters.gioiTinh === g.value;
                return (
                  <label
                    key={g.value}
                    onClick={() => updateFilter({ gioiTinh: active ? '' : g.value })}
                    className="flex items-center gap-2 cursor-pointer select-none py-0.5 hover:text-shp"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center text-[10px] shrink-0 ${
                        active ? 'bg-shp border-shp text-white' : 'bg-white border-black/25'
                      }`}
                    >
                      {active ? '✓' : ''}
                    </span>
                    <span className={active ? 'text-shp font-medium' : ''}>{g.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Phối Màu */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Phối Màu</div>
            <div className="flex flex-wrap gap-2">
              {colors.map((m) => {
                const active = filters.maMau === m.maMau;
                return (
                  <button
                    key={m.maMau}
                    type="button"
                    title={m.tenMau}
                    onClick={() => updateFilter({ maMau: active ? null : m.maMau })}
                    className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                      active ? 'ring-2 ring-shp ring-offset-1 scale-110 border-shp' : 'border-black/20'
                    }`}
                    style={{ backgroundColor: m.maHex || '#111' }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size EU */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Kích Cỡ (EU)</div>
            <div className="grid grid-cols-4 gap-1.5">
              {sizes.map((s) => {
                const active = filters.maSize === s.maSize;
                return (
                  <button
                    key={s.maSize}
                    type="button"
                    onClick={() => updateFilter({ maSize: active ? null : s.maSize })}
                    className={`py-1 rounded-[2px] text-xs border cursor-pointer transition-colors ${
                      active
                        ? 'bg-shp text-white border-shp font-medium'
                        : 'bg-white text-shp-text border-black/15 hover:border-shp hover:text-shp'
                    }`}
                  >
                    {s.sizeEu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khoảng Giá */}
          <div className="py-3.5 border-b border-black/10">
            <div className="font-medium text-shp-text mb-2.5">Khoảng Giá</div>
            <div className="flex items-center gap-1.5">
              <InputNumber
                size="small"
                placeholder="₫ TỪ"
                min={0}
                step={200000}
                className="w-full!"
                value={minInput}
                onChange={setMinInput}
              />
              <span className="text-black/30">—</span>
              <InputNumber
                size="small"
                placeholder="₫ ĐẾN"
                min={0}
                step={200000}
                className="w-full!"
                value={maxInput}
                onChange={setMaxInput}
              />
            </div>
            <Button
              type="primary"
              block
              size="small"
              className="mt-2.5 uppercase text-xs"
              onClick={() => updateFilter({ minPrice: minInput, maxPrice: maxInput })}
            >
              Áp Dụng
            </Button>
          </div>

          <Button type="primary" block className="mt-4 uppercase text-xs" onClick={resetAll}>
            Xóa Tất Cả
          </Button>
        </aside>

        {/* ===== CỘT KẾT QUẢ BÊN PHẢI ===== */}
        <div className="min-w-0">
          {/* Thông báo từ khóa tìm kiếm */}
          {filters.keyword && (
            <div className="mb-3 text-sm text-shp-text flex flex-wrap items-center gap-2">
              <span>
                Kết quả tìm kiếm cho từ khóa{' '}
                <strong className="text-shp">'{filters.keyword}'</strong> ({data.totalElements} sản phẩm)
              </span>
              <Tag closable onClose={() => updateFilter({ keyword: '' })} color="volcano">
                {filters.keyword}
              </Tag>
            </div>
          )}

          {/* Thanh sắp xếp xám đặc trưng Shopee */}
          <div className="bg-black/[0.03] px-4 py-2.5 rounded-[2px] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-black/60 mr-1">Sắp xếp theo</span>
              {[
                { key: 'popular', label: 'Phổ Biến' },
                { key: 'newest', label: 'Mới Nhất' },
                { key: 'rating', label: 'Đánh Giá Cao' },
              ].map((opt) => {
                const active = filters.sortBy === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateFilter({ sortBy: opt.key })}
                    className={`h-8 px-3.5 rounded-[2px] text-sm border-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-shp text-white'
                        : 'bg-white text-shp-text hover:text-shp shadow-[0_1px_1px_rgba(0,0,0,0.03)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <Select
                placeholder="Giá"
                value={priceSortValue}
                onChange={(val) => updateFilter({ sortBy: val })}
                className="w-44"
                size="middle"
                options={[
                  { value: 'price_asc', label: 'Giá: Thấp đến Cao' },
                  { value: 'price_desc', label: 'Giá: Cao đến Thấp' },
                ]}
              />
            </div>

            {/* Điều hướng trang nhanh góc phải */}
            <div className="flex items-center gap-3 text-xs">
              <span className="text-black/60">
                <strong className="text-shp">{currentPage}</strong>/{totalPages} ({data.totalElements} SP)
              </span>
              <div className="flex items-center">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => updateFilter({ page: filters.page - 1 })}
                  className="w-8 h-8 bg-white border border-black/10 rounded-l-[2px] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <LeftOutlined className="text-[10px]" />
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateFilter({ page: filters.page + 1 })}
                  className="w-8 h-8 bg-white border border-l-0 border-black/10 rounded-r-[2px] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RightOutlined className="text-[10px]" />
                </button>
              </div>
            </div>
          </div>

          {/* Lưới sản phẩm dày 4 cột */}
          {loading ? (
            <div className="shp-card p-6 mt-3">
              <Skeleton active paragraph={{ rows: 8 }} />
            </div>
          ) : data.items.length === 0 ? (
            <div className="shp-card py-16 mt-3">
              <Empty description="Không có mẫu giày nào khớp bộ lọc hiện tại">
                <Button type="primary" onClick={resetAll}>
                  Xóa bộ lọc
                </Button>
              </Empty>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 mt-3">
                {data.items.map((sp) => (
                  <ProductCard key={sp.maSp} product={sp} />
                ))}
              </div>
              <div className="flex justify-center mt-6">
                <Pagination
                  current={currentPage}
                  pageSize={12}
                  total={data.totalElements}
                  onChange={(p) => updateFilter({ page: p - 1 })}
                  showSizeChanger={false}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
