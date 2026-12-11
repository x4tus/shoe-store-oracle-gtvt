package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VGioHangChiTiet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VGioHangChiTietRepository extends JpaRepository<VGioHangChiTiet, Long> {
    List<VGioHangChiTiet> findByMaKhOrderByMaCtghAsc(Long maKh);
    List<VGioHangChiTiet> findBySessionIdOrderByMaCtghAsc(String sessionId);
}
