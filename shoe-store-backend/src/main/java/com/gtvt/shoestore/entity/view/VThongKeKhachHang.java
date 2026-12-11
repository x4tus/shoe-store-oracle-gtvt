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
@Table(name = "V_THONG_KE_KHACH_HANG")
@Getter
@Setter
public class VThongKeKhachHang {
    @Id
    @Column(name = "MA_KH")
    private Long maKh;

    @Column(name = "HO_TEN")
    private String hoTen;

    @Column(name = "SDT")
    private String sdt;

    @Column(name = "EMAIL")
    private String email;

    @Column(name = "MA_TK")
    private Long maTk;

    @Column(name = "DA_CO_TK_WEB")
    private Integer daCoTkWeb;

    @Column(name = "HANG_THANH_VIEN")
    private String hangThanhVien;

    @Column(name = "DIEM_TICH_LUY")
    private Integer diemTichLuy;

    @Column(name = "SO_DON_HOAN_THANH")
    private Long soDonHoanThanh;

    @Column(name = "TONG_CHI_TIEU")
    private BigDecimal tongChiTieu;

    @Column(name = "LAN_MUA_GAN_NHAT")
    private LocalDateTime lanMuaGanNhat;
}
