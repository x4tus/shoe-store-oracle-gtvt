package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.KichCo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KichCoRepository extends JpaRepository<KichCo, Long> {
    List<KichCo> findAllByOrderBySizeEuAsc();
}
