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
@Table(name = "V_DANH_SACH_SAN_PHAM")
@Getter
@Setter
public class VDanhSachSanPham {
    @Id
    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "MA_CODE_SP")
    private String maCodeSp;

    @Column(name = "TEN_SP")
    private String tenSp;

    @Column(name = "SLUG")
    private String slug;

    @Column(name = "TEN_TH")
    private String tenTh;

    @Column(name = "TEN_DM")
    private String tenDm;

    @Column(name = "GIOI_TINH")
    private String gioiTinh;

    @Column(name = "GIA_NIEM_YET")
    private BigDecimal giaNiemYet;

    @Column(name = "GIA_BAN_THAP_NHAT")
    private BigDecimal giaBanThapNhat;

    @Column(name = "GIA_BAN_CAO_NHAT")
    private BigDecimal giaBanCaoNhat;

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
