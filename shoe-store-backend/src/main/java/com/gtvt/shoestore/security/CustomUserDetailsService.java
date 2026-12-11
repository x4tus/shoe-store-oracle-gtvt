package com.gtvt.shoestore.security;

import com.gtvt.shoestore.entity.KhachHang;
import com.gtvt.shoestore.entity.NhanVien;
import com.gtvt.shoestore.entity.TaiKhoan;
import com.gtvt.shoestore.entity.VaiTro;
import com.gtvt.shoestore.repository.KhachHangRepository;
import com.gtvt.shoestore.repository.NhanVienRepository;
import com.gtvt.shoestore.repository.TaiKhoanRepository;
import com.gtvt.shoestore.repository.VaiTroRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final TaiKhoanRepository taiKhoanRepo;
    private final VaiTroRepository vaiTroRepo;
    private final KhachHangRepository khachHangRepo;
    private final NhanVienRepository nhanVienRepo;

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        TaiKhoan tk = taiKhoanRepo.findByEmailIgnoreCase(identifier.trim())
                .or(() -> taiKhoanRepo.findBySdt(identifier.trim()))
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản: " + identifier));
        return buildPrincipal(tk);
    }

    public UserPrincipal loadUserById(Long maTk) {
        TaiKhoan tk = taiKhoanRepo.findById(maTk)
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản #" + maTk));
        return buildPrincipal(tk);
    }

    public UserPrincipal buildPrincipal(TaiKhoan tk) {
        VaiTro vt = vaiTroRepo.findById(tk.getMaVt())
                .orElseThrow(() -> new UsernameNotFoundException("Vai trò không hợp lệ"));

        KhachHang kh = khachHangRepo.findByMaTk(tk.getMaTk()).orElse(null);
        NhanVien nv = nhanVienRepo.findByMaTk(tk.getMaTk()).orElse(null);

        String displayName = nv != null ? nv.getHoTen()
                : (kh != null ? kh.getHoTen() : tk.getEmail());

        return UserPrincipal.builder()
                .maTk(tk.getMaTk())
                .email(tk.getEmail())
                .sdt(tk.getSdt())
                .password(tk.getMatKhauHash())
                .roleCode(vt.getMaCodeVt())
                .maKh(kh != null ? kh.getMaKh() : null)
                .maNv(nv != null ? nv.getMaNv() : null)
                .hoTen(displayName)
                .active(Integer.valueOf(1).equals(tk.getTrangThai()))
                .build();
    }
}
