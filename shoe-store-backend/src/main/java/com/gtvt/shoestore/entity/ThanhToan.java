package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "THANH_TOAN")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ThanhToan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_TT")
    private Long maTt;

    @Column(name = "MA_DH", nullable = false)
    private Long maDh;

    @Column(name = "PHUONG_THUC", nullable = false)
    private String phuongThuc;

    @Builder.Default
    @Column(name = "LOAI_GIAO_DICH", nullable = false)
    private String loaiGiaoDich = "THU_TIEN";

    @Column(name = "SO_TIEN", nullable = false)
    private BigDecimal soTien;

    @Column(name = "MA_GIAO_DICH", unique = true)
    private String maGiaoDich;

    @Column(name = "MA_PHAN_HOI")
    private String maPhanHoi;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private String trangThai = "CHO_THANH_TOAN";

    @Column(name = "NGAY_THANH_TOAN")
    private LocalDateTime ngayThanhToan;

    @Column(name = "GHI_CHU")
    private String ghiChu;
}
