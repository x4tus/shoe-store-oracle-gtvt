package com.gtvt.shoestore.controller;

import com.gtvt.shoestore.common.ApiResponse;
import com.gtvt.shoestore.common.PageResponse;
import com.gtvt.shoestore.dto.CatalogDtos.*;
import com.gtvt.shoestore.entity.*;
import com.gtvt.shoestore.entity.view.VSanPhamWeb;
import com.gtvt.shoestore.entity.view.VTopSanPhamBanChay;
import com.gtvt.shoestore.security.UserPrincipal;
import com.gtvt.shoestore.service.CatalogAndReviewService;
import com.gtvt.shoestore.service.MediaStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CatalogAndReviewController {

    private final CatalogAndReviewService catalogService;
    private final MediaStorageService mediaStorageService;

    // =========================================================================
    // PUBLIC CATALOG ENDPOINTS
    // =========================================================================

    @GetMapping("/api/public/categories/tree")
    public ApiResponse<List<CategoryTreeDto>> getCategoryTree() {
        return ApiResponse.ok(catalogService.getCategoryTree());
    }

    @GetMapping("/api/public/categories/hierarchy")
    public ApiResponse<List<Map<String, Object>>> getCategoryHierarchyOracle() {
        return ApiResponse.ok(catalogService.getOracleCategoryHierarchy());
    }

    @GetMapping("/api/public/brands")
    public ApiResponse<List<ThuongHieu>> getBrands() {
        return ApiResponse.ok(catalogService.getActiveBrands());
    }

    @GetMapping("/api/public/colors")
    public ApiResponse<List<MauSac>> getColors() {
        return ApiResponse.ok(catalogService.getAllColors());
    }

    @GetMapping("/api/public/sizes")
    public ApiResponse<List<KichCo>> getSizes() {
        return ApiResponse.ok(catalogService.getAllSizes());
    }

    @GetMapping("/api/public/products/top-selling")
    public ApiResponse<List<VTopSanPhamBanChay>> getTopSelling() {
        return ApiResponse.ok(catalogService.getTopSelling());
    }

    @GetMapping("/api/public/products")
    public ApiResponse<PageResponse<VSanPhamWeb>> searchProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String thuongHieuSlug,
            @RequestParam(required = false) String danhMucSlug,
            @RequestParam(required = false) String gioiTinh,
            @RequestParam(required = false) Long maMau,
            @RequestParam(required = false) Long maSize,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer noiBat,
            @RequestParam(defaultValue = "newest") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ApiResponse.ok(catalogService.searchProducts(
                keyword, thuongHieuSlug, danhMucSlug, gioiTinh, maMau, maSize,
                minPrice, maxPrice, noiBat, false, sortBy, page, size
        ));
    }

    @GetMapping("/api/public/products/{slug}")
    public ApiResponse<ProductDetailResponse> getProductBySlug(@PathVariable String slug) {
        return ApiResponse.ok(catalogService.getProductDetailBySlug(slug, true));
    }

    // =========================================================================
    // CUSTOMER REVIEW ENDPOINTS
    // =========================================================================

    @PostMapping("/api/customer/reviews")
    public ApiResponse<DanhGiaSp> createReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReviewRequest req
    ) {
        return ApiResponse.ok("Gửi đánh giá thành công", catalogService.createReview(principal.getMaKh(), req));
    }

    @PostMapping(value = "/api/customer/reviews/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Map<String, String>> uploadReviewImage(@RequestParam("file") MultipartFile file) {
        var res = mediaStorageService.uploadImage(file, "reviews");
        return ApiResponse.ok(Map.of("url", res.url()));
    }

    // =========================================================================
    // ADMIN CATALOG, VARIANTS, IMAGES & REVIEWS
    // =========================================================================

    @GetMapping("/api/admin/brands")
    public ApiResponse<List<ThuongHieu>> listBrandsAdmin() {
        return ApiResponse.ok(catalogService.getAllBrandsAdmin());
    }

    @PostMapping("/api/admin/brands")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<ThuongHieu> createBrand(@Valid @RequestBody BrandRequest req) {
        return ApiResponse.ok("Thêm thương hiệu thành công", catalogService.saveBrand(null, req));
    }

    @PutMapping("/api/admin/brands/{maTh}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<ThuongHieu> updateBrand(@PathVariable Long maTh, @Valid @RequestBody BrandRequest req) {
        return ApiResponse.ok("Cập nhật thương hiệu thành công", catalogService.saveBrand(maTh, req));
    }

    @GetMapping("/api/admin/categories")
    public ApiResponse<List<DanhMuc>> listCategoriesAdmin() {
        return ApiResponse.ok(catalogService.getAllCategoriesAdmin());
    }

    @PostMapping("/api/admin/categories")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<DanhMuc> createCategory(@Valid @RequestBody CategoryRequest req) {
        return ApiResponse.ok("Thêm danh mục thành công", catalogService.saveCategory(null, req));
    }

    @PutMapping("/api/admin/categories/{maDm}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<DanhMuc> updateCategory(@PathVariable Long maDm, @Valid @RequestBody CategoryRequest req) {
        return ApiResponse.ok("Cập nhật danh mục thành công", catalogService.saveCategory(maDm, req));
    }

    @PostMapping("/api/admin/colors")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<MauSac> createColor(@Valid @RequestBody ColorRequest req) {
        return ApiResponse.ok("Thêm màu sắc thành công", catalogService.saveColor(null, req));
    }

    @PutMapping("/api/admin/colors/{maMau}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<MauSac> updateColor(@PathVariable Long maMau, @Valid @RequestBody ColorRequest req) {
        return ApiResponse.ok("Cập nhật màu sắc thành công", catalogService.saveColor(maMau, req));
    }

    @PostMapping("/api/admin/sizes")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<KichCo> createSize(@Valid @RequestBody SizeRequest req) {
        return ApiResponse.ok("Thêm kích cỡ thành công", catalogService.saveSize(null, req));
    }

    @PutMapping("/api/admin/sizes/{maSize}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<KichCo> updateSize(@PathVariable Long maSize, @Valid @RequestBody SizeRequest req) {
        return ApiResponse.ok("Cập nhật kích cỡ thành công", catalogService.saveSize(maSize, req));
    }

    @GetMapping("/api/admin/products")
    public ApiResponse<PageResponse<VSanPhamWeb>> listProductsAdmin(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String thuongHieuSlug,
            @RequestParam(required = false) String danhMucSlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(catalogService.searchProducts(
                keyword, thuongHieuSlug, danhMucSlug, null, null, null,
                null, null, null, true, "newest", page, size
        ));
    }

    @GetMapping("/api/admin/products/{maSp}")
    public ApiResponse<ProductDetailResponse> getProductDetailAdmin(@PathVariable Long maSp) {
        return ApiResponse.ok(catalogService.getProductDetailForAdmin(maSp));
    }

    @PostMapping("/api/admin/products")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<SanPham> createProduct(@Valid @RequestBody ProductRequest req) {
        return ApiResponse.ok("Tạo sản phẩm thành công", catalogService.saveProduct(null, req));
    }

    @PutMapping("/api/admin/products/{maSp}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<SanPham> updateProduct(@PathVariable Long maSp, @Valid @RequestBody ProductRequest req) {
        return ApiResponse.ok("Cập nhật sản phẩm thành công", catalogService.saveProduct(maSp, req));
    }

    @PostMapping("/api/admin/products/{maSp}/variants")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<BienTheSp> createVariant(
            @PathVariable Long maSp,
            @Valid @RequestBody VariantRequest req
    ) {
        return ApiResponse.ok("Thêm biến thể SKU thành công", catalogService.saveVariant(maSp, null, req));
    }

    @PutMapping("/api/admin/products/{maSp}/variants/{maBt}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<BienTheSp> updateVariant(
            @PathVariable Long maSp,
            @PathVariable Long maBt,
            @Valid @RequestBody VariantRequest req
    ) {
        return ApiResponse.ok("Cập nhật biến thể SKU thành công", catalogService.saveVariant(maSp, maBt, req));
    }

    @PostMapping("/api/admin/products/{maSp}/variants/matrix")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<List<BienTheSp>> generateVariantMatrix(
            @PathVariable Long maSp,
            @Valid @RequestBody VariantMatrixRequest req
    ) {
        List<BienTheSp> created = catalogService.generateVariantMatrix(maSp, req);
        return ApiResponse.ok("Đã sinh tự động " + created.size() + " biến thể SKU mới", created);
    }

    @PostMapping(value = "/api/admin/products/{maSp}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<List<HinhAnhSp>> uploadProductImages(
            @PathVariable Long maSp,
            @RequestParam(required = false) Long maMau,
            @RequestParam("files") List<MultipartFile> files
    ) {
        return ApiResponse.ok("Tải ảnh lên thành công (đã đồng bộ ảnh biến thể)", catalogService.uploadProductImages(maSp, maMau, files));
    }

    @PutMapping("/api/admin/images/{maAnh}/primary")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<Void> setPrimaryImage(@PathVariable Long maAnh) {
        catalogService.setPrimaryImage(maAnh);
        return ApiResponse.ok("Đã đặt làm ảnh chính và đồng bộ sang biến thể", null);
    }

    @DeleteMapping("/api/admin/images/{maAnh}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<Void> deleteProductImage(@PathVariable Long maAnh) {
        catalogService.deleteProductImage(maAnh);
        return ApiResponse.ok("Đã xóa hình ảnh", null);
    }

    @GetMapping("/api/admin/reviews")
    public ApiResponse<List<ReviewDetailDto>> listReviewsAdmin() {
        return ApiResponse.ok(catalogService.getAllReviewsAdmin());
    }

    @PutMapping("/api/admin/reviews/{maDg}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'BAN_HANG')")
    public ApiResponse<DanhGiaSp> replyReview(
            @PathVariable Long maDg,
            @RequestBody AdminReplyReviewRequest req
    ) {
        return ApiResponse.ok("Đã cập nhật phản hồi đánh giá", catalogService.replyOrToggleReview(maDg, req));
    }
}
