package com.gtvt.shoestore.dto;

import com.gtvt.shoestore.entity.HinhAnhSp;
import com.gtvt.shoestore.entity.view.VSanPhamWeb;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class CatalogDtos {

    public record BrandRequest(
            @NotBlank(message = "Tên thương hiệu không được để trống")
            String tenTh,
            String slug,
            String quocGia,
            String logoUrl,
            String moTa,
            Integer trangThai
    ) {}

    public record CategoryRequest(
            @NotBlank(message = "Tên danh mục không được để trống")
            String tenDm,
            String slug,
            Long maDmCha,
            String hinhAnhUrl,
            Integer thuTu,
            String moTa,
            Integer trangThai
    ) {}

    public record CategoryTreeDto(
            Long maDm,
            String tenDm,
            String slug,
            Long maDmCha,
            String hinhAnhUrl,
            Integer thuTu,
            List<CategoryTreeDto> children
    ) {}

    public record ColorRequest(
            @NotBlank(message = "Tên màu không được để trống")
            String tenMau,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Mã màu HEX phải có dạng #RRGGBB")
            String maHex
    ) {}

    public record SizeRequest(
            @NotNull(message = "Size EU không được để trống")
            BigDecimal sizeEu,
            BigDecimal sizeUs,
            BigDecimal chieuDaiCm
    ) {}

    public record ProductRequest(
            @NotBlank(message = "Mã sản phẩm không được để trống")
            String maCodeSp,
            @NotBlank(message = "Tên sản phẩm không được để trống")
            String tenSp,
            String slug,
            @NotNull(message = "Vui lòng chọn thương hiệu")
            Long maTh,
            @NotNull(message = "Vui lòng chọn danh mục")
            Long maDm,
            String gioiTinh,
            String chatLieu,
            @NotNull(message = "Giá niêm yết không được để trống")
            @DecimalMin(value = "1000", message = "Giá niêm yết phải lớn hơn 0")
            BigDecimal giaNiemYet,
            Integer noiBat,
            String moTa,
            String trangThai
    ) {}

    public record VariantRequest(
            String maSku,
            @NotNull(message = "Vui lòng chọn màu sắc")
            Long maMau,
            @NotNull(message = "Vui lòng chọn kích cỡ")
            Long maSize,
            @NotNull(message = "Giá bán không được để trống")
            @DecimalMin(value = "1000", message = "Giá bán phải lớn hơn 0")
            BigDecimal giaBan,
            Integer tonToiThieu,
            Integer trangThai
    ) {}

    public record VariantMatrixRequest(
            @NotEmpty(message = "Vui lòng chọn ít nhất 1 màu sắc")
            List<Long> maMaus,
            @NotEmpty(message = "Vui lòng chọn ít nhất 1 kích cỡ")
            List<Long> maSizes,
            @NotNull(message = "Giá bán mặc định không được để trống")
            @DecimalMin(value = "1000", message = "Giá bán phải lớn hơn 0")
            BigDecimal giaBan,
            Integer tonToiThieu
    ) {}

    public record VariantDetailDto(
            Long maBt,
            String maSku,
            Long maSp,
            Long maMau,
            String tenMau,
            String maHex,
            Long maSize,
            BigDecimal sizeEu,
            BigDecimal sizeUs,
            BigDecimal chieuDaiCm,
            BigDecimal giaNhap,
            BigDecimal giaBan,
            Integer soLuongTon,
            Integer tonToiThieu,
            String anhUrl,
            Integer trangThai
    ) {}

    public record ReviewDetailDto(
            Long maDg,
            Long maSp,
            String tenSp,
            Long maKh,
            String tenKhachHang,
            String hangThanhVien,
            Long maCtdh,
            Integer soSao,
            String noiDung,
            String hinhAnhUrl,
            String phanHoiShop,
            Integer trangThai,
            LocalDateTime ngayTao
    ) {}

    public record ProductDetailResponse(
            VSanPhamWeb summary,
            String chatLieu,
            String moTa,
            List<VariantDetailDto> variants,
            List<HinhAnhSp> images,
            List<ReviewDetailDto> reviews
    ) {}

    public record CreateReviewRequest(
            @NotNull(message = "Thiếu mã sản phẩm")
            Long maSp,
            Long maCtdh,
            @NotNull(message = "Vui lòng chọn số sao đánh giá")
            @Min(value = 1, message = "Số sao từ 1 đến 5")
            @Max(value = 5, message = "Số sao từ 1 đến 5")
            Integer soSao,
            String noiDung,
            String hinhAnhUrl
    ) {}

    public record AdminReplyReviewRequest(
            String phanHoiShop,
            Integer trangThai
    ) {}
}
