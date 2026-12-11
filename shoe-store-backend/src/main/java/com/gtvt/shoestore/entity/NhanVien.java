package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "NHAN_VIEN")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NhanVien {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_NV")
    private Long maNv;

    @Column(name = "MA_TK", unique = true)
    private Long maTk;

    @Column(name = "MA_CODE_NV", nullable = false, unique = true)
    private String maCodeNv;

    @Column(name = "HO_TEN", nullable = false)
    private String hoTen;

    @Column(name = "GIOI_TINH")
    private String gioiTinh;

    @Column(name = "NGAY_SINH")
    private LocalDate ngaySinh;

    @Column(name = "SDT", nullable = false, unique = true)
    private String sdt;

    @Column(name = "EMAIL", nullable = false, unique = true)
    private String email;

    @Column(name = "CCCD", unique = true)
    private String cccd;

    @Column(name = "CHUC_VU", nullable = false)
    private String chucVu;

    @Column(name = "LUONG_CO_BAN", nullable = false)
    private BigDecimal luongCoBan;

    @Column(name = "NGAY_VAO_LAM", nullable = false)
    private LocalDate ngayVaoLam;

    @Column(name = "MA_QUAN_LY")
    private Long maQuanLy;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private String trangThai = "DANG_LAM";
}
