package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.BienTheSp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BienTheSpRepository extends JpaRepository<BienTheSp, Long> {
    List<BienTheSp> findByMaSpOrderByMaMauAscMaSizeAsc(Long maSp);
    Optional<BienTheSp> findByMaSkuIgnoreCase(String maSku);
    Optional<BienTheSp> findByMaSpAndMaMauAndMaSize(Long maSp, Long maMau, Long maSize);
}
