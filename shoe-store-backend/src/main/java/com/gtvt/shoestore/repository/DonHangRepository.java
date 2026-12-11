package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.DonHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long> {
    Optional<DonHang> findByMaCodeDhIgnoreCase(String maCodeDh);
    Optional<DonHang> findByMaCodeDhIgnoreCaseAndSdtNguoiNhan(String maCodeDh, String sdtNguoiNhan);
    List<DonHang> findByMaKhOrderByNgayDatDescMaDhDesc(Long maKh);
    long countByTrangThai(String trangThai);
    long countByTrangThaiTt(String trangThaiTt);
}
