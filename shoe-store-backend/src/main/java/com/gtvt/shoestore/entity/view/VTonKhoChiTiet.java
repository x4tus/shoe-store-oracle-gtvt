package com.gtvt.shoestore.entity.view;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Immutable;

import java.math.BigDecimal;

@Entity
@Immutable
@Table(name = "V_TON_KHO_CHI_TIET")
@Getter
@Setter
public class VTonKhoChiTiet {
    @Id
    @Column(name = "MA_BT")
    private Long maBt;

    @Column(name = "MA_SKU")
    private String maSku;

    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "TEN_SP")
    private String tenSp;

    @Column(name = "TEN_TH")
    private String tenTh;

    @Column(name = "TEN_DM")
    private String tenDm;

    @Column(name = "TEN_MAU")
    private String tenMau;

    @Column(name = "MA_HEX")
    private String maHex;

    @Column(name = "SIZE_EU")
    private BigDecimal sizeEu;

    @Column(name = "SIZE_US")
    private BigDecimal sizeUs;

    @Column(name = "ANH_HIEN_THI")
    private String anhHienThi;

    @Column(name = "GIA_NHAP")
    private BigDecimal giaNhap;

    @Column(name = "GIA_BAN")
    private BigDecimal giaBan;

    @Column(name = "LAI_DU_KIEN_DON_VI")
    private BigDecimal laiDuKienDonVi;

    @Column(name = "SO_LUONG_TON")
    private Integer soLuongTon;

    @Column(name = "TON_TOI_THIEU")
    private Integer tonToiThieu;

    @Column(name = "TINH_TRANG_KHO")
    private String tinhTrangKho;
}
