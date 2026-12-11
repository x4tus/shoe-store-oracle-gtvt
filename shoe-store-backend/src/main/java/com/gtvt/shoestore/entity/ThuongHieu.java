package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "THUONG_HIEU")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThuongHieu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_TH")
    private Long maTh;

    @Column(name = "TEN_TH", nullable = false, unique = true)
    private String tenTh;

    @Column(name = "SLUG", nullable = false, unique = true)
    private String slug;

    @Column(name = "QUOC_GIA")
    private String quocGia;

    @Column(name = "LOGO_URL")
    private String logoUrl;

    @Column(name = "MO_TA")
    private String moTa;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}
