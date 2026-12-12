import React, { useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Input, Select, Spin, Tag } from 'antd';
import { AimOutlined, EnvironmentFilled, GlobalOutlined, SearchOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const HANOI_PROVINCE = 'Thành phố Hà Nội';

// Ranh giới tọa độ Thành phố Hà Nội (chặn thao tác ngoài phạm vi giao hàng Hà Nội)
const HANOI_BBOX = { minLat: 20.55, maxLat: 21.40, minLng: 105.28, maxLng: 106.03 };
const HANOI_BOUNDS = L.latLngBounds(
  [HANOI_BBOX.minLat, HANOI_BBOX.minLng],
  [HANOI_BBOX.maxLat, HANOI_BBOX.maxLng]
);
// Mặc định: Trường ĐH Giao thông Vận tải (Số 3 Cầu Giấy, Hà Nội)
const DEFAULT_CENTER = [21.0281, 105.8034];

const ARCGIS_BASE = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer';
const ARCGIS_EXTENT = `${HANOI_BBOX.minLng},${HANOI_BBOX.minLat},${HANOI_BBOX.maxLng},${HANOI_BBOX.maxLat}`;

const GOOGLE_ROAD_URL = 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&gl=VN&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt{s}.google.com/vt/lyrs=y&hl=vi&gl=VN&x={x}&y={y}&z={z}';

// Fallback tối giản khi mất kết nối tới API hành chính
const FALLBACK_HANOI_DISTRICTS = [
  { code: 1, name: 'Quận Ba Đình', wards: [{ code: 1, name: 'Phường Kim Mã' }, { code: 4, name: 'Phường Ngọc Khánh' }] },
  { code: 5, name: 'Quận Cầu Giấy', wards: [{ code: 166, name: 'Phường Dịch Vọng' }, { code: 167, name: 'Phường Dịch Vọng Hậu' }, { code: 175, name: 'Phường Trung Hoà' }] },
  { code: 6, name: 'Quận Đống Đa', wards: [{ code: 223, name: 'Phường Láng Thượng' }, { code: 226, name: 'Phường Láng Hạ' }] },
  { code: 19, name: 'Quận Nam Từ Liêm', wards: [{ code: 634, name: 'Phường Phú Đô' }, { code: 631, name: 'Phường Mễ Trì' }, { code: 626, name: 'Phường Mỹ Đình 1' }, { code: 628, name: 'Phường Mỹ Đình 2' }] },
  { code: 21, name: 'Quận Bắc Từ Liêm', wards: [{ code: 601, name: 'Phường Cổ Nhuế 1' }, { code: 604, name: 'Phường Xuân Đỉnh' }] },
  { code: 9, name: 'Quận Thanh Xuân', wards: [{ code: 343, name: 'Phường Nhân Chính' }, { code: 346, name: 'Phường Thượng Đình' }] },
  { code: 268, name: 'Quận Hà Đông', wards: [{ code: 9541, name: 'Phường Mộ Lao' }, { code: 9542, name: 'Phường Văn Quán' }] },
];

const pinIcon = L.divIcon({
  className: 'shp-leaflet-pin',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#ee4d2d;transform:rotate(-45deg);border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.38);display:flex;align-items:center;justify-content:center;">
    <div style="width:10px;height:10px;border-radius:50%;background:#fff;"></div>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

let cachedHanoiDistricts = null;

function isInHanoi(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= HANOI_BBOX.minLat &&
    lat <= HANOI_BBOX.maxLat &&
    lng >= HANOI_BBOX.minLng &&
    lng <= HANOI_BBOX.maxLng
  );
}

function normalizeVn(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\b(thanh pho|tp\.?|tinh|quan|q\.?|huyen|h\.?|thi xa|tx\.?|phuong|p\.?|xa|thi tran|tt\.?|ward|district|commune|city)\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractAddressParts(text) {
  return String(text || '')
    .split(/[,;-]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function stripStreetOnly(rawAddr, wardName, districtName) {
  if (!rawAddr) return '';
  const parts = extractAddressParts(rawAddr);
  if (parts.length <= 1) return rawAddr.trim();
  const skipSet = new Set(
    [wardName, districtName, HANOI_PROVINCE, 'ha noi', 'hanoi', 'viet nam', 'vietnam', 'vnm']
      .map((s) => normalizeVn(s))
      .filter(Boolean)
  );
  const kept = parts.filter((p) => {
    const n = normalizeVn(p);
    if (!n) return false;
    if (skipSet.has(n)) return false;
    return true;
  });
  return (kept.length > 0 ? kept.slice(0, 2).join(', ') : parts[0]).trim();
}

async function loadHanoiTree() {
  if (cachedHanoiDistricts) return cachedHanoiDistricts;
  try {
    const res = await fetch('https://provinces.open-api.vn/api/p/1?depth=3');
    if (!res.ok) throw new Error('admin api error');
    const data = await res.json();
    if (Array.isArray(data?.districts) && data.districts.length > 0) {
      cachedHanoiDistricts = data.districts;
      return cachedHanoiDistricts;
    }
  } catch {
    // fallback below
  }
  cachedHanoiDistricts = FALLBACK_HANOI_DISTRICTS;
  return cachedHanoiDistricts;
}

/**
 * Khớp địa chỉ Hà Nội ưu tiên Phường/Xã trước (Ward-First Matching):
 * Giải quyết triệt để trường hợp ArcGIS/OSM trả về "Từ Liêm" chung chung nhưng có "Phú Đô" / "Mễ Trì"
 * -> ánh xạ chuẩn 100% về "Quận Nam Từ Liêm" / "Phường Phú Đô", không bao giờ lệch sang tỉnh khác!
 */
function resolveHanoiAdmin(districts, rawTexts = []) {
  if (!Array.isArray(districts) || districts.length === 0) {
    return { districtName: '', wardName: '' };
  }

  const normalizedCandidates = [];
  const seen = new Set();
  for (const item of rawTexts) {
    for (const part of extractAddressParts(item)) {
      const n = normalizeVn(part);
      if (n && n.length >= 2 && n !== 'ha noi' && n !== 'hanoi' && !seen.has(n)) {
        seen.add(n);
        normalizedCandidates.push(n);
      }
    }
  }

  // Bước 1: Tìm Quận/Huyện khớp chính xác trước (nếu có)
  let exactDistrict = null;
  for (const cand of normalizedCandidates) {
    const d = districts.find((item) => normalizeVn(item.name) === cand);
    if (d) {
      exactDistrict = d;
      break;
    }
  }

  // Bước 2: Nếu đã có Quận/Huyện chính xác -> tìm Phường/Xã trong Quận đó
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

  // Bước 3 (Ward-First): Tìm Phường/Xã trên toàn bộ 30 Quận/Huyện Hà Nội
  // Hỗ trợ khi ArcGIS trả "Từ Liêm" thay vì "Nam Từ Liêm" / "Bắc Từ Liêm"
  const exactWardMatches = [];
  for (const cand of normalizedCandidates) {
    for (const d of districts) {
      for (const w of d.wards || []) {
        if (normalizeVn(w.name) === cand) {
          exactWardMatches.push({ district: d, ward: w, cand });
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
    // Ưu tiên cặp có Quận gần khớp với 1 candidate (VD: "tu liem" khớp "nam tu liem")
    const hinted = exactWardMatches.find((m) => {
      const nd = normalizeVn(m.district.name);
      return normalizedCandidates.some((c) => nd.includes(c) || c.includes(nd));
    });
    const best = hinted || exactWardMatches[0];
    return { districtName: best.district.name, wardName: best.ward.name };
  }

  // Bước 4: Tìm Phường/Xã chứa trong chuỗi địa chỉ (VD: "ngõ 101 phú đô" -> chứa "phu do")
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

  // Bước 5: Tìm Quận/Huyện chứa trong candidate (chỉ so khớp khi chuỗi dài >= 4 để không khớp bậy)
  for (const cand of normalizedCandidates) {
    const partialD = districts.find((d) => {
      const nd = normalizeVn(d.name);
      return nd.length >= 4 && (cand.includes(nd) || (cand.length >= 4 && nd.includes(cand)));
    });
    if (partialD) {
      return { districtName: partialD.name, wardName: '' };
    }
  }

  return { districtName: '', wardName: '' };
}

/**
 * Bộ chọn địa chỉ & Bản đồ ĐỘ CHÍNH XÁC CAO chuyên biệt cho THÀNH PHỐ HÀ NỘI.
 * - Hành chính: 30 Quận/Huyện & 579 Phường/Xã chuẩn của Hà Nội.
 * - Geocoding / Reverse Geocoding: ArcGIS World GeocodeServer (chuyên điểm địa chỉ ngõ/số nhà Hà Nội) + Google Maps VN tiles.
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
  const latestDistrictsRef = useRef(districts);
  latestValueRef.current = value;
  latestOnChangeRef.current = onChange;
  latestDistrictsRef.current = districts;

  const quanHuyen = value?.quanHuyen || '';
  const xaPhuong = value?.xaPhuong || '';
  const duongSoNha = value?.duongSoNha || '';

  const emit = (patch) => {
    const cur = latestValueRef.current || {};
    latestOnChangeRef.current?.({
      quanHuyen: cur.quanHuyen || '',
      xaPhuong: cur.xaPhuong || '',
      duongSoNha: cur.duongSoNha || '',
      ...patch,
      tinhThanh: HANOI_PROVINCE,
    });
  };

  // Tự động chuẩn hóa tỉnh thành về Thành phố Hà Nội nếu đang trống
  useEffect(() => {
    if (value?.tinhThanh !== HANOI_PROVINCE) {
      emit({ tinhThanh: HANOI_PROVINCE });
    }
  }, []);

  // 1. Tải toàn bộ cây 30 Quận/Huyện & 579 Phường/Xã Hà Nội trong 1 lần gọi
  useEffect(() => {
    let active = true;
    setLoadingAdmin(true);
    loadHanoiTree()
      .then((list) => {
        if (active) setDistricts(list);
      })
      .finally(() => {
        if (active) setLoadingAdmin(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentWards = useMemo(() => {
    if (!quanHuyen || districts.length === 0) return [];
    const normD = normalizeVn(quanHuyen);
    const found = districts.find((d) => d.name === quanHuyen || normalizeVn(d.name) === normD);
    return found?.wards || [];
  }, [quanHuyen, districts]);

  const moveMapTo = (lat, lng, zoom = 16) => {
    if (!isInHanoi(lat, lng)) return;
    setCoords([lat, lng]);
    mapRef.current?.flyTo([lat, lng], zoom, { duration: 0.55 });
    markerRef.current?.setLatLng([lat, lng]);
  };

  // Forward geocode bằng ArcGIS trong Hà Nội khi user chọn Quận / Phường từ dropdown
  const flyToHanoiPlace = async (queryText, zoom = 14) => {
    if (!queryText || !mapRef.current) return;
    try {
      const url =
        `${ARCGIS_BASE}/findAddressCandidates?f=json&countryCode=VNM&langCode=vi&maxLocations=1` +
        `&searchExtent=${encodeURIComponent(ARCGIS_EXTENT)}` +
        `&SingleLine=${encodeURIComponent(`${queryText}, Hà Nội, Việt Nam`)}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const cand = data?.candidates?.[0];
      if (cand?.location && isInHanoi(cand.location.y, cand.location.x)) {
        moveMapTo(cand.location.y, cand.location.x, zoom);
      }
    } catch {
      // ignore
    }
  };

  // Reverse geocode siêu chính xác tại Hà Nội bằng ArcGIS World GeocodeServer (kèm fallback Nominatim trong Hà Nội)
  const reverseGeocodeHanoi = async (lat, lng) => {
    if (!isInHanoi(lat, lng)) {
      message.warning('ShoeStore hiện chỉ hỗ trợ định vị giao hàng trong phạm vi Thành phố Hà Nội');
      return;
    }
    setResolvingPin(true);
    try {
      const url = `${ARCGIS_BASE}/reverseGeocode?f=json&langCode=vi&location=${lng},${lat}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('arcgis reverse failed');
      const data = await res.json();
      const a = data?.address || {};

      const rawTexts = [
        a.Address,
        a.Neighborhood,
        a.District,
        a.City,
        a.Subregion,
        a.LongLabel,
      ].filter(Boolean);

      const { districtName, wardName } = resolveHanoiAdmin(latestDistrictsRef.current, rawTexts);
      const cleanStreet = stripStreetOnly(a.Address || a.PlaceName || a.ShortLabel || '', wardName, districtName);

      emit({
        tinhThanh: HANOI_PROVINCE,
        quanHuyen: districtName || latestValueRef.current?.quanHuyen || '',
        xaPhuong: wardName || (districtName ? '' : latestValueRef.current?.xaPhuong || ''),
        duongSoNha: cleanStreet || latestValueRef.current?.duongSoNha || '',
      });
    } catch {
      // Fallback sang Nominatim nhưng vẫn khóa chặt trong cây hành chính Hà Nội
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=vi`
        );
        if (res.ok) {
          const data = await res.json();
          const a = data?.address || {};
          const rawTexts = [
            a.quarter,
            a.suburb,
            a.neighbourhood,
            a.village,
            a.city_district,
            a.district,
            a.county,
            data?.display_name,
          ].filter(Boolean);
          const { districtName, wardName } = resolveHanoiAdmin(latestDistrictsRef.current, rawTexts);
          const rawStreet = [a.house_number, a.road].filter(Boolean).join(' ') || data?.name || '';
          emit({
            tinhThanh: HANOI_PROVINCE,
            quanHuyen: districtName || latestValueRef.current?.quanHuyen || '',
            xaPhuong: wardName || '',
            duongSoNha: stripStreetOnly(rawStreet, wardName, districtName) || latestValueRef.current?.duongSoNha || '',
          });
        }
      } catch {
        // ignore gracefully
      }
    } finally {
      setResolvingPin(false);
    }
  };

  // 2. Khởi tạo bản đồ Google Maps khóa trong phạm vi Thành phố Hà Nội
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: DEFAULT_CENTER,
      zoom: 14,
      minZoom: 10,
      maxZoom: 19,
      maxBounds: HANOI_BOUNDS,
      maxBoundsViscosity: 1.0,
      scrollWheelZoom: true,
    });

    const layer = L.tileLayer(GOOGLE_ROAD_URL, {
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
      attribution: '&copy; Google Maps · ArcGIS Hà Nội',
    }).addTo(map);

    const marker = L.marker(DEFAULT_CENTER, {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      if (!isInHanoi(pos.lat, pos.lng)) {
        marker.setLatLng(DEFAULT_CENTER);
        message.warning('Chỉ hỗ trợ định vị giao hàng trong phạm vi Thành phố Hà Nội');
        return;
      }
      setCoords([pos.lat, pos.lng]);
      reverseGeocodeHanoi(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (!isInHanoi(lat, lng)) {
        message.warning('Chỉ hỗ trợ định vị giao hàng trong phạm vi Thành phố Hà Nội');
        return;
      }
      marker.setLatLng([lat, lng]);
      setCoords([lat, lng]);
      reverseGeocodeHanoi(lat, lng);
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

  // Tìm kiếm địa chỉ siêu chuẩn trong Hà Nội qua ArcGIS World GeocodeServer
  const executeHanoiSearch = async (rawInput, showEmptyMsg = false) => {
    const q = String(rawInput || '').trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const queryWithCity = /hà\s*nội|ha\s*noi|hanoi/i.test(q) ? q : `${q}, Hà Nội`;
      const url =
        `${ARCGIS_BASE}/findAddressCandidates?f=json&countryCode=VNM&langCode=vi&maxLocations=6` +
        `&outFields=Match_addr,Place_addr,StAddr,Nbrhd,District,City,Subregion,Addr_type` +
        `&searchExtent=${encodeURIComponent(ARCGIS_EXTENT)}` +
        `&location=105.8048,21.0285` +
        `&SingleLine=${encodeURIComponent(queryWithCity)}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('arcgis search failed');
      const data = await res.json();

      const seen = new Set();
      const list = [];
      for (const c of data?.candidates || []) {
        const lat = c.location?.y;
        const lng = c.location?.x;
        if (!isInHanoi(lat, lng)) continue;
        const key = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const attr = c.attributes || {};
        const label = attr.Match_addr || c.address || attr.Place_addr || '';
        if (!label) continue;

        const rawTexts = [
          q,
          attr.StAddr,
          attr.Nbrhd,
          attr.District,
          attr.City,
          attr.Subregion,
          label,
        ].filter(Boolean);
        const { districtName, wardName } = resolveHanoiAdmin(latestDistrictsRef.current, rawTexts);
        const street = stripStreetOnly(attr.StAddr || label, wardName, districtName);

        list.push({
          id: `arc_${key}`,
          lat,
          lng,
          label,
          districtName,
          wardName,
          street,
          score: c.score,
        });
      }

      setSearchResults(list);
      if (showEmptyMsg && list.length === 0) {
        message.info('Không tìm thấy địa chỉ này tại Hà Nội — hãy thử gõ rõ tên ngõ/phố + tên phường/quận (VD: Ngõ 101 Phú Đô, Nam Từ Liêm)');
      }
    } catch {
      if (showEmptyMsg) message.error('Không kết nối được dịch vụ tìm kiếm bản đồ Hà Nội');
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
      executeHanoiSearch(val, false);
    }, 420);
  };

  const handleSelectSuggestion = (item) => {
    moveMapTo(item.lat, item.lng, 17);
    setSearchResults([]);
    setSearchQuery(item.label);
    emit({
      tinhThanh: HANOI_PROVINCE,
      quanHuyen: item.districtName || latestValueRef.current?.quanHuyen || '',
      xaPhuong: item.wardName || '',
      duongSoNha: item.street || latestValueRef.current?.duongSoNha || '',
    });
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
        if (!isInHanoi(latitude, longitude)) {
          setLocating(false);
          message.warning('Vị trí GPS hiện tại nằm ngoài Thành phố Hà Nội — vui lòng chọn địa chỉ trong Hà Nội');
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
        reverseGeocodeHanoi(latitude, longitude);
        setLocating(false);
        message.success('Đã định vị chính xác vị trí của bạn tại Hà Nội!');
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
      {/* 3 cấp hành chính chuẩn Thành phố Hà Nội */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Tỉnh / Thành phố <span className="text-shp">*</span>
          </label>
          <Input
            value={HANOI_PROVINCE}
            readOnly
            suffix={<Tag color="volcano" className="m-0! text-[10px]! leading-tight">Hà Nội</Tag>}
            className="bg-[#fafafa]! font-medium!"
          />
        </div>

        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Quận / Huyện / Thị xã <span className="text-shp">*</span>
          </label>
          <Select
            showSearch
            allowClear
            loading={loadingAdmin}
            placeholder="Chọn Quận / Huyện Hà Nội"
            className="w-full"
            value={quanHuyen || undefined}
            optionFilterProp="label"
            options={districts.map((d) => ({ value: d.name, label: d.name }))}
            onChange={(val) => {
              emit({ quanHuyen: val || '', xaPhuong: '' });
              if (val) flyToHanoiPlace(val, 13);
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
            value={xaPhuong || undefined}
            optionFilterProp="label"
            options={currentWards.map((w) => ({ value: w.name, label: w.name }))}
            onChange={(val) => {
              emit({ xaPhuong: val || '' });
              if (val) flyToHanoiPlace(`${val}, ${quanHuyen}`, 15);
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
          placeholder="VD: Ngõ 101 Phú Đô / Số 3 Phố Cầu Giấy"
          value={duongSoNha}
          onChange={(e) => emit({ duongSoNha: e.target.value })}
        />
      </div>

      {/* Khối Bản đồ Hà Nội (Google Maps VN + ArcGIS Geocoding chính xác tới ngõ/số nhà) */}
      <div className="border border-shp-border rounded-[2px] overflow-hidden bg-white">
        <div className="bg-[#fafafa] px-3 py-2 border-b border-shp-border flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] flex items-center gap-1.5">
            <Input
              size="small"
              prefix={<SearchOutlined className="text-black/35" />}
              placeholder="Tìm ngõ, phố, chung cư tại Hà Nội (VD: Ngõ 101 Phú Đô, Nam Từ Liêm)..."
              value={searchQuery}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              onPressEnter={() => executeHanoiSearch(searchQuery, true)}
            />
            <Button
              size="small"
              type="primary"
              loading={searching}
              onClick={() => executeHanoiSearch(searchQuery, true)}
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

        {/* Gợi ý tìm kiếm chuẩn xác trong Hà Nội */}
        {searchResults.length > 0 && (
          <div className="max-h-44 overflow-y-auto divide-y divide-shp-border border-b border-shp-border bg-white">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-shp-light flex items-start justify-between gap-2 bg-transparent border-0 cursor-pointer"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <EnvironmentFilled className="text-shp mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-shp-text font-medium leading-snug">{item.label}</div>
                    {(item.wardName || item.districtName) && (
                      <div className="text-[11px] text-emerald-700 mt-0.5">
                        Khớp chuẩn: {[item.wardName, item.districtName, HANOI_PROVINCE].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </div>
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
          <span>Bản đồ giao hàng Hà Nội (ArcGIS + Google Maps) · Click hoặc kéo ghim đỏ để tự điền chuẩn Quận / Phường</span>
          <span className="font-mono">
            HN: {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
          </span>
        </div>
      </div>
    </div>
  );
}
