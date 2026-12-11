package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VThongKeKhachHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VThongKeKhachHangRepository extends JpaRepository<VThongKeKhachHang, Long> {
    List<VThongKeKhachHang> findAllByOrderByTongChiTieuDesc();
}
