package com.gtvt.shoestore.service;

import com.gtvt.shoestore.common.AppException;
import com.gtvt.shoestore.common.PageResponse;
import com.gtvt.shoestore.dto.OrderAndCartDtos.*;
import com.gtvt.shoestore.entity.*;
import com.gtvt.shoestore.entity.view.VDonHangTongHop;
import com.gtvt.shoestore.entity.view.VGioHangChiTiet;
import com.gtvt.shoestore.entity.view.VSanPhamWeb;
import com.gtvt.shoestore.repository.*;
import com.gtvt.shoestore.repository.view.VDonHangTongHopRepository;
import com.gtvt.shoestore.repository.view.VGioHangChiTietRepository;
import com.gtvt.shoestore.repository.view.VSanPhamWebRepository;
import com.gtvt.shoestore.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.Predicate;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartAndOrderService {

    private final GioHangRepository gioHangRepo;
    private final ChiTietGioHangRepository ctGioHangRepo;
    private final VGioHangChiTietRepository vGioHangRepo;
    private final BienTheSpRepository bienTheRepo;
    private final SanPhamRepository sanPhamRepo;
    private final KhuyenMaiRepository khuyenMaiRepo;
    private final DiaChiKhRepository diaChiRepo;
    private final KhachHangRepository khachHangRepo;
    private final NhanVienRepository nhanVienRepo;
    private final TaiKhoanRepository taiKhoanRepo;
    private final VaiTroRepository vaiTroRepo;
    private final DonHangRepository donHangRepo;
    private final ChiTietDhRepository chiTietDhRepo;
    private final LichSuDonHangRepository lichSuDhRepo;
    private final ThanhToanRepository thanhToanRepo;
    private final DanhGiaSpRepository danhGiaRepo;
    private final VDonHangTongHopRepository vDonHangRepo;
    private final VSanPhamWebRepository vSanPhamWebRepo;
    private final OraclePackageService oraclePkg;
    private final VnpayService vnpayService;
    private final EntityManager entityManager;

    @Value("${app.vietqr.bank-id:MB}")
    private String vietQrBankId;

    @Value("${app.vietqr.account-no:0981000000}")
    private String vietQrAccountNo;

    @Value("${app.vietqr.account-name:SHOE STORE GTVT}")
    private String vietQrAccountName;

    // =========================================================================
    // 1. GIỎ HÀNG ĐA THIẾT BỊ (KHÁCH THÀNH VIÊN & SESSION KHÁCH VÃNG LAI)
    // =========================================================================

    @Transactional(readOnly = true)
    public CartSummaryResponse getCart(Long maKh, String sessionId) {
        List<VGioHangChiTiet> rawItems;
        if (maKh != null) {
            rawItems = vGioHangRepo.findByMaKhOrderByMaCtghAsc(maKh);
        } else if (sessionId != null && !sessionId.isBlank()) {
            rawItems = vGioHangRepo.findBySessionIdOrderByMaCtghAsc(sessionId.trim());
        } else {
            rawItems = List.of();
        }

        Map<Long, VSanPhamWeb> spWebMap = rawItems.isEmpty()
                ? Map.of()
                : vSanPhamWebRepo.findAllById(
                        rawItems.stream().map(VGioHangChiTiet::getMaSp).collect(Collectors.toSet())
                ).stream().collect(Collectors.toMap(VSanPhamWeb::getMaSp, Function.identity()));

        List<CartItemDto> items = rawItems.stream().map(i -> {
            VSanPhamWeb sp = spWebMap.get(i.getMaSp());
            return new CartItemDto(
                    i.getMaCtgh(),
                    i.getMaGh(),
                    i.getMaKh(),
                    i.getSessionId(),
                    i.getMaBt(),
                    i.getMaSku(),
                    i.getMaSp(),
                    i.getTenSp(),
                    i.getSlug(),
                    i.getTenMau(),
                    i.getMaHex(),
                    i.getSizeEu(),
                    i.getAnhUrl(),
                    i.getDonGiaHienTai(),
                    sp != null ? sp.getGiaNiemYet() : i.getDonGiaHienTai(),
                    i.getSoLuong(),
                    i.getTamTinh(),
                    i.getSoLuongTon(),
                    i.getCoTheMua(),
                    sp != null ? sp.getTenTh() : "ShoeStore",
                    sp != null ? sp.getThuongHieuSlug() : "",
                    sp != null ? sp.getTenDm() : "",
                    sp != null ? sp.getDanhMucSlug() : ""
            );
        }).toList();

        int totalQty = items.stream().mapToInt(CartItemDto::soLuong).sum();
        BigDecimal subtotal = items.stream()
                .map(CartItemDto::tamTinh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean hasInvalid = items.stream().anyMatch(i -> !Integer.valueOf(1).equals(i.coTheMua()));
        return new CartSummaryResponse(items, totalQty, subtotal, hasInvalid);
    }

    @Transactional
    public CartSummaryResponse addToCart(Long maKh, String sessionId, AddCartItemRequest req) {
        GioHang gh = getOrCreateCart(maKh, sessionId);
        BienTheSp bt = bienTheRepo.findById(req.maBt())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể giày"));
        if (!Integer.valueOf(1).equals(bt.getTrangThai())) {
            throw new AppException("Phiên bản màu/size này hiện đã ngừng mở bán");
        }
        if (bt.getSoLuongTon() <= 0) {
            throw new AppException("Biến thể này vừa hết hàng");
        }

        ChiTietGioHang item = ctGioHangRepo.findByMaGhAndMaBt(gh.getMaGh(), bt.getMaBt()).orElse(null);
        int targetQty = (item != null ? item.getSoLuong() : 0) + req.soLuong();
        if (targetQty > 99) targetQty = 99;
        if (targetQty > bt.getSoLuongTon()) {
            throw new AppException("Kho hiện chỉ còn " + bt.getSoLuongTon() + " đôi cho size này");
        }

        if (item == null) {
            item = ChiTietGioHang.builder()
                    .maGh(gh.getMaGh())
                    .maBt(bt.getMaBt())
                    .soLuong(targetQty)
                    .build();
        } else {
            item.setSoLuong(targetQty);
        }
        ctGioHangRepo.saveAndFlush(item);
        entityManager.clear();
        return getCart(maKh, sessionId);
    }

    @Transactional
    public CartSummaryResponse updateCartItem(Long maKh, String sessionId, Long maCtgh, int soLuong) {
        GioHang gh = findExistingCart(maKh, sessionId)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy giỏ hàng"));
        ChiTietGioHang item = ctGioHangRepo.findById(maCtgh)
                .filter(c -> c.getMaGh().equals(gh.getMaGh()))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy dòng sản phẩm trong giỏ"));

        BienTheSp bt = bienTheRepo.findById(item.getMaBt())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể"));
        if (soLuong > bt.getSoLuongTon()) {
            throw new AppException("Kho hiện chỉ còn " + bt.getSoLuongTon() + " đôi");
        }
        item.setSoLuong(soLuong);
        ctGioHangRepo.saveAndFlush(item);
        entityManager.clear();
        return getCart(maKh, sessionId);
    }

    @Transactional
    public CartSummaryResponse switchCartVariant(Long maKh, String sessionId, Long maCtgh, SwitchCartVariantRequest req) {
        GioHang gh = findExistingCart(maKh, sessionId)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy giỏ hàng"));
        ChiTietGioHang currentItem = ctGioHangRepo.findById(maCtgh)
                .filter(c -> c.getMaGh().equals(gh.getMaGh()))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy dòng sản phẩm trong giỏ"));

        BienTheSp newBt = bienTheRepo.findById(req.maBt())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy phân loại mới"));
        if (!Integer.valueOf(1).equals(newBt.getTrangThai()) || newBt.getSoLuongTon() <= 0) {
            throw new AppException("Phân loại đã chọn hiện hết hàng hoặc ngừng bán");
        }

        int desiredQty = req.soLuong() != null ? req.soLuong() : currentItem.getSoLuong();
        if (Objects.equals(currentItem.getMaBt(), newBt.getMaBt())) {
            int clamped = Math.min(99, Math.min(newBt.getSoLuongTon(), desiredQty));
            currentItem.setSoLuong(clamped);
            ctGioHangRepo.saveAndFlush(currentItem);
        } else {
            ChiTietGioHang existingTarget = ctGioHangRepo.findByMaGhAndMaBt(gh.getMaGh(), newBt.getMaBt()).orElse(null);
            if (existingTarget != null) {
                int merged = Math.min(99, Math.min(newBt.getSoLuongTon(), existingTarget.getSoLuong() + desiredQty));
                existingTarget.setSoLuong(merged);
                ctGioHangRepo.save(existingTarget);
                ctGioHangRepo.delete(currentItem);
                ctGioHangRepo.flush();
            } else {
                if (desiredQty > newBt.getSoLuongTon()) {
                    desiredQty = newBt.getSoLuongTon();
                }
                currentItem.setMaBt(newBt.getMaBt());
                currentItem.setSoLuong(Math.max(1, Math.min(99, desiredQty)));
                ctGioHangRepo.saveAndFlush(currentItem);
            }
        }
        entityManager.clear();
        return getCart(maKh, sessionId);
    }

    @Transactional
    public CartSummaryResponse removeCartItemsBatch(Long maKh, String sessionId, List<Long> ids) {
        if (ids != null && !ids.isEmpty()) {
            Set<Long> idSet = new HashSet<>(ids);
            findExistingCart(maKh, sessionId).ifPresent(gh -> {
                List<ChiTietGioHang> toDelete = ctGioHangRepo.findByMaGhOrderByMaCtghAsc(gh.getMaGh()).stream()
                        .filter(c -> idSet.contains(c.getMaCtgh()))
                        .toList();
                if (!toDelete.isEmpty()) {
                    ctGioHangRepo.deleteAll(toDelete);
                    ctGioHangRepo.flush();
                }
            });
        }
        entityManager.clear();
        return getCart(maKh, sessionId);
    }

    @Transactional
    public CartSummaryResponse removeCartItem(Long maKh, String sessionId, Long maCtgh) {
        findExistingCart(maKh, sessionId).ifPresent(gh ->
                ctGioHangRepo.findById(maCtgh)
                        .filter(c -> c.getMaGh().equals(gh.getMaGh()))
                        .ifPresent(ctGioHangRepo::delete)
        );
        ctGioHangRepo.flush();
        entityManager.clear();
        return getCart(maKh, sessionId);
    }

    @Transactional
    public void clearCart(Long maKh, String sessionId) {
        findExistingCart(maKh, sessionId).ifPresent(gh -> ctGioHangRepo.deleteByMaGh(gh.getMaGh()));
    }

    @Transactional
    public CartSummaryResponse mergeGuestCart(Long maKh, String sessionId) {
        if (maKh == null || sessionId == null || sessionId.isBlank()) {
            return getCart(maKh, sessionId);
        }
        Optional<GioHang> guestOpt = gioHangRepo.findBySessionId(sessionId.trim());
        if (guestOpt.isEmpty()) {
            return getCart(maKh, null);
        }
        GioHang guestCart = guestOpt.get();
        List<ChiTietGioHang> guestItems = ctGioHangRepo.findByMaGhOrderByMaCtghAsc(guestCart.getMaGh());
        if (!guestItems.isEmpty()) {
            GioHang memberCart = getOrCreateCart(maKh, null);
            for (ChiTietGioHang gi : guestItems) {
                BienTheSp bt = bienTheRepo.findById(gi.getMaBt()).orElse(null);
                if (bt == null || bt.getSoLuongTon() <= 0) continue;

                ChiTietGioHang existing = ctGioHangRepo.findByMaGhAndMaBt(memberCart.getMaGh(), gi.getMaBt()).orElse(null);
                int mergedQty = Math.min(99, Math.min(bt.getSoLuongTon(),
                        (existing != null ? existing.getSoLuong() : 0) + gi.getSoLuong()));
                if (existing == null) {
                    ctGioHangRepo.save(ChiTietGioHang.builder()
                            .maGh(memberCart.getMaGh())
                            .maBt(gi.getMaBt())
                            .soLuong(mergedQty)
                            .build());
                } else {
                    existing.setSoLuong(mergedQty);
                    ctGioHangRepo.save(existing);
                }
            }
        }
        gioHangRepo.delete(guestCart);
        gioHangRepo.flush();
        entityManager.clear();
        return getCart(maKh, null);
    }

    private Optional<GioHang> findExistingCart(Long maKh, String sessionId) {
        if (maKh != null) return gioHangRepo.findByMaKh(maKh);
        if (sessionId != null && !sessionId.isBlank()) return gioHangRepo.findBySessionId(sessionId.trim());
        return Optional.empty();
    }

    private GioHang getOrCreateCart(Long maKh, String sessionId) {
        if (maKh != null) {
            return gioHangRepo.findByMaKh(maKh).orElseGet(() ->
                    gioHangRepo.save(GioHang.builder().maKh(maKh).build()));
        }
        throw new AppException(
                "Vui lòng đăng nhập bằng tài khoản Khách hàng để thêm sản phẩm vào giỏ hàng",
                org.springframework.http.HttpStatus.UNAUTHORIZED
        );
    }

    // =========================================================================
    // 2. KHUYẾN MÃI THỜI GIAN THỰC (CHECK TUỔI TÀI KHOẢN & LƯỢT DÙNG)
    // =========================================================================

    private static final java.util.regex.Pattern NEW_ACCOUNT_DAYS_PATTERN =
            java.util.regex.Pattern.compile("\\[NEW_(\\d+)D\\]", java.util.regex.Pattern.CASE_INSENSITIVE);

    private Integer resolveNewAccountMaxDays(KhuyenMai km) {
        if (km == null) return null;
        if (km.getMoTa() != null) {
            var m = NEW_ACCOUNT_DAYS_PATTERN.matcher(km.getMoTa());
            if (m.find()) {
                return Integer.parseInt(m.group(1));
            }
        }
        String code = km.getMaCode() != null ? km.getMaCode().toUpperCase() : "";
        String title = (km.getTenKm() != null ? km.getTenKm() : "").toLowerCase();
        String desc = (km.getMoTa() != null ? km.getMoTa() : "").toLowerCase();
        if ("CHAOBANMOI".equals(code) || code.startsWith("NEW") || code.startsWith("KHACHMOI")
                || title.contains("khách mới") || desc.contains("tài khoản mới")) {
            return 7;
        }
        return null;
    }

    private record VoucherEligibility(int usedByMe, int remainingForMe, boolean eligible, String reason) {}

    private VoucherEligibility evaluateVoucherForUser(KhuyenMai km, UserPrincipal principal, BigDecimal subtotalOrNull) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startDt = km.getNgayBatDau().atStartOfDay();
        LocalDateTime endDt = km.getNgayKetThuc().atTime(23, 59, 59);

        int maxPerUser = km.getGioiHanMoiKhach() != null ? km.getGioiHanMoiKhach() : 1;
        int usedByMe = 0;
        if (principal != null && principal.getMaKh() != null) {
            usedByMe = (int) donHangRepo.countActiveUsageByCustomerAndVoucher(principal.getMaKh(), km.getMaKm());
        }
        int remainingForMe = Math.max(0, maxPerUser - usedByMe);

        if (!Integer.valueOf(1).equals(km.getTrangThai())) {
            return new VoucherEligibility(usedByMe, remainingForMe, false, "Mã giảm giá hiện đang tạm khóa");
        }
        if (now.isBefore(startDt)) {
            return new VoucherEligibility(usedByMe, remainingForMe, false, "Chưa tới thời gian áp dụng (" + km.getNgayBatDau() + ")");
        }
        if (now.isAfter(endDt)) {
            return new VoucherEligibility(usedByMe, remainingForMe, false, "Mã giảm giá đã hết hạn sử dụng");
        }
        if (km.getSoLuongDaDung() >= km.getSoLuongToiDa()) {
            return new VoucherEligibility(usedByMe, remainingForMe, false, "Mã giảm giá đã hết lượt phát hành");
        }
        if (principal != null && principal.getMaKh() != null && usedByMe >= maxPerUser) {
            return new VoucherEligibility(usedByMe, 0, false,
                    "Bạn đã sử dụng hết " + usedByMe + "/" + maxPerUser + " lượt của mã này");
        }

        Integer maxAccountDays = resolveNewAccountMaxDays(km);
        if (maxAccountDays != null && principal != null && principal.getMaTk() != null) {
            TaiKhoan tk = taiKhoanRepo.findById(principal.getMaTk()).orElse(null);
            if (tk != null && tk.getNgayTao() != null) {
                LocalDateTime deadline = tk.getNgayTao().plusDays(maxAccountDays);
                if (now.isAfter(deadline)) {
                    long daysOld = Math.max(1, java.time.Duration.between(tk.getNgayTao(), now).toDays());
                    return new VoucherEligibility(usedByMe, 0, false,
                            "Chỉ áp dụng cho tài khoản tạo trong vòng " + maxAccountDays + " ngày (tài khoản của bạn đã tạo " + daysOld + " ngày)");
                }
            }
        }

        if (subtotalOrNull != null && subtotalOrNull.compareTo(km.getDonToiThieu()) < 0) {
            return new VoucherEligibility(usedByMe, remainingForMe, false,
                    "Đơn hàng cần tối thiểu " + km.getDonToiThieu().toPlainString() + "đ để áp dụng mã " + km.getMaCode());
        }

        return new VoucherEligibility(usedByMe, remainingForMe, true, null);
    }

    @Transactional(readOnly = true)
    public List<AvailableVoucherDto> getAvailableVouchers(UserPrincipal principal) {
        List<KhuyenMai> list = khuyenMaiRepo.findAvailableVouchers(LocalDate.now());
        return list.stream().map(km -> {
            Integer maxDays = resolveNewAccountMaxDays(km);
            VoucherEligibility elig = evaluateVoucherForUser(km, principal, null);
            int remainingQty = Math.max(0, km.getSoLuongToiDa() - km.getSoLuongDaDung());
            return new AvailableVoucherDto(
                    km.getMaKm(),
                    km.getMaCode(),
                    km.getTenKm(),
                    km.getMoTa(),
                    km.getLoaiGiam(),
                    km.getGiaTriGiam(),
                    km.getGiamToiDa(),
                    km.getDonToiThieu(),
                    km.getGioiHanMoiKhach(),
                    km.getNgayBatDau(),
                    km.getNgayKetThuc(),
                    km.getNgayKetThuc().atTime(23, 59, 59),
                    km.getSoLuongToiDa(),
                    km.getSoLuongDaDung(),
                    remainingQty,
                    km.getTrangThai(),
                    maxDays != null,
                    maxDays,
                    elig.usedByMe(),
                    elig.remainingForMe(),
                    elig.eligible(),
                    elig.reason()
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<KhuyenMai> getAllVouchersAdmin() {
        return khuyenMaiRepo.findAllByOrderByMaKmDesc();
    }

    @Transactional
    public KhuyenMai saveVoucher(Long maKm, VoucherRequest req) {
        if (req.ngayKetThuc().isBefore(req.ngayBatDau())) {
            throw new AppException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu");
        }
        KhuyenMai km = maKm != null
                ? khuyenMaiRepo.findById(maKm).orElseThrow(() -> AppException.notFound("Không tìm thấy khuyến mãi"))
                : new KhuyenMai();
        km.setMaCode(req.maCode().trim().toUpperCase());
        km.setTenKm(req.tenKm().trim());
        km.setMoTa(req.moTa());
        km.setLoaiGiam(req.loaiGiam().trim().toUpperCase());
        km.setGiaTriGiam(req.giaTriGiam());
        km.setGiamToiDa(req.giamToiDa());
        km.setDonToiThieu(req.donToiThieu() != null ? req.donToiThieu() : BigDecimal.ZERO);
        km.setGioiHanMoiKhach(req.gioiHanMoiKhach() != null ? req.gioiHanMoiKhach() : 1);
        km.setNgayBatDau(req.ngayBatDau());
        km.setNgayKetThuc(req.ngayKetThuc());
        km.setSoLuongToiDa(req.soLuongToiDa());
        km.setTrangThai(req.trangThai() != null ? req.trangThai() : 1);
        return khuyenMaiRepo.save(km);
    }

    @Transactional(readOnly = true)
    public QuoteResponse quoteOrder(UserPrincipal principal, QuoteRequest req) {
        Map<Long, Integer> sortedItems = mergeAndSortItems(req.items());
        BigDecimal tienHang = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : sortedItems.entrySet()) {
            BienTheSp bt = bienTheRepo.findById(entry.getKey())
                    .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể #" + entry.getKey()));
            if (!Integer.valueOf(1).equals(bt.getTrangThai())) {
                throw new AppException("SKU " + bt.getMaSku() + " hiện ngừng mở bán");
            }
            if (entry.getValue() > bt.getSoLuongTon()) {
                throw new AppException("SKU " + bt.getMaSku() + " chỉ còn " + bt.getSoLuongTon() + " đôi trong kho");
            }
            tienHang = tienHang.add(bt.getGiaBan().multiply(BigDecimal.valueOf(entry.getValue())));
        }

        String hinhThuc = (req.hinhThucMua() != null && !req.hinhThucMua().isBlank())
                ? req.hinhThucMua().trim().toUpperCase() : "ONLINE";
        BigDecimal phiShip = oraclePkg.tinhPhiShip(hinhThuc, tienHang);
        BigDecimal tienGiam = BigDecimal.ZERO;
        String appliedCode = null;
        String note = null;

        if (req.maCodeKm() != null && !req.maCodeKm().isBlank()) {
            KhuyenMai km = khuyenMaiRepo.findByMaCodeIgnoreCase(req.maCodeKm().trim())
                    .orElseThrow(() -> new AppException("Mã giảm giá \"" + req.maCodeKm().trim() + "\" không tồn tại"));
            VoucherEligibility elig = evaluateVoucherForUser(km, principal, tienHang);
            if (!elig.eligible()) {
                throw new AppException(elig.reason());
            }
            tienGiam = oraclePkg.tinhTienGiam(km.getMaKm(), tienHang);
            appliedCode = km.getMaCode();
            note = km.getTenKm();
        }

        BigDecimal tong = tienHang.subtract(tienGiam).add(phiShip);
        return new QuoteResponse(tienHang, tienGiam, phiShip, tong, appliedCode, note);
    }

    // =========================================================================
    // 3. ĐẶT HÀNG ONLINE (MEMBER + GUEST CHECKOUT) QUA PKG_BAN_HANG
    // =========================================================================

    @Transactional
    public OrderDetailResponse checkoutOnline(
            UserPrincipal principal,
            String sessionId,
            OnlineCheckoutRequest req,
            HttpServletRequest httpRequest
    ) {
        if (principal == null || principal.getMaTk() == null) {
            throw new AppException("Vui lòng đăng nhập tài khoản để đặt mua sản phẩm", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        if (principal.getMaKh() == null) {
            throw new AppException("Vui lòng đăng nhập bằng tài khoản Khách hàng để đặt mua đơn Online", org.springframework.http.HttpStatus.FORBIDDEN);
        }
        Long maKh = principal.getMaKh();
        Long maTk = principal.getMaTk();

        List<CheckoutItemInput> rawItems = req.items();
        List<Long> selectedCartIds = req.selectedCartItemIds();
        boolean hasSelectedCartIds = selectedCartIds != null && !selectedCartIds.isEmpty();
        boolean useCart = Boolean.TRUE.equals(req.fromCart()) || hasSelectedCartIds || rawItems == null || rawItems.isEmpty();

        if (useCart) {
            CartSummaryResponse cart = getCart(maKh, sessionId);
            if (cart.items().isEmpty()) {
                throw new AppException("Giỏ hàng của bạn đang trống");
            }
            List<CartItemDto> targetCartItems;
            if (hasSelectedCartIds) {
                Set<Long> selectedSet = new HashSet<>(selectedCartIds);
                targetCartItems = cart.items().stream()
                        .filter(i -> selectedSet.contains(i.maCtgh()))
                        .toList();
                if (targetCartItems.isEmpty()) {
                    throw new AppException("Vui lòng chọn ít nhất 1 sản phẩm hợp lệ trong giỏ hàng");
                }
            } else {
                targetCartItems = cart.items();
            }
            rawItems = targetCartItems.stream()
                    .map(i -> new CheckoutItemInput(i.maBt(), i.soLuong()))
                    .toList();
        }

        Map<Long, Integer> sortedItems = mergeAndSortItems(rawItems);

        String tenNn = req.tenNguoiNhan();
        String sdtNn = req.sdtNguoiNhan();
        String emailNn = req.emailNguoiNhan();
        String diaChi = req.diaChiGiaoHang();

        if (req.maDc() != null && maKh != null) {
            DiaChiKh dc = diaChiRepo.findById(req.maDc())
                    .filter(d -> d.getMaKh().equals(maKh))
                    .orElseThrow(() -> AppException.notFound("Không tìm thấy địa chỉ giao hàng đã chọn"));
            tenNn = dc.getTenNguoiNhan();
            sdtNn = dc.getSdtNguoiNhan();
            diaChi = dc.getDuongSoNha() + ", " + dc.getXaPhuong() + ", " + dc.getQuanHuyen() + ", " + dc.getTinhThanh();
        }

        if (maKh == null) {
            if (tenNn == null || tenNn.isBlank() || sdtNn == null || sdtNn.isBlank() || diaChi == null || diaChi.isBlank()) {
                throw new AppException("Khách mua không đăng nhập vui lòng điền đầy đủ Họ tên, SĐT và Địa chỉ nhận hàng");
            }
        }

        String pttt = (req.phuongThucTt() != null && !req.phuongThucTt().isBlank())
                ? req.phuongThucTt().trim().toUpperCase() : "COD";

        // Kiểm tra điều kiện mã giảm giá theo thời gian thực (hạn dùng, lượt giới hạn/khách, tuổi tài khoản khách mới)
        if (req.maCodeKm() != null && !req.maCodeKm().isBlank()) {
            BigDecimal estimatedSubtotal = BigDecimal.ZERO;
            for (Map.Entry<Long, Integer> e : sortedItems.entrySet()) {
                BienTheSp bt = bienTheRepo.findById(e.getKey())
                        .orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể #" + e.getKey()));
                estimatedSubtotal = estimatedSubtotal.add(bt.getGiaBan().multiply(BigDecimal.valueOf(e.getValue())));
            }
            KhuyenMai km = khuyenMaiRepo.findByMaCodeIgnoreCase(req.maCodeKm().trim())
                    .orElseThrow(() -> new AppException("Mã giảm giá \"" + req.maCodeKm().trim() + "\" không tồn tại"));
            VoucherEligibility elig = evaluateVoucherForUser(km, principal, estimatedSubtotal);
            if (!elig.eligible()) {
                throw new AppException(elig.reason());
            }
        }

        // Nếu khách chọn VNPay thật, kiểm tra cấu hình ngay trước khi tạo đơn để tránh phát sinh đơn lỗi
        if ("VNPAY".equals(pttt) && !vnpayService.isConfigured()) {
            throw new AppException(
                    "Cổng thanh toán VNPay thật chưa được cấu hình (thiếu VNPAY_TMN_CODE / VNPAY_HASH_SECRET trong .env). "
                            + "Vui lòng cấu hình khóa VNPay Merchant/Sandbox rồi khởi động lại Backend."
            );
        }

        oraclePkg.setCurrentAccount(maTk);

        OraclePackageService.CreatedOrderResult created = oraclePkg.taoDonHang(
                maKh,
                "ONLINE",
                null,
                req.maCodeKm(),
                pttt,
                tenNn != null ? tenNn.trim() : null,
                sdtNn != null ? sdtNn.replaceAll("\\s+", "") : null,
                emailNn,
                diaChi != null ? diaChi.trim() : null,
                LocalDateTime.now(),
                req.ghiChu()
        );

        // Thêm từng sản phẩm theo thứ tự maBt tăng dần -> Trigger Oracle tự khóa FOR UPDATE, trừ kho & tính tổng tiền!
        for (Map.Entry<Long, Integer> e : sortedItems.entrySet()) {
            oraclePkg.themSpDonHang(created.maDh(), e.getKey(), e.getValue());
        }

        entityManager.clear();
        DonHang savedOrder = donHangRepo.findById(created.maDh())
                .orElseThrow(() -> AppException.notFound("Không đọc được đơn hàng vừa tạo"));

        // Ghi nhận bản ghi giao dịch chờ thanh toán ban đầu
        oraclePkg.ghiNhanThanhToan(
                created.maDh(),
                pttt,
                savedOrder.getTongThanhToan(),
                "THU_TIEN",
                "CHO_THANH_TOAN",
                null,
                null,
                null,
                "Khởi tạo giao dịch " + pttt + " cho đơn " + created.maCodeDh()
        );

        String vnpayUrl = null;
        if ("VNPAY".equals(pttt)) {
            vnpayUrl = vnpayService.createPaymentUrl(savedOrder, httpRequest);
        }

        if (useCart) {
            if (hasSelectedCartIds) {
                removeCartItemsBatch(maKh, sessionId, selectedCartIds);
            } else {
                clearCart(maKh, sessionId);
            }
        }

        entityManager.clear();
        return getOrderDetailInternal(created.maDh(), vnpayUrl);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getVnpayPublicConfig() {
        return Map.of("configured", vnpayService.isConfigured());
    }

    @Transactional(readOnly = true)
    public Map<String, String> createVnpayUrlForOrder(Long maDh, HttpServletRequest request) {
        DonHang dh = donHangRepo.findById(maDh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng #" + maDh));
        if ("DA_THANH_TOAN".equals(dh.getTrangThaiTt())) {
            throw new AppException("Đơn hàng " + dh.getMaCodeDh() + " đã được thanh toán thành công trước đó");
        }
        if ("DA_HUY".equals(dh.getTrangThai()) || "TRA_HANG".equals(dh.getTrangThai())) {
            throw new AppException("Không thể thanh toán cho đơn hàng đã hủy hoặc trả hàng");
        }
        String url = vnpayService.createPaymentUrl(dh, request);
        return Map.of("paymentUrl", url, "maCodeDh", dh.getMaCodeDh());
    }

    @Transactional
    public VnpayReturnResponse handleVnpayReturn(Map<String, String> params) {
        boolean validSig = vnpayService.verifySignature(params);
        String respCode = params.getOrDefault("vnp_ResponseCode", "");
        String txnStatus = params.getOrDefault("vnp_TransactionStatus", respCode);
        String txnRef = params.getOrDefault("vnp_TxnRef", "");
        String bankCode = params.getOrDefault("vnp_BankCode", "");
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "");
        String payDate = params.getOrDefault("vnp_PayDate", "");
        String orderCode = vnpayService.extractOrderCode(txnRef);

        BigDecimal vnpAmountVnd = BigDecimal.ZERO;
        try {
            vnpAmountVnd = new BigDecimal(params.getOrDefault("vnp_Amount", "0"))
                    .divide(BigDecimal.valueOf(100));
        } catch (Exception ignored) {}

        if (!validSig) {
            return new VnpayReturnResponse(
                    false, false, "97",
                    "Chữ ký xác thực VNPay (HMAC-SHA512) không hợp lệ!",
                    null, orderCode, vnpAmountVnd, bankCode, transactionNo, payDate
            );
        }

        DonHang dh = donHangRepo.findByMaCodeDhIgnoreCase(orderCode).orElse(null);
        if (dh == null) {
            return new VnpayReturnResponse(
                    true, false, "01",
                    "Không tìm thấy đơn hàng " + orderCode + " trong hệ thống",
                    null, orderCode, vnpAmountVnd, bankCode, transactionNo, payDate
            );
        }

        if (dh.getTongThanhToan() != null && dh.getTongThanhToan().compareTo(vnpAmountVnd) != 0) {
            return new VnpayReturnResponse(
                    true, false, "04",
                    "Số tiền VNPay phản hồi không khớp với tổng giá trị đơn hàng",
                    dh.getMaDh(), dh.getMaCodeDh(), vnpAmountVnd, bankCode, transactionNo, payDate
            );
        }

        boolean isSuccess = "00".equals(respCode) && "00".equals(txnStatus);
        if (isSuccess && !"DA_THANH_TOAN".equals(dh.getTrangThaiTt())) {
            thanhToanRepo.findByMaDhOrderByMaTtAsc(dh.getMaDh()).stream()
                    .filter(t -> "CHO_THANH_TOAN".equals(t.getTrangThai()) && "THU_TIEN".equals(t.getLoaiGiaoDich()))
                    .forEach(thanhToanRepo::delete);
            thanhToanRepo.flush();

            String txId = (transactionNo != null && !transactionNo.isBlank()) ? "VNPAY-" + transactionNo : "VNPAY-" + txnRef;
            oraclePkg.ghiNhanThanhToan(
                    dh.getMaDh(),
                    "VNPAY",
                    vnpAmountVnd,
                    "THU_TIEN",
                    "THANH_CONG",
                    txId,
                    respCode,
                    vnpayService.parsePayDate(payDate),
                    "Thanh toán VNPay thành công (Ngân hàng: " + bankCode + ", Mã GD: " + transactionNo + ")"
            );
            entityManager.clear();
        }

        return new VnpayReturnResponse(
                true,
                isSuccess,
                respCode,
                vnpayService.mapResponseMessage(respCode),
                dh.getMaDh(),
                dh.getMaCodeDh(),
                vnpAmountVnd,
                bankCode,
                transactionNo,
                payDate
        );
    }

    @Transactional
    public Map<String, String> handleVnpayIpn(Map<String, String> params) {
        if (!vnpayService.verifySignature(params)) {
            return Map.of("RspCode", "97", "Message", "Invalid Checksum");
        }
        String orderCode = vnpayService.extractOrderCode(params.getOrDefault("vnp_TxnRef", ""));
        DonHang dh = donHangRepo.findByMaCodeDhIgnoreCase(orderCode).orElse(null);
        if (dh == null) {
            return Map.of("RspCode", "01", "Message", "Order not Found");
        }
        BigDecimal vnpAmountVnd;
        try {
            vnpAmountVnd = new BigDecimal(params.getOrDefault("vnp_Amount", "0"))
                    .divide(BigDecimal.valueOf(100));
        } catch (Exception ex) {
            return Map.of("RspCode", "04", "Message", "Invalid Amount");
        }
        if (dh.getTongThanhToan() != null && dh.getTongThanhToan().compareTo(vnpAmountVnd) != 0) {
            return Map.of("RspCode", "04", "Message", "Invalid Amount");
        }
        if ("DA_THANH_TOAN".equals(dh.getTrangThaiTt())) {
            return Map.of("RspCode", "02", "Message", "Order already confirmed");
        }
        handleVnpayReturn(params);
        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    // =========================================================================
    // 4. QUẦY THU NGÂN POS (BÁN LẺ TẠI QUẦY) QUA PKG_BAN_HANG
    // =========================================================================

    @Transactional(readOnly = true)
    public List<KhachHang> searchCustomersForPos(String q) {
        if (q == null || q.isBlank()) {
            return khachHangRepo.findAll(PageRequest.of(0, 15, Sort.by(Sort.Direction.DESC, "maKh"))).getContent();
        }
        String kw = q.trim();
        return khachHangRepo.findTop20ByHoTenContainingIgnoreCaseOrSdtContainingOrderByMaKhDesc(kw, kw);
    }

    @Transactional
    public KhachHang quickCreatePosCustomer(QuickCreatePosCustomerRequest req) {
        String sdt = req.sdt().trim();
        return khachHangRepo.findBySdt(sdt).orElseGet(() ->
                khachHangRepo.save(KhachHang.builder()
                        .hoTen(req.hoTen().trim())
                        .sdt(sdt)
                        .gioiTinh(req.gioiTinh())
                        .hangThanhVien("THANH_VIEN")
                        .diemTichLuy(0)
                        .trangThai(1)
                        .build())
        );
    }

    @Transactional
    public OrderDetailResponse checkoutPos(UserPrincipal staff, PosCheckoutRequest req) {
        Long maNv = resolveStaffId(staff);
        Map<Long, Integer> sortedItems = mergeAndSortItems(req.items());

        String tenNn = (req.tenKhachLe() != null && !req.tenKhachLe().isBlank())
                ? req.tenKhachLe().trim() : (req.maKh() != null ? null : "Khách lẻ tại quầy");
        String sdtNn = (req.sdtKhachLe() != null && !req.sdtKhachLe().isBlank())
                ? req.sdtKhachLe().trim() : null;
        String pttt = req.phuongThucTt().trim().toUpperCase();

        oraclePkg.setCurrentAccount(staff.getMaTk());

        OraclePackageService.CreatedOrderResult created = oraclePkg.taoDonHang(
                req.maKh(),
                "TAI_QUAY",
                maNv,
                req.maCodeKm(),
                pttt,
                tenNn,
                sdtNn,
                null,
                "Mua trực tiếp tại cửa hàng",
                LocalDateTime.now(),
                req.ghiChu()
        );

        for (Map.Entry<Long, Integer> e : sortedItems.entrySet()) {
            oraclePkg.themSpDonHang(created.maDh(), e.getKey(), e.getValue());
        }

        entityManager.clear();
        DonHang savedOrder = donHangRepo.findById(created.maDh())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy hóa đơn POS vừa tạo"));

        // Ghi nhận đã thu đủ tiền tại quầy
        String maGd = (req.maGiaoDich() != null && !req.maGiaoDich().isBlank())
                ? req.maGiaoDich().trim() : null;
        oraclePkg.ghiNhanThanhToan(
                created.maDh(),
                pttt,
                savedOrder.getTongThanhToan(),
                "THU_TIEN",
                "THANH_CONG",
                maGd,
                "00",
                LocalDateTime.now(),
                "Thu tiền trực tiếp tại quầy POS"
        );

        // Chốt đơn POS sang HOAN_THANH ngay (Trigger tự tích điểm nếu có maKh)
        oraclePkg.capNhatTrangThaiDonHang(created.maDh(), "HOAN_THANH", maNv, null, null, null);

        entityManager.clear();
        return getOrderDetailInternal(created.maDh());
    }

    // =========================================================================
    // 5. TRA CỨU, TIMELINE, HỦY ĐƠN, DUYỆT ĐƠN & THANH TOÁN / HOÀN TIỀN
    // =========================================================================

    @Transactional(readOnly = true)
    public List<VDonHangTongHop> getCustomerOrders(Long maKh) {
        if (maKh == null) return List.of();
        List<Long> ids = donHangRepo.findByMaKhOrderByNgayDatDescMaDhDesc(maKh).stream()
                .map(DonHang::getMaDh)
                .toList();
        if (ids.isEmpty()) return List.of();
        Map<Long, VDonHangTongHop> map = vDonHangRepo.findAllById(ids).stream()
                .collect(Collectors.toMap(VDonHangTongHop::getMaDh, Function.identity()));
        return ids.stream().map(map::get).filter(Objects::nonNull).toList();
    }

    @Transactional(readOnly = true)
    public OrderDetailResponse getCustomerOrderDetail(Long maKh, Long maDh) {
        DonHang dh = donHangRepo.findById(maDh)
                .filter(o -> Objects.equals(o.getMaKh(), maKh))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng"));
        return getOrderDetailInternal(dh.getMaDh());
    }

    @Transactional(readOnly = true)
    public OrderDetailResponse lookupGuestOrder(String maCodeDh, String sdt) {
        if (maCodeDh == null || maCodeDh.isBlank() || sdt == null || sdt.isBlank()) {
            throw new AppException("Vui lòng nhập đầy đủ Mã đơn hàng và Số điện thoại nhận hàng");
        }
        DonHang dh = donHangRepo.findByMaCodeDhIgnoreCaseAndSdtNguoiNhan(maCodeDh.trim(), sdt.trim())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng khớp với Mã đơn và SĐT đã nhập"));
        return getOrderDetailInternal(dh.getMaDh());
    }

    @Transactional
    public OrderDetailResponse cancelOrderByCustomer(UserPrincipal principal, Long maDh, String lyDo) {
        DonHang dh = donHangRepo.findById(maDh)
                .filter(o -> Objects.equals(o.getMaKh(), principal.getMaKh()))
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng"));
        if (!"CHO_XAC_NHAN".equals(dh.getTrangThai())) {
            throw new AppException("Chỉ có thể tự hủy đơn khi đơn đang ở trạng thái Chờ xác nhận");
        }
        oraclePkg.setCurrentAccount(principal.getMaTk());
        oraclePkg.capNhatTrangThaiDonHang(maDh, "DA_HUY", null, lyDo.trim(), null, null);
        entityManager.clear();
        return getOrderDetailInternal(maDh);
    }

    @Transactional
    public OrderDetailResponse simulateGatewayPayment(SimulateGatewayCallbackRequest req) {
        DonHang dh = donHangRepo.findByMaCodeDhIgnoreCase(req.maCodeDh().trim())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng " + req.maCodeDh()));
        if ("DA_THANH_TOAN".equals(dh.getTrangThaiTt())) {
            return getOrderDetailInternal(dh.getMaDh());
        }
        String pt = (req.phuongThuc() != null && !req.phuongThuc().isBlank())
                ? req.phuongThuc().trim().toUpperCase() : dh.getPhuongThucTt();
        String txCode = pt + "-" + System.currentTimeMillis();

        // Cập nhật dòng chờ thanh toán cũ nếu có, hoặc ghi dòng THANH_CONG mới qua PKG_BAN_HANG
        thanhToanRepo.findByMaDhOrderByMaTtAsc(dh.getMaDh()).stream()
                .filter(t -> "CHO_THANH_TOAN".equals(t.getTrangThai()) && "THU_TIEN".equals(t.getLoaiGiaoDich()))
                .forEach(thanhToanRepo::delete);
        thanhToanRepo.flush();

        oraclePkg.ghiNhanThanhToan(
                dh.getMaDh(),
                pt,
                dh.getTongThanhToan(),
                "THU_TIEN",
                "THANH_CONG",
                txCode,
                "00",
                LocalDateTime.now(),
                "Thanh toán trực tuyến thành công qua cổng " + pt
        );
        entityManager.clear();
        return getOrderDetailInternal(dh.getMaDh());
    }

    @Transactional(readOnly = true)
    public PageResponse<VDonHangTongHop> listOrdersAdmin(
            String trangThai,
            String trangThaiTt,
            String hinhThucMua,
            String keyword,
            int page,
            int size
    ) {
        Specification<VDonHangTongHop> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (trangThai != null && !trangThai.isBlank()) {
                preds.add(cb.equal(root.get("trangThai"), trangThai.trim().toUpperCase()));
            }
            if (trangThaiTt != null && !trangThaiTt.isBlank()) {
                preds.add(cb.equal(root.get("trangThaiTt"), trangThaiTt.trim().toUpperCase()));
            }
            if (hinhThucMua != null && !hinhThucMua.isBlank()) {
                preds.add(cb.equal(root.get("hinhThucMua"), hinhThucMua.trim().toUpperCase()));
            }
            if (keyword != null && !keyword.isBlank()) {
                String kw = "%" + keyword.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("maCodeDh")), kw),
                        cb.like(cb.lower(root.get("tenKhachHang")), kw),
                        cb.like(cb.lower(root.get("sdtNguoiNhan")), kw)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(100, Math.max(1, size)),
                Sort.by(Sort.Direction.DESC, "ngayDat").and(Sort.by(Sort.Direction.DESC, "maDh"))
        );
        return PageResponse.from(vDonHangRepo.findAll(spec, pageable));
    }

    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetailAdmin(Long maDh) {
        return getOrderDetailInternal(maDh);
    }

    private record StaffActor(Long maTk, Long maNv, String hoTen, String chucVuLabel, String roleCode) {
        String tag() {
            return "[" + chucVuLabel + " - " + hoTen + "]";
        }
    }

    private StaffActor resolveStaffActor(UserPrincipal staff) {
        if (staff == null) {
            throw new AppException("Vui lòng đăng nhập tài khoản nội bộ", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        Long maNv = resolveStaffId(staff);
        NhanVien nv = staff.getMaNv() != null ? nhanVienRepo.findById(staff.getMaNv()).orElse(null) : null;
        if (nv != null) {
            String title = mapChucVuLabel(nv.getChucVu(), staff.getRoleCode());
            return new StaffActor(staff.getMaTk(), nv.getMaNv(), nv.getHoTen(), title, staff.getRoleCode());
        }
        String fallbackName = "ADMIN".equals(staff.getRoleCode()) ? "Quản trị viên hệ thống" : staff.getEmail();
        String title = mapChucVuLabel(null, staff.getRoleCode());
        return new StaffActor(staff.getMaTk(), maNv, fallbackName, title, staff.getRoleCode());
    }

    private String mapChucVuLabel(String chucVu, String roleCode) {
        if (chucVu != null) {
            return switch (chucVu) {
                case "QUAN_LY" -> "Quản lý";
                case "TRUONG_CA" -> "Trưởng ca";
                case "THU_KHO" -> "Thủ kho";
                case "THU_NGAN" -> "Thu ngân";
                case "BAN_HANG" -> "NV Bán hàng";
                default -> chucVu;
            };
        }
        if (roleCode == null) return "Hệ thống";
        return switch (roleCode) {
            case "ADMIN" -> "Admin hệ thống";
            case "QUAN_LY" -> "Quản lý";
            case "THU_KHO" -> "Thủ kho";
            case "BAN_HANG" -> "NV Bán hàng / Thu ngân";
            case "KHACH_HANG" -> "Khách hàng";
            default -> roleCode;
        };
    }

    private void stampLatestTimelineNote(Long maDh, Long maTk, String note) {
        List<LichSuDonHang> rows = lichSuDhRepo.findByMaDhOrderByThoiGianAscMaLsdhAsc(maDh);
        if (!rows.isEmpty()) {
            LichSuDonHang latest = rows.get(rows.size() - 1);
            latest.setMaTkThaoTac(maTk);
            String trimmed = note.length() > 300 ? note.substring(0, 300) : note;
            latest.setGhiChu(trimmed);
            lichSuDhRepo.saveAndFlush(latest);
        }
    }

    @Transactional
    public OrderDetailResponse updateOrderStatusAdmin(UserPrincipal staff, Long maDh, AdminUpdateOrderStatusRequest req) {
        String targetStatus = req.trangThaiMoi().trim().toUpperCase();
        DonHang current = donHangRepo.findById(maDh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng #" + maDh));
        StaffActor actor = resolveStaffActor(staff);
        String role = actor.roleCode();
        String curStatus = current.getTrangThai();
        boolean isOnline = !"TAI_QUAY".equals(current.getHinhThucMua());

        if (curStatus.equals(targetStatus)) {
            throw new AppException("Đơn hàng hiện đã ở trạng thái " + targetStatus);
        }

        // Quy trình xác nhận tuần tự chặt chẽ giữa Bán hàng/Thu ngân -> Thủ kho -> Thu ngân/Quản lý
        String auditNote;
        String dbCancelReason = null;

        if ("CHO_XAC_NHAN".equals(curStatus) && "DA_XAC_NHAN".equals(targetStatus)) {
            if ("THU_KHO".equals(role)) {
                throw new AppException(
                        "Thủ kho không được duyệt đơn mới. Đơn cần Quản lý hoặc Nhân viên Bán hàng/Thu ngân xác nhận trước!",
                        org.springframework.http.HttpStatus.FORBIDDEN
                );
            }
            boolean isPrepaid = Set.of("VNPAY", "CHUYEN_KHOAN", "MOMO", "THE").contains(current.getPhuongThucTt());
            if (isPrepaid && !"DA_THANH_TOAN".equals(current.getTrangThaiTt())) {
                throw new AppException(
                        "Đơn thanh toán trước (" + current.getPhuongThucTt()
                                + ") chưa được xác nhận thu tiền. Vui lòng để Thu ngân / Quản lý xác nhận thanh toán trước khi duyệt chuyển Kho!"
                );
            }
            auditNote = actor.tag() + " Đã xác nhận đơn hàng, chuyển bộ phận Kho soạn & đóng gói";
        } else if ("DA_XAC_NHAN".equals(curStatus) && "DANG_GIAO".equals(targetStatus)) {
            if (!"THU_KHO".equals(role) && !"ADMIN".equals(role)) {
                throw new AppException(
                        "Bước xuất kho, đóng gói & bàn giao vận chuyển (DA_XAC_NHAN → DANG_GIAO) bắt buộc do Thủ kho xác nhận tại phân hệ Kho hàng!",
                        org.springframework.http.HttpStatus.FORBIDDEN
                );
            }
            if (req.donViVanChuyen() == null || req.donViVanChuyen().isBlank()
                    || req.maVanDon() == null || req.maVanDon().isBlank()) {
                throw new AppException("Thủ kho vui lòng nhập đầy đủ Đơn vị vận chuyển và Mã vận đơn khi bàn giao xuất kho!");
            }
            auditNote = actor.tag() + " Xác nhận soạn hàng, xuất kho & bàn giao "
                    + req.donViVanChuyen().trim() + " (Mã vận đơn: " + req.maVanDon().trim() + ")";
        } else if ("DANG_GIAO".equals(curStatus) && "HOAN_THANH".equals(targetStatus)) {
            if ("THU_KHO".equals(role)) {
                throw new AppException(
                        "Thủ kho chỉ phụ trách xuất kho bàn giao vận chuyển, không được chốt Hoàn thành đơn hàng!",
                        org.springframework.http.HttpStatus.FORBIDDEN
                );
            }
            if (!"DA_THANH_TOAN".equals(current.getTrangThaiTt())) {
                throw new AppException(
                        "Đơn hàng chưa được đối soát thu tiền (" + current.getPhuongThucTt()
                                + "). Vui lòng để Thu ngân / Quản lý bấm Xác nhận thu tiền trước khi chốt Hoàn thành!"
                );
            }
            auditNote = actor.tag() + " Xác nhận khách đã nhận hàng & hoàn tất đơn hàng";
        } else if ("DA_HUY".equals(targetStatus)) {
            if ("THU_KHO".equals(role)) {
                throw new AppException("Tài khoản Thủ kho không có quyền hủy đơn hàng", org.springframework.http.HttpStatus.FORBIDDEN);
            }
            if (!"CHO_XAC_NHAN".equals(curStatus) && !"DA_XAC_NHAN".equals(curStatus)) {
                throw new AppException("Chỉ được hủy đơn khi đang Chờ xác nhận hoặc Đã xác nhận (chưa giao vận chuyển)");
            }
            if (req.lyDo() == null || req.lyDo().isBlank()) {
                throw new AppException("Vui lòng nhập lý do hủy đơn hàng");
            }
            dbCancelReason = req.lyDo().trim();
            auditNote = actor.tag() + " Hủy đơn hàng — Lý do: " + dbCancelReason;
        } else if ("HOAN_THANH".equals(curStatus) && "TRA_HANG".equals(targetStatus)) {
            if (!"QUAN_LY".equals(role) && !"ADMIN".equals(role)) {
                throw new AppException(
                        "Chỉ Quản lý cửa hàng hoặc Admin mới có quyền phê duyệt Trả hàng & Hoàn kho!",
                        org.springframework.http.HttpStatus.FORBIDDEN
                );
            }
            if (req.lyDo() == null || req.lyDo().isBlank()) {
                throw new AppException("Vui lòng nhập lý do trả hàng");
            }
            dbCancelReason = req.lyDo().trim();
            auditNote = actor.tag() + " Phê duyệt trả hàng & hoàn tồn kho — Lý do: " + dbCancelReason;
        } else if (!isOnline && "CHO_XAC_NHAN".equals(curStatus) && "HOAN_THANH".equals(targetStatus)) {
            if ("THU_KHO".equals(role)) {
                throw new AppException("Thủ kho không được chốt đơn POS tại quầy", org.springframework.http.HttpStatus.FORBIDDEN);
            }
            auditNote = actor.tag() + " Hoàn tất đơn POS tại quầy";
        } else {
            throw new AppException(
                    "Không được nhảy cóc quy trình! Đơn Online phải đi đúng tuần tự: Chờ xác nhận (Bán hàng/Quản lý) → Đã xác nhận → Đang giao (Thủ kho xuất kho) → Hoàn thành (Thu ngân/Quản lý)."
            );
        }

        oraclePkg.setCurrentAccount(actor.maTk());
        oraclePkg.capNhatTrangThaiDonHang(
                maDh,
                targetStatus,
                actor.maNv(),
                dbCancelReason,
                req.donViVanChuyen(),
                req.maVanDon()
        );
        entityManager.clear();
        stampLatestTimelineNote(maDh, actor.maTk(), auditNote);
        entityManager.clear();
        return getOrderDetailInternal(maDh);
    }

    @Transactional
    public Map<String, Object> bulkConfirmOrders(UserPrincipal staff, List<Long> orderIds) {
        StaffActor actor = resolveStaffActor(staff);
        if ("THU_KHO".equals(actor.roleCode())) {
            throw new AppException("Tài khoản Thủ kho không có quyền duyệt đơn hàng", org.springframework.http.HttpStatus.FORBIDDEN);
        }
        oraclePkg.setCurrentAccount(actor.maTk());
        int succeeded = 0;
        List<String> skipped = new ArrayList<>();
        for (Long maDh : orderIds) {
            DonHang dh = donHangRepo.findById(maDh).orElse(null);
            if (dh == null) continue;
            boolean isPrepaid = Set.of("VNPAY", "CHUYEN_KHOAN", "MOMO", "THE").contains(dh.getPhuongThucTt());
            if (!"CHO_XAC_NHAN".equals(dh.getTrangThai()) || (isPrepaid && !"DA_THANH_TOAN".equals(dh.getTrangThaiTt()))) {
                skipped.add(dh.getMaCodeDh());
                continue;
            }
            oraclePkg.capNhatTrangThaiDonHang(maDh, "DA_XAC_NHAN", actor.maNv(), null, null, null);
            stampLatestTimelineNote(maDh, actor.maTk(),
                    actor.tag() + " Duyệt xác nhận đơn hàng loạt, chuyển bộ phận Kho soạn & đóng gói");
            succeeded++;
        }
        entityManager.clear();
        return Map.of("succeeded", succeeded, "skipped", skipped);
    }

    @Transactional
    public OrderDetailResponse recordPaymentAdmin(UserPrincipal staff, Long maDh, RecordPaymentRequest req) {
        StaffActor actor = resolveStaffActor(staff);
        if ("THU_KHO".equals(actor.roleCode())) {
            throw new AppException("Tài khoản Thủ kho không có quyền xác nhận thu/hoàn tiền", org.springframework.http.HttpStatus.FORBIDDEN);
        }
        DonHang dh = donHangRepo.findById(maDh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng #" + maDh));
        String loaiGd = (req.loaiGiaoDich() != null && !req.loaiGiaoDich().isBlank())
                ? req.loaiGiaoDich().trim().toUpperCase() : "THU_TIEN";

        if ("HOAN_TIEN".equals(loaiGd) && !"QUAN_LY".equals(actor.roleCode()) && !"ADMIN".equals(actor.roleCode())) {
            throw new AppException("Chỉ Quản lý hoặc Admin mới có quyền xác nhận Hoàn tiền cho khách", org.springframework.http.HttpStatus.FORBIDDEN);
        }

        if ("THU_TIEN".equals(loaiGd)) {
            thanhToanRepo.findByMaDhOrderByMaTtAsc(maDh).stream()
                    .filter(t -> "CHO_THANH_TOAN".equals(t.getTrangThai()) && "THU_TIEN".equals(t.getLoaiGiaoDich()))
                    .forEach(thanhToanRepo::delete);
            thanhToanRepo.flush();
        }

        String pttt = req.phuongThuc().trim().toUpperCase();
        String baseNote = (req.ghiChu() != null && !req.ghiChu().isBlank())
                ? req.ghiChu().trim()
                : ("HOAN_TIEN".equals(loaiGd) ? "Xác nhận hoàn tiền qua " + pttt : "Xác nhận đã thu tiền qua " + pttt);
        String signedNote = actor.tag() + " " + baseNote;
        if (signedNote.length() > 250) signedNote = signedNote.substring(0, 250);

        oraclePkg.setCurrentAccount(actor.maTk());
        oraclePkg.ghiNhanThanhToan(
                maDh,
                pttt,
                req.soTien(),
                loaiGd,
                "THANH_CONG",
                (req.maGiaoDich() != null && !req.maGiaoDich().isBlank()) ? req.maGiaoDich().trim() : null,
                "00",
                LocalDateTime.now(),
                signedNote
        );

        // Ghi vết vào LICH_SU_DON_HANG để lưu rõ AI là người xác nhận thu/hoàn tiền và thời điểm
        lichSuDhRepo.saveAndFlush(LichSuDonHang.builder()
                .maDh(maDh)
                .trangThaiCu(dh.getTrangThai())
                .trangThaiMoi(dh.getTrangThai())
                .maTkThaoTac(actor.maTk())
                .ghiChu(signedNote + " (" + req.soTien().toPlainString() + "đ)")
                .build());

        entityManager.clear();
        return getOrderDetailInternal(maDh);
    }

    private OrderDetailResponse getOrderDetailInternal(Long maDh) {
        return getOrderDetailInternal(maDh, null);
    }

    private OrderDetailResponse getOrderDetailInternal(Long maDh, String vnpayPaymentUrl) {
        DonHang dh = donHangRepo.findById(maDh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đơn hàng #" + maDh));
        VDonHangTongHop summary = vDonHangRepo.findById(maDh).orElse(null);
        List<ChiTietDh> rawItems = chiTietDhRepo.findByMaDhOrderByMaCtdhAsc(maDh);

        Map<Long, BienTheSp> btMap = bienTheRepo.findAllById(
                rawItems.stream().map(ChiTietDh::getMaBt).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(BienTheSp::getMaBt, Function.identity()));

        Map<Long, SanPham> spMap = sanPhamRepo.findAllById(
                btMap.values().stream().map(BienTheSp::getMaSp).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(SanPham::getMaSp, Function.identity()));

        List<OrderItemDetailDto> itemDetails = rawItems.stream().map(ct -> {
            BienTheSp bt = btMap.get(ct.getMaBt());
            SanPham sp = bt != null ? spMap.get(bt.getMaSp()) : null;
            boolean reviewed = danhGiaRepo.existsByMaCtdh(ct.getMaCtdh());
            return new OrderItemDetailDto(
                    ct,
                    bt != null ? bt.getMaSku() : "",
                    sp != null ? sp.getMaSp() : null,
                    sp != null ? sp.getSlug() : "",
                    reviewed
            );
        }).toList();

        List<LichSuDonHang> timeline = lichSuDhRepo.findByMaDhOrderByThoiGianAscMaLsdhAsc(maDh);
        Set<Long> actorTkIds = timeline.stream()
                .map(LichSuDonHang::getMaTkThaoTac)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, TaiKhoan> tkMap = actorTkIds.isEmpty() ? Map.of()
                : taiKhoanRepo.findAllById(actorTkIds).stream().collect(Collectors.toMap(TaiKhoan::getMaTk, Function.identity()));
        Map<Long, VaiTro> vtMap = vaiTroRepo.findAll().stream()
                .collect(Collectors.toMap(VaiTro::getMaVt, Function.identity()));
        Map<Long, NhanVien> nvByTk = nhanVienRepo.findAll().stream()
                .filter(n -> n.getMaTk() != null)
                .collect(Collectors.toMap(NhanVien::getMaTk, Function.identity(), (a, b) -> a));
        Map<Long, KhachHang> khByTk = khachHangRepo.findAll().stream()
                .filter(k -> k.getMaTk() != null)
                .collect(Collectors.toMap(KhachHang::getMaTk, Function.identity(), (a, b) -> a));

        List<OrderTimelineEntryDto> timelineEntries = timeline.stream().map(ls -> {
            Long tkId = ls.getMaTkThaoTac();
            String ten = "Hệ thống";
            String chucVu = "Tự động";
            if (tkId != null) {
                NhanVien nv = nvByTk.get(tkId);
                KhachHang kh = khByTk.get(tkId);
                TaiKhoan tk = tkMap.get(tkId);
                String roleCode = (tk != null && vtMap.get(tk.getMaVt()) != null) ? vtMap.get(tk.getMaVt()).getMaCodeVt() : null;
                if (nv != null) {
                    ten = nv.getHoTen();
                    chucVu = mapChucVuLabel(nv.getChucVu(), roleCode);
                } else if (kh != null) {
                    ten = kh.getHoTen();
                    chucVu = "Khách hàng";
                } else if (tk != null) {
                    ten = "ADMIN".equals(roleCode) ? "Admin hệ thống" : tk.getEmail();
                    chucVu = mapChucVuLabel(null, roleCode);
                }
            }
            return new OrderTimelineEntryDto(
                    ls.getMaLsdh(), ls.getMaDh(), ls.getTrangThaiCu(), ls.getTrangThaiMoi(),
                    tkId, ten, chucVu, ls.getGhiChu(), ls.getThoiGian()
            );
        }).toList();

        List<ThanhToan> payments = thanhToanRepo.findByMaDhOrderByMaTtAsc(maDh);

        String qrUrl = buildVietQrUrl(dh.getTongThanhToan(), dh.getMaCodeDh());
        return new OrderDetailResponse(dh, summary, itemDetails, timeline, timelineEntries, payments, qrUrl, vnpayPaymentUrl);
    }

    private String buildVietQrUrl(BigDecimal amount, String orderCode) {
        long vnd = amount != null ? amount.longValue() : 0L;
        String info = URLEncoder.encode("THANH TOAN " + orderCode, StandardCharsets.UTF_8);
        String accName = URLEncoder.encode(vietQrAccountName, StandardCharsets.UTF_8);
        return String.format("https://img.vietqr.io/image/%s-%s-compact2.png?amount=%d&addInfo=%s&accountName=%s",
                vietQrBankId, vietQrAccountNo, vnd, info, accName);
    }

    private Map<Long, Integer> mergeAndSortItems(List<CheckoutItemInput> items) {
        if (items == null || items.isEmpty()) {
            throw new AppException("Danh sách sản phẩm đặt mua không được để trống");
        }
        Map<Long, Integer> sorted = new TreeMap<>();
        for (CheckoutItemInput i : items) {
            sorted.merge(i.maBt(), i.soLuong(), Integer::sum);
        }
        for (Integer qty : sorted.values()) {
            if (qty > 99) {
                throw new AppException("Mỗi biến thể sản phẩm chỉ được đặt tối đa 99 đôi trong một đơn");
            }
        }
        return sorted;
    }

    private Long resolveStaffId(UserPrincipal staff) {
        if (staff != null && staff.getMaNv() != null) {
            return staff.getMaNv();
        }
        return nhanVienRepo.findAllByOrderByMaNvAsc().stream()
                .filter(nv -> "DANG_LAM".equals(nv.getTrangThai()))
                .map(NhanVien::getMaNv)
                .findFirst()
                .orElseThrow(() -> new AppException("Hệ thống chưa có hồ sơ nhân viên đang làm việc"));
    }
}
