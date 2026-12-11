package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.VaiTro;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VaiTroRepository extends JpaRepository<VaiTro, Long> {
    Optional<VaiTro> findByMaCodeVt(String maCodeVt);
}
