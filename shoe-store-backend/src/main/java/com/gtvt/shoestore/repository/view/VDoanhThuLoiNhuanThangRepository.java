package com.gtvt.shoestore.repository.view;

import com.gtvt.shoestore.entity.view.VDoanhThuLoiNhuanThang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VDoanhThuLoiNhuanThangRepository extends JpaRepository<VDoanhThuLoiNhuanThang, String> {
    List<VDoanhThuLoiNhuanThang> findAllByOrderByThangAsc();
}
