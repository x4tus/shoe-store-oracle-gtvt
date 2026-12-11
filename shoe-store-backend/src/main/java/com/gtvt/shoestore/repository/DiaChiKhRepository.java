package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.DiaChiKh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface DiaChiKhRepository extends JpaRepository<DiaChiKh, Long> {
    List<DiaChiKh> findByMaKhOrderByMacDinhDescMaDcAsc(Long maKh);

    @Modifying
    @Query("UPDATE DiaChiKh d SET d.macDinh = 0 WHERE d.maKh = :maKh")
    void clearDefaultForCustomer(Long maKh);
}
