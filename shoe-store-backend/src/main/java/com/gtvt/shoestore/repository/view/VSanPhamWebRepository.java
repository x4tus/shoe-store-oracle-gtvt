package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VSanPhamWeb;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface VSanPhamWebRepository extends JpaRepository<VSanPhamWeb, Long>, JpaSpecificationExecutor<VSanPhamWeb> {
    Optional<VSanPhamWeb> findBySlug(String slug);
    List<VSanPhamWeb> findByTrangThaiAndNoiBatOrderByLuotXemDesc(String trangThai, Integer noiBat);
}
