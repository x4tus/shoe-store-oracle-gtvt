package com.gtvt.shoestore.dto;

import com.gtvt.shoestore.entity.ChiTietDh;
import com.gtvt.shoestore.entity.DonHang;
import com.gtvt.shoestore.entity.LichSuDonHang;
import com.gtvt.shoestore.entity.ThanhToan;
import com.gtvt.shoestore.entity.view.VDonHangTongHop;
import com.gtvt.shoestore.entity.view.VGioHangChiTiet;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class OrderAndCartDtos {

    public record AddCartItemRequest(
            @NotNull(message = "Vui lòng chọn biến thể giày (Màu/Size)")
            Long maBt,
            @NotNull(message = "Số lượng không được để trống")
            @Min(value = 1, message = "Số lượng tối thiểu là 1")
            @Max(value = 99, message = "Số lượng tối đa là 99")
            Integer soLuong
    ) {}

    public record UpdateCartQtyRequest(
            @NotNull(message = "Số lượng không được để trống")
            @Min(value = 1, message = "Số lượng tối thiểu là 1")
            @Max(value = 99, message = "Số lượng tối đa là 99")
            Integer soLuong
    ) {}

    public record SwitchCartVariantRequest(
            @NotNull(message = "Vui lòng chọn phân loại mới")
            Long maBt,
            @Min(value = 1, message = "Số lượng tối thiểu là 1")
            @Max(value = 99, message = "Số lượng tối đa là 99")
            Integer soLuong
    ) {}

    public record BatchRemoveCartItemsRequest(
            @NotEmpty(message = "Danh sách sản phẩm cần xóa không được để trống")
            List<Long> ids
    ) {}

    public record CartItemDto(
            Long maCtgh,
            Long maGh,
            Long maKh,
            String sessionId,
            Long maBt,
            String maSku,
            Long maSp,
            String tenSp,
            String slug,
            String tenMau,
            String maHex,
            BigDecimal sizeEu,
            String anhUrl,
            BigDecimal donGiaHienTai,
            BigDecimal giaNiemYet,
            Integer soLuong,
            BigDecimal tamTinh,
            Integer soLuongTon,
            Integer coTheMua,
            String tenTh,
            String thuongHieuSlug,
            String tenDm,
            String danhMucSlug
    ) {}

    public record CartSummaryResponse(
            List<CartItemDto> items,
            int tongSoLuong,
            BigDecimal tongTamTinh,
            boolean coSanPhamKhongHopLe
    ) {}

    public record CheckoutItemInput(
            @NotNull(message = "Thiếu mã biến thể")
            Long maBt,
            @NotNull(message = "Thiếu số lượng")
            @Min(value = 1, message = "Số lượng tối thiểu là 1")
            @Max(value = 99, message = "Số lượng tối đa là 99")
            Integer soLuong
    ) {}

    public record QuoteRequest(
            @NotEmpty(message = "Danh sách sản phẩm trống")
            @Valid
            List<CheckoutItemInput> items,
            String maCodeKm,
            String hinhThucMua
    ) {}

    public record QuoteResponse(
            BigDecimal tienHang,
            BigDecimal tienGiam,
            BigDecimal phiVanChuyen,
            BigDecimal tongThanhToan,
            String maCodeApDung,
            String thongBaoKhuyenMai
    ) {}

    public record OnlineCheckoutRequest(
            @Valid
            List<CheckoutItemInput> items,
            Boolean fromCart,
            List<Long> selectedCartItemIds,
            Long maDc,
            String tenNguoiNhan,
            String sdtNguoiNhan,
            String emailNguoiNhan,
            String diaChiGiaoHang,
            String maCodeKm,
            String phuongThucTt,
            String ghiChu
    ) {}

    public record PosCheckoutRequest(
            @NotEmpty(message = "Hóa đơn chưa có sản phẩm nào")
            @Valid
            List<CheckoutItemInput> items,
            Long maKh,
            String tenKhachLe,
            String sdtKhachLe,
            String maCodeKm,
            @NotBlank(message = "Vui lòng chọn phương thức thanh toán")
            String phuongThucTt,
            String maGiaoDich,
            String ghiChu
    ) {}

    public record QuickCreatePosCustomerRequest(
            @NotBlank(message = "Họ tên khách hàng không được để trống")
            String hoTen,
            @NotBlank(message = "Số điện thoại không được để trống")
            @Pattern(regexp = "^0[0-9]{9,10}$", message = "Số điện thoại phải gồm 10-11 chữ số bắt đầu bằng 0")
            String sdt,
            String gioiTinh
    ) {}

    public record CancelOrderRequest(
            @NotBlank(message = "Vui lòng nhập lý do hủy đơn hàng")
            String lyDoHuy
    ) {}

    public record AdminUpdateOrderStatusRequest(
            @NotBlank(message = "Trạng thái mới không được để trống")
            String trangThaiMoi,
            String lyDo,
            String donViVanChuyen,
            String maVanDon
    ) {}

    public record RecordPaymentRequest(
            @NotBlank(message = "Phương thức thanh toán không được để trống")
            String phuongThuc,
            @NotNull(message = "Số tiền không được để trống")
            @DecimalMin(value = "1000", message = "Số tiền phải lớn hơn 0")
            BigDecimal soTien,
            String loaiGiaoDich,
            String maGiaoDich,
            String ghiChu
    ) {}

    public record SimulateGatewayCallbackRequest(
            @NotBlank(message = "Thiếu mã đơn hàng")
            String maCodeDh,
            String phuongThuc
    ) {}

    public record OrderItemDetailDto(
            ChiTietDh item,
            String maSku,
            Long maSp,
            String slug,
            boolean daDanhGia
    ) {}

    public record OrderTimelineEntryDto(
            Long maLsdh,
            Long maDh,
            String trangThaiCu,
            String trangThaiMoi,
            Long maTkThaoTac,
            String tenNguoiThaoTac,
            String chucVuNguoiThaoTac,
            String ghiChu,
            java.time.LocalDateTime thoiGian
    ) {}

    public record AvailableVoucherDto(
            Long maKm,
            String maCode,
            String tenKm,
            String moTa,
            String loaiGiam,
            BigDecimal giaTriGiam,
            BigDecimal giamToiDa,
            BigDecimal donToiThieu,
            Integer gioiHanMoiKhach,
            LocalDate ngayBatDau,
            LocalDate ngayKetThuc,
            java.time.LocalDateTime hetHanLuc,
            Integer soLuongToiDa,
            Integer soLuongDaDung,
            Integer soLuongConLai,
            Integer trangThai,
            boolean chiDanhChoKhachMoi,
            Integer soNgayTaiKhoanToiDa,
            int daDungCuaToi,
            int conLuotCuaToi,
            boolean duDieuKien,
            String lyDoKhongDuDieuKien
    ) {}

    public record OrderDetailResponse(
            DonHang order,
            VDonHangTongHop summary,
            List<OrderItemDetailDto> items,
            List<LichSuDonHang> timeline,
            List<OrderTimelineEntryDto> timelineEntries,
            List<ThanhToan> payments,
            String vietQrUrl,
            String vnpayPaymentUrl
    ) {}

    public record VnpayReturnResponse(
            boolean verified,
            boolean paid,
            String responseCode,
            String message,
            Long maDh,
            String maCodeDh,
            BigDecimal amount,
            String bankCode,
            String transactionNo,
            String payDate
    ) {}

    public record VoucherRequest(
            @NotBlank(message = "Mã code không được để trống")
            String maCode,
            @NotBlank(message = "Tên chương trình khuyến mãi không được để trống")
            String tenKm,
            String moTa,
            @NotBlank(message = "Loại giảm không được để trống")
            String loaiGiam,
            @NotNull(message = "Giá trị giảm không được để trống")
            @DecimalMin(value = "1", message = "Giá trị giảm phải > 0")
            BigDecimal giaTriGiam,
            BigDecimal giamToiDa,
            BigDecimal donToiThieu,
            Integer gioiHanMoiKhach,
            @NotNull(message = "Ngày bắt đầu không được để trống")
            LocalDate ngayBatDau,
            @NotNull(message = "Ngày kết thúc không được để trống")
            LocalDate ngayKetThuc,
            @NotNull(message = "Số lượng phát hành không được để trống")
            @Min(value = 1, message = "Số lượng phát hành tối thiểu là 1")
            Integer soLuongToiDa,
            Integer trangThai
    ) {}
}
