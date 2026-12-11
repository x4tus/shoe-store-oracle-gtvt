package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.GioHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GioHangRepository extends JpaRepository<GioHang, Long> {
    Optional<GioHang> findByMaKh(Long maKh);
    Optional<GioHang> findBySessionId(String sessionId);
}
