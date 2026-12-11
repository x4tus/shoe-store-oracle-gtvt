package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "NHA_CUNG_CAP")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NhaCungCap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_NCC")
    private Long maNcc;

    @Column(name = "TEN_NCC", nullable = false, unique = true)
    private String tenNcc;

    @Column(name = "MA_SO_THUE", unique = true)
    private String maSoThue;

    @Column(name = "NGUOI_LIEN_HE")
    private String nguoiLienHe;

    @Column(name = "SDT", nullable = false, unique = true)
    private String sdt;

    @Column(name = "EMAIL", unique = true)
    private String email;

    @Column(name = "DIA_CHI")
    private String diaChi;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;
}
