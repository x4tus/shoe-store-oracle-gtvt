package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.ThuongHieu;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThuongHieuRepository extends JpaRepository<ThuongHieu, Long> {
    List<ThuongHieu> findAllByOrderByTenThAsc();
    List<ThuongHieu> findByTrangThaiOrderByTenThAsc(Integer trangThai);
}
