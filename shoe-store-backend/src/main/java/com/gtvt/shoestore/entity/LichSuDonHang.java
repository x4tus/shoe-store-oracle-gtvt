package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "LICH_SU_DON_HANG")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LichSuDonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_LSDH")
    private Long maLsdh;

    @Column(name = "MA_DH", nullable = false)
    private Long maDh;

    @Column(name = "TRANG_THAI_CU")
    private String trangThaiCu;

    @Column(name = "TRANG_THAI_MOI", nullable = false)
    private String trangThaiMoi;

    @Column(name = "MA_TK_THAO_TAC")
    private Long maTkThaoTac;

    @Column(name = "GHI_CHU")
    private String ghiChu;

    @Column(name = "THOI_GIAN", insertable = false, updatable = false)
    private LocalDateTime thoiGian;
}
