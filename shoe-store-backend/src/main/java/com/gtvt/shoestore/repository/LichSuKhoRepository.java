package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.LichSuKho;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface LichSuKhoRepository extends JpaRepository<LichSuKho, Long>, JpaSpecificationExecutor<LichSuKho> {
    List<LichSuKho> findByMaBtOrderByThoiGianDescMaLsDesc(Long maBt);
    List<LichSuKho> findTop200ByOrderByThoiGianDescMaLsDesc();
}
