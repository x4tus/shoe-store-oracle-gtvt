package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "CHI_TIET_GIO_HANG")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChiTietGioHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_CTGH")
    private Long maCtgh;

    @Column(name = "MA_GH", nullable = false)
    private Long maGh;

    @Column(name = "MA_BT", nullable = false)
    private Long maBt;

    @Builder.Default
    @Column(name = "SO_LUONG", nullable = false)
    private Integer soLuong = 1;

    @Column(name = "NGAY_THEM", insertable = false, updatable = false)
    private LocalDateTime ngayThem;
}
