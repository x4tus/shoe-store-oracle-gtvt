package com.gtvt.shoestore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập Email hoặc Số điện thoại")
            String identifier,
            @NotBlank(message = "Vui lòng nhập mật khẩu")
            String password
    ) {}

    public record SendRegisterOtpRequest(
            @NotBlank(message = "Vui lòng nhập số điện thoại di động")
            String sdt,
            @Email(message = "Định dạng Email không hợp lệ")
            String email
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Họ tên không được để trống")
            @Size(min = 2, max = 100, message = "Họ tên phải từ 2 đến 100 ký tự")
            String hoTen,
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Định dạng Email không hợp lệ")
            String email,
            @NotBlank(message = "Số điện thoại không được để trống")
            @Pattern(regexp = "^(03[2-9]|05[25689]|07[06-9]|08[1-9]|09[0-9])[0-9]{7}$", message = "Số điện thoại phải là đầu số di động thật tại Việt Nam (10 chữ số)")
            String sdt,
            @NotBlank(message = "Vui lòng nhập mã xác thực OTP gồm 6 chữ số")
            @Pattern(regexp = "^[0-9]{6}$", message = "Mã OTP phải gồm đúng 6 chữ số")
            String otpCode,
            @NotBlank(message = "Mật khẩu không được để trống")
            @Size(min = 6, message = "Mật khẩu tối thiểu 6 ký tự")
            String password,
            String gioiTinh,
            LocalDate ngaySinh
    ) {}

    public record AuthResponse(
            String accessToken,
            UserInfoDto user
    ) {}

    public record UserInfoDto(
            Long maTk,
            String email,
            String sdt,
            String hoTen,
            String role,
            String avatarUrl,
            Long maKh,
            Long maNv,
            String hangThanhVien,
            Integer diemTichLuy,
            String chucVu,
            java.time.LocalDateTime ngayTao
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Họ tên không được để trống")
            String hoTen,
            @Pattern(regexp = "^0[0-9]{9,10}$", message = "Số điện thoại không hợp lệ")
            String sdt,
            String gioiTinh,
            LocalDate ngaySinh,
            String avatarUrl
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại")
            String oldPassword,
            @NotBlank(message = "Vui lòng nhập mật khẩu mới")
            @Size(min = 6, message = "Mật khẩu mới tối thiểu 6 ký tự")
            String newPassword
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Vui lòng nhập Email đăng ký")
            @Email(message = "Email không hợp lệ")
            String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Thiếu mã xác thực đặt lại mật khẩu")
            String resetToken,
            @NotBlank(message = "Mật khẩu mới không được để trống")
            @Size(min = 6, message = "Mật khẩu tối thiểu 6 ký tự")
            String newPassword
    ) {}

    public record AddressRequest(
            String loaiDiaChi,
            @NotBlank(message = "Tên người nhận không được để trống")
            String tenNguoiNhan,
            @NotBlank(message = "SĐT người nhận không được để trống")
            @Pattern(regexp = "^0[0-9]{9,10}$", message = "SĐT người nhận không hợp lệ")
            String sdtNguoiNhan,
            @NotBlank(message = "Vui lòng chọn Tỉnh/Thành phố")
            String tinhThanh,
            @NotBlank(message = "Vui lòng chọn Quận/Huyện")
            String quanHuyen,
            @NotBlank(message = "Vui lòng chọn Xã/Phường")
            String xaPhuong,
            @NotBlank(message = "Vui lòng nhập số nhà, tên đường")
            String duongSoNha,
            Boolean macDinh
    ) {}
}
