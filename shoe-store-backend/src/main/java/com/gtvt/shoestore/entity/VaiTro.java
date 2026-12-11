package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "VAI_TRO")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VaiTro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_VT")
    private Long maVt;

    @Column(name = "MA_CODE_VT", nullable = false, unique = true)
    private String maCodeVt;

    @Column(name = "TEN_VT", nullable = false)
    private String tenVt;

    @Column(name = "MO_TA")
    private String moTa;
}
