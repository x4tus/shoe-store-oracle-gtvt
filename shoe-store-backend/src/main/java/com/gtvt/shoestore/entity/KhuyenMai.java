package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "KHUYEN_MAI")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KhuyenMai {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_KM")
    private Long maKm;

    @Column(name = "MA_CODE", nullable = false, unique = true)
    private String maCode;

    @Column(name = "TEN_KM", nullable = false)
    private String tenKm;

    @Column(name = "MO_TA")
    private String moTa;

    @Column(name = "LOAI_GIAM", nullable = false)
    private String loaiGiam;

    @Column(name = "GIA_TRI_GIAM", nullable = false)
    private BigDecimal giaTriGiam;

    @Column(name = "GIAM_TOI_DA")
    private BigDecimal giamToiDa;

    @Builder.Default
    @Column(name = "DON_TOI_THIEU", nullable = false)
    private BigDecimal donToiThieu = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "GIOI_HAN_MOI_KHACH", nullable = false)
    private Integer gioiHanMoiKhach = 1;

    @Column(name = "NGAY_BAT_DAU", nullable = false)
    private LocalDate ngayBatDau;

    @Column(name = "NGAY_KET_THUC", nullable = false)
    private LocalDate ngayKetThuc;

    @Column(name = "SO_LUONG_TOI_DA", nullable = false)
    private Integer soLuongToiDa;

    @Builder.Default
    @Column(name = "SO_LUONG_DA_DUNG", nullable = false)
    private Integer soLuongDaDung = 0;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;
}
