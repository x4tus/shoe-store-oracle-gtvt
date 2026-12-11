package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "TAI_KHOAN")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaiKhoan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_TK")
    private Long maTk;

    @Column(name = "EMAIL", nullable = false, unique = true)
    private String email;

    @Column(name = "SDT", unique = true)
    private String sdt;

    @Column(name = "MAT_KHAU_HASH", nullable = false)
    private String matKhauHash;

    @Column(name = "MA_VT", nullable = false)
    private Long maVt;

    @Column(name = "AVATAR_URL")
    private String avatarUrl;

    @Builder.Default
    @Column(name = "DA_XAC_THUC", nullable = false)
    private Integer daXacThuc = 1;

    @Column(name = "RESET_TOKEN")
    private String resetToken;

    @Column(name = "RESET_TOKEN_HAN")
    private LocalDateTime resetTokenHan;

    @Column(name = "LAN_DANG_NHAP_CUOI")
    private LocalDateTime lanDangNhapCuoi;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;

    @Column(name = "NGAY_CAP_NHAT", insertable = false, updatable = false)
    private LocalDateTime ngayCapNhat;
}
