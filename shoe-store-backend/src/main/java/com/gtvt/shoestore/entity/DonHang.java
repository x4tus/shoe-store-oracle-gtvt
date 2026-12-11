package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "DON_HANG")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_DH")
    private Long maDh;

    @Column(name = "MA_CODE_DH", nullable = false, unique = true)
    private String maCodeDh;

    @Column(name = "MA_KH")
    private Long maKh;

    @Column(name = "MA_NV")
    private Long maNv;

    @Column(name = "MA_KM")
    private Long maKm;

    @Builder.Default
    @Column(name = "HINH_THUC_MUA", nullable = false)
    private String hinhThucMua = "ONLINE";

    @Column(name = "NGAY_DAT", insertable = false, updatable = false)
    private LocalDateTime ngayDat;

    @Column(name = "NGAY_CAP_NHAT", insertable = false, updatable = false)
    private LocalDateTime ngayCapNhat;

    @Column(name = "TEN_NGUOI_NHAN", nullable = false)
    private String tenNguoiNhan;

    @Column(name = "SDT_NGUOI_NHAN")
    private String sdtNguoiNhan;

    @Column(name = "EMAIL_NGUOI_NHAN")
    private String emailNguoiNhan;

    @Column(name = "DIA_CHI_GIAO_HANG")
    private String diaChiGiaoHang;

    @Column(name = "DON_VI_VAN_CHUYEN")
    private String donViVanChuyen;

    @Column(name = "MA_VAN_DON")
    private String maVanDon;

    @Builder.Default
    @Column(name = "PHUONG_THUC_TT", nullable = false)
    private String phuongThucTt = "COD";

    @Builder.Default
    @Column(name = "TRANG_THAI_TT", nullable = false)
    private String trangThaiTt = "CHUA_THANH_TOAN";

    @Builder.Default
    @Column(name = "TIEN_HANG", nullable = false)
    private BigDecimal tienHang = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "TIEN_GIAM", nullable = false)
    private BigDecimal tienGiam = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "PHI_VAN_CHUYEN", nullable = false)
    private BigDecimal phiVanChuyen = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "TONG_THANH_TOAN", nullable = false)
    private BigDecimal tongThanhToan = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private String trangThai = "CHO_XAC_NHAN";

    @Column(name = "LY_DO_HUY")
    private String lyDoHuy;

    @Column(name = "GHI_CHU")
    private String ghiChu;
}
