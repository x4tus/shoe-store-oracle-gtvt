package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "DANH_MUC")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DanhMuc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_DM")
    private Long maDm;

    @Column(name = "TEN_DM", nullable = false, unique = true)
    private String tenDm;

    @Column(name = "SLUG", nullable = false, unique = true)
    private String slug;

    @Column(name = "MA_DM_CHA")
    private Long maDmCha;

    @Column(name = "HINH_ANH_URL")
    private String hinhAnhUrl;

    @Builder.Default
    @Column(name = "THU_TU", nullable = false)
    private Integer thuTu = 1;

    @Column(name = "MO_TA")
    private String moTa;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;
}
