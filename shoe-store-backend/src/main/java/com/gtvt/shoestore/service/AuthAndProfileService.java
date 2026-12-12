package com.gtvt.shoestore.service;

import com.gtvt.shoestore.common.AppException;
import com.gtvt.shoestore.dto.AuthDtos.*;
import com.gtvt.shoestore.entity.*;
import com.gtvt.shoestore.repository.*;
import com.gtvt.shoestore.security.CustomUserDetailsService;
import com.gtvt.shoestore.security.JwtTokenProvider;
import com.gtvt.shoestore.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthAndProfileService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final CustomUserDetailsService userDetailsService;
    private final PasswordEncoder passwordEncoder;
    private final TaiKhoanRepository taiKhoanRepo;
    private final VaiTroRepository vaiTroRepo;
    private final KhachHangRepository khachHangRepo;
    private final NhanVienRepository nhanVienRepo;
    private final DiaChiKhRepository diaChiRepo;
    private final OtpService otpService;

    public OtpService.OtpSendResult sendRegisterOtp(SendRegisterOtpRequest req) {
        String phone = otpService.normalizeAndValidateVnPhone(req.sdt());
        if (taiKhoanRepo.existsBySdt(phone)) {
            throw new AppException("Số điện thoại này đã được đăng ký tài khoản", HttpStatus.CONFLICT);
        }
        if (req.email() != null && !req.email().isBlank()
                && taiKhoanRepo.existsByEmailIgnoreCase(req.email().trim().toLowerCase())) {
            throw new AppException("Địa chỉ Email này đã được đăng ký", HttpStatus.CONFLICT);
        }
        return otpService.sendRegistrationOtp(phone);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.identifier().trim(), req.password())
        );
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();

        taiKhoanRepo.findById(principal.getMaTk()).ifPresent(tk -> {
            tk.setLanDangNhapCuoi(LocalDateTime.now());
            taiKhoanRepo.save(tk);
        });

        String token = jwtTokenProvider.generateToken(principal);
        return new AuthResponse(token, getUserInfo(principal.getMaTk()));
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        String sdt = otpService.normalizeAndValidateVnPhone(req.sdt());

        if (taiKhoanRepo.existsByEmailIgnoreCase(email)) {
            throw new AppException("Địa chỉ Email này đã được đăng ký", HttpStatus.CONFLICT);
        }
        if (taiKhoanRepo.existsBySdt(sdt)) {
            throw new AppException("Số điện thoại này đã được đăng ký tài khoản", HttpStatus.CONFLICT);
        }

        // Bắt buộc xác thực mã OTP 6 số gửi tới SĐT di động thật
        otpService.verifyAndConsumeOtp(sdt, req.otpCode());

        VaiTro roleKh = vaiTroRepo.findByMaCodeVt("KHACH_HANG")
                .orElseThrow(() -> AppException.notFound("Chưa khởi tạo vai trò KHACH_HANG trong CSDL"));

        TaiKhoan tk = TaiKhoan.builder()
                .email(email)
                .sdt(sdt)
                .matKhauHash(passwordEncoder.encode(req.password()))
                .maVt(roleKh.getMaVt())
                .daXacThuc(1)
                .trangThai(1)
                .lanDangNhapCuoi(LocalDateTime.now())
                .build();
        tk = taiKhoanRepo.save(tk);

        // Nếu SĐT này từng mua tại quầy POS (ma_tk IS NULL) -> tự động gắn ma_tk vào hồ sơ cũ giữ nguyên điểm tích lũy!
        KhachHang existingKh = khachHangRepo.findBySdt(sdt).orElse(null);
        if (existingKh != null) {
            if (existingKh.getMaTk() != null) {
                throw new AppException("Số điện thoại này đã được gắn với một tài khoản khác", HttpStatus.CONFLICT);
            }
            existingKh.setMaTk(tk.getMaTk());
            existingKh.setHoTen(req.hoTen().trim());
            if (existingKh.getEmail() == null) {
                existingKh.setEmail(email);
            }
            if (req.gioiTinh() != null) existingKh.setGioiTinh(req.gioiTinh());
            if (req.ngaySinh() != null) existingKh.setNgaySinh(req.ngaySinh());
            khachHangRepo.save(existingKh);
        } else {
            KhachHang kh = KhachHang.builder()
                    .maTk(tk.getMaTk())
                    .hoTen(req.hoTen().trim())
                    .sdt(sdt)
                    .email(email)
                    .gioiTinh(req.gioiTinh())
                    .ngaySinh(req.ngaySinh())
                    .hangThanhVien("THANH_VIEN")
                    .diemTichLuy(0)
                    .trangThai(1)
                    .build();
            khachHangRepo.save(kh);
        }

        UserPrincipal principal = userDetailsService.loadUserById(tk.getMaTk());
        String token = jwtTokenProvider.generateToken(principal);
        return new AuthResponse(token, getUserInfo(tk.getMaTk()));
    }

    @Transactional(readOnly = true)
    public UserInfoDto getUserInfo(Long maTk) {
        TaiKhoan tk = taiKhoanRepo.findById(maTk)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy tài khoản"));
        VaiTro vt = vaiTroRepo.findById(tk.getMaVt())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy vai trò"));
        KhachHang kh = khachHangRepo.findByMaTk(maTk).orElse(null);
        NhanVien nv = nhanVienRepo.findByMaTk(maTk).orElse(null);

        String hoTen = nv != null ? nv.getHoTen() : (kh != null ? kh.getHoTen() : "Quản trị viên");

        return new UserInfoDto(
                tk.getMaTk(),
                tk.getEmail(),
                tk.getSdt(),
                hoTen,
                vt.getMaCodeVt(),
                tk.getAvatarUrl(),
                kh != null ? kh.getMaKh() : null,
                nv != null ? nv.getMaNv() : null,
                kh != null ? kh.getHangThanhVien() : null,
                kh != null ? kh.getDiemTichLuy() : null,
                nv != null ? nv.getChucVu() : null,
                tk.getNgayTao()
        );
    }

    @Transactional
    public UserInfoDto updateProfile(Long maTk, UpdateProfileRequest req) {
        TaiKhoan tk = taiKhoanRepo.findById(maTk)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy tài khoản"));

        if (req.sdt() != null && !req.sdt().isBlank()) {
            tk.setSdt(req.sdt().trim());
        }
        if (req.avatarUrl() != null) {
            tk.setAvatarUrl(req.avatarUrl().trim());
        }
        taiKhoanRepo.save(tk);

        khachHangRepo.findByMaTk(maTk).ifPresent(kh -> {
            kh.setHoTen(req.hoTen().trim());
            if (req.sdt() != null && !req.sdt().isBlank()) kh.setSdt(req.sdt().trim());
            if (req.gioiTinh() != null && !req.gioiTinh().isBlank()) kh.setGioiTinh(req.gioiTinh());
            kh.setNgaySinh(req.ngaySinh());
            khachHangRepo.save(kh);
        });

        nhanVienRepo.findByMaTk(maTk).ifPresent(nv -> {
            nv.setHoTen(req.hoTen().trim());
            if (req.sdt() != null && !req.sdt().isBlank()) nv.setSdt(req.sdt().trim());
            if (req.gioiTinh() != null && !req.gioiTinh().isBlank()) nv.setGioiTinh(req.gioiTinh());
            nv.setNgaySinh(req.ngaySinh());
            nhanVienRepo.save(nv);
        });

        return getUserInfo(maTk);
    }

    @Transactional
    public void changePassword(Long maTk, ChangePasswordRequest req) {
        TaiKhoan tk = taiKhoanRepo.findById(maTk)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy tài khoản"));
        if (!passwordEncoder.matches(req.oldPassword(), tk.getMatKhauHash())) {
            throw new AppException("Mật khẩu hiện tại không chính xác");
        }
        tk.setMatKhauHash(passwordEncoder.encode(req.newPassword()));
        taiKhoanRepo.save(tk);
    }

    @Transactional
    public Map<String, String> forgotPassword(ForgotPasswordRequest req) {
        TaiKhoan tk = taiKhoanRepo.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy tài khoản với Email này"));
        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        tk.setResetToken(token);
        tk.setResetTokenHan(LocalDateTime.now().plusMinutes(30));
        taiKhoanRepo.save(tk);
        return Map.of(
                "resetToken", token,
                "note", "Mã xác thực có hiệu lực trong 30 phút (hiển thị trực tiếp phục vụ demo đồ án)"
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        TaiKhoan tk = taiKhoanRepo.findByResetToken(req.resetToken().trim())
                .orElseThrow(() -> new AppException("Mã đặt lại mật khẩu không hợp lệ"));
        if (tk.getResetTokenHan() == null || tk.getResetTokenHan().isBefore(LocalDateTime.now())) {
            throw new AppException("Mã đặt lại mật khẩu đã hết hạn");
        }
        tk.setMatKhauHash(passwordEncoder.encode(req.newPassword()));
        tk.setResetToken(null);
        tk.setResetTokenHan(null);
        taiKhoanRepo.save(tk);
    }

    @Transactional(readOnly = true)
    public List<DiaChiKh> getAddresses(Long maKh) {
        if (maKh == null) throw new AppException("Tài khoản này chưa có hồ sơ khách hàng");
        return diaChiRepo.findByMaKhOrderByMacDinhDescMaDcAsc(maKh);
    }

    @Transactional
    public DiaChiKh addAddress(Long maKh, AddressRequest req) {
        if (maKh == null) throw new AppException("Tài khoản này chưa có hồ sơ khách hàng");
        List<DiaChiKh> current = diaChiRepo.findByMaKhOrderByMacDinhDescMaDcAsc(maKh);
        boolean isDefault = current.isEmpty() || Boolean.TRUE.equals(req.macDinh());
        if (isDefault) {
            diaChiRepo.clearDefaultForCustomer(maKh);
            diaChiRepo.flush();
        }
        DiaChiKh dc = DiaChiKh.builder()
                .maKh(maKh)
                .loaiDiaChi(req.loaiDiaChi() != null ? req.loaiDiaChi() : "NHA_RIENG")
                .tenNguoiNhan(req.tenNguoiNhan().trim())
                .sdtNguoiNhan(req.sdtNguoiNhan().trim())
                .tinhThanh(req.tinhThanh().trim())
                .quanHuyen(req.quanHuyen().trim())
                .xaPhuong(req.xaPhuong().trim())
                .duongSoNha(req.duongSoNha().trim())
                .macDinh(isDefault ? 1 : 0)
                .build();
        return diaChiRepo.save(dc);
    }

    @Transactional
    public DiaChiKh updateAddress(Long maKh, Long maDc, AddressRequest req) {
        DiaChiKh dc = diaChiRepo.findById(maDc)
                .filter(d -> d.getMaKh().equals(maKh))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy địa chỉ"));
        if (Boolean.TRUE.equals(req.macDinh()) && !Integer.valueOf(1).equals(dc.getMacDinh())) {
            diaChiRepo.clearDefaultForCustomer(maKh);
            diaChiRepo.flush();
            dc.setMacDinh(1);
        }
        if (req.loaiDiaChi() != null) dc.setLoaiDiaChi(req.loaiDiaChi());
        dc.setTenNguoiNhan(req.tenNguoiNhan().trim());
        dc.setSdtNguoiNhan(req.sdtNguoiNhan().trim());
        dc.setTinhThanh(req.tinhThanh().trim());
        dc.setQuanHuyen(req.quanHuyen().trim());
        dc.setXaPhuong(req.xaPhuong().trim());
        dc.setDuongSoNha(req.duongSoNha().trim());
        return diaChiRepo.save(dc);
    }

    @Transactional
    public void setDefaultAddress(Long maKh, Long maDc) {
        DiaChiKh dc = diaChiRepo.findById(maDc)
                .filter(d -> d.getMaKh().equals(maKh))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy địa chỉ"));
        diaChiRepo.clearDefaultForCustomer(maKh);
        diaChiRepo.flush();
        dc.setMacDinh(1);
        diaChiRepo.save(dc);
    }

    @Transactional
    public void deleteAddress(Long maKh, Long maDc) {
        DiaChiKh dc = diaChiRepo.findById(maDc)
                .filter(d -> d.getMaKh().equals(maKh))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy địa chỉ"));
        boolean wasDefault = Integer.valueOf(1).equals(dc.getMacDinh());
        diaChiRepo.delete(dc);
        diaChiRepo.flush();
        if (wasDefault) {
            List<DiaChiKh> remaining = diaChiRepo.findByMaKhOrderByMacDinhDescMaDcAsc(maKh);
            if (!remaining.isEmpty()) {
                DiaChiKh first = remaining.getFirst();
                first.setMacDinh(1);
                diaChiRepo.save(first);
            }
        }
    }
}
