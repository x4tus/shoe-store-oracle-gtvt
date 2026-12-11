package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.HinhAnhSp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface HinhAnhSpRepository extends JpaRepository<HinhAnhSp, Long> {
    List<HinhAnhSp> findByMaSpOrderByMaMauAscLaAnhChinhDescThuTuAsc(Long maSp);
    long countByMaSpAndMaMau(Long maSp, Long maMau);
    long countByMaSpAndMaMauIsNull(Long maSp);

    @Modifying
    @Query("UPDATE HinhAnhSp h SET h.laAnhChinh = 0 WHERE h.maSp = :maSp AND ((:maMau IS NULL AND h.maMau IS NULL) OR h.maMau = :maMau)")
    void clearPrimaryInColorGroup(Long maSp, Long maMau);
}
