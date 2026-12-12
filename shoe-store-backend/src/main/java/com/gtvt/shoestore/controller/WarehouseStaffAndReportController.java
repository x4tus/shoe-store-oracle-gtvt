package com.gtvt.shoestore.controller;

import com.gtvt.shoestore.common.ApiResponse;
import com.gtvt.shoestore.dto.WarehouseAndAdminDtos.*;
import com.gtvt.shoestore.entity.BienTheSp;
import com.gtvt.shoestore.entity.NhaCungCap;
import com.gtvt.shoestore.entity.view.VDonHangTongHop;
import com.gtvt.shoestore.entity.view.VThongKeKhachHang;
import com.gtvt.shoestore.entity.view.VTonKhoChiTiet;
import com.gtvt.shoestore.security.UserPrincipal;
import com.gtvt.shoestore.service.CartAndOrderService;
import com.gtvt.shoestore.service.WarehouseStaffAndReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class WarehouseStaffAndReportController {

    private final WarehouseStaffAndReportService adminService;
    private final CartAndOrderService cartAndOrderService;

    // =========================================================================
    // 1. PHÂN HỆ KHO HÀNG (/api/admin/warehouse/**)
    // =========================================================================

    @GetMapping("/api/admin/warehouse/suppliers")
    public ApiResponse<List<NhaCungCap>> listSuppliers() {
        return ApiResponse.ok(adminService.getAllSuppliers());
    }

    @PostMapping("/api/admin/warehouse/suppliers")
    public ApiResponse<NhaCungCap> createSupplier(@Valid @RequestBody SupplierRequest req) {
        return ApiResponse.ok("Thêm nhà cung cấp thành công", adminService.saveSupplier(null, req));
    }

    @PutMapping("/api/admin/warehouse/suppliers/{maNcc}")
    public ApiResponse<NhaCungCap> updateSupplier(@PathVariable Long maNcc, @Valid @RequestBody SupplierRequest req) {
        return ApiResponse.ok("Cập nhật nhà cung cấp thành công", adminService.saveSupplier(maNcc, req));
    }

    @GetMapping("/api/admin/warehouse/imports")
    public ApiResponse<List<ImportReceiptDetailResponse>> listImports() {
        return ApiResponse.ok(adminService.listImportReceipts());
    }

    @GetMapping("/api/admin/warehouse/imports/{maPn}")
    public ApiResponse<ImportReceiptDetailResponse> getImportDetail(@PathVariable Long maPn) {
        return ApiResponse.ok(adminService.getImportReceiptById(maPn));
    }

    @PostMapping("/api/admin/warehouse/imports")
    public ApiResponse<ImportReceiptDetailResponse> createImport(
            @AuthenticationPrincipal UserPrincipal staff,
            @Valid @RequestBody CreateImportReceiptRequest req
    ) {
        return ApiResponse.ok("Lập phiếu nhập kho thành công", adminService.createImportReceipt(staff, req));
    }

    @PutMapping("/api/admin/warehouse/imports/{maPn}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'THU_KHO')")
    public ApiResponse<ImportReceiptDetailResponse> updateImportStatus(
            @AuthenticationPrincipal UserPrincipal staff,
            @PathVariable Long maPn,
            @RequestParam String trangThai
    ) {
        return ApiResponse.ok("Cập nhật trạng thái phiếu nhập thành công", adminService.updateImportReceiptStatus(staff, maPn, trangThai));
    }

    @GetMapping("/api/admin/warehouse/inventory")
    public ApiResponse<List<VTonKhoChiTiet>> listInventory(
            @RequestParam(required = false) String tinhTrangKho,
            @RequestParam(required = false) String keyword
    ) {
        return ApiResponse.ok(adminService.listInventory(tinhTrangKho, keyword));
    }

    @GetMapping("/api/admin/warehouse/stock-history")
    public ApiResponse<List<StockHistoryDto>> listStockHistory(
            @RequestParam(required = false) Long maBt,
            @RequestParam(required = false) String loaiBienDong
    ) {
        return ApiResponse.ok(adminService.listStockHistory(maBt, loaiBienDong));
    }

    @GetMapping("/api/admin/warehouse/stock-audit")
    public ApiResponse<List<Map<String, Object>>> getStockAudit() {
        return ApiResponse.ok(adminService.getStockAuditReconciliation());
    }

    @PostMapping("/api/admin/warehouse/stock-adjust")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'THU_KHO')")
    public ApiResponse<StockAdjustmentResponse> adjustStock(
            @AuthenticationPrincipal UserPrincipal staff,
            @Valid @RequestBody StockAdjustmentRequest req
    ) {
        return ApiResponse.ok("Đã cân bằng tồn kho & ghi thẻ kho kiểm kê thành công", adminService.adjustStock(staff, req));
    }

    @PatchMapping("/api/admin/warehouse/variants/{maBt}/min-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'THU_KHO')")
    public ApiResponse<BienTheSp> updateMinStock(
            @PathVariable Long maBt,
            @Valid @RequestBody UpdateMinStockRequest req
    ) {
        return ApiResponse.ok("Đã cập nhật ngưỡng tồn tối thiểu", adminService.updateVariantMinStock(maBt, req.tonToiThieu()));
    }

    @GetMapping("/api/admin/alerts-summary")
    public ApiResponse<AdminAlertsSummaryResponse> getAlertsSummary(@AuthenticationPrincipal UserPrincipal staff) {
        return ApiResponse.ok(adminService.getAdminAlertsSummary(staff));
    }

    // =========================================================================
    // 2. PHÂN HỆ NHÂN SỰ, KHÁCH HÀNG & DASHBOARD BÁO CÁO LÃI LỖ
    // =========================================================================

    @GetMapping("/api/admin/staff")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<List<StaffDetailDto>> listStaff() {
        return ApiResponse.ok(adminService.listAllStaff());
    }

    @GetMapping("/api/admin/staff/hierarchy")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<List<Map<String, Object>>> getStaffHierarchy() {
        return ApiResponse.ok(adminService.getStaffHierarchyOracle());
    }

    @PostMapping("/api/admin/staff")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<StaffDetailDto> createStaff(@Valid @RequestBody StaffRequest req) {
        return ApiResponse.ok("Thêm nhân viên & cấp tài khoản thành công", adminService.saveStaff(null, req));
    }

    @PutMapping("/api/admin/staff/{maNv}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<StaffDetailDto> updateStaff(@PathVariable Long maNv, @Valid @RequestBody StaffRequest req) {
        return ApiResponse.ok("Cập nhật thông tin nhân viên thành công", adminService.saveStaff(maNv, req));
    }

    @GetMapping("/api/admin/customers")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'BAN_HANG')")
    public ApiResponse<List<VThongKeKhachHang>> listCustomerStats() {
        return ApiResponse.ok(adminService.listCustomerStatistics());
    }

    @GetMapping("/api/admin/customers/{maKh}/orders")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'BAN_HANG')")
    public ApiResponse<List<VDonHangTongHop>> listCustomerOrdersAdmin(@PathVariable Long maKh) {
        return ApiResponse.ok(cartAndOrderService.getCustomerOrders(maKh));
    }

    @PutMapping("/api/admin/customers/{maKh}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<Void> toggleCustomerStatus(@PathVariable Long maKh, @RequestParam Integer trangThai) {
        adminService.toggleCustomerStatus(maKh, trangThai);
        return ApiResponse.ok("Đã cập nhật trạng thái khách hàng", null);
    }

    @GetMapping("/api/admin/reports/dashboard")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<DashboardOverviewResponse> getDashboard() {
        return ApiResponse.ok(adminService.getDashboardOverview());
    }
}
