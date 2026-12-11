package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "SAN_PHAM")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_SP")
    private Long maSp;

    @Column(name = "MA_CODE_SP", nullable = false, unique = true)
    private String maCodeSp;

    @Column(name = "TEN_SP", nullable = false)
    private String tenSp;

    @Column(name = "SLUG", nullable = false, unique = true)
    private String slug;

    @Column(name = "MA_TH", nullable = false)
    private Long maTh;

    @Column(name = "MA_DM", nullable = false)
    private Long maDm;

    @Builder.Default
    @Column(name = "GIOI_TINH", nullable = false)
    private String gioiTinh = "UNISEX";

    @Column(name = "CHAT_LIEU")
    private String chatLieu;

    @Column(name = "GIA_NIEM_YET", nullable = false)
    private BigDecimal giaNiemYet;

    @Column(name = "ANH_DAI_DIEN")
    private String anhDaiDien;

    @Builder.Default
    @Column(name = "NOI_BAT", nullable = false)
    private Integer noiBat = 0;

    @Builder.Default
    @Column(name = "LUOT_XEM", nullable = false)
    private Long luotXem = 0L;

    @Column(name = "MO_TA")
    private String moTa;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private String trangThai = "DANG_BAN";

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;

    @Column(name = "NGAY_CAP_NHAT", insertable = false, updatable = false)
    private LocalDateTime ngayCapNhat;
}
