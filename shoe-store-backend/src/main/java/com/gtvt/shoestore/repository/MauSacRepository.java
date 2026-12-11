package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.MauSac;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MauSacRepository extends JpaRepository<MauSac, Long> {
    List<MauSac> findAllByOrderByMaMauAsc();
}
