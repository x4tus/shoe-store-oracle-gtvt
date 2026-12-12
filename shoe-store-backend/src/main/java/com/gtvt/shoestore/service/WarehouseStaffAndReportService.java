package com.gtvt.shoestore.service;

import com.gtvt.shoestore.common.AppException;
import com.gtvt.shoestore.dto.WarehouseAndAdminDtos.*;
import com.gtvt.shoestore.entity.*;
import com.gtvt.shoestore.entity.view.*;
import com.gtvt.shoestore.repository.*;
import com.gtvt.shoestore.repository.view.*;
import com.gtvt.shoestore.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WarehouseStaffAndReportService {

    private final NhaCungCapRepository nhaCungCapRepo;
    private final PhieuNhapRepository phieuNhapRepo;
    private final ChiTietPhieuNhapRepository ctPhieuNhapRepo;
    private final LichSuKhoRepository lichSuKhoRepo;
    private final BienTheSpRepository bienTheRepo;
    private final SanPhamRepository sanPhamRepo;
    private final MauSacRepository mauSacRepo;
    private final KichCoRepository kichCoRepo;
    private final NhanVienRepository nhanVienRepo;
    private final TaiKhoanRepository taiKhoanRepo;
    private final VaiTroRepository vaiTroRepo;
    private final KhachHangRepository khachHangRepo;
    private final DonHangRepository donHangRepo;
    private final DanhGiaSpRepository danhGiaRepo;
    private final VTonKhoChiTietRepository vTonKhoRepo;
    private final VDoanhThuLoiNhuanThangRepository vDoanhThuThangRepo;
    private final VTopSanPhamBanChayRepository vTopSpRepo;
    private final VThongKeKhachHangRepository vThongKeKhRepo;
    private final OraclePackageService oraclePkg;
    private final PasswordEncoder passwordEncoder;
    private final EntityManager entityManager;

    // =========================================================================
    // 1. NHÀ CUNG CẤP & PHIẾU NHẬP KHO (QUA PKG_BAN_HANG)
    // =========================================================================

    @Transactional(readOnly = true)
    public List<NhaCungCap> getAllSuppliers() {
        return nhaCungCapRepo.findAllByOrderByTenNccAsc();
    }

    @Transactional
    public NhaCungCap saveSupplier(Long maNcc, SupplierRequest req) {
        NhaCungCap ncc = maNcc != null
                ? nhaCungCapRepo.findById(maNcc).orElseThrow(() -> AppException.notFound("Không tìm thấy nhà cung cấp"))
                : new NhaCungCap();
        ncc.setTenNcc(req.tenNcc().trim());
        ncc.setMaSoThue(req.maSoThue() != null && !req.maSoThue().isBlank() ? req.maSoThue().trim() : null);
        ncc.setNguoiLienHe(req.nguoiLienHe());
        ncc.setSdt(req.sdt().trim());
        ncc.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim().toLowerCase() : null);
        ncc.setDiaChi(req.diaChi());
        ncc.setTrangThai(req.trangThai() != null ? req.trangThai() : 1);
        return nhaCungCapRepo.save(ncc);
    }

    @Transactional(readOnly = true)
    public List<ImportReceiptDetailResponse> listImportReceipts() {
        List<PhieuNhap> receipts = phieuNhapRepo.findAllByOrderByNgayNhapDescMaPnDesc();
        Map<Long, NhaCungCap> nccMap = nhaCungCapRepo.findAll().stream()
                .collect(Collectors.toMap(NhaCungCap::getMaNcc, Function.identity()));
        Map<Long, NhanVien> nvMap = nhanVienRepo.findAll().stream()
                .collect(Collectors.toMap(NhanVien::getMaNv, Function.identity()));
        Map<Long, VTonKhoChiTiet> skuMap = vTonKhoRepo.findAll().stream()
                .collect(Collectors.toMap(VTonKhoChiTiet::getMaBt, Function.identity()));

        return receipts.stream().map(pn -> {
            NhaCungCap ncc = nccMap.get(pn.getMaNcc());
            NhanVien nv = nvMap.get(pn.getMaNv());
            List<ImportItemDetailDto> items = ctPhieuNhapRepo.findByMaPnOrderByMaCtpnAsc(pn.getMaPn()).stream()
                    .map(ct -> {
                        VTonKhoChiTiet info = skuMap.get(ct.getMaBt());
                        return new ImportItemDetailDto(
                                ct,
                                info != null ? info.getMaSku() : "",
                                info != null ? info.getTenSp() : "",
                                info != null ? info.getTenMau() : "",
                                info != null ? info.getSizeEu() : null
                        );
                    }).toList();
            return new ImportReceiptDetailResponse(
                    pn,
                    ncc != null ? ncc.getTenNcc() : "",
                    nv != null ? nv.getHoTen() : "",
                    items
            );
        }).toList();
    }

    @Transactional
    public ImportReceiptDetailResponse createImportReceipt(UserPrincipal staff, CreateImportReceiptRequest req) {
        Long maNv = resolveStaffId(staff);
        String soPhieu = (req.soPhieu() != null && !req.soPhieu().isBlank())
                ? req.soPhieu().trim().toUpperCase()
                : "PN" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd-HHmmss"));
        String trangThai = (req.trangThai() != null && !req.trangThai().isBlank())
                ? req.trangThai().trim().toUpperCase() : "DA_NHAP";

        // Gộp trùng maBt và sắp xếp tăng dần chống deadlock khi khóa FOR UPDATE
        Map<Long, ImportItemInput> merged = new TreeMap<>();
        for (ImportItemInput i : req.items()) {
            merged.merge(i.maBt(), i, (oldVal, newVal) -> new ImportItemInput(
                    oldVal.maBt(),
                    oldVal.soLuongNhap() + newVal.soLuongNhap(),
                    newVal.donGiaNhap()
            ));
        }

        Long maPn = oraclePkg.taoPhieuNhap(soPhieu, req.maNcc(), maNv, LocalDateTime.now(), trangThai, req.ghiChu());
        for (ImportItemInput item : merged.values()) {
            oraclePkg.themChiTietPhieuNhap(maPn, item.maBt(), item.soLuongNhap(), item.donGiaNhap());
        }

        entityManager.clear();
        return getImportReceiptById(maPn);
    }

    @Transactional
    public ImportReceiptDetailResponse updateImportReceiptStatus(UserPrincipal staff, Long maPn, String newStatus) {
        PhieuNhap pn = phieuNhapRepo.findById(maPn)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy phiếu nhập #" + maPn));
        String target = newStatus.trim().toUpperCase();
        if (!"NHAP_TAM".equals(pn.getTrangThai())) {
            throw new AppException("Chỉ được xác nhận hoặc hủy phiếu nhập đang ở trạng thái Nháp (NHAP_TAM)");
        }
        if (!"DA_NHAP".equals(target) && !"DA_HUY".equals(target)) {
            throw new AppException("Trạng thái phiếu nhập đích không hợp lệ (chỉ chấp nhận DA_NHAP hoặc DA_HUY)");
        }
        String actorName = resolveActorLabel(staff);
        String actionLabel = "DA_NHAP".equals(target) ? "Xác nhận nhập kho" : "Hủy phiếu nháp";
        String stamp = "[" + actionLabel + " bởi " + actorName + " lúc "
                + LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")) + "]";
        String oldNote = pn.getGhiChu() != null ? pn.getGhiChu().trim() : "";
        String combined = oldNote.isEmpty() ? stamp : (oldNote + " | " + stamp);
        if (combined.length() > 300) {
            combined = combined.substring(combined.length() - 300);
        }
        pn.setGhiChu(combined);
        pn.setTrangThai(target);
        phieuNhapRepo.saveAndFlush(pn);
        entityManager.clear();
        return getImportReceiptById(maPn);
    }

    private String resolveActorLabel(UserPrincipal staff) {
        if (staff == null) return "Hệ thống";
        NhanVien nv = staff.getMaNv() != null ? nhanVienRepo.findById(staff.getMaNv()).orElse(null) : null;
        if (nv != null) {
            String title = switch (nv.getChucVu() != null ? nv.getChucVu() : "") {
                case "QUAN_LY" -> "Quản lý";
                case "TRUONG_CA" -> "Trưởng ca";
                case "THU_KHO" -> "Thủ kho";
                case "THU_NGAN" -> "Thu ngân";
                case "BAN_HANG" -> "NV Bán hàng";
                default -> staff.getRoleCode();
            };
            return title + " - " + nv.getHoTen();
        }
        return "ADMIN".equals(staff.getRoleCode()) ? "Admin hệ thống" : staff.getEmail();
    }

    @Transactional(readOnly = true)
    public ImportReceiptDetailResponse getImportReceiptById(Long maPn) {
        PhieuNhap pn = phieuNhapRepo.findById(maPn)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy phiếu nhập #" + maPn));
        NhaCungCap ncc = nhaCungCapRepo.findById(pn.getMaNcc()).orElse(null);
        NhanVien nv = nhanVienRepo.findById(pn.getMaNv()).orElse(null);
        Map<Long, VTonKhoChiTiet> skuMap = vTonKhoRepo.findAll().stream()
                .collect(Collectors.toMap(VTonKhoChiTiet::getMaBt, Function.identity()));

        List<ImportItemDetailDto> items = ctPhieuNhapRepo.findByMaPnOrderByMaCtpnAsc(maPn).stream()
                .map(ct -> {
                    VTonKhoChiTiet info = skuMap.get(ct.getMaBt());
                    return new ImportItemDetailDto(
                            ct,
                            info != null ? info.getMaSku() : "",
                            info != null ? info.getTenSp() : "",
                            info != null ? info.getTenMau() : "",
                            info != null ? info.getSizeEu() : null
                    );
                }).toList();

        return new ImportReceiptDetailResponse(
                pn,
                ncc != null ? ncc.getTenNcc() : "",
                nv != null ? nv.getHoTen() : "",
                items
        );
    }

    // =========================================================================
    // 2. TỒN KHO CHI TIẾT, THẺ KHO LICH_SU_KHO & ĐỐI SOÁT KIỂM TOÁN
    // =========================================================================

    @Transactional(readOnly = true)
    public List<VTonKhoChiTiet> listInventory(String tinhTrangKho, String keyword) {
        List<VTonKhoChiTiet> all = vTonKhoRepo.findAll(Sort.by(Sort.Direction.ASC, "soLuongTon", "maBt"));
        return all.stream()
                .filter(v -> tinhTrangKho == null || tinhTrangKho.isBlank() || tinhTrangKho.equalsIgnoreCase(v.getTinhTrangKho()))
                .filter(v -> {
                    if (keyword == null || keyword.isBlank()) return true;
                    String kw = keyword.trim().toLowerCase();
                    return v.getMaSku().toLowerCase().contains(kw)
                            || v.getTenSp().toLowerCase().contains(kw)
                            || v.getTenTh().toLowerCase().contains(kw);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StockHistoryDto> listStockHistory(Long maBt, String loaiBienDong) {
        List<LichSuKho> logs = maBt != null
                ? lichSuKhoRepo.findByMaBtOrderByThoiGianDescMaLsDesc(maBt)
                : lichSuKhoRepo.findTop200ByOrderByThoiGianDescMaLsDesc();

        Map<Long, VTonKhoChiTiet> skuMap = vTonKhoRepo.findAll().stream()
                .collect(Collectors.toMap(VTonKhoChiTiet::getMaBt, Function.identity()));

        return logs.stream()
                .filter(l -> loaiBienDong == null || loaiBienDong.isBlank() || loaiBienDong.equalsIgnoreCase(l.getLoaiBienDong()))
                .map(l -> {
                    VTonKhoChiTiet info = skuMap.get(l.getMaBt());
                    return new StockHistoryDto(
                            l,
                            info != null ? info.getMaSku() : "",
                            info != null ? info.getTenSp() : "",
                            info != null ? info.getTenMau() : "",
                            info != null ? info.getSizeEu() : null
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStockAuditReconciliation() {
        return oraclePkg.queryStockAuditReconciliation();
    }

    @Transactional
    public StockAdjustmentResponse adjustStock(UserPrincipal staff, StockAdjustmentRequest req) {
        String staffName = staff != null ? staff.getHoTen() : "Thủ kho";
        String maPhieu = "KK" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd-HHmmss"));
        String reason = req.lyDo().trim();

        // Sắp xếp maBt tăng dần chống deadlock khi khóa nhiều biến thể cùng lúc
        Map<Long, Integer> targetMap = new TreeMap<>();
        for (StockAdjustmentItem item : req.items()) {
            targetMap.put(item.maBt(), item.tonThucTe());
        }

        int adjusted = 0;
        int netChange = 0;
        BigDecimal valueDiff = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> e : targetMap.entrySet()) {
            BienTheSp bt = bienTheRepo.findById(e.getKey())
                    .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể SKU #" + e.getKey()));
            int oldTon = bt.getSoLuongTon() != null ? bt.getSoLuongTon() : 0;
            int newTon = e.getValue();
            int diff = newTon - oldTon;
            if (diff == 0) continue;

            bt.setSoLuongTon(newTon);
            bienTheRepo.save(bt);

            lichSuKhoRepo.save(LichSuKho.builder()
                    .maBt(bt.getMaBt())
                    .loaiBienDong("KIEM_KE")
                    .soLuongThayDoi(diff)
                    .tonTruoc(oldTon)
                    .tonSau(newTon)
                    .maChungTu(maPhieu)
                    .ghiChu("[" + staffName + "] " + reason)
                    .build());

            adjusted++;
            netChange += diff;
            BigDecimal cost = bt.getGiaNhap() != null ? bt.getGiaNhap() : BigDecimal.ZERO;
            valueDiff = valueDiff.add(cost.multiply(BigDecimal.valueOf(diff)));
        }

        if (adjusted == 0) {
            throw new AppException("Không có SKU nào có chênh lệch tồn thực tế so với sổ sách");
        }

        bienTheRepo.flush();
        lichSuKhoRepo.flush();
        entityManager.clear();
        return new StockAdjustmentResponse(maPhieu, adjusted, netChange, valueDiff);
    }

    @Transactional
    public BienTheSp updateVariantMinStock(Long maBt, Integer tonToiThieu) {
        BienTheSp bt = bienTheRepo.findById(maBt)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể #" + maBt));
        bt.setTonToiThieu(tonToiThieu);
        return bienTheRepo.save(bt);
    }

    @Transactional(readOnly = true)
    public AdminAlertsSummaryResponse getAdminAlertsSummary(UserPrincipal staff) {
        String role = staff != null ? staff.getRoleCode() : "ADMIN";
        boolean isManager = "ADMIN".equals(role) || "QUAN_LY".equals(role);
        boolean canSales = isManager || "BAN_HANG".equals(role);
        boolean canWarehouse = isManager || "THU_KHO".equals(role);

        long choXacNhan = donHangRepo.countByTrangThai("CHO_XAC_NHAN");
        long daXacNhan = donHangRepo.countByTrangThai("DA_XAC_NHAN");
        long dangGiao = donHangRepo.countByTrangThai("DANG_GIAO");
        long hoanThanh = donHangRepo.countByTrangThai("HOAN_THANH");
        long daHuy = donHangRepo.countByTrangThai("DA_HUY");
        long traHang = donHangRepo.countByTrangThai("TRA_HANG");
        long allOrders = choXacNhan + daXacNhan + dangGiao + hoanThanh + daHuy + traHang;

        Map<String, Long> orderCounts = new LinkedHashMap<>();
        orderCounts.put("ALL", allOrders);
        orderCounts.put("CHO_XAC_NHAN", choXacNhan);
        orderCounts.put("DA_XAC_NHAN", daXacNhan);
        orderCounts.put("DANG_GIAO", dangGiao);
        orderCounts.put("HOAN_THANH", hoanThanh);
        orderCounts.put("DA_HUY", daHuy);
        orderCounts.put("TRA_HANG", traHang);

        long pendingRefund = donHangRepo.countByTrangThaiTt("CHO_HOAN_TIEN");
        long unrepliedReviews = danhGiaRepo.countByPhanHoiShopIsNullAndTrangThai(1);

        List<VTonKhoChiTiet> allInv = vTonKhoRepo.findAll();
        long outOfStock = allInv.stream().filter(i -> "HET_HANG".equals(i.getTinhTrangKho())).count();
        long lowStock = allInv.stream().filter(i -> "SAP_HET".equals(i.getTinhTrangKho())).count();
        long totalStockQty = allInv.stream().mapToLong(i -> i.getSoLuongTon() != null ? i.getSoLuongTon() : 0L).sum();
        BigDecimal totalInvValue = allInv.stream()
                .map(i -> {
                    BigDecimal cost = i.getGiaNhap() != null ? i.getGiaNhap() : BigDecimal.ZERO;
                    long qty = i.getSoLuongTon() != null ? i.getSoLuongTon() : 0L;
                    return cost.multiply(BigDecimal.valueOf(qty));
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<AlertItemDto> alerts = new ArrayList<>();
        if (canSales && choXacNhan > 0) {
            alerts.add(new AlertItemDto(
                    "pending-orders", "warning",
                    choXacNhan + " đơn hàng đang chờ xác nhận",
                    "Xác nhận sớm để thủ kho tiến hành nhặt hàng & đóng gói",
                    "/admin/orders", "CHO_XAC_NHAN"
            ));
        }
        if (canWarehouse && daXacNhan > 0) {
            alerts.add(new AlertItemDto(
                    "pack-orders", "info",
                    daXacNhan + " đơn hàng chờ xuất kho & đóng gói",
                    "In phiếu nhặt hàng (Pick List) và bàn giao ĐVVC",
                    "/admin/warehouse", "PACKING"
            ));
        }
        if (canSales && pendingRefund > 0) {
            alerts.add(new AlertItemDto(
                    "pending-refund", "error",
                    pendingRefund + " đơn hàng đang chờ hoàn tiền",
                    "Cần đối soát và xác nhận hoàn tiền cho khách đã hủy/trả",
                    "/admin/orders", "DA_HUY"
            ));
        }
        if (canWarehouse && outOfStock > 0) {
            alerts.add(new AlertItemDto(
                    "out-of-stock", "error",
                    outOfStock + " biến thể SKU đã hết hàng (tồn = 0)",
                    "Tạo phiếu nhập bổ sung để không gián đoạn bán hàng",
                    "/admin/warehouse", "HET_HANG"
            ));
        }
        if (canWarehouse && lowStock > 0) {
            alerts.add(new AlertItemDto(
                    "low-stock", "warning",
                    lowStock + " biến thể SKU sắp chạm ngưỡng tồn tối thiểu",
                    "Kiểm tra kế hoạch nhập kho từ nhà cung cấp",
                    "/admin/warehouse", "SAP_HET"
            ));
        }
        if (canSales && unrepliedReviews > 0) {
            alerts.add(new AlertItemDto(
                    "unreplied-reviews", "info",
                    unrepliedReviews + " đánh giá khách hàng chưa phản hồi",
                    "Phản hồi nhanh để tăng uy tín gian hàng ShoeStore Mall",
                    "/admin/reviews", ""
            ));
        }

        return new AdminAlertsSummaryResponse(
                orderCounts,
                pendingRefund,
                lowStock,
                outOfStock,
                unrepliedReviews,
                totalInvValue,
                totalStockQty,
                allInv.size(),
                alerts
        );
    }

    // =========================================================================
    // 3. QUẢN TRỊ NHÂN SỰ (SƠ ĐỒ TỔ CHỨC CONNECT BY) & THỐNG KÊ KHÁCH HÀNG
    // =========================================================================

    @Transactional(readOnly = true)
    public List<StaffDetailDto> listAllStaff() {
        List<NhanVien> staffList = nhanVienRepo.findAllByOrderByMaNvAsc();
        Map<Long, TaiKhoan> tkMap = taiKhoanRepo.findAll().stream()
                .collect(Collectors.toMap(TaiKhoan::getMaTk, Function.identity()));
        Map<Long, VaiTro> vtMap = vaiTroRepo.findAll().stream()
                .collect(Collectors.toMap(VaiTro::getMaVt, Function.identity()));

        return staffList.stream().map(nv -> {
            TaiKhoan tk = nv.getMaTk() != null ? tkMap.get(nv.getMaTk()) : null;
            VaiTro vt = (tk != null && tk.getMaVt() != null) ? vtMap.get(tk.getMaVt()) : null;
            return new StaffDetailDto(
                    nv,
                    vt != null ? vt.getMaCodeVt() : null,
                    tk != null ? tk.getTrangThai() : null
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStaffHierarchyOracle() {
        return oraclePkg.queryStaffHierarchy();
    }

    @Transactional
    public StaffDetailDto saveStaff(Long maNv, StaffRequest req) {
        String chucVu = req.chucVu().trim().toUpperCase();
        String targetRoleCode = switch (chucVu) {
            case "QUAN_LY", "TRUONG_CA" -> "QUAN_LY";
            case "THU_KHO" -> "THU_KHO";
            default -> "BAN_HANG";
        };
        VaiTro role = vaiTroRepo.findByMaCodeVt(targetRoleCode)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy vai trò " + targetRoleCode));

        NhanVien nv;
        if (maNv == null) {
            String rawPass = (req.initialPassword() != null && !req.initialPassword().isBlank())
                    ? req.initialPassword().trim() : "123456";
            TaiKhoan tk = TaiKhoan.builder()
                    .email(req.email().trim().toLowerCase())
                    .sdt(req.sdt().trim())
                    .matKhauHash(passwordEncoder.encode(rawPass))
                    .maVt(role.getMaVt())
                    .daXacThuc(1)
                    .trangThai("DA_NGHI".equalsIgnoreCase(req.trangThai()) ? 0 : 1)
                    .build();
            tk = taiKhoanRepo.save(tk);

            nv = new NhanVien();
            nv.setMaTk(tk.getMaTk());
        } else {
            nv = nhanVienRepo.findById(maNv)
                    .orElseThrow(() -> AppException.notFound("Không tìm thấy nhân viên #" + maNv));
            if (nv.getMaTk() != null) {
                taiKhoanRepo.findById(nv.getMaTk()).ifPresent(tk -> {
                    tk.setEmail(req.email().trim().toLowerCase());
                    tk.setSdt(req.sdt().trim());
                    tk.setMaVt(role.getMaVt());
                    if (req.trangThai() != null) {
                        tk.setTrangThai("DA_NGHI".equalsIgnoreCase(req.trangThai()) ? 0 : 1);
                    }
                    if (req.initialPassword() != null && !req.initialPassword().isBlank()) {
                        tk.setMatKhauHash(passwordEncoder.encode(req.initialPassword().trim()));
                    }
                    taiKhoanRepo.save(tk);
                });
            }
        }

        nv.setMaCodeNv(req.maCodeNv().trim().toUpperCase());
        nv.setHoTen(req.hoTen().trim());
        nv.setGioiTinh(req.gioiTinh());
        nv.setNgaySinh(req.ngaySinh());
        nv.setSdt(req.sdt().trim());
        nv.setEmail(req.email().trim().toLowerCase());
        nv.setCccd(req.cccd() != null && !req.cccd().isBlank() ? req.cccd().trim() : null);
        nv.setChucVu(chucVu);
        nv.setLuongCoBan(req.luongCoBan());
        nv.setNgayVaoLam(req.ngayVaoLam() != null ? req.ngayVaoLam() : LocalDate.now());
        nv.setMaQuanLy(req.maQuanLy());
        nv.setTrangThai(req.trangThai() != null ? req.trangThai().toUpperCase() : "DANG_LAM");
        nv = nhanVienRepo.save(nv);

        TaiKhoan tk = nv.getMaTk() != null ? taiKhoanRepo.findById(nv.getMaTk()).orElse(null) : null;
        return new StaffDetailDto(nv, targetRoleCode, tk != null ? tk.getTrangThai() : null);
    }

    @Transactional(readOnly = true)
    public List<VThongKeKhachHang> listCustomerStatistics() {
        return vThongKeKhRepo.findAllByOrderByTongChiTieuDesc();
    }

    @Transactional
    public void toggleCustomerStatus(Long maKh, Integer trangThai) {
        KhachHang kh = khachHangRepo.findById(maKh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy khách hàng #" + maKh));
        kh.setTrangThai(trangThai);
        khachHangRepo.save(kh);
        if (kh.getMaTk() != null) {
            taiKhoanRepo.findById(kh.getMaTk()).ifPresent(tk -> {
                tk.setTrangThai(trangThai);
                taiKhoanRepo.save(tk);
            });
        }
    }

    // =========================================================================
    // 4. DASHBOARD BÁO CÁO LÃI LỖ & THỐNG KÊ ROLLUP ORACLE
    // =========================================================================

    @Transactional(readOnly = true)
    public DashboardOverviewResponse getDashboardOverview() {
        List<VDoanhThuLoiNhuanThang> monthly = vDoanhThuThangRepo.findAllByOrderByThangAsc();
        BigDecimal totalNetRev = monthly.stream()
                .map(VDoanhThuLoiNhuanThang::getDoanhThuThuan)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalGrossProfit = monthly.stream()
                .map(VDoanhThuLoiNhuanThang::getLoiNhuanGop)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal avgMargin = totalNetRev.compareTo(BigDecimal.ZERO) > 0
                ? totalGrossProfit.multiply(BigDecimal.valueOf(100)).divide(totalNetRev, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        long completedOrders = donHangRepo.countByTrangThai("HOAN_THANH");
        long pendingOrders = donHangRepo.countByTrangThai("CHO_XAC_NHAN");
        long shippingOrders = donHangRepo.countByTrangThai("DANG_GIAO");
        List<VTonKhoChiTiet> lowStock = vTonKhoRepo.findByTinhTrangKhoInOrderBySoLuongTonAsc(List.of("HET_HANG", "SAP_HET"));
        long totalCustomers = khachHangRepo.count();

        List<VTopSanPhamBanChay> topProducts = vTopSpRepo.findAllByOrderByXepHangAsc();
        List<Map<String, Object>> rollup = oraclePkg.querySalesRollupByBrandAndCategory();

        return new DashboardOverviewResponse(
                totalNetRev,
                totalGrossProfit,
                avgMargin,
                completedOrders,
                pendingOrders,
                shippingOrders,
                lowStock.size(),
                totalCustomers,
                monthly,
                topProducts,
                rollup,
                lowStock
        );
    }

    private Long resolveStaffId(UserPrincipal staff) {
        if (staff != null && staff.getMaNv() != null) {
            return staff.getMaNv();
        }
        return nhanVienRepo.findAllByOrderByMaNvAsc().stream()
                .filter(nv -> "DANG_LAM".equals(nv.getTrangThai()))
                .map(NhanVien::getMaNv)
                .findFirst()
                .orElseThrow(() -> new AppException("Chưa có hồ sơ nhân viên hoạt động"));
    }
}
