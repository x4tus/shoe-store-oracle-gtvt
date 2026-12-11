package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "DIA_CHI_KH")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiaChiKh {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_DC")
    private Long maDc;

    @Column(name = "MA_KH", nullable = false)
    private Long maKh;

    @Builder.Default
    @Column(name = "LOAI_DIA_CHI", nullable = false)
    private String loaiDiaChi = "NHA_RIENG";

    @Column(name = "TEN_NGUOI_NHAN", nullable = false)
    private String tenNguoiNhan;

    @Column(name = "SDT_NGUOI_NHAN", nullable = false)
    private String sdtNguoiNhan;

    @Column(name = "TINH_THANH", nullable = false)
    private String tinhThanh;

    @Column(name = "QUAN_HUYEN", nullable = false)
    private String quanHuyen;

    @Column(name = "XA_PHUONG", nullable = false)
    private String xaPhuong;

    @Column(name = "DUONG_SO_NHA", nullable = false)
    private String duongSoNha;

    @Builder.Default
    @Column(name = "MAC_DINH", nullable = false)
    private Integer macDinh = 0;
}
