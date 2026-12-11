package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.DanhMuc;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DanhMucRepository extends JpaRepository<DanhMuc, Long> {
    List<DanhMuc> findAllByOrderByThuTuAscTenDmAsc();
}
