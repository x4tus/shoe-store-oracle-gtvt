package com.gtvt.shoestore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "MAU_SAC")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MauSac {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MA_MAU")
    private Long maMau;

    @Column(name = "TEN_MAU", nullable = false, unique = true)
    private String tenMau;

    @Column(name = "MA_HEX")
    private String maHex;
}
