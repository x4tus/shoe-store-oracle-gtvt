package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "KHACH_HANG")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KhachHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_KH")
    private Long maKh;

    @Column(name = "MA_TK", unique = true)
    private Long maTk;

    @Column(name = "HO_TEN", nullable = false)
    private String hoTen;

    @Column(name = "GIOI_TINH")
    private String gioiTinh;

    @Column(name = "NGAY_SINH")
    private LocalDate ngaySinh;

    @Column(name = "SDT", nullable = false, unique = true)
    private String sdt;

    @Column(name = "EMAIL", unique = true)
    private String email;

    @Builder.Default
    @Column(name = "HANG_THANH_VIEN", nullable = false)
    private String hangThanhVien = "THANH_VIEN";

    @Builder.Default
    @Column(name = "DIEM_TICH_LUY", nullable = false)
    private Integer diemTichLuy = 0;

    @Builder.Default
    @Column(name = "TRANG_THAI", nullable = false)
    private Integer trangThai = 1;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;
}
