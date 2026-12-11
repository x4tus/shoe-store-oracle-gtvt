package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "CHI_TIET_DH")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiTietDh {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_CTDH")
    private Long maCtdh;

    @Column(name = "MA_DH", nullable = false)
    private Long maDh;

    @Column(name = "MA_BT", nullable = false)
    private Long maBt;

    @Column(name = "TEN_SP_SNAPSHOT")
    private String tenSpSnapshot;

    @Column(name = "MAU_SAC_SNAPSHOT")
    private String mauSacSnapshot;

    @Column(name = "SIZE_EU_SNAPSHOT")
    private BigDecimal sizeEuSnapshot;

    @Column(name = "ANH_SNAPSHOT")
    private String anhSnapshot;

    @Column(name = "SO_LUONG", nullable = false)
    private Integer soLuong;

    @Column(name = "DON_GIA")
    private BigDecimal donGia;

    @Column(name = "GIA_VON")
    private BigDecimal giaVon;

    @Column(name = "THANH_TIEN")
    private BigDecimal thanhTien;

    @Column(name = "LOI_NHUAN_GOP")
    private BigDecimal loiNhuanGop;
}
