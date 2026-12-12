package com.gtvt.shoestore.controller;

import com.gtvt.shoestore.common.ApiResponse;
import com.gtvt.shoestore.common.PageResponse;
import com.gtvt.shoestore.dto.OrderAndCartDtos.*;
import com.gtvt.shoestore.dto.WarehouseAndAdminDtos.BulkOrderActionRequest;
import com.gtvt.shoestore.entity.KhachHang;
import com.gtvt.shoestore.entity.KhuyenMai;
import com.gtvt.shoestore.entity.view.VDonHangTongHop;
import com.gtvt.shoestore.entity.view.VTonKhoChiTiet;
import com.gtvt.shoestore.repository.view.VTonKhoChiTietRepository;
import com.gtvt.shoestore.security.UserPrincipal;
import com.gtvt.shoestore.service.CartAndOrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CartAndOrderController {

    private final CartAndOrderService orderService;
    private final VTonKhoChiTietRepository vTonKhoRepo;

    // =========================================================================
    // 1. GIỎ HÀNG ĐA THIẾT BỊ (/api/cart/**)
    // =========================================================================

    @GetMapping("/api/cart")
    public ApiResponse<CartSummaryResponse> getCart(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok(orderService.getCart(maKh, sessionId));
    }

    @PostMapping("/api/cart/items")
    public ApiResponse<CartSummaryResponse> addCartItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @Valid @RequestBody AddCartItemRequest req
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok("Đã thêm vào giỏ hàng", orderService.addToCart(maKh, sessionId, req));
    }

    @PutMapping("/api/cart/items/{maCtgh}")
    public ApiResponse<CartSummaryResponse> updateCartItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @PathVariable Long maCtgh,
            @Valid @RequestBody UpdateCartQtyRequest req
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok(orderService.updateCartItem(maKh, sessionId, maCtgh, req.soLuong()));
    }

    @PutMapping("/api/cart/items/{maCtgh}/variant")
    public ApiResponse<CartSummaryResponse> switchCartVariant(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @PathVariable Long maCtgh,
            @Valid @RequestBody SwitchCartVariantRequest req
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok("Đã cập nhật phân loại sản phẩm", orderService.switchCartVariant(maKh, sessionId, maCtgh, req));
    }

    @PostMapping("/api/cart/items/remove-batch")
    public ApiResponse<CartSummaryResponse> removeCartItemsBatch(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @Valid @RequestBody BatchRemoveCartItemsRequest req
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok("Đã xóa các sản phẩm đã chọn", orderService.removeCartItemsBatch(maKh, sessionId, req.ids()));
    }

    @DeleteMapping("/api/cart/items/{maCtgh}")
    public ApiResponse<CartSummaryResponse> removeCartItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @PathVariable Long maCtgh
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok("Đã xóa khỏi giỏ hàng", orderService.removeCartItem(maKh, sessionId, maCtgh));
    }

    @DeleteMapping("/api/cart")
    public ApiResponse<Void> clearCart(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        orderService.clearCart(maKh, sessionId);
        return ApiResponse.ok("Đã làm trống giỏ hàng", null);
    }

    @PostMapping("/api/cart/merge")
    public ApiResponse<CartSummaryResponse> mergeCart(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId
    ) {
        Long maKh = principal != null ? principal.getMaKh() : null;
        return ApiResponse.ok(orderService.mergeGuestCart(maKh, sessionId));
    }

    // =========================================================================
    // 2. VOUCHER, BÁO GIÁ, ĐẶT HÀNG ONLINE (MEMBER + GUEST) & TRA CỨU ĐƠN
    // =========================================================================

    @GetMapping("/api/public/vouchers/available")
    public ApiResponse<List<AvailableVoucherDto>> listAvailableVouchers(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(orderService.getAvailableVouchers(principal));
    }

    @PostMapping("/api/public/checkout/quote")
    public ApiResponse<QuoteResponse> quoteCheckout(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody QuoteRequest req
    ) {
        return ApiResponse.ok(orderService.quoteOrder(principal, req));
    }

    @PostMapping("/api/public/orders/checkout")
    public ApiResponse<OrderDetailResponse> checkoutOnline(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = "X-Cart-Session-Id", required = false) String sessionId,
            @Valid @RequestBody OnlineCheckoutRequest req,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok("Đặt hàng thành công", orderService.checkoutOnline(principal, sessionId, req, httpRequest));
    }

    @GetMapping("/api/public/payments/vnpay-config")
    public ApiResponse<Map<String, Object>> vnpayConfig() {
        return ApiResponse.ok(orderService.getVnpayPublicConfig());
    }

    @PostMapping("/api/public/payments/vnpay-url/{maDh}")
    public ApiResponse<Map<String, String>> createVnpayUrl(
            @PathVariable Long maDh,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.ok(orderService.createVnpayUrlForOrder(maDh, httpRequest));
    }

    @GetMapping("/api/public/payments/vnpay-return")
    public ApiResponse<VnpayReturnResponse> vnpayReturn(@RequestParam Map<String, String> params) {
        return ApiResponse.ok(orderService.handleVnpayReturn(params));
    }

    @GetMapping("/api/public/payments/vnpay-ipn")
    public Map<String, String> vnpayIpn(@RequestParam Map<String, String> params) {
        return orderService.handleVnpayIpn(params);
    }

    @PostMapping("/api/public/payments/simulate-callback")
    public ApiResponse<OrderDetailResponse> simulateGatewayPayment(@Valid @RequestBody SimulateGatewayCallbackRequest req) {
        return ApiResponse.ok("Thanh toán trực tuyến thành công", orderService.simulateGatewayPayment(req));
    }

    @GetMapping("/api/public/orders/lookup")
    public ApiResponse<OrderDetailResponse> lookupOrder(
            @RequestParam String maCodeDh,
            @RequestParam String sdt
    ) {
        return ApiResponse.ok(orderService.lookupGuestOrder(maCodeDh, sdt));
    }

    // =========================================================================
    // 3. ĐƠN HÀNG CỦA KHÁCH THÀNH VIÊN (/api/customer/orders/**)
    // =========================================================================

    @GetMapping("/api/customer/orders")
    public ApiResponse<List<VDonHangTongHop>> myOrders(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(orderService.getCustomerOrders(principal.getMaKh()));
    }

    @GetMapping("/api/customer/orders/{maDh}")
    public ApiResponse<OrderDetailResponse> myOrderDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long maDh
    ) {
        return ApiResponse.ok(orderService.getCustomerOrderDetail(principal.getMaKh(), maDh));
    }

    @PostMapping("/api/customer/orders/{maDh}/cancel")
    public ApiResponse<OrderDetailResponse> cancelMyOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long maDh,
            @Valid @RequestBody CancelOrderRequest req
    ) {
        return ApiResponse.ok("Đã hủy đơn hàng và hoàn lại tồn kho", orderService.cancelOrderByCustomer(principal, maDh, req.lyDoHuy()));
    }

    // =========================================================================
    // 4. QUẦY THU NGÂN POS & QUẢN LÝ ĐƠN HÀNG ADMIN
    // =========================================================================

    @GetMapping("/api/admin/pos/skus")
    public ApiResponse<List<VTonKhoChiTiet>> listPosSkus(@RequestParam(required = false) String keyword) {
        List<VTonKhoChiTiet> all = vTonKhoRepo.findAll(Sort.by(Sort.Direction.ASC, "maBt"));
        if (keyword == null || keyword.isBlank()) {
            return ApiResponse.ok(all);
        }
        String kw = keyword.trim().toLowerCase();
        return ApiResponse.ok(all.stream()
                .filter(s -> s.getMaSku().toLowerCase().contains(kw)
                        || s.getTenSp().toLowerCase().contains(kw)
                        || s.getTenMau().toLowerCase().contains(kw))
                .toList());
    }

    @GetMapping("/api/admin/pos/customers")
    public ApiResponse<List<KhachHang>> searchPosCustomers(@RequestParam(required = false) String q) {
        return ApiResponse.ok(orderService.searchCustomersForPos(q));
    }

    @PostMapping("/api/admin/pos/customers")
    public ApiResponse<KhachHang> createPosCustomer(@Valid @RequestBody QuickCreatePosCustomerRequest req) {
        return ApiResponse.ok("Đã lưu thông tin khách hàng", orderService.quickCreatePosCustomer(req));
    }

    @PostMapping("/api/admin/pos/checkout")
    public ApiResponse<OrderDetailResponse> checkoutPos(
            @AuthenticationPrincipal UserPrincipal staff,
            @Valid @RequestBody PosCheckoutRequest req
    ) {
        return ApiResponse.ok("Thanh toán hóa đơn tại quầy thành công", orderService.checkoutPos(staff, req));
    }

    @GetMapping("/api/admin/orders")
    public ApiResponse<PageResponse<VDonHangTongHop>> listOrdersAdmin(
            @RequestParam(required = false) String trangThai,
            @RequestParam(required = false) String trangThaiTt,
            @RequestParam(required = false) String hinhThucMua,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(orderService.listOrdersAdmin(trangThai, trangThaiTt, hinhThucMua, keyword, page, size));
    }

    @GetMapping("/api/admin/orders/{maDh}")
    public ApiResponse<OrderDetailResponse> getOrderAdmin(@PathVariable Long maDh) {
        return ApiResponse.ok(orderService.getOrderDetailAdmin(maDh));
    }

    @PutMapping("/api/admin/orders/{maDh}/status")
    public ApiResponse<OrderDetailResponse> updateOrderStatusAdmin(
            @AuthenticationPrincipal UserPrincipal staff,
            @PathVariable Long maDh,
            @Valid @RequestBody AdminUpdateOrderStatusRequest req
    ) {
        return ApiResponse.ok("Đã cập nhật trạng thái đơn hàng", orderService.updateOrderStatusAdmin(staff, maDh, req));
    }

    @PostMapping("/api/admin/orders/bulk-confirm")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'BAN_HANG')")
    public ApiResponse<Map<String, Object>> bulkConfirmOrders(
            @AuthenticationPrincipal UserPrincipal staff,
            @Valid @RequestBody BulkOrderActionRequest req
    ) {
        return ApiResponse.ok("Đã xử lý xác nhận hàng loạt", orderService.bulkConfirmOrders(staff, req.orderIds()));
    }

    @PostMapping("/api/admin/orders/{maDh}/payments")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY', 'BAN_HANG')")
    public ApiResponse<OrderDetailResponse> recordPaymentAdmin(
            @AuthenticationPrincipal UserPrincipal staff,
            @PathVariable Long maDh,
            @Valid @RequestBody RecordPaymentRequest req
    ) {
        return ApiResponse.ok("Đã ghi nhận giao dịch thanh toán", orderService.recordPaymentAdmin(staff, maDh, req));
    }

    @GetMapping("/api/admin/vouchers")
    public ApiResponse<List<KhuyenMai>> listVouchersAdmin() {
        return ApiResponse.ok(orderService.getAllVouchersAdmin());
    }

    @PostMapping("/api/admin/vouchers")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<KhuyenMai> createVoucher(@Valid @RequestBody VoucherRequest req) {
        return ApiResponse.ok("Tạo mã khuyến mãi thành công", orderService.saveVoucher(null, req));
    }

    @PutMapping("/api/admin/vouchers/{maKm}")
    @PreAuthorize("hasAnyRole('ADMIN', 'QUAN_LY')")
    public ApiResponse<KhuyenMai> updateVoucher(@PathVariable Long maKm, @Valid @RequestBody VoucherRequest req) {
        return ApiResponse.ok("Cập nhật mã khuyến mãi thành công", orderService.saveVoucher(maKm, req));
    }
}
