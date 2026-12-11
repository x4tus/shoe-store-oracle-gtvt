package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.PhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, Long> {
    List<PhieuNhap> findAllByOrderByNgayNhapDescMaPnDesc();
}
