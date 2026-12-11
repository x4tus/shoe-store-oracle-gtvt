package com.gtvt.shoestore.dto;

import com.gtvt.shoestore.entity.ChiTietPhieuNhap;
import com.gtvt.shoestore.entity.LichSuKho;
import com.gtvt.shoestore.entity.NhanVien;
import com.gtvt.shoestore.entity.PhieuNhap;
import com.gtvt.shoestore.entity.view.VDoanhThuLoiNhuanThang;
import com.gtvt.shoestore.entity.view.VTonKhoChiTiet;
import com.gtvt.shoestore.entity.view.VTopSanPhamBanChay;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class WarehouseAndAdminDtos {

    public record SupplierRequest(
            @NotBlank(message = "Tên nhà cung cấp không được để trống")
            String tenNcc,
            String maSoThue,
            String nguoiLienHe,
            @NotBlank(message = "Số điện thoại nhà cung cấp không được để trống")
            @Pattern(regexp = "^0[0-9]{9,10}$", message = "SĐT phải gồm 10-11 chữ số bắt đầu bằng 0")
            String sdt,
            @Email(message = "Email không hợp lệ")
            String email,
            String diaChi,
            Integer trangThai
    ) {}

    public record ImportItemInput(
            @NotNull(message = "Vui lòng chọn biến thể SKU")
            Long maBt,
            @NotNull(message = "Số lượng nhập không được để trống")
            @Min(value = 1, message = "Số lượng nhập tối thiểu là 1")
            Integer soLuongNhap,
            @NotNull(message = "Đơn giá nhập không được để trống")
            @DecimalMin(value = "0", message = "Đơn giá nhập không hợp lệ")
            BigDecimal donGiaNhap
    ) {}

    public record CreateImportReceiptRequest(
            String soPhieu,
            @NotNull(message = "Vui lòng chọn nhà cung cấp")
            Long maNcc,
            String trangThai,
            String ghiChu,
            @NotEmpty(message = "Phiếu nhập phải có ít nhất 1 dòng sản phẩm")
            @Valid
            List<ImportItemInput> items
    ) {}

    public record ImportItemDetailDto(
            ChiTietPhieuNhap detail,
            String maSku,
            String tenSp,
            String tenMau,
            BigDecimal sizeEu
    ) {}

    public record ImportReceiptDetailResponse(
            PhieuNhap receipt,
            String tenNcc,
            String tenNhanVien,
            List<ImportItemDetailDto> items
    ) {}

    public record StockHistoryDto(
            LichSuKho log,
            String maSku,
            String tenSp,
            String tenMau,
            BigDecimal sizeEu
    ) {}

    public record StockAdjustmentItem(
            @NotNull(message = "Thiếu mã biến thể SKU")
            Long maBt,
            @NotNull(message = "Tồn thực tế không được để trống")
            @Min(value = 0, message = "Tồn thực tế phải >= 0")
            Integer tonThucTe
    ) {}

    public record StockAdjustmentRequest(
            @NotBlank(message = "Vui lòng nhập lý do kiểm kê / cân bằng kho")
            String lyDo,
            @NotEmpty(message = "Cần ít nhất 1 SKU có chênh lệch để cân bằng")
            @Valid
            List<StockAdjustmentItem> items
    ) {}

    public record StockAdjustmentResponse(
            String maPhieuKiemKe,
            int adjustedCount,
            int totalNetChange,
            BigDecimal totalValueDiff
    ) {}

    public record UpdateMinStockRequest(
            @NotNull(message = "Ngưỡng tồn tối thiểu không được để trống")
            @Min(value = 0, message = "Ngưỡng tồn tối thiểu phải >= 0")
            @Max(value = 9999, message = "Ngưỡng tồn tối thiểu tối đa 9999")
            Integer tonToiThieu
    ) {}

    public record AlertItemDto(
            String key,
            String severity,
            String title,
            String description,
            String targetPath,
            String statusFilter
    ) {}

    public record AdminAlertsSummaryResponse(
            Map<String, Long> orderCounts,
            long pendingRefundCount,
            long lowStockCount,
            long outOfStockCount,
            long unrepliedReviewCount,
            BigDecimal totalInventoryValue,
            long totalStockQty,
            long totalSkuCount,
            List<AlertItemDto> alerts
    ) {}

    public record BulkOrderActionRequest(
            @NotEmpty(message = "Vui lòng chọn ít nhất 1 đơn hàng")
            List<Long> orderIds
    ) {}

    public record StaffRequest(
            @NotBlank(message = "Mã nhân viên không được để trống")
            String maCodeNv,
            @NotBlank(message = "Họ tên không được để trống")
            String hoTen,
            String gioiTinh,
            LocalDate ngaySinh,
            @NotBlank(message = "Số điện thoại không được để trống")
            @Pattern(regexp = "^0[0-9]{9,10}$", message = "SĐT không hợp lệ")
            String sdt,
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email,
            @Pattern(regexp = "^[0-9]{12}$", message = "CCCD phải gồm đúng 12 chữ số")
            String cccd,
            @NotBlank(message = "Chức vụ không được để trống")
            String chucVu,
            @NotNull(message = "Lương cơ bản không được để trống")
            @DecimalMin(value = "0", message = "Lương cơ bản phải >= 0")
            BigDecimal luongCoBan,
            LocalDate ngayVaoLam,
            Long maQuanLy,
            String trangThai,
            String initialPassword
    ) {}

    public record StaffDetailDto(
            NhanVien staff,
            String roleCode,
            Integer accountActive
    ) {}

    public record DashboardOverviewResponse(
            BigDecimal tongDoanhThuThuan,
            BigDecimal tongLoiNhuanGop,
            BigDecimal bienLoiNhuanTrungBinhPct,
            long tongDonHoanThanh,
            long donChoXacNhan,
            long donDangGiao,
            long soSkuSapHetHang,
            long tongKhachHang,
            List<VDoanhThuLoiNhuanThang> monthlyProfits,
            List<VTopSanPhamBanChay> topProducts,
            List<Map<String, Object>> salesRollup,
            List<VTonKhoChiTiet> lowStockAlerts
    ) {}
}
