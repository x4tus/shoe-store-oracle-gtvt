package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VDonHangTongHop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VDonHangTongHopRepository extends JpaRepository<VDonHangTongHop, Long>, JpaSpecificationExecutor<VDonHangTongHop> {
}
