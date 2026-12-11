package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VTonKhoChiTiet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface VTonKhoChiTietRepository extends JpaRepository<VTonKhoChiTiet, Long>, JpaSpecificationExecutor<VTonKhoChiTiet> {
    List<VTonKhoChiTiet> findByTinhTrangKhoInOrderBySoLuongTonAsc(List<String> statuses);
    long countByTinhTrangKhoIn(List<String> statuses);
}
