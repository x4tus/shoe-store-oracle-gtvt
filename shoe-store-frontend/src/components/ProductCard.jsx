import React from 'react';
import { Link } from 'react-router-dom';
import { StarFilled } from '@ant-design/icons';
import { FALLBACK_SHOE_IMG } from '../utils/format';

const fmtNum = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n || 0)));

export default function ProductCard({ product }) {
  const minPrice = Number(product.giaBanThapNhat ?? product.giaNiemYet ?? 0);
  const listPrice = Number(product.giaNiemYet ?? minPrice);
  const discountPct =
    listPrice > minPrice && listPrice > 0
      ? Math.round(((listPrice - minPrice) / listPrice) * 100)
      : 0;
  const outOfStock = Number(product.tongTonKho || 0) <= 0;
  const rating = Number(product.diemSaoTb || 5);
  const reviewCount = Number(product.soLuotDanhGia || 0);

  return (
    <Link
      to={`/san-pham/${product.slug}`}
      className="group relative flex flex-col bg-white rounded-[2px] border border-transparent hover:border-shp hover:-translate-y-[1px] shadow-[0_1px_2px_0_rgba(0,0,0,0.06)] hover:shadow-[0_2px_10px_0_rgba(0,0,0,0.08)] transition-all duration-150 overflow-hidden"
    >
      {/* Ảnh sản phẩm vuông */}
      <div className="relative aspect-square bg-[#fafafa] overflow-hidden">
        <img
          src={product.anhDaiDien || FALLBACK_SHOE_IMG}
          alt={product.tenSp}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_SHOE_IMG;
          }}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
            outOfStock ? 'opacity-65' : ''
          }`}
        />

        {/* Nhãn "Yêu thích" kiểu Shopee */}
        {product.noiBat === 1 && (
          <span className="absolute top-2.5 left-0 bg-shp text-white text-[10px] font-medium px-1.5 py-[2px] rounded-r-[2px] shadow-xs">
            Yêu thích
          </span>
        )}

        {/* Cờ giảm giá góc phải trên */}
        {discountPct > 0 && (
          <div className="shp-discount-flag">
            <div className="text-[11px] font-bold text-shp leading-tight">{discountPct}%</div>
            <div className="text-[9px] font-medium text-white uppercase leading-tight">GIẢM</div>
          </div>
        )}

        {/* Dải Freeship góc dưới ảnh */}
        {minPrice >= 2000000 && !outOfStock && (
          <span className="absolute bottom-0 left-0 bg-shp-green text-white text-[10px] font-medium px-1.5 py-[2px]">
            FREESHIP XTRA
          </span>
        )}

        {/* Lớp phủ tròn "Bán hết" chính giữa ảnh chuẩn Shopee */}
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/15">
            <span className="w-[56%] aspect-square rounded-full bg-black/65 text-white text-base sm:text-lg font-medium flex items-center justify-center text-center shadow-md">
              Bán hết
            </span>
          </div>
        )}
      </div>

      {/* Nội dung thẻ */}
      <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1.5">
          <h3 className="text-[13px] leading-[18px] font-normal text-shp-text line-clamp-2 min-h-[36px] m-0">
            {product.tenSp}
          </h3>

          {/* Nhãn phụ thương hiệu & số màu */}
          <div className="flex flex-wrap items-center gap-1 min-h-[18px]">
            {product.tenTh && (
              <span className="text-[10px] leading-4 px-1 border border-shp text-shp rounded-[1px]">
                {product.tenTh}
              </span>
            )}
            {Number(product.soMauSac || 0) > 1 && (
              <span className="text-[10px] leading-4 px-1 bg-[#f5f5f5] text-shp-muted rounded-[1px]">
                {product.soMauSac} màu
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1.5 pt-0.5">
          {/* Giá tiền */}
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-shp font-medium text-[15px] leading-none">
              <span className="text-[11px] underline mr-0.5">₫</span>
              {fmtNum(minPrice)}
            </span>
            {discountPct > 0 && (
              <span className="text-[11px] text-black/35 line-through">
                ₫{fmtNum(listPrice)}
              </span>
            )}
          </div>

          {/* Sao + Lượt xem / Tồn kho */}
          <div className="flex items-center justify-between text-[11px] text-black/55">
            <span className="inline-flex items-center gap-0.5">
              <StarFilled className="text-shp-yellow text-[10px]" />
              <span>{rating.toFixed(1)}</span>
              {reviewCount > 0 && <span className="text-black/40">({reviewCount})</span>}
            </span>
            <span className="truncate">
              {Number(product.luotXem || 0) > 0 ? `${product.luotXem} lượt xem` : `Kho: ${product.tongTonKho || 0}`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
