package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.KhachHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface KhachHangRepository extends JpaRepository<KhachHang, Long> {
    Optional<KhachHang> findByMaTk(Long maTk);
    Optional<KhachHang> findBySdt(String sdt);
    List<KhachHang> findTop20ByHoTenContainingIgnoreCaseOrSdtContainingOrderByMaKhDesc(String hoTen, String sdt);
}
