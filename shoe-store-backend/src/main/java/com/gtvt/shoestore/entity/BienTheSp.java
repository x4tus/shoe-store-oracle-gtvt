package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "BIEN_THE_SP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BienTheSp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_BT")
    private Long maBt;

    @Column(name = "MA_SKU", nullable = false, unique = true)
    private String maSku;

    @Column(name = "MA_SP", nullable = false)
    private Long maSp;

    @Column(name = "MA_MAU", nullable = false)
    private Long maMau;

    @Column(name = "MA_SIZE", nullable = false)
    private Long maSize;

    @Builder.Default
    @Column(name = "GIA_NHAP", nullable = false)
    private BigDecimal giaNhap = BigDecimal.ZERO;

    @Column(name = "GIA_BAN", nullable = false)
    private BigDecimal giaBan;

    @Builder.Default
    @Column(name = "SO_LUONG_TON", nullable = false)
    private Integer soLuongTon = 0;

    @Builder.Default
    @Column(name = "TON_TOI_THIEU", nullable = false)
    private Integer tonToiThieu = 5;

    @Column(name = "ANH_URL")
    private String anhUrl;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;
}
