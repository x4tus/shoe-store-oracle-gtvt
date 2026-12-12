package com.gtvt.shoestore.controller;

import com.gtvt.shoestore.common.ApiResponse;
import com.gtvt.shoestore.dto.AuthDtos.*;
import com.gtvt.shoestore.entity.DiaChiKh;
import com.gtvt.shoestore.security.UserPrincipal;
import com.gtvt.shoestore.service.AuthAndProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class AuthAndProfileController {

    private final AuthAndProfileService authService;

    @PostMapping("/api/auth/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(req));
    }

    @PostMapping("/api/auth/register/send-otp")
    public ApiResponse<com.gtvt.shoestore.service.OtpService.OtpSendResult> sendRegisterOtp(
            @Valid @RequestBody SendRegisterOtpRequest req
    ) {
        var res = authService.sendRegisterOtp(req);
        return ApiResponse.ok(res.message(), res);
    }

    @PostMapping("/api/auth/register")
    public ApiResponse<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ApiResponse.ok("Đăng ký tài khoản thành công", authService.register(req));
    }

    @PostMapping("/api/auth/forgot-password")
    public ApiResponse<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        return ApiResponse.ok("Đã tạo mã đặt lại mật khẩu", authService.forgotPassword(req));
    }

    @PostMapping("/api/auth/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return ApiResponse.ok("Đặt lại mật khẩu thành công", null);
    }

    @GetMapping("/api/auth/me")
    public ApiResponse<UserInfoDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ApiResponse.ok(null);
        }
        return ApiResponse.ok(authService.getUserInfo(principal.getMaTk()));
    }

    @PutMapping("/api/customer/profile")
    public ApiResponse<UserInfoDto> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest req
    ) {
        return ApiResponse.ok("Cập nhật hồ sơ thành công", authService.updateProfile(principal.getMaTk(), req));
    }

    @PutMapping("/api/customer/profile/password")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest req
    ) {
        authService.changePassword(principal.getMaTk(), req);
        return ApiResponse.ok("Đổi mật khẩu thành công", null);
    }

    @GetMapping("/api/customer/addresses")
    public ApiResponse<List<DiaChiKh>> listAddresses(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(authService.getAddresses(principal.getMaKh()));
    }

    @PostMapping("/api/customer/addresses")
    public ApiResponse<DiaChiKh> addAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddressRequest req
    ) {
        return ApiResponse.ok("Thêm địa chỉ thành công", authService.addAddress(principal.getMaKh(), req));
    }

    @PutMapping("/api/customer/addresses/{maDc}")
    public ApiResponse<DiaChiKh> updateAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long maDc,
            @Valid @RequestBody AddressRequest req
    ) {
        return ApiResponse.ok("Cập nhật địa chỉ thành công", authService.updateAddress(principal.getMaKh(), maDc, req));
    }

    @PutMapping("/api/customer/addresses/{maDc}/default")
    public ApiResponse<Void> setDefaultAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long maDc
    ) {
        authService.setDefaultAddress(principal.getMaKh(), maDc);
        return ApiResponse.ok("Đã đặt làm địa chỉ mặc định", null);
    }

    @DeleteMapping("/api/customer/addresses/{maDc}")
    public ApiResponse<Void> deleteAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long maDc
    ) {
        authService.deleteAddress(principal.getMaKh(), maDc);
        return ApiResponse.ok("Đã xóa địa chỉ", null);
    }
}
