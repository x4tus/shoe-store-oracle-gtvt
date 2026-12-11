package com.gtvt.shoestore.repository;

import com.gtvt.shoestore.entity.TaiKhoan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TaiKhoanRepository extends JpaRepository<TaiKhoan, Long> {
    Optional<TaiKhoan> findByEmailIgnoreCase(String email);
    Optional<TaiKhoan> findBySdt(String sdt);
    Optional<TaiKhoan> findByResetToken(String resetToken);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsBySdt(String sdt);
}
