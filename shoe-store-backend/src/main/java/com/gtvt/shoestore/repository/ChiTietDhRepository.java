package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.ChiTietDh;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChiTietDhRepository extends JpaRepository<ChiTietDh, Long> {
    List<ChiTietDh> findByMaDhOrderByMaCtdhAsc(Long maDh);
}
