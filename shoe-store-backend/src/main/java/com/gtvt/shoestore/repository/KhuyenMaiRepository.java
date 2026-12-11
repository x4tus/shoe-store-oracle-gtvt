package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.KhuyenMai;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface KhuyenMaiRepository extends JpaRepository<KhuyenMai, Long> {
    Optional<KhuyenMai> findByMaCodeIgnoreCase(String maCode);

    @Query("SELECT k FROM KhuyenMai k WHERE k.trangThai = 1 AND k.soLuongDaDung < k.soLuongToiDa AND :today BETWEEN k.ngayBatDau AND k.ngayKetThuc ORDER BY k.giaTriGiam DESC")
    List<KhuyenMai> findAvailableVouchers(LocalDate today);

    List<KhuyenMai> findAllByOrderByMaKmDesc();
}
