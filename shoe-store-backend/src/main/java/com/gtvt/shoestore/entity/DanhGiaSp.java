package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "DANH_GIA_SP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DanhGiaSp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_DG")
    private Long maDg;

    @Column(name = "MA_SP", nullable = false)
    private Long maSp;

    @Column(name = "MA_KH", nullable = false)
    private Long maKh;

    @Column(name = "MA_CTDH", unique = true)
    private Long maCtdh;

    @Column(name = "SO_SAO", nullable = false)
    private Integer soSao;

    @Column(name = "NOI_DUNG")
    private String noiDung;

    @Column(name = "HINH_ANH_URL")
    private String hinhAnhUrl;

    @Column(name = "PHAN_HOI_SHOP")
    private String phanHoiShop;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}
