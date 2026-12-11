/**
 * PageHeader — tiêu đề trang chuẩn Seller Centre cho các trang admin.
 * API: <PageHeader title subtitle extra>{children}</PageHeader>
 *  - title: tiêu đề chính (20px, medium)
 *  - subtitle: mô tả phụ màu xám
 *  - extra: các nút hành động bên phải
 *  - children: nội dung phụ (vd: Tabs) hiển thị bên dưới
 */
export default function PageHeader({ title, subtitle, extra, children }) {
  return (
    <div className="mb-4 rounded-[2px] border border-[#e8e8e8] bg-white px-5 pt-4 pb-0 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className={`flex flex-wrap items-start justify-between gap-3 ${children ? 'pb-2' : 'pb-4'}`}>
        <div className="min-w-0">
          {title && (
            <h1 className="m-0 text-[20px] font-medium leading-7 text-[#222]">{title}</h1>
          )}
          {subtitle && (
            <div className="mt-1 text-[13px] leading-5 text-[#757575]">{subtitle}</div>
          )}
        </div>
        {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
      </div>
      {children && <div className="-mb-px">{children}</div>}
    </div>
  );
}
