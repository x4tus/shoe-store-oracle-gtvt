package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.ThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {
    List<ThanhToan> findByMaDhOrderByMaTtAsc(Long maDh);
}
