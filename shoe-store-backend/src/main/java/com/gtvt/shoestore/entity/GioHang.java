package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "GIO_HANG")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GioHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_GH")
    private Long maGh;

    @Column(name = "MA_KH", unique = true)
    private Long maKh;

    @Column(name = "SESSION_ID", unique = true)
    private String sessionId;

    @Column(name = "NGAY_TAO", insertable = false, updatable = false)
    private LocalDateTime ngayTao;

    @Column(name = "NGAY_CAP_NHAT", insertable = false, updatable = false)
    private LocalDateTime ngayCapNhat;
}
