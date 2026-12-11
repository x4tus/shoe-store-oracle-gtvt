package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "CHI_TIET_PHIEU_NHAP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiTietPhieuNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_CTPN")
    private Long maCtpn;

    @Column(name = "MA_PN", nullable = false)
    private Long maPn;

    @Column(name = "MA_BT", nullable = false)
    private Long maBt;

    @Column(name = "SO_LUONG_NHAP", nullable = false)
    private Integer soLuongNhap;

    @Column(name = "DON_GIA_NHAP", nullable = false)
    private BigDecimal donGiaNhap;

    @Builder.Default
    @Column(name = "THANH_TIEN", nullable = false)
    private BigDecimal thanhTien = BigDecimal.ZERO;
}
