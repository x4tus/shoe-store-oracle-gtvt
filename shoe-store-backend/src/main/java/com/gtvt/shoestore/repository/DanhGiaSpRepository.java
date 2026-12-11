package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.DanhGiaSp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DanhGiaSpRepository extends JpaRepository<DanhGiaSp, Long> {
    List<DanhGiaSp> findByMaSpAndTrangThaiOrderByNgayTaoDesc(Long maSp, Integer trangThai);
    List<DanhGiaSp> findAllByOrderByNgayTaoDesc();
    List<DanhGiaSp> findByMaKh(Long maKh);
    boolean existsByMaCtdh(Long maCtdh);
    long countByPhanHoiShopIsNullAndTrangThai(Integer trangThai);
}
