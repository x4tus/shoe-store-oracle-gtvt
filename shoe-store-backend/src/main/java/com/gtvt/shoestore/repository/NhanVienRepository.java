package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.NhanVien;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NhanVienRepository extends JpaRepository<NhanVien, Long> {
    Optional<NhanVien> findByMaTk(Long maTk);
    List<NhanVien> findAllByOrderByMaNvAsc();
}
