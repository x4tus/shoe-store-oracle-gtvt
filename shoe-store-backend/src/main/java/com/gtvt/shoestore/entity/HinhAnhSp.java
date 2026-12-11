package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "HINH_ANH_SP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HinhAnhSp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_ANH")
    private Long maAnh;

    @Column(name = "MA_SP", nullable = false)
    private Long maSp;

    @Column(name = "MA_MAU")
    private Long maMau;

    @Column(name = "ANH_URL", nullable = false)
    private String anhUrl;

    @Column(name = "PUBLIC_ID")
    private String publicId;

    @Builder.Default
    @Column(name = "LA_ANH_CHINH", nullable = false)
    private Integer laAnhChinh = 0;

    @Builder.Default
    @Column(name = "THU_TU", nullable = false)
    private Integer thuTu = 1;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}
