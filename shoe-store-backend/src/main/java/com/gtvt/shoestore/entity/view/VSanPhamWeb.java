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
@Table(name = "V_SAN_PHAM_WEB")
@Getter
@Setter
public class VSanPhamWeb {
    @Id
    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "MA_CODE_SP")
    private String maCodeSp;

    @Column(name = "TEN_SP")
    private String tenSp;

    @Column(name = "SLUG")
    private String slug;

    @Column(name = "MA_TH")
    private Long maTh;

    @Column(name = "TEN_TH")
    private String tenTh;

    @Column(name = "THUONG_HIEU_SLUG")
    private String thuongHieuSlug;

    @Column(name = "MA_DM")
    private Long maDm;

    @Column(name = "TEN_DM")
    private String tenDm;

    @Column(name = "DANH_MUC_SLUG")
    private String danhMucSlug;

    @Column(name = "GIOI_TINH")
    private String gioiTinh;

    @Column(name = "GIA_NIEM_YET")
    private BigDecimal giaNiemYet;

    @Column(name = "GIA_BAN_THAP_NHAT")
    private BigDecimal giaBanThapNhat;

    @Column(name = "GIA_BAN_CAO_NHAT")
    private BigDecimal giaBanCaoNhat;

    @Column(name = "ANH_DAI_DIEN")
    private String anhDaiDien;

    @Column(name = "NOI_BAT")
    private Integer noiBat;

    @Column(name = "LUOT_XEM")
    private Long luotXem;

    @Column(name = "SO_MAU_SAC")
    private Integer soMauSac;

    @Column(name = "SO_BIEN_THE")
    private Integer soBienThe;

    @Column(name = "TONG_TON_KHO")
    private Integer tongTonKho;

    @Column(name = "DIEM_SAO_TB")
    private BigDecimal diemSaoTb;

    @Column(name = "SO_LUOT_DANH_GIA")
    private Integer soLuotDanhGia;

    @Column(name = "TRANG_THAI")
    private String trangThai;
}
