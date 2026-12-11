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
@Table(name = "V_TOP_SAN_PHAM_BAN_CHAY")
@Getter
@Setter
public class VTopSanPhamBanChay {
    @Id
    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "XEP_HANG")
    private Integer xepHang;

    @Column(name = "MA_CODE_SP")
    private String maCodeSp;

    @Column(name = "TEN_SP")
    private String tenSp;

    @Column(name = "SLUG")
    private String slug;

    @Column(name = "ANH_DAI_DIEN")
    private String anhDaiDien;

    @Column(name = "TEN_TH")
    private String tenTh;

    @Column(name = "TEN_DM")
    private String tenDm;

    @Column(name = "TONG_SO_LUONG_BAN")
    private Long tongSoLuongBan;

    @Column(name = "TONG_DOANH_SO")
    private BigDecimal tongDoanhSo;

    @Column(name = "TONG_LOI_NHUAN_GOP")
    private BigDecimal tongLoiNhuanGop;
}
