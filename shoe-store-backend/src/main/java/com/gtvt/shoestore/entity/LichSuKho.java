package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "LICH_SU_KHO")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LichSuKho {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_LS")
    private Long maLs;

    @Column(name = "MA_BT", nullable = false)
    private Long maBt;

    @Column(name = "LOAI_BIEN_DONG", nullable = false)
    private String loaiBienDong;

    @Column(name = "SO_LUONG_THAY_DOI", nullable = false)
    private Integer soLuongThayDoi;

    @Column(name = "TON_TRUOC", nullable = false)
    private Integer tonTruoc;

    @Column(name = "TON_SAU", nullable = false)
    private Integer tonSau;

    @Column(name = "MA_CHUNG_TU")
    private String maChungTu;

    @Column(name = "THOI_GIAN", insertable = false, updatable = false)
    private LocalDateTime thoiGian;

    @Column(name = "GHI_CHU")
    private String ghiChu;
}
