package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.ChiTietGioHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChiTietGioHangRepository extends JpaRepository<ChiTietGioHang, Long> {
    List<ChiTietGioHang> findByMaGhOrderByMaCtghAsc(Long maGh);
    Optional<ChiTietGioHang> findByMaGhAndMaBt(Long maGh, Long maBt);
    void deleteByMaGh(Long maGh);
}
