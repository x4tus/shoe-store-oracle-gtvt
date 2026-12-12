package com.gtvt.shoestore.service;

import com.gtvt.shoestore.common.AppException;
import com.gtvt.shoestore.common.PageResponse;
import com.gtvt.shoestore.common.SlugUtils;
import com.gtvt.shoestore.dto.CatalogDtos.*;
import com.gtvt.shoestore.entity.*;
import com.gtvt.shoestore.entity.view.VSanPhamWeb;
import com.gtvt.shoestore.entity.view.VTopSanPhamBanChay;
import com.gtvt.shoestore.repository.*;
import com.gtvt.shoestore.repository.view.VSanPhamWebRepository;
import com.gtvt.shoestore.repository.view.VTopSanPhamBanChayRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogAndReviewService {

    private final ThuongHieuRepository thuongHieuRepo;
    private final DanhMucRepository danhMucRepo;
    private final MauSacRepository mauSacRepo;
    private final KichCoRepository kichCoRepo;
    private final SanPhamRepository sanPhamRepo;
    private final BienTheSpRepository bienTheRepo;
    private final HinhAnhSpRepository hinhAnhRepo;
    private final DanhGiaSpRepository danhGiaRepo;
    private final KhachHangRepository khachHangRepo;
    private final VSanPhamWebRepository vSanPhamWebRepo;
    private final VTopSanPhamBanChayRepository vTopBanChayRepo;
    private final MediaStorageService mediaStorageService;
    private final OraclePackageService oraclePackageService;

    // =========================================================================
    // 1. PUBLIC STOREFRONT CATALOG
    // =========================================================================

    @Transactional(readOnly = true)
    public List<CategoryTreeDto> getCategoryTree() {
        List<DanhMuc> active = danhMucRepo.findAllByOrderByThuTuAscTenDmAsc().stream()
                .filter(d -> Integer.valueOf(1).equals(d.getTrangThai()))
                .toList();

        Map<Long, List<DanhMuc>> byParent = active.stream()
                .filter(d -> d.getMaDmCha() != null)
                .collect(Collectors.groupingBy(DanhMuc::getMaDmCha));

        return active.stream()
                .filter(d -> d.getMaDmCha() == null)
                .map(root -> buildNode(root, byParent))
                .toList();
    }

    private CategoryTreeDto buildNode(DanhMuc dm, Map<Long, List<DanhMuc>> byParent) {
        List<CategoryTreeDto> children = byParent.getOrDefault(dm.getMaDm(), List.of()).stream()
                .map(c -> buildNode(c, byParent))
                .toList();
        return new CategoryTreeDto(
                dm.getMaDm(), dm.getTenDm(), dm.getSlug(), dm.getMaDmCha(),
                dm.getHinhAnhUrl(), dm.getThuTu(), children
        );
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getOracleCategoryHierarchy() {
        return oraclePackageService.queryCategoryHierarchy();
    }

    @Transactional(readOnly = true)
    public List<ThuongHieu> getActiveBrands() {
        return thuongHieuRepo.findByTrangThaiOrderByTenThAsc(1);
    }

    @Transactional(readOnly = true)
    public List<MauSac> getAllColors() {
        return mauSacRepo.findAllByOrderByMaMauAsc();
    }

    @Transactional(readOnly = true)
    public List<KichCo> getAllSizes() {
        return kichCoRepo.findAllByOrderBySizeEuAsc();
    }

    @Transactional(readOnly = true)
    public List<VTopSanPhamBanChay> getTopSelling() {
        return vTopBanChayRepo.findAllByOrderByXepHangAsc();
    }

    @Transactional(readOnly = true)
    public PageResponse<VSanPhamWeb> searchProducts(
            String keyword,
            String thuongHieuSlug,
            String danhMucSlug,
            String gioiTinh,
            Long maMau,
            Long maSize,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer noiBat,
            boolean includeInactive,
            String sortBy,
            int page,
            int size
    ) {
        // Nếu lọc theo danh mục cha, tự động bao gồm luôn các danh mục con!
        Set<Long> categoryIds = resolveCategoryFilterIds(danhMucSlug);

        Specification<VSanPhamWeb> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (!includeInactive) {
                preds.add(cb.equal(root.get("trangThai"), "DANG_BAN"));
            }
            if (keyword != null && !keyword.isBlank()) {
                String kw = "%" + keyword.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("tenSp")), kw),
                        cb.like(cb.lower(root.get("maCodeSp")), kw),
                        cb.like(cb.lower(root.get("tenTh")), kw)
                ));
            }
            if (thuongHieuSlug != null && !thuongHieuSlug.isBlank()) {
                preds.add(cb.equal(root.get("thuongHieuSlug"), thuongHieuSlug.trim()));
            }
            if (!categoryIds.isEmpty()) {
                preds.add(root.get("maDm").in(categoryIds));
            } else if (danhMucSlug != null && !danhMucSlug.isBlank()) {
                preds.add(cb.equal(root.get("danhMucSlug"), danhMucSlug.trim()));
            }
            if (gioiTinh != null && !gioiTinh.isBlank()) {
                preds.add(cb.equal(root.get("gioiTinh"), gioiTinh.trim().toUpperCase()));
            }
            if (noiBat != null) {
                preds.add(cb.equal(root.get("noiBat"), noiBat));
            }
            if (minPrice != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("giaBanThapNhat"), minPrice));
            }
            if (maxPrice != null) {
                preds.add(cb.lessThanOrEqualTo(root.get("giaBanThapNhat"), maxPrice));
            }
            if (maMau != null || maSize != null) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<BienTheSp> btRoot = sub.from(BienTheSp.class);
                List<Predicate> subPreds = new ArrayList<>();
                subPreds.add(cb.equal(btRoot.get("maSp"), root.get("maSp")));
                subPreds.add(cb.equal(btRoot.get("trangThai"), 1));
                if (maMau != null) subPreds.add(cb.equal(btRoot.get("maMau"), maMau));
                if (maSize != null) subPreds.add(cb.equal(btRoot.get("maSize"), maSize));
                sub.select(btRoot.get("maSp")).where(subPreds.toArray(new Predicate[0]));
                preds.add(cb.exists(sub));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Sort sort = switch (sortBy != null ? sortBy : "newest") {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "giaBanThapNhat");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "giaBanThapNhat");
            case "popular" -> Sort.by(Sort.Direction.DESC, "luotXem");
            case "rating" -> Sort.by(Sort.Direction.DESC, "diemSaoTb").and(Sort.by(Sort.Direction.DESC, "soLuotDanhGia"));
            default -> Sort.by(Sort.Direction.DESC, "noiBat").and(Sort.by(Sort.Direction.DESC, "maSp"));
        };

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), sort);
        return PageResponse.from(vSanPhamWebRepo.findAll(spec, pageable));
    }

    private Set<Long> resolveCategoryFilterIds(String slug) {
        if (slug == null || slug.isBlank()) return Set.of();
        List<DanhMuc> all = danhMucRepo.findAll();
        Optional<DanhMuc> targetOpt = all.stream()
                .filter(d -> slug.trim().equalsIgnoreCase(d.getSlug()))
                .findFirst();
        if (targetOpt.isEmpty()) return Set.of();

        Set<Long> ids = new HashSet<>();
        Long rootId = targetOpt.get().getMaDm();
        ids.add(rootId);
        boolean added = true;
        while (added) {
            added = false;
            for (DanhMuc d : all) {
                if (d.getMaDmCha() != null && ids.contains(d.getMaDmCha()) && ids.add(d.getMaDm())) {
                    added = true;
                }
            }
        }
        return ids;
    }

    @Transactional
    public ProductDetailResponse getProductDetailBySlug(String slug, boolean incrementView) {
        VSanPhamWeb summary = vSanPhamWebRepo.findBySlug(slug)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm: " + slug));
        SanPham sp = sanPhamRepo.findById(summary.getMaSp())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm"));

        if (incrementView) {
            sanPhamRepo.incrementViews(sp.getMaSp());
        }

        return buildProductDetail(summary, sp, false);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProductDetailForAdmin(Long maSp) {
        SanPham sp = sanPhamRepo.findById(maSp)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm #" + maSp));
        VSanPhamWeb summary = vSanPhamWebRepo.findById(maSp).orElse(null);
        return buildProductDetail(summary, sp, true);
    }

    private ProductDetailResponse buildProductDetail(VSanPhamWeb summary, SanPham sp, boolean includeInactiveVariants) {
        Map<Long, MauSac> colorMap = mauSacRepo.findAll().stream()
                .collect(Collectors.toMap(MauSac::getMaMau, Function.identity()));
        Map<Long, KichCo> sizeMap = kichCoRepo.findAll().stream()
                .collect(Collectors.toMap(KichCo::getMaSize, Function.identity()));

        List<VariantDetailDto> variants = bienTheRepo.findByMaSpOrderByMaMauAscMaSizeAsc(sp.getMaSp()).stream()
                .filter(bt -> includeInactiveVariants || Integer.valueOf(1).equals(bt.getTrangThai()))
                .map(bt -> {
                    MauSac ms = colorMap.get(bt.getMaMau());
                    KichCo kc = sizeMap.get(bt.getMaSize());
                    return new VariantDetailDto(
                            bt.getMaBt(), bt.getMaSku(), bt.getMaSp(),
                            bt.getMaMau(), ms != null ? ms.getTenMau() : "", ms != null ? ms.getMaHex() : "#000000",
                            bt.getMaSize(), kc != null ? kc.getSizeEu() : null,
                            kc != null ? kc.getSizeUs() : null, kc != null ? kc.getChieuDaiCm() : null,
                            includeInactiveVariants ? bt.getGiaNhap() : null,
                            bt.getGiaBan(), bt.getSoLuongTon(), bt.getTonToiThieu(),
                            bt.getAnhUrl(), bt.getTrangThai()
                    );
                })
                .sorted(Comparator.comparing(VariantDetailDto::maMau)
                        .thenComparing(v -> v.sizeEu() != null ? v.sizeEu() : BigDecimal.ZERO))
                .toList();

        List<HinhAnhSp> images = hinhAnhRepo.findByMaSpOrderByMaMauAscLaAnhChinhDescThuTuAsc(sp.getMaSp());

        List<DanhGiaSp> rawReviews = danhGiaRepo.findByMaSpAndTrangThaiOrderByNgayTaoDesc(sp.getMaSp(), 1);
        Map<Long, KhachHang> khMap = khachHangRepo.findAllById(
                rawReviews.stream().map(DanhGiaSp::getMaKh).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(KhachHang::getMaKh, Function.identity()));

        List<ReviewDetailDto> reviews = rawReviews.stream().map(dg -> {
            KhachHang kh = khMap.get(dg.getMaKh());
            return new ReviewDetailDto(
                    dg.getMaDg(), dg.getMaSp(), sp.getTenSp(), dg.getMaKh(),
                    kh != null ? kh.getHoTen() : "Khách hàng",
                    kh != null ? kh.getHangThanhVien() : "THANH_VIEN",
                    dg.getMaCtdh(), dg.getSoSao(), dg.getNoiDung(),
                    dg.getHinhAnhUrl(), dg.getPhanHoiShop(), dg.getTrangThai(), dg.getNgayTao()
            );
        }).toList();

        return new ProductDetailResponse(summary, sp.getChatLieu(), sp.getMoTa(), variants, images, reviews);
    }

    // =========================================================================
    // 2. ADMIN MASTER DATA (BRANDS, CATEGORIES, COLORS, SIZES, PRODUCTS, SKUS)
    // =========================================================================

    @Transactional(readOnly = true)
    public List<ThuongHieu> getAllBrandsAdmin() {
        return thuongHieuRepo.findAllByOrderByTenThAsc();
    }

    @Transactional
    public ThuongHieu saveBrand(Long maTh, BrandRequest req) {
        ThuongHieu th = maTh != null
                ? thuongHieuRepo.findById(maTh).orElseThrow(() -> AppException.notFound("Không tìm thấy thương hiệu"))
                : new ThuongHieu();
        th.setTenTh(req.tenTh().trim());
        th.setSlug((req.slug() != null && !req.slug().isBlank()) ? SlugUtils.toSlug(req.slug()) : SlugUtils.toSlug(req.tenTh()));
        th.setQuocGia(req.quocGia());
        th.setLogoUrl(req.logoUrl());
        th.setMoTa(req.moTa());
        th.setTrangThai(req.trangThai() != null ? req.trangThai() : 1);
        return thuongHieuRepo.save(th);
    }

    @Transactional(readOnly = true)
    public List<DanhMuc> getAllCategoriesAdmin() {
        return danhMucRepo.findAllByOrderByThuTuAscTenDmAsc();
    }

    @Transactional
    public DanhMuc saveCategory(Long maDm, CategoryRequest req) {
        DanhMuc dm = maDm != null
                ? danhMucRepo.findById(maDm).orElseThrow(() -> AppException.notFound("Không tìm thấy danh mục"))
                : new DanhMuc();
        dm.setTenDm(req.tenDm().trim());
        dm.setSlug((req.slug() != null && !req.slug().isBlank()) ? SlugUtils.toSlug(req.slug()) : SlugUtils.toSlug(req.tenDm()));
        dm.setMaDmCha(req.maDmCha());
        dm.setHinhAnhUrl(req.hinhAnhUrl());
        dm.setThuTu(req.thuTu() != null ? req.thuTu() : 1);
        dm.setMoTa(req.moTa());
        dm.setTrangThai(req.trangThai() != null ? req.trangThai() : 1);
        return danhMucRepo.save(dm);
    }

    @Transactional
    public MauSac saveColor(Long maMau, ColorRequest req) {
        MauSac ms = maMau != null
                ? mauSacRepo.findById(maMau).orElseThrow(() -> AppException.notFound("Không tìm thấy màu sắc"))
                : new MauSac();
        ms.setTenMau(req.tenMau().trim());
        ms.setMaHex(req.maHex() != null ? req.maHex().trim().toUpperCase() : "#111111");
        return mauSacRepo.save(ms);
    }

    @Transactional
    public KichCo saveSize(Long maSize, SizeRequest req) {
        KichCo kc = maSize != null
                ? kichCoRepo.findById(maSize).orElseThrow(() -> AppException.notFound("Không tìm thấy kích cỡ"))
                : new KichCo();
        kc.setSizeEu(req.sizeEu());
        kc.setSizeUs(req.sizeUs());
        kc.setChieuDaiCm(req.chieuDaiCm());
        return kichCoRepo.save(kc);
    }

    @Transactional
    public SanPham saveProduct(Long maSp, ProductRequest req) {
        SanPham sp = maSp != null
                ? sanPhamRepo.findById(maSp).orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm"))
                : new SanPham();
        sp.setMaCodeSp(req.maCodeSp().trim().toUpperCase());
        sp.setTenSp(req.tenSp().trim());
        sp.setSlug((req.slug() != null && !req.slug().isBlank()) ? SlugUtils.toSlug(req.slug()) : SlugUtils.toSlug(req.tenSp()));
        sp.setMaTh(req.maTh());
        sp.setMaDm(req.maDm());
        sp.setGioiTinh(req.gioiTinh() != null ? req.gioiTinh().toUpperCase() : "UNISEX");
        sp.setChatLieu(req.chatLieu());
        sp.setGiaNiemYet(req.giaNiemYet());
        sp.setNoiBat(req.noiBat() != null ? req.noiBat() : 0);
        sp.setMoTa(req.moTa());
        sp.setTrangThai(req.trangThai() != null ? req.trangThai() : "DANG_BAN");
        return sanPhamRepo.save(sp);
    }

    @Transactional
    public BienTheSp saveVariant(Long maSp, Long maBt, VariantRequest req) {
        SanPham sp = sanPhamRepo.findById(maSp)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm"));
        MauSac ms = mauSacRepo.findById(req.maMau())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy màu sắc"));
        KichCo kc = kichCoRepo.findById(req.maSize())
                .orElseThrow(() -> AppException.notFound("Không tìm thấy kích cỡ"));

        BienTheSp bt = maBt != null
                ? bienTheRepo.findById(maBt).orElseThrow(() -> AppException.notFound("Không tìm thấy biến thể"))
                : new BienTheSp();

        bt.setMaSp(maSp);
        bt.setMaMau(req.maMau());
        bt.setMaSize(req.maSize());
        bt.setGiaBan(req.giaBan());
        bt.setTonToiThieu(req.tonToiThieu() != null ? req.tonToiThieu() : 5);
        bt.setTrangThai(req.trangThai() != null ? req.trangThai() : 1);

        String sku = (req.maSku() != null && !req.maSku().isBlank())
                ? req.maSku().trim().toUpperCase()
                : buildSku(sp.getMaCodeSp(), ms.getTenMau(), kc.getSizeEu());
        bt.setMaSku(sku);

        if (bt.getMaBt() == null) {
            bt.setGiaNhap(BigDecimal.ZERO);
            bt.setSoLuongTon(0);
        }
        return bienTheRepo.save(bt);
    }

    @Transactional
    public List<BienTheSp> generateVariantMatrix(Long maSp, VariantMatrixRequest req) {
        SanPham sp = sanPhamRepo.findById(maSp)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm"));
        List<BienTheSp> created = new ArrayList<>();
        for (Long maMau : req.maMaus()) {
            MauSac ms = mauSacRepo.findById(maMau)
                    .orElseThrow(() -> AppException.notFound("Không tìm thấy màu #" + maMau));
            for (Long maSize : req.maSizes()) {
                if (bienTheRepo.findByMaSpAndMaMauAndMaSize(maSp, maMau, maSize).isPresent()) {
                    continue;
                }
                KichCo kc = kichCoRepo.findById(maSize)
                        .orElseThrow(() -> AppException.notFound("Không tìm thấy size #" + maSize));
                BienTheSp bt = BienTheSp.builder()
                        .maSp(maSp)
                        .maMau(maMau)
                        .maSize(maSize)
                        .maSku(buildSku(sp.getMaCodeSp(), ms.getTenMau(), kc.getSizeEu()))
                        .giaNhap(BigDecimal.ZERO)
                        .giaBan(req.giaBan())
                        .soLuongTon(0)
                        .tonToiThieu(req.tonToiThieu() != null ? req.tonToiThieu() : 5)
                        .trangThai(1)
                        .build();
                created.add(bienTheRepo.save(bt));
            }
        }
        return created;
    }

    private String buildSku(String productCode, String colorName, BigDecimal sizeEu) {
        String colorSlug = SlugUtils.toSlug(colorName).toUpperCase().replace("-", "");
        if (colorSlug.length() > 4) colorSlug = colorSlug.substring(0, 4);
        String sizePart = sizeEu.stripTrailingZeros().toPlainString().replace(".", "");
        return (productCode + "-" + colorSlug + "-" + sizePart).toUpperCase();
    }

    // =========================================================================
    // 3. COLOR-GROUPED PRODUCT IMAGES (AUTO-SYNCED BY ORACLE TRIGGER)
    // =========================================================================

    @Transactional
    public List<HinhAnhSp> uploadProductImages(Long maSp, Long maMau, List<MultipartFile> files) {
        sanPhamRepo.findById(maSp)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy sản phẩm #" + maSp));
        if (files == null || files.isEmpty()) {
            throw new AppException("Vui lòng chọn ít nhất 1 file ảnh");
        }

        long existingCount = maMau == null
                ? hinhAnhRepo.countByMaSpAndMaMauIsNull(maSp)
                : hinhAnhRepo.countByMaSpAndMaMau(maSp, maMau);

        if (existingCount + files.size() > 8) {
            throw new AppException("Mỗi nhóm màu tối đa 8 ảnh (hiện đã có " + existingCount + " ảnh)");
        }

        boolean hasPrimary = hinhAnhRepo.findByMaSpOrderByMaMauAscLaAnhChinhDescThuTuAsc(maSp).stream()
                .anyMatch(a -> Objects.equals(a.getMaMau(), maMau) && Integer.valueOf(1).equals(a.getLaAnhChinh()));

        List<HinhAnhSp> saved = new ArrayList<>();
        int order = (int) existingCount + 1;
        for (MultipartFile file : files) {
            MediaStorageService.UploadResult res = mediaStorageService.uploadImage(file, "sp_" + maSp);
            boolean makePrimary = !hasPrimary;
            if (makePrimary) hasPrimary = true;

            HinhAnhSp img = HinhAnhSp.builder()
                    .maSp(maSp)
                    .maMau(maMau)
                    .anhUrl(res.url())
                    .publicId(res.publicId())
                    .laAnhChinh(makePrimary ? 1 : 0)
                    .thuTu(Math.min(20, order++))
                    .build();
            saved.add(hinhAnhRepo.save(img));
        }
        return saved;
    }

    @Transactional
    public void setPrimaryImage(Long maAnh) {
        HinhAnhSp img = hinhAnhRepo.findById(maAnh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy hình ảnh #" + maAnh));
        hinhAnhRepo.clearPrimaryInColorGroup(img.getMaSp(), img.getMaMau());
        hinhAnhRepo.flush();
        img.setLaAnhChinh(1);
        hinhAnhRepo.save(img);
    }

    @Transactional
    public void deleteProductImage(Long maAnh) {
        HinhAnhSp img = hinhAnhRepo.findById(maAnh)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy hình ảnh #" + maAnh));
        Long maSp = img.getMaSp();
        Long maMau = img.getMaMau();
        boolean wasPrimary = Integer.valueOf(1).equals(img.getLaAnhChinh());

        hinhAnhRepo.delete(img);
        hinhAnhRepo.flush();
        mediaStorageService.deleteImage(img.getPublicId(), img.getAnhUrl());

        if (wasPrimary) {
            hinhAnhRepo.findByMaSpOrderByMaMauAscLaAnhChinhDescThuTuAsc(maSp).stream()
                    .filter(a -> Objects.equals(a.getMaMau(), maMau))
                    .findFirst()
                    .ifPresent(next -> {
                        next.setLaAnhChinh(1);
                        hinhAnhRepo.save(next);
                    });
        }
    }

    // =========================================================================
    // 4. REVIEWS (VERIFIED PURCHASE CHECKED BY ORACLE TRIGGER)
    // =========================================================================

    @Transactional
    public DanhGiaSp createReview(Long maKh, CreateReviewRequest req) {
        if (maKh == null) {
            throw new AppException("Tài khoản chưa có hồ sơ khách hàng để gửi đánh giá");
        }
        if (req.maCtdh() != null && danhGiaRepo.existsByMaCtdh(req.maCtdh())) {
            throw new AppException("Bạn đã đánh giá sản phẩm trong đơn hàng này rồi");
        }
        DanhGiaSp dg = DanhGiaSp.builder()
                .maSp(req.maSp())
                .maKh(maKh)
                .maCtdh(req.maCtdh())
                .soSao(req.soSao())
                .noiDung(req.noiDung() != null ? req.noiDung().trim() : null)
                .hinhAnhUrl(req.hinhAnhUrl())
                .trangThai(1)
                .build();
        return danhGiaRepo.save(dg);
    }

    @Transactional(readOnly = true)
    public List<ReviewDetailDto> getAllReviewsAdmin() {
        List<DanhGiaSp> all = danhGiaRepo.findAllByOrderByNgayTaoDesc();
        Map<Long, SanPham> spMap = sanPhamRepo.findAll().stream()
                .collect(Collectors.toMap(SanPham::getMaSp, Function.identity()));
        Map<Long, KhachHang> khMap = khachHangRepo.findAll().stream()
                .collect(Collectors.toMap(KhachHang::getMaKh, Function.identity()));

        return all.stream().map(dg -> {
            SanPham sp = spMap.get(dg.getMaSp());
            KhachHang kh = khMap.get(dg.getMaKh());
            return new ReviewDetailDto(
                    dg.getMaDg(), dg.getMaSp(),
                    sp != null ? sp.getTenSp() : ("SP #" + dg.getMaSp()),
                    dg.getMaKh(),
                    kh != null ? kh.getHoTen() : "Khách hàng",
                    kh != null ? kh.getHangThanhVien() : "THANH_VIEN",
                    dg.getMaCtdh(), dg.getSoSao(), dg.getNoiDung(),
                    dg.getHinhAnhUrl(), dg.getPhanHoiShop(), dg.getTrangThai(), dg.getNgayTao()
            );
        }).toList();
    }

    @Transactional
    public DanhGiaSp replyOrToggleReview(Long maDg, AdminReplyReviewRequest req) {
        DanhGiaSp dg = danhGiaRepo.findById(maDg)
                .orElseThrow(() -> AppException.notFound("Không tìm thấy đánh giá #" + maDg));
        if (req.trangThai() != null && req.trangThai() == 0) {
            throw new AppException(
                    "Đánh giá của khách hàng được bảo toàn công khai minh bạch, không cho phép ẩn đánh giá!",
                    org.springframework.http.HttpStatus.BAD_REQUEST
            );
        }
        if (req.phanHoiShop() != null) {
            dg.setPhanHoiShop(req.phanHoiShop().trim());
        }
        dg.setTrangThai(1);
        return danhGiaRepo.save(dg);
    }
}
