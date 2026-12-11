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
@Table(name = "V_DOANH_THU_LOI_NHUAN_THANG")
@Getter
@Setter
public class VDoanhThuLoiNhuanThang {
    @Id
    @Column(name = "THANG")
    private String thang;

    @Column(name = "SO_DON_HOAN_THANH")
    private Long soDonHoanThanh;

    @Column(name = "TONG_SO_DOI_BAN")
    private Long tongSoDoiBan;

    @Column(name = "DOANH_THU_GOP")
    private BigDecimal doanhThuGop;

    @Column(name = "TONG_TIEN_GIAM")
    private BigDecimal tongTienGiam;

    @Column(name = "DOANH_THU_THUAN")
    private BigDecimal doanhThuThuan;

    @Column(name = "TONG_GIA_VON")
    private BigDecimal tongGiaVon;

    @Column(name = "LOI_NHUAN_GOP")
    private BigDecimal loiNhuanGop;

    @Column(name = "BIEN_LOI_NHUAN_PCT")
    private BigDecimal bienLoiNhuanPct;
}
