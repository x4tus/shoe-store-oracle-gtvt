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
@Table(name = "V_GIO_HANG_CHI_TIET")
@Getter
@Setter
public class VGioHangChiTiet {
    @Id
    @Column(name = "MA_CTGH")
    private Long maCtgh;

    @Column(name = "MA_GH")
    private Long maGh;

    @Column(name = "MA_KH")
    private Long maKh;

    @Column(name = "SESSION_ID")
    private String sessionId;

    @Column(name = "MA_BT")
    private Long maBt;

    @Column(name = "MA_SKU")
    private String maSku;

    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "TEN_SP")
    private String tenSp;

    @Column(name = "SLUG")
    private String slug;

    @Column(name = "TEN_MAU")
    private String tenMau;

    @Column(name = "MA_HEX")
    private String maHex;

    @Column(name = "SIZE_EU")
    private BigDecimal sizeEu;

    @Column(name = "ANH_URL")
    private String anhUrl;

    @Column(name = "DON_GIA_HIEN_TAI")
    private BigDecimal donGiaHienTai;

    @Column(name = "SO_LUONG")
    private Integer soLuong;

    @Column(name = "TAM_TINH")
    private BigDecimal tamTinh;

    @Column(name = "SO_LUONG_TON")
    private Integer soLuongTon;

    @Column(name = "CO_THE_MUA")
    private Integer coTheMua;
}
