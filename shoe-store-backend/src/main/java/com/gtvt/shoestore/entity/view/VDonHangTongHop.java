package com.gtvt.shoestore.entity.view;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Immutable;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Immutable
@Table(name = "V_DON_HANG_TONG_HOP")
@Getter
@Setter
public class VDonHangTongHop {
    @Id
    @Column(name = "MA_DH")
    private Long maDh;

    @Column(name = "MA_CODE_DH")
    private String maCodeDh;

    @Column(name = "NGAY_DAT")
    private LocalDateTime ngayDat;

    @Column(name = "HINH_THUC_MUA")
    private String hinhThucMua;

    @Column(name = "TEN_KHACH_HANG")
    private String tenKhachHang;

    @Column(name = "SDT_NGUOI_NHAN")
    private String sdtNguoiNhan;

    @Column(name = "NHAN_VIEN_XU_LY")
    private String nhanVienXuLy;

    @Column(name = "MA_KHUYEN_MAI")
    private String maKhuyenMai;

    @Column(name = "PHUONG_THUC_TT")
    private String phuongThucTt;

    @Column(name = "TRANG_THAI_TT")
    private String trangThaiTt;

    @Column(name = "TIEN_HANG")
    private BigDecimal tienHang;

    @Column(name = "TIEN_GIAM")
    private BigDecimal tienGiam;

    @Column(name = "PHI_VAN_CHUYEN")
    private BigDecimal phiVanChuyen;

    @Column(name = "TONG_THANH_TOAN")
    private BigDecimal tongThanhToan;

    @Column(name = "SO_TIEN_DA_THU")
    private BigDecimal soTienDaThu;

    @Column(name = "SO_TIEN_DA_HOAN")
    private BigDecimal soTienDaHoan;

    @Column(name = "CON_PHAI_THU")
    private BigDecimal conPhaiThu;

    @Column(name = "TRANG_THAI")
    private String trangThai;
}
