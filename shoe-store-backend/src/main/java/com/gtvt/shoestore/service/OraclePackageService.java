package com.gtvt.shoestore.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Cầu nối trực tiếp tới hệ thống PL/SQL Package (PKG_BAN_HANG, PKG_CAU_HINH),
 * Stored Functions (FN_TINH_TIEN_GIAM, FN_TINH_PHI_SHIP) và truy vấn đặc thù Oracle
 * (CONNECT BY PRIOR, GROUP BY ROLLUP).
 */
@Service
@RequiredArgsConstructor
public class OraclePackageService {

    private final JdbcTemplate jdbcTemplate;

    public record CreatedOrderResult(Long maDh, String maCodeDh) {}

    public void setCurrentAccount(Long maTk) {
        jdbcTemplate.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall("{ call pkg_cau_hinh.set_current_account(?) }")) {
                if (maTk == null) {
                    cs.setNull(1, Types.NUMERIC);
                } else {
                    cs.setLong(1, maTk);
                }
                cs.execute();
                return null;
            }
        });
    }

    public BigDecimal tinhTienGiam(Long maKm, BigDecimal tienHang) {
        if (maKm == null || tienHang == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal res = jdbcTemplate.queryForObject(
                "SELECT fn_tinh_tien_giam(?, ?) FROM dual",
                BigDecimal.class,
                maKm,
                tienHang
        );
        return res != null ? res : BigDecimal.ZERO;
    }

    public BigDecimal tinhPhiShip(String hinhThucMua, BigDecimal tienHang) {
        BigDecimal res = jdbcTemplate.queryForObject(
                "SELECT fn_tinh_phi_ship(?, ?) FROM dual",
                BigDecimal.class,
                hinhThucMua != null ? hinhThucMua : "ONLINE",
                tienHang != null ? tienHang : BigDecimal.ZERO
        );
        return res != null ? res : BigDecimal.ZERO;
    }

    public Long taoPhieuNhap(String soPhieu, Long maNcc, Long maNv, LocalDateTime ngayNhap, String trangThai, String ghiChu) {
        return jdbcTemplate.execute((ConnectionCallback<Long>) con -> {
            try (CallableStatement cs = con.prepareCall("{ call pkg_ban_hang.sp_tao_phieu_nhap(?, ?, ?, ?, ?, ?, ?) }")) {
                cs.setString(1, soPhieu);
                cs.setLong(2, maNcc);
                cs.setLong(3, maNv);
                cs.setTimestamp(4, Timestamp.valueOf(ngayNhap != null ? ngayNhap : LocalDateTime.now()));
                cs.setString(5, trangThai != null ? trangThai : "DA_NHAP");
                cs.setString(6, ghiChu);
                cs.registerOutParameter(7, Types.NUMERIC);
                cs.execute();
                return cs.getLong(7);
            }
        });
    }

    public void themChiTietPhieuNhap(Long maPn, Long maBt, int soLuong, BigDecimal donGiaNhap) {
        jdbcTemplate.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall("{ call pkg_ban_hang.sp_them_ct_phieu_nhap(?, ?, ?, ?) }")) {
                cs.setLong(1, maPn);
                cs.setLong(2, maBt);
                cs.setInt(3, soLuong);
                cs.setBigDecimal(4, donGiaNhap);
                cs.execute();
                return null;
            }
        });
    }

    public CreatedOrderResult taoDonHang(
            Long maKh,
            String hinhThucMua,
            Long maNv,
            String maCodeKm,
            String phuongThucTt,
            String tenNguoiNhan,
            String sdtNguoiNhan,
            String emailNn,
            String diaChiGiao,
            LocalDateTime ngayDat,
            String ghiChu
    ) {
        return jdbcTemplate.execute((ConnectionCallback<CreatedOrderResult>) con -> {
            try (CallableStatement cs = con.prepareCall(
                    "{ call pkg_ban_hang.sp_tao_don_hang(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) }")) {
                if (maKh == null) cs.setNull(1, Types.NUMERIC); else cs.setLong(1, maKh);
                cs.setString(2, hinhThucMua != null ? hinhThucMua : "ONLINE");
                if (maNv == null) cs.setNull(3, Types.NUMERIC); else cs.setLong(3, maNv);
                cs.setString(4, (maCodeKm == null || maCodeKm.isBlank()) ? null : maCodeKm.trim());
                cs.setString(5, phuongThucTt != null ? phuongThucTt : "COD");
                cs.setString(6, tenNguoiNhan);
                cs.setString(7, sdtNguoiNhan);
                cs.setString(8, (emailNn == null || emailNn.isBlank()) ? null : emailNn.trim());
                cs.setString(9, diaChiGiao);
                cs.setTimestamp(10, Timestamp.valueOf(ngayDat != null ? ngayDat : LocalDateTime.now()));
                cs.setString(11, ghiChu);
                cs.registerOutParameter(12, Types.NUMERIC);
                cs.registerOutParameter(13, Types.VARCHAR);
                cs.execute();
                return new CreatedOrderResult(cs.getLong(12), cs.getString(13));
            }
        });
    }

    public void themSpDonHang(Long maDh, Long maBt, int soLuong) {
        jdbcTemplate.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall("{ call pkg_ban_hang.sp_them_sp_don_hang(?, ?, ?) }")) {
                cs.setLong(1, maDh);
                cs.setLong(2, maBt);
                cs.setInt(3, soLuong);
                cs.execute();
                return null;
            }
        });
    }

    public void capNhatTrangThaiDonHang(
            Long maDh,
            String trangThaiMoi,
            Long maNv,
            String lyDo,
            String donViVc,
            String maVanDon
    ) {
        jdbcTemplate.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall(
                    "{ call pkg_ban_hang.sp_cap_nhat_trang_thai_dh(?, ?, ?, ?, ?, ?) }")) {
                cs.setLong(1, maDh);
                cs.setString(2, trangThaiMoi);
                if (maNv == null) cs.setNull(3, Types.NUMERIC); else cs.setLong(3, maNv);
                cs.setString(4, lyDo);
                cs.setString(5, donViVc);
                cs.setString(6, maVanDon);
                cs.execute();
                return null;
            }
        });
    }

    public void ghiNhanThanhToan(
            Long maDh,
            String phuongThuc,
            BigDecimal soTien,
            String loaiGd,
            String trangThai,
            String maGd,
            String maPhanHoi,
            LocalDateTime ngayTt,
            String ghiChu
    ) {
        jdbcTemplate.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall(
                    "{ call pkg_ban_hang.sp_ghi_nhan_thanh_toan(?, ?, ?, ?, ?, ?, ?, ?, ?) }")) {
                cs.setLong(1, maDh);
                cs.setString(2, phuongThuc);
                cs.setBigDecimal(3, soTien);
                cs.setString(4, loaiGd != null ? loaiGd : "THU_TIEN");
                cs.setString(5, trangThai != null ? trangThai : "THANH_CONG");
                cs.setString(6, maGd);
                cs.setString(7, maPhanHoi);
                if (ngayTt == null) cs.setNull(8, Types.TIMESTAMP); else cs.setTimestamp(8, Timestamp.valueOf(ngayTt));
                cs.setString(9, ghiChu);
                cs.execute();
                return null;
            }
        });
    }

    /**
     * Truy vấn phân cấp danh mục bằng CONNECT BY PRIOR đặc trưng của Oracle.
     */
    public List<Map<String, Object>> queryCategoryHierarchy() {
        String sql = """
                SELECT ma_dm AS "maDm",
                       ten_dm AS "tenDm",
                       slug AS "slug",
                       ma_dm_cha AS "maDmCha",
                       hinh_anh_url AS "hinhAnhUrl",
                       thu_tu AS "thuTu",
                       trang_thai AS "trangThai",
                       LEVEL AS "cap",
                       SYS_CONNECT_BY_PATH(ten_dm, ' > ') AS "breadcrumb"
                  FROM danh_muc
                 WHERE trang_thai = 1
                 START WITH ma_dm_cha IS NULL
                CONNECT BY PRIOR ma_dm = ma_dm_cha
                 ORDER SIBLINGS BY thu_tu, ten_dm
                """;
        return jdbcTemplate.queryForList(sql);
    }

    /**
     * Truy vấn cây sơ đồ tổ chức nhân sự bằng CONNECT BY PRIOR.
     */
    public List<Map<String, Object>> queryStaffHierarchy() {
        String sql = """
                SELECT nv.ma_nv AS "maNv",
                       nv.ma_code_nv AS "maCodeNv",
                       nv.ho_ten AS "hoTen",
                       nv.chuc_vu AS "chucVu",
                       nv.sdt AS "sdt",
                       nv.email AS "email",
                       nv.luong_co_ban AS "luongCoBan",
                       nv.ma_quan_ly AS "maQuanLy",
                       nv.trang_thai AS "trangThai",
                       LEVEL AS "capBac",
                       SYS_CONNECT_BY_PATH(nv.ho_ten, ' -> ') AS "chuoiQuanLy"
                  FROM nhan_vien nv
                 START WITH nv.ma_quan_ly IS NULL
                CONNECT BY PRIOR nv.ma_nv = nv.ma_quan_ly
                 ORDER SIBLINGS BY nv.ma_nv
                """;
        return jdbcTemplate.queryForList(sql);
    }

    /**
     * Báo cáo tổng hợp doanh số & lợi nhuận đa chiều bằng Oracle GROUP BY ROLLUP.
     */
    public List<Map<String, Object>> querySalesRollupByBrandAndCategory() {
        String sql = """
                SELECT NVL(th.ten_th, 'TỔNG TOÀN CỬA HÀNG') AS "thuongHieu",
                       CASE
                           WHEN GROUPING(th.ten_th) = 0 AND GROUPING(dm.ten_dm) = 1 THEN 'Tổng theo ' || th.ten_th
                           WHEN GROUPING(th.ten_th) = 1 THEN 'Tất cả danh mục'
                           ELSE dm.ten_dm
                       END AS "danhMuc",
                       GROUPING(th.ten_th) AS "isGrandTotal",
                       GROUPING(dm.ten_dm) AS "isSubTotal",
                       SUM(ct.so_luong) AS "tongDoiBan",
                       SUM(ct.thanh_tien) AS "doanhSoHang",
                       SUM(ct.loi_nhuan_gop) AS "loiNhuanGop"
                  FROM chi_tiet_dh ct
                  JOIN don_hang dh    ON ct.ma_dh = dh.ma_dh
                  JOIN bien_the_sp bt ON ct.ma_bt = bt.ma_bt
                  JOIN san_pham sp    ON bt.ma_sp = sp.ma_sp
                  JOIN thuong_hieu th ON sp.ma_th = th.ma_th
                  JOIN danh_muc dm    ON sp.ma_dm = dm.ma_dm
                 WHERE dh.trang_thai = 'HOAN_THANH'
                 GROUP BY ROLLUP(th.ten_th, dm.ten_dm)
                 ORDER BY GROUPING(th.ten_th), th.ten_th, GROUPING(dm.ten_dm), SUM(ct.thanh_tien) DESC
                """;
        return jdbcTemplate.queryForList(sql);
    }

    /**
     * Đối soát kiểm toán kho thực tế (BIEN_THE_SP.so_luong_ton vs SUM(LICH_SU_KHO.so_luong_thay_doi)).
     */
    public List<Map<String, Object>> queryStockAuditReconciliation() {
        String sql = """
                SELECT bt.ma_bt AS "maBt",
                       bt.ma_sku AS "maSku",
                       sp.ten_sp AS "tenSp",
                       ms.ten_mau AS "tenMau",
                       kc.size_eu AS "sizeEu",
                       bt.so_luong_ton AS "tonHienTai",
                       NVL(SUM(lsk.so_luong_thay_doi), 0) AS "tongBienDongLichSu",
                       (bt.so_luong_ton - NVL(SUM(lsk.so_luong_thay_doi), 0)) AS "chenhLechKiemToan",
                       bt.ton_toi_thieu AS "tonToiThieu",
                       CASE
                           WHEN bt.so_luong_ton = 0 THEN 'HET_HANG'
                           WHEN bt.so_luong_ton <= bt.ton_toi_thieu THEN 'SAP_HET'
                           ELSE 'AN_TOAN'
                       END AS "canhBao"
                  FROM bien_the_sp bt
                  JOIN san_pham sp          ON bt.ma_sp   = sp.ma_sp
                  JOIN mau_sac ms           ON bt.ma_mau  = ms.ma_mau
                  JOIN kich_co kc           ON bt.ma_size = kc.ma_size
                  LEFT JOIN lich_su_kho lsk ON bt.ma_bt   = lsk.ma_bt
                 GROUP BY bt.ma_bt, bt.ma_sku, sp.ten_sp, ms.ten_mau, kc.size_eu, bt.so_luong_ton, bt.ton_toi_thieu
                 ORDER BY bt.so_luong_ton ASC, bt.ma_bt ASC
                """;
        return jdbcTemplate.queryForList(sql);
    }
}
