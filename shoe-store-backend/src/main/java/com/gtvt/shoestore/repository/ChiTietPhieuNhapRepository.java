package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.ChiTietPhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChiTietPhieuNhapRepository extends JpaRepository<ChiTietPhieuNhap, Long> {
    List<ChiTietPhieuNhap> findByMaPnOrderByMaCtpnAsc(Long maPn);
}
