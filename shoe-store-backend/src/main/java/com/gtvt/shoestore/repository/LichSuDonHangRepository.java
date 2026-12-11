package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.LichSuDonHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LichSuDonHangRepository extends JpaRepository<LichSuDonHang, Long> {
    List<LichSuDonHang> findByMaDhOrderByThoiGianAscMaLsdhAsc(Long maDh);
}
