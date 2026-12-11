package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.SanPham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface SanPhamRepository extends JpaRepository<SanPham, Long> {
    Optional<SanPham> findBySlug(String slug);

    @Modifying
    @Query("UPDATE SanPham s SET s.luotXem = s.luotXem + 1 WHERE s.maSp = :maSp")
    void incrementViews(Long maSp);
}
