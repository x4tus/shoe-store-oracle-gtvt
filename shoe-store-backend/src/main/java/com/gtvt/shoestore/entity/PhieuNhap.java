package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "PHIEU_NHAP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_PN")
    private Long maPn;

    @Column(name = "SO_PHIEU", nullable = false, unique = true)
    private String soPhieu;

    @Column(name = "MA_NCC", nullable = false)
    private Long maNcc;

    @Column(name = "MA_NV", nullable = false)
    private Long maNv;

    @Column(name = "NGAY_NHAP", insertable = false, updatable = false)
    private LocalDateTime ngayNhap;

    @Builder.Default
    @Column(name = "TONG_TIEN_NHAP", nullable = false)
    private BigDecimal tongTienNhap = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private String trangThai = "DA_NHAP";

    @Column(name = "GHI_CHU")
    private String ghiChu;
}
