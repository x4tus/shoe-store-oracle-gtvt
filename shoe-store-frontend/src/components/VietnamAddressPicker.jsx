import React, { useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Input, Select, Spin } from 'antd';
import { AimOutlined, EnvironmentFilled, GlobalOutlined, SearchOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Ranh giới lãnh thổ Việt Nam (chỉ cho phép định vị & tìm kiếm trong Việt Nam)
const VN_BBOX = { minLat: 8.18, maxLat: 23.40, minLng: 102.14, maxLng: 109.47 };
const VN_BOUNDS = L.latLngBounds(
  [VN_BBOX.minLat, VN_BBOX.minLng],
  [VN_BBOX.maxLat, VN_BBOX.maxLng]
);
// Điểm mặc định khi mở bản đồ: ĐH Giao thông Vận tải (Số 3 Cầu Giấy, Hà Nội)
const DEFAULT_CENTER = [21.0281, 105.8034];

const ARCGIS_BASE = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer';
const ARCGIS_VN_EXTENT = `${VN_BBOX.minLng},${VN_BBOX.minLat},${VN_BBOX.maxLng},${VN_BBOX.maxLat}`;

const GOOGLE_ROAD_URL = 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&gl=VN&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt{s}.google.com/vt/lyrs=y&hl=vi&gl=VN&x={x}&y={y}&z={z}';

const FALLBACK_PROVINCES = [
  { code: 1, name: 'Thành phố Hà Nội' },
  { code: 79, name: 'Thành phố Hồ Chí Minh' },
  { code: 48, name: 'Thành phố Đà Nẵng' },
  { code: 31, name: 'Thành phố Hải Phòng' },
  { code: 92, name: 'Thành phố Cần Thơ' },
];

const pinIcon = L.divIcon({
  className: 'shp-leaflet-pin',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#ee4d2d;transform:rotate(-45deg);border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.38);display:flex;align-items:center;justify-content:center;">
    <div style="width:10px;height:10px;border-radius:50%;background:#fff;"></div>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Cache cây hành chính 63 tỉnh & từng tỉnh (depth=3 gồm cả Quận/Huyện + Phường/Xã)
let cachedProvinces = null;
const provinceTreeCache = new Map();

function vnIncludes(label, input) {
  const nLabel = String(label || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  const nInput = String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
  return !nInput || nLabel.includes(nInput);
}

function isInVietnam(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= VN_BBOX.minLat &&
    lat <= VN_BBOX.maxLat &&
    lng >= VN_BBOX.minLng &&
    lng <= VN_BBOX.maxLng
  );
}

function normalizeVn(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(
      /\b(thanh pho|tp\.?|tinh|quan|q\.?|huyen|h\.?|thi xa|tx\.?|phuong|p\.?|xa|thi tran|tt\.?|ward|district|commune|city|province)\b/g,
      ''
    )
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeQueryForArcGis(raw) {
  return String(raw || '')
    .trim()
    .replace(/\b(tp\.?\s*hcm|tphcm|sài\s*gòn|sai\s*gon)\b/gi, 'Hồ Chí Minh')
    .replace(/\b(tp\.?\s*hn|tphn)\b/gi, 'Hà Nội')
    .replace(/\b(tp\.?\s*đn|tpdn)\b/gi, 'Đà Nẵng');
}

function extractAddressParts(text) {
  return String(text || '')
    .split(/[,;-]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function stripStreetOnly(rawAddr, wardName, districtName, provinceName) {
  if (!rawAddr) return '';
  const parts = extractAddressParts(rawAddr);
  if (parts.length <= 1) return rawAddr.trim();
  const skipSet = new Set(
    [wardName, districtName, provinceName, 'viet nam', 'vietnam', 'vnm']
      .map((s) => normalizeVn(s))
      .filter(Boolean)
  );
  const kept = parts.filter((p) => {
    if (/^\d{5,6}$/.test(p)) return false; // bỏ mã bưu chính 5-6 số của ArcGIS
    const n = normalizeVn(p);
    if (!n || skipSet.has(n)) return false;
    return true;
  });
  return (kept.length > 0 ? kept.slice(0, 2).join(', ') : parts[0]).trim();
}

async function loadProvincesList() {
  if (cachedProvinces) return cachedProvinces;
  try {
    const res = await fetch('https://provinces.open-api.vn/api/?depth=1');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        cachedProvinces = data;
        return cachedProvinces;
      }
    }
  } catch {
    // fallback below
  }
  cachedProvinces = FALLBACK_PROVINCES;
  return cachedProvinces;
}

async function loadProvinceTree(provinceCode) {
  if (!provinceCode) return [];
  if (provinceTreeCache.has(provinceCode)) return provinceTreeCache.get(provinceCode);
  try {
    const res = await fetch(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=3`);
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data?.districts) ? data.districts : [];
      provinceTreeCache.set(provinceCode, list);
      return list;
    }
  } catch {
    // ignore
  }
  return [];
}

/**
 * Khớp chính xác Tỉnh/Thành phố (63 tỉnh) từ trường Region của ArcGIS.
 * Chỉ khớp tuyệt đối theo tên chuẩn không dấu — tránh hoàn toàn lỗi "Hà Nội" nhảy sang "Hà Tĩnh"!
 */
function matchProvinceStrict(provinces, rawCandidates = []) {
  if (!Array.isArray(provinces) || provinces.length === 0) return null;
  const cleaned = [];
  for (const raw of rawCandidates) {
    for (const part of extractAddressParts(raw)) {
      let n = normalizeVn(part);
      if (n === 'hcm' || n === 'tphcm' || n === 'ho chi minh city' || n === 'sai gon') n = 'ho chi minh';
      if (n === 'hanoi' || n === 'hn') n = 'ha noi';
      if (n === 'danang') n = 'da nang';
      if (n === 'haiphong') n = 'hai phong';
      if (n === 'cantho') n = 'can tho';
      if (n === 'thua thien hue' || n === 'hue') n = 'thua thien hue';
      if (n === 'ba ria vung tau' || n === 'vung tau') n = 'ba ria vung tau';
      if (n) cleaned.push(n);
    }
  }
  for (const cand of cleaned) {
    const exact = provinces.find((p) => normalizeVn(p.name) === cand);
    if (exact) return exact;
  }
  // Fallback chỉ khi chuỗi dài >= 5 ký tự và bao chứa nhau trọn vẹn theo ranh giới từ
  for (const cand of cleaned) {
    if (cand.length < 5) continue;
    const match = provinces.find((p) => {
      const np = normalizeVn(p.name);
      return np === cand || (np.length >= 5 && (cand === np || cand.endsWith(` ${np}`) || cand.startsWith(`${np} `)));
    });
    if (match) return match;
  }
  return null;
}

/**
 * Khớp Quận/Huyện & Phường/Xã bên trong đúng Tỉnh/Thành vừa xác định (District + Ward-First Matching).
 * Xử lý triệt để các tên cũ từ bản đồ quốc tế (VD: "Từ Liêm" + "Phú Đô" -> Quận Nam Từ Liêm / Phường Phú Đô;
 * "Thạnh Mỹ Tây" + "Phường 22" -> Quận Bình Thạnh / Phường 22).
 */
function resolveDistrictAndWard(districts, rawTexts = [], provinceName = '') {
  if (!Array.isArray(districts) || districts.length === 0) {
    return { districtName: '', wardName: '' };
  }
  const normProv = normalizeVn(provinceName);
  const normalizedCandidates = [];
  const seen = new Set();

  for (const item of rawTexts) {
    for (const part of extractAddressParts(item)) {
      const n = normalizeVn(part);
      if (n && n !== normProv && n !== 'viet nam' && n !== 'vietnam' && !seen.has(n)) {
        seen.add(n);
        normalizedCandidates.push(n);
      }
    }
  }

  // Bước 1: Tìm Quận/Huyện khớp chính xác trước
  let exactDistrict = null;
  for (const cand of normalizedCandidates) {
    const d = districts.find((item) => normalizeVn(item.name) === cand);
    if (d) {
      exactDistrict = d;
      break;
    }
  }

  // Bước 2: Nếu đã có Quận/Huyện chính xác -> khớp Phường/Xã bên trong Quận đó
  if (exactDistrict) {
    const wards = exactDistrict.wards || [];
    for (const cand of normalizedCandidates) {
      const exactW = wards.find((w) => normalizeVn(w.name) === cand);
      if (exactW) return { districtName: exactDistrict.name, wardName: exactW.name };
    }
    for (const cand of normalizedCandidates) {
      const partialW = wards.find((w) => {
        const nw = normalizeVn(w.name);
        return nw.length >= 3 && (cand.includes(nw) || nw.includes(cand));
      });
      if (partialW) return { districtName: exactDistrict.name, wardName: partialW.name };
    }
    return { districtName: exactDistrict.name, wardName: '' };
  }

  // Bước 3 (Ward-First): Khớp Phường/Xã trên toàn bộ các Quận/Huyện của Tỉnh đó
  const exactWardMatches = [];
  for (const cand of normalizedCandidates) {
    for (const d of districts) {
      for (const w of d.wards || []) {
        if (normalizeVn(w.name) === cand) {
          exactWardMatches.push({ district: d, ward: w });
        }
      }
    }
  }

  if (exactWardMatches.length === 1) {
    return {
      districtName: exactWardMatches[0].district.name,
      wardName: exactWardMatches[0].ward.name,
    };
  }

  if (exactWardMatches.length > 1) {
    const hinted = exactWardMatches.find((m) => {
      const nd = normalizeVn(m.district.name);
      return normalizedCandidates.some((c) => c.length >= 3 && (nd.includes(c) || c.includes(nd)));
    });
    const best = hinted || exactWardMatches[0];
    return { districtName: best.district.name, wardName: best.ward.name };
  }

  // Bước 4: Khớp Phường/Xã nằm trong chuỗi số nhà/ngõ (VD: "ngõ 101 phú đô" -> chứa "phu do")
  for (const cand of normalizedCandidates) {
    let bestMatch = null;
    for (const d of districts) {
      for (const w of d.wards || []) {
        const nw = normalizeVn(w.name);
        if (nw.length >= 4 && cand.includes(nw)) {
          if (!bestMatch || nw.length > bestMatch.len) {
            bestMatch = { district: d, ward: w, len: nw.length };
          }
        }
      }
    }
    if (bestMatch) {
      return { districtName: bestMatch.district.name, wardName: bestMatch.ward.name };
    }
  }

  // Bước 5: Khớp Quận/Huyện chứa trong candidate (chỉ khi chuỗi dài >= 4 ký tự)
  for (const cand of normalizedCandidates) {
    if (cand.length < 4) continue;
    const partialD = districts.find((d) => {
      const nd = normalizeVn(d.name);
      return nd.length >= 4 && (cand.includes(nd) || nd.includes(cand));
    });
    if (partialD) {
      return { districtName: partialD.name, wardName: '' };
    }
  }

  return { districtName: '', wardName: '' };
}

/**
 * Bộ chọn địa chỉ & Bản đồ toàn quốc Việt Nam (63 Tỉnh/Thành -> Quận/Huyện -> Phường/Xã).
 * Sử dụng ArcGIS World GeocodeServer (chuẩn số nhà/ngõ toàn Việt Nam) + Google Maps VN tiles.
 */
export default function VietnamAddressPicker({
  value = {},
  onChange,
  compact = false,
}) {
  const { message } = App.useApp();
  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markerRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const searchDebounceRef = useRef(null);

  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [mapStyle, setMapStyle] = useState('road');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [locating, setLocating] = useState(false);

  const latestValueRef = useRef(value);
  const latestOnChangeRef = useRef(onChange);
  const latestProvincesRef = useRef(provinces);
  latestValueRef.current = value;
  latestOnChangeRef.current = onChange;
  latestProvincesRef.current = provinces;

  const tinhThanh = value?.tinhThanh || '';
  const quanHuyen = value?.quanHuyen || '';
  const xaPhuong = value?.xaPhuong || '';
  const duongSoNha = value?.duongSoNha || '';

  const emit = (patch) => {
    const cur = latestValueRef.current || {};
    latestOnChangeRef.current?.({
      tinhThanh: cur.tinhThanh || '',
      quanHuyen: cur.quanHuyen || '',
      xaPhuong: cur.xaPhuong || '',
      duongSoNha: cur.duongSoNha || '',
      ...patch,
    });
  };

  // 1. Tải danh sách 63 Tỉnh/Thành Việt Nam
  useEffect(() => {
    let active = true;
    setLoadingAdmin(true);
    loadProvincesList()
      .then((list) => {
        if (active) setProvinces(list);
      })
      .finally(() => {
        if (active) setLoadingAdmin(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. Khi chọn Tỉnh/Thành -> tải trọn bộ cây Quận/Huyện + Phường/Xã của tỉnh đó (1 request, có cache)
  useEffect(() => {
    if (!tinhThanh || provinces.length === 0) {
      setDistricts([]);
      return;
    }
    const matched = matchProvinceStrict(provinces, [tinhThanh]);
    if (!matched) {
      setDistricts([]);
      return;
    }
    let active = true;
    loadProvinceTree(matched.code).then((list) => {
      if (active) setDistricts(list);
    });
    return () => {
      active = false;
    };
  }, [tinhThanh, provinces]);

  const matchedProvinceObj = useMemo(() => {
    if (!tinhThanh || provinces.length === 0) return null;
    return matchProvinceStrict(provinces, [tinhThanh]);
  }, [tinhThanh, provinces]);

  const matchedDistrictObj = useMemo(() => {
    if (!quanHuyen || districts.length === 0) return null;
    const normD = normalizeVn(quanHuyen);
    return districts.find((d) => d.name === quanHuyen || normalizeVn(d.name) === normD) || null;
  }, [quanHuyen, districts]);

  const currentWards = useMemo(() => {
    return matchedDistrictObj?.wards || [];
  }, [matchedDistrictObj]);

  const matchedWardObj = useMemo(() => {
    if (!xaPhuong || currentWards.length === 0) return null;
    const normW = normalizeVn(xaPhuong);
    return currentWards.find((w) => w.name === xaPhuong || normalizeVn(w.name) === normW) || null;
  }, [xaPhuong, currentWards]);

  const moveMapTo = (lat, lng, zoom = 16) => {
    if (!isInVietnam(lat, lng)) return;
    setCoords([lat, lng]);
    mapRef.current?.flyTo([lat, lng], zoom, { duration: 0.55 });
    markerRef.current?.setLatLng([lat, lng]);
  };

  // Forward geocode bằng ArcGIS toàn Việt Nam khi user chọn dropdown Tỉnh / Quận / Phường
  const flyToVietnamPlace = async (queryText, zoom = 14) => {
    if (!queryText || !mapRef.current) return;
    try {
      const url =
        `${ARCGIS_BASE}/findAddressCandidates?f=json&countryCode=VNM&langCode=vi&maxLocations=1` +
        `&searchExtent=${encodeURIComponent(ARCGIS_VN_EXTENT)}` +
        `&SingleLine=${encodeURIComponent(`${queryText}, Việt Nam`)}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const cand = data?.candidates?.[0];
      if (cand?.location && isInVietnam(cand.location.y, cand.location.x)) {
        moveMapTo(cand.location.y, cand.location.x, zoom);
      }
    } catch {
      // ignore
    }
  };

  // Ánh xạ dữ liệu trả về từ ArcGIS sang đúng 3 cấp hành chính Việt Nam (Tỉnh -> Quận -> Phường)
  const applyArcGisAddress = async ({ regionCands = [], detailTexts = [], rawStreet = '' }) => {
    const provList =
      latestProvincesRef.current.length > 0 ? latestProvincesRef.current : await loadProvincesList();
    const matchedProv = matchProvinceStrict(provList, [...regionCands, ...detailTexts]);

    let finalTinh = matchedProv ? matchedProv.name : latestValueRef.current?.tinhThanh || '';
    let finalQuan = '';
    let finalXa = '';

    if (matchedProv) {
      const distList = await loadProvinceTree(matchedProv.code);
      setDistricts(distList);
      const resolved = resolveDistrictAndWard(distList, detailTexts, matchedProv.name);
      finalQuan = resolved.districtName;
      finalXa = resolved.wardName;
    }

    const cleanStreet = stripStreetOnly(rawStreet, finalXa, finalQuan, finalTinh);
    emit({
      tinhThanh: finalTinh,
      quanHuyen: finalQuan || (finalTinh === latestValueRef.current?.tinhThanh ? latestValueRef.current?.quanHuyen || '' : ''),
      xaPhuong: finalXa || '',
      duongSoNha: cleanStreet || latestValueRef.current?.duongSoNha || '',
    });
  };

  // Reverse geocode chuẩn toàn quốc bằng ArcGIS World GeocodeServer
  const reverseGeocodeVietnam = async (lat, lng) => {
    if (!isInVietnam(lat, lng)) {
      message.warning('Vui lòng chọn vị trí giao hàng trong lãnh thổ Việt Nam');
      return;
    }
    setResolvingPin(true);
    try {
      const url = `${ARCGIS_BASE}/reverseGeocode?f=json&langCode=vi&location=${lng},${lat}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('arcgis reverse failed');
      const data = await res.json();
      const a = data?.address || {};

      await applyArcGisAddress({
        regionCands: [a.Region, a.Subregion].filter(Boolean),
        detailTexts: [a.Address, a.Neighborhood, a.District, a.City, a.Subregion, a.LongLabel].filter(Boolean),
        rawStreet: a.Address || a.PlaceName || a.ShortLabel || '',
      });
    } catch {
      // Fallback sang Nominatim nếu ArcGIS tạm nghẽn mạng
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=vi`
        );
        if (res.ok) {
          const data = await res.json();
          const a = data?.address || {};
          await applyArcGisAddress({
            regionCands: [a.city, a.state, a.province].filter(Boolean),
            detailTexts: [
              a.quarter,
              a.suburb,
              a.neighbourhood,
              a.village,
              a.city_district,
              a.district,
              a.county,
              data?.display_name,
            ].filter(Boolean),
            rawStreet: [a.house_number, a.road].filter(Boolean).join(' ') || data?.name || '',
          });
        }
      } catch {
        // ignore gracefully
      }
    } finally {
      setResolvingPin(false);
    }
  };

  // 3. Khởi tạo bản đồ Google Maps khóa trong lãnh thổ Việt Nam
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: DEFAULT_CENTER,
      zoom: 14,
      minZoom: 5,
      maxZoom: 19,
      maxBounds: VN_BOUNDS,
      maxBoundsViscosity: 1.0,
      scrollWheelZoom: true,
    });

    const layer = L.tileLayer(GOOGLE_ROAD_URL, {
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
      attribution: '&copy; Google Maps · ArcGIS Việt Nam',
    }).addTo(map);

    const marker = L.marker(DEFAULT_CENTER, {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      if (!isInVietnam(pos.lat, pos.lng)) {
        marker.setLatLng(DEFAULT_CENTER);
        message.warning('Chỉ hỗ trợ giao hàng trong lãnh thổ Việt Nam');
        return;
      }
      setCoords([pos.lat, pos.lng]);
      reverseGeocodeVietnam(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (!isInVietnam(lat, lng)) {
        message.warning('Chỉ hỗ trợ giao hàng trong lãnh thổ Việt Nam');
        return;
      }
      marker.setLatLng([lat, lng]);
      setCoords([lat, lng]);
      reverseGeocodeVietnam(lat, lng);
    });

    mapRef.current = map;
    tileLayerRef.current = layer;
    markerRef.current = marker;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 240);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(mapStyle === 'satellite' ? GOOGLE_HYBRID_URL : GOOGLE_ROAD_URL);
  }, [mapStyle]);

  // Tìm kiếm địa chỉ toàn quốc Việt Nam qua ArcGIS World GeocodeServer
  const executeVietnamSearch = async (rawInput, showEmptyMsg = false) => {
    const q = normalizeQueryForArcGis(rawInput);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const fullQuery = /việt\s*nam|viet\s*nam/i.test(q) ? q : `${q}, Việt Nam`;
      const url =
        `${ARCGIS_BASE}/findAddressCandidates?f=json&countryCode=VNM&langCode=vi&maxLocations=6` +
        `&outFields=Match_addr,Place_addr,StAddr,Nbrhd,District,City,Subregion,Region` +
        `&searchExtent=${encodeURIComponent(ARCGIS_VN_EXTENT)}` +
        `&SingleLine=${encodeURIComponent(fullQuery)}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('arcgis search failed');
      const data = await res.json();

      const seen = new Set();
      const list = [];
      for (const c of data?.candidates || []) {
        const lat = c.location?.y;
        const lng = c.location?.x;
        if (!isInVietnam(lat, lng)) continue;
        const key = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const attr = c.attributes || {};
        const label = attr.Match_addr || c.address || attr.Place_addr || '';
        if (!label) continue;

        list.push({
          id: `arc_${key}`,
          lat,
          lng,
          label,
          region: attr.Region || '',
          regionCands: [attr.Region, attr.Subregion].filter(Boolean),
          detailTexts: [
            q,
            attr.StAddr,
            attr.Nbrhd,
            attr.District,
            attr.City,
            attr.Subregion,
            label,
          ].filter(Boolean),
          rawStreet: attr.StAddr || label,
        });
      }

      setSearchResults(list);
      if (showEmptyMsg && list.length === 0) {
        message.info('Không tìm thấy địa chỉ này tại Việt Nam — hãy nhập thêm tên Quận/Tỉnh (VD: Ngõ 101 Phú Đô, Nam Từ Liêm, Hà Nội)');
      }
    } catch {
      if (showEmptyMsg) message.error('Không kết nối được dịch vụ tìm kiếm bản đồ');
    } finally {
      setSearching(false);
    }
  };

  const handleSearchInputChange = (val) => {
    setSearchQuery(val);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (!val.trim() || val.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    searchDebounceRef.current = setTimeout(() => {
      executeVietnamSearch(val, false);
    }, 420);
  };

  const handleSelectSuggestion = async (item) => {
    moveMapTo(item.lat, item.lng, 17);
    setSearchResults([]);
    setSearchQuery(item.label);
    setResolvingPin(true);
    try {
      await applyArcGisAddress(item);
    } finally {
      setResolvingPin(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      message.warning('Trình duyệt không hỗ trợ định vị GPS');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (!isInVietnam(latitude, longitude)) {
          setLocating(false);
          message.warning('Vị trí GPS hiện tại nằm ngoài lãnh thổ Việt Nam');
          return;
        }
        moveMapTo(latitude, longitude, 17);
        if (accuracyCircleRef.current && mapRef.current) {
          mapRef.current.removeLayer(accuracyCircleRef.current);
        }
        if (mapRef.current && accuracy && accuracy < 1500) {
          accuracyCircleRef.current = L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#ee4d2d',
            fillColor: '#ee4d2d',
            fillOpacity: 0.12,
            weight: 1,
          }).addTo(mapRef.current);
        }
        reverseGeocodeVietnam(latitude, longitude);
        setLocating(false);
        message.success('Đã ghim chính xác vị trí hiện tại của bạn tại Việt Nam!');
      },
      () => {
        setLocating(false);
        message.warning('Không lấy được GPS — hãy cấp quyền vị trí hoặc tìm địa chỉ trên bản đồ');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-3">
      {/* 3 cấp hành chính chuẩn 63 Tỉnh/Thành Việt Nam */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Tỉnh / Thành phố <span className="text-shp">*</span>
          </label>
          <Select
            showSearch
            allowClear
            loading={loadingAdmin}
            placeholder="Chọn Tỉnh / Thành phố"
            className="w-full"
            value={matchedProvinceObj?.name || tinhThanh || undefined}
            filterOption={(input, option) => vnIncludes(option?.label, input)}
            options={provinces.map((p) => ({ value: p.name, label: p.name }))}
            onChange={(val) => {
              emit({ tinhThanh: val || '', quanHuyen: '', xaPhuong: '' });
              if (val) flyToVietnamPlace(val, 11);
            }}
          />
        </div>

        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Quận / Huyện / Thị xã <span className="text-shp">*</span>
          </label>
          <Select
            showSearch
            allowClear
            disabled={!tinhThanh}
            placeholder={tinhThanh ? 'Chọn Quận / Huyện' : 'Chọn Tỉnh/Thành trước'}
            className="w-full"
            value={matchedDistrictObj?.name || quanHuyen || undefined}
            filterOption={(input, option) => vnIncludes(option?.label, input)}
            options={districts.map((d) => ({ value: d.name, label: d.name }))}
            onChange={(val) => {
              emit({ quanHuyen: val || '', xaPhuong: '' });
              if (val) flyToVietnamPlace(`${val}, ${tinhThanh}`, 13);
            }}
          />
        </div>

        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Phường / Xã / Thị trấn <span className="text-shp">*</span>
          </label>
          <Select
            showSearch
            allowClear
            disabled={!quanHuyen}
            placeholder={quanHuyen ? 'Chọn Phường / Xã' : 'Chọn Quận/Huyện trước'}
            className="w-full"
            value={matchedWardObj?.name || xaPhuong || undefined}
            filterOption={(input, option) => vnIncludes(option?.label, input)}
            options={currentWards.map((w) => ({ value: w.name, label: w.name }))}
            onChange={(val) => {
              emit({ xaPhuong: val || '' });
              if (val) flyToVietnamPlace(`${val}, ${quanHuyen}, ${tinhThanh}`, 15);
            }}
          />
        </div>
      </div>

      {/* Số nhà, ngõ, tên đường cụ thể */}
      <div>
        <label className="block text-xs text-shp-muted mb-1">
          Địa chỉ cụ thể (Số nhà, ngõ, tên đường, tòa nhà...) <span className="text-shp">*</span>
        </label>
        <Input
          placeholder="VD: Ngõ 101 Phú Đô / Số 3 Phố Cầu Giấy / 208 Nguyễn Hữu Cảnh"
          value={duongSoNha}
          onChange={(e) => emit({ duongSoNha: e.target.value })}
        />
      </div>

      {/* Khối Bản đồ toàn quốc Việt Nam (ArcGIS World GeocodeServer + Google Maps VN) */}
      <div className="border border-shp-border rounded-[2px] overflow-hidden bg-white">
        <div className="bg-[#fafafa] px-3 py-2 border-b border-shp-border flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] flex items-center gap-1.5">
            <Input
              size="small"
              prefix={<SearchOutlined className="text-black/35" />}
              placeholder="Tìm ngõ, phố, tòa nhà toàn Việt Nam (VD: Ngõ 101 Phú Đô, Hà Nội)..."
              value={searchQuery}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              onPressEnter={() => executeVietnamSearch(searchQuery, true)}
            />
            <Button
              size="small"
              type="primary"
              loading={searching}
              onClick={() => executeVietnamSearch(searchQuery, true)}
            >
              Tìm
            </Button>
          </div>
          <Button
            size="small"
            icon={<GlobalOutlined />}
            onClick={() => setMapStyle((s) => (s === 'road' ? 'satellite' : 'road'))}
          >
            {mapStyle === 'road' ? 'Vệ tinh' : 'Bản đồ'}
          </Button>
          <Button
            size="small"
            icon={<AimOutlined />}
            loading={locating}
            onClick={handleLocateMe}
            className="text-shp! border-shp!"
          >
            Vị trí của tôi
          </Button>
        </div>

        {/* Gợi ý tìm kiếm chuẩn xác tại Việt Nam */}
        {searchResults.length > 0 && (
          <div className="max-h-44 overflow-y-auto divide-y divide-shp-border border-b border-shp-border bg-white">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-shp-light flex items-start gap-2 bg-transparent border-0 cursor-pointer"
              >
                <EnvironmentFilled className="text-shp mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-shp-text font-medium leading-snug">{item.label}</div>
                  {item.region && (
                    <div className="text-[11px] text-emerald-700 mt-0.5">Khu vực: {item.region}, Việt Nam</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="relative">
          <div
            ref={mapDivRef}
            style={{ height: compact ? 225 : 265, width: '100%', zIndex: 1 }}
          />
          {(searching || resolvingPin) && (
            <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
              <Spin size="small" />
            </div>
          )}
        </div>

        <div className="px-3 py-1.5 bg-[#fafafa] border-t border-shp-border flex flex-wrap items-center justify-between gap-2 text-[11px] text-shp-muted">
          <span>Bản đồ giao hàng toàn Việt Nam (ArcGIS + Google Maps) · Click hoặc kéo ghim đỏ để tự điền chuẩn Tỉnh / Quận / Phường</span>
          <span className="font-mono">
            VN: {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
          </span>
        </div>
      </div>
    </div>
  );
}
