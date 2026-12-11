package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "KICH_CO")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KichCo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_SIZE")
    private Long maSize;

    @Column(name = "SIZE_EU", nullable = false, unique = true)
    private BigDecimal sizeEu;

    @Column(name = "SIZE_US")
    private BigDecimal sizeUs;

    @Column(name = "CHIEU_DAI_CM")
    private BigDecimal chieuDaiCm;
}
