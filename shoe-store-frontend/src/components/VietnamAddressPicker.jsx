import React, { useEffect, useRef, useState } from 'react';
import { App, Button, Input, Select, Spin } from 'antd';
import { AimOutlined, EnvironmentFilled, GlobalOutlined, SearchOutlined } from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Dự phòng các tỉnh/thành phố lớn nếu API hành chính tạm nghẽn
const FALLBACK_PROVINCES = [
  { code: 1, name: 'Thành phố Hà Nội' },
  { code: 79, name: 'Thành phố Hồ Chí Minh' },
  { code: 48, name: 'Thành phố Đà Nẵng' },
  { code: 31, name: 'Thành phố Hải Phòng' },
  { code: 92, name: 'Thành phố Cần Thơ' },
  { code: 27, name: 'Tỉnh Bắc Ninh' },
  { code: 74, name: 'Tỉnh Bình Dương' },
  { code: 75, name: 'Tỉnh Đồng Nai' },
  { code: 40, name: 'Tỉnh Nghệ An' },
  { code: 38, name: 'Tỉnh Thanh Hóa' },
];

// Khung tọa độ lãnh thổ Việt Nam (chỉ cho phép thao tác bản đồ trong Việt Nam)
const VN_BOUNDS = L.latLngBounds([8.18, 102.14], [23.4, 109.47]);
const DEFAULT_CENTER = [21.0281, 105.8034]; // Số 3 Cầu Giấy, Đống Đa, Hà Nội (ĐH GTVT)

const GOOGLE_ROAD_URL = 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&gl=VN&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt{s}.google.com/vt/lyrs=y&hl=vi&gl=VN&x={x}&y={y}&z={z}';

const pinIcon = L.divIcon({
  className: 'shp-leaflet-pin',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#ee4d2d;transform:rotate(-45deg);border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.38);display:flex;align-items:center;justify-content:center;">
    <div style="width:10px;height:10px;border-radius:50%;background:#fff;"></div>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Cache danh sách Quận/Huyện & Phường/Xã theo mã để khớp địa giới hành chính siêu nhanh
const districtsCache = new Map();
const wardsCache = new Map();

function normalizeVn(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\b(thanh pho|tp\.?|tinh|quan|q\.?|huyen|h\.?|thi xa|tx\.?|phuong|p\.?|xa|thi tran|tt\.?)\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isInVietnam(lat, lng) {
  return lat >= 8.1 && lat <= 23.5 && lng >= 102.0 && lng <= 110.0;
}

function findBestMatch(list, rawCandidates) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const cleaned = rawCandidates
    .map((c) => normalizeVn(c))
    .filter((c) => c.length > 0);
  if (cleaned.length === 0) return null;

  // Khớp chính xác trước
  for (const cand of cleaned) {
    const exact = list.find((item) => normalizeVn(item.name) === cand);
    if (exact) return exact;
  }
  // Khớp chứa nhau (VD: "Ho Chi Minh" vs "Ho Chi Minh City" / "Ha Noi")
  for (const cand of cleaned) {
    const partial = list.find((item) => {
      const n = normalizeVn(item.name);
      return n.includes(cand) || cand.includes(n);
    });
    if (partial) return partial;
  }
  return null;
}

async function fetchDistrictsForProvince(code) {
  if (districtsCache.has(code)) return districtsCache.get(code);
  try {
    const r = await fetch(`https://provinces.open-api.vn/api/p/${code}?depth=2`);
    if (!r.ok) return [];
    const data = await r.json();
    const list = data.districts || [];
    districtsCache.set(code, list);
    return list;
  } catch {
    return [];
  }
}

async function fetchWardsForDistrict(code) {
  if (wardsCache.has(code)) return wardsCache.get(code);
  try {
    const r = await fetch(`https://provinces.open-api.vn/api/d/${code}?depth=2`);
    if (!r.ok) return [];
    const data = await r.json();
    const list = data.wards || [];
    wardsCache.set(code, list);
    return list;
  } catch {
    return [];
  }
}

/**
 * Bộ chọn địa chỉ Việt Nam chuẩn 3 cấp (63 Tỉnh/Thành -> Quận/Huyện -> Phường/Xã)
 * kết hợp bản đồ Google Maps Việt Nam (chỉ giới hạn lãnh thổ VN) + tìm kiếm & ghim tọa độ chuẩn.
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

  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [mapStyle, setMapStyle] = useState('road'); // 'road' | 'satellite'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [locating, setLocating] = useState(false);

  // Giữ ref mới nhất để event handler của Leaflet không bao giờ bị stale closure!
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
    fetch('https://provinces.open-api.vn/api/?depth=1')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setProvinces(data);
        } else if (active) {
          setProvinces(FALLBACK_PROVINCES);
        }
      })
      .catch(() => {
        if (active) setProvinces(FALLBACK_PROVINCES);
      })
      .finally(() => {
        if (active) setLoadingAdmin(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. Tải Quận/Huyện theo Tỉnh/Thành đang chọn
  useEffect(() => {
    if (!tinhThanh || provinces.length === 0) {
      setDistricts([]);
      return;
    }
    const matched = findBestMatch(provinces, [tinhThanh]);
    if (!matched) {
      setDistricts([]);
      return;
    }
    let active = true;
    fetchDistrictsForProvince(matched.code).then((list) => {
      if (active) setDistricts(list);
    });
    return () => {
      active = false;
    };
  }, [tinhThanh, provinces]);

  // 3. Tải Phường/Xã theo Quận/Huyện đang chọn
  useEffect(() => {
    if (!quanHuyen || districts.length === 0) {
      setWards([]);
      return;
    }
    const matched = findBestMatch(districts, [quanHuyen]);
    if (!matched) {
      setWards([]);
      return;
    }
    let active = true;
    fetchWardsForDistrict(matched.code).then((list) => {
      if (active) setWards(list);
    });
    return () => {
      active = false;
    };
  }, [quanHuyen, districts]);

  // Khớp tự động kết quả geocode vào đúng cây 3 cấp hành chính Việt Nam (Tỉnh -> Quận -> Phường)
  const applyVietnameseAddress = async ({ cityCands = [], districtCands = [], wardCands = [], street = '' }) => {
    const provList = latestProvincesRef.current.length > 0 ? latestProvincesRef.current : FALLBACK_PROVINCES;
    const matchedProv = findBestMatch(provList, cityCands);

    let finalTinh = matchedProv ? matchedProv.name : (cityCands.find(Boolean) || latestValueRef.current?.tinhThanh || '');
    let finalQuan = districtCands.find(Boolean) || '';
    let finalXa = wardCands.find(Boolean) || '';

    if (matchedProv) {
      const distList = await fetchDistrictsForProvince(matchedProv.code);
      setDistricts(distList);
      const matchedDist = findBestMatch(distList, [...districtCands, ...wardCands]);
      if (matchedDist) {
        finalQuan = matchedDist.name;
        const wardList = await fetchWardsForDistrict(matchedDist.code);
        setWards(wardList);
        const matchedWard = findBestMatch(wardList, [...wardCands, ...districtCands]);
        if (matchedWard) {
          finalXa = matchedWard.name;
        }
      }
    }

    emit({
      tinhThanh: finalTinh,
      quanHuyen: finalQuan || latestValueRef.current?.quanHuyen || '',
      xaPhuong: finalXa || latestValueRef.current?.xaPhuong || '',
      duongSoNha: street || latestValueRef.current?.duongSoNha || '',
    });
  };

  // Reverse geocode chuẩn trong lãnh thổ Việt Nam (Nominatim zoom=18)
  const reverseGeocode = async (lat, lng) => {
    if (!isInVietnam(lat, lng)) {
      message.warning('Vui lòng chọn vị trí giao hàng trong lãnh thổ Việt Nam');
      return;
    }
    setResolvingPin(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=vi`
      );
      if (!res.ok) return;
      const data = await res.json();
      const addr = data?.address || {};

      const cityCands = [addr.city, addr.state, addr.province, addr.region].filter(Boolean);
      const districtCands = [addr.city_district, addr.district, addr.county, addr.town, addr.suburb].filter(Boolean);
      const wardCands = [addr.quarter, addr.suburb, addr.neighbourhood, addr.village, addr.hamlet, addr.residential].filter(Boolean);
      const rawStreet =
        [addr.house_number, addr.road].filter(Boolean).join(' ') ||
        addr.amenity ||
        addr.building ||
        data?.name ||
        '';

      await applyVietnameseAddress({ cityCands, districtCands, wardCands, street: rawStreet });
    } catch {
      // ignore gracefully
    } finally {
      setResolvingPin(false);
    }
  };

  const moveMapTo = (lat, lng, zoom = 16) => {
    if (!isInVietnam(lat, lng)) return;
    setCoords([lat, lng]);
    mapRef.current?.flyTo([lat, lng], zoom, { duration: 0.65 });
    markerRef.current?.setLatLng([lat, lng]);
  };

  // Forward geocode khi chọn dropdown Tỉnh / Quận / Phường -> bay bản đồ tới đúng địa phương ở VN
  const flyToVietnamPlace = async (queryText, zoom = 14) => {
    if (!queryText || !mapRef.current) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=vn&viewbox=102.14,23.40,109.47,8.18&bounded=1&limit=1&accept-language=vi&q=${encodeURIComponent(
          queryText
        )}`
      );
      if (!res.ok) return;
      const list = await res.json();
      if (list?.[0]) {
        moveMapTo(parseFloat(list[0].lat), parseFloat(list[0].lon), zoom);
      }
    } catch {
      // ignore
    }
  };

  // 4. Khởi tạo bản đồ Google Maps Việt Nam (giới hạn chặt trong lãnh thổ Việt Nam)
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
      attribution: '&copy; Google Maps (VN)',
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
      reverseGeocode(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (!isInVietnam(lat, lng)) {
        message.warning('Chỉ hỗ trợ giao hàng trong lãnh thổ Việt Nam');
        return;
      }
      marker.setLatLng([lat, lng]);
      setCoords([lat, lng]);
      reverseGeocode(lat, lng);
    });

    mapRef.current = map;
    tileLayerRef.current = layer;
    markerRef.current = marker;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 260);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, []);

  // Đổi kiểu bản đồ Đường phố <-> Vệ tinh Google Maps
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(mapStyle === 'satellite' ? GOOGLE_HYBRID_URL : GOOGLE_ROAD_URL);
  }, [mapStyle]);

  // Tìm kiếm địa chỉ thông minh CHỈ TRONG VIỆT NAM (kết hợp Photon + Nominatim)
  const handleMapSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const fullQuery = /viet\s*nam|việt\s*nam/i.test(q) ? q : `${q}, Việt Nam`;
      const [nomRes, photonRes] = await Promise.all([
        fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=vn&viewbox=102.14,23.40,109.47,8.18&bounded=1&addressdetails=1&limit=5&accept-language=vi&q=${encodeURIComponent(
            fullQuery
          )}`
        )
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => []),
        fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=102.14,8.18,109.47,23.40&limit=5`
        )
          .then((r) => (r.ok ? r.json() : { features: [] }))
          .catch(() => ({ features: [] })),
      ]);

      const normalized = [];
      const seen = new Set();

      // Ưu tiên kết quả Photon (rất nhạy với tên trường ĐH, chung cư, tên phố VN)
      for (const f of photonRes?.features || []) {
        const [lng, lat] = f.geometry?.coordinates || [];
        if (!isInVietnam(lat, lng)) continue;
        const p = f.properties || {};
        if (p.countrycode && p.countrycode.toUpperCase() !== 'VN') continue;
        const label = [p.name, p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street, p.district, p.city, p.state]
          .filter(Boolean)
          .join(', ');
        const key = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
        if (!label || seen.has(key)) continue;
        seen.add(key);
        normalized.push({
          id: `ph_${key}`,
          lat,
          lng,
          label,
          cityCands: [p.state, p.city].filter(Boolean),
          districtCands: [p.county, p.district, p.city].filter(Boolean),
          wardCands: [p.locality, p.district].filter(Boolean),
          street: [p.housenumber, p.street].filter(Boolean).join(' ') || p.name || '',
        });
      }

      // Bổ sung kết quả Nominatim (có cấu trúc địa giới chi tiết)
      for (const item of Array.isArray(nomRes) ? nomRes : []) {
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);
        if (!isInVietnam(lat, lng)) continue;
        const key = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const a = item.address || {};
        normalized.push({
          id: `nom_${item.place_id}`,
          lat,
          lng,
          label: item.display_name,
          cityCands: [a.city, a.state, a.province].filter(Boolean),
          districtCands: [a.city_district, a.district, a.county, a.town, a.suburb].filter(Boolean),
          wardCands: [a.quarter, a.suburb, a.neighbourhood, a.village, a.hamlet].filter(Boolean),
          street: [a.house_number, a.road].filter(Boolean).join(' ') || item.name || '',
        });
      }

      setSearchResults(normalized.slice(0, 6));
      if (normalized.length === 0) {
        message.info('Không tìm thấy địa chỉ này tại Việt Nam — hãy nhập thêm tên Quận/Tỉnh (VD: Cầu Giấy, Hà Nội)');
      }
    } catch {
      message.error('Không kết nối được dịch vụ tìm kiếm bản đồ');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = async (item) => {
    moveMapTo(item.lat, item.lng, 17);
    setSearchResults([]);
    setSearchQuery(item.label);
    await applyVietnameseAddress(item);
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
          message.warning('Vị trí GPS hiện tại nằm ngoài phạm vi giao hàng tại Việt Nam');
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
        reverseGeocode(latitude, longitude);
        setLocating(false);
        message.success('Đã ghim đúng vị trí hiện tại của bạn tại Việt Nam!');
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
            placeholder="Chọn Tỉnh / Thành"
            className="w-full"
            value={tinhThanh || undefined}
            optionFilterProp="label"
            options={provinces.map((p) => ({ value: p.name, label: p.name }))}
            onChange={(val) => {
              emit({ tinhThanh: val || '', quanHuyen: '', xaPhuong: '' });
              if (val) flyToVietnamPlace(`${val}, Việt Nam`, 11);
            }}
          />
        </div>

        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Quận / Huyện <span className="text-shp">*</span>
          </label>
          {districts.length > 0 ? (
            <Select
              showSearch
              allowClear
              placeholder="Chọn Quận / Huyện"
              className="w-full"
              value={quanHuyen || undefined}
              optionFilterProp="label"
              options={districts.map((d) => ({ value: d.name, label: d.name }))}
              onChange={(val) => {
                emit({ quanHuyen: val || '', xaPhuong: '' });
                if (val) flyToVietnamPlace(`${val}, ${tinhThanh}, Việt Nam`, 13);
              }}
            />
          ) : (
            <Input
              placeholder="Nhập Quận / Huyện"
              value={quanHuyen}
              onChange={(e) => emit({ quanHuyen: e.target.value })}
            />
          )}
        </div>

        <div>
          <label className="block text-xs text-shp-muted mb-1">
            Phường / Xã <span className="text-shp">*</span>
          </label>
          {wards.length > 0 ? (
            <Select
              showSearch
              allowClear
              placeholder="Chọn Phường / Xã"
              className="w-full"
              value={xaPhuong || undefined}
              optionFilterProp="label"
              options={wards.map((w) => ({ value: w.name, label: w.name }))}
              onChange={(val) => {
                emit({ xaPhuong: val || '' });
                if (val) flyToVietnamPlace(`${val}, ${quanHuyen}, ${tinhThanh}, Việt Nam`, 15);
              }}
            />
          ) : (
            <Input
              placeholder="Nhập Phường / Xã"
              value={xaPhuong}
              onChange={(e) => emit({ xaPhuong: e.target.value })}
            />
          )}
        </div>
      </div>

      {/* Số nhà, tên đường cụ thể */}
      <div>
        <label className="block text-xs text-shp-muted mb-1">
          Địa chỉ cụ thể (Số nhà, ngõ, tên đường, tòa nhà...) <span className="text-shp">*</span>
        </label>
        <Input
          placeholder="VD: Số 3 Phố Cầu Giấy, Tòa A1"
          value={duongSoNha}
          onChange={(e) => emit({ duongSoNha: e.target.value })}
        />
      </div>

      {/* Khối Google Maps Việt Nam thật */}
      <div className="border border-shp-border rounded-[2px] overflow-hidden bg-white">
        <div className="bg-[#fafafa] px-3 py-2 border-b border-shp-border flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] flex items-center gap-1.5">
            <Input
              size="small"
              prefix={<SearchOutlined className="text-black/35" />}
              placeholder="Tìm địa chỉ tại Việt Nam (VD: ĐH Giao thông Vận tải, Cầu Giấy)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onPressEnter={handleMapSearch}
            />
            <Button size="small" type="primary" loading={searching} onClick={handleMapSearch}>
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

        {/* Gợi ý tìm kiếm tại Việt Nam */}
        {searchResults.length > 0 && (
          <div className="max-h-40 overflow-y-auto divide-y divide-shp-border border-b border-shp-border bg-white">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-shp-light flex items-start gap-2 bg-transparent border-0 cursor-pointer"
              >
                <EnvironmentFilled className="text-shp mt-0.5 shrink-0" />
                <span className="text-shp-text leading-snug">{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="relative">
          <div
            ref={mapDivRef}
            style={{ height: compact ? 220 : 260, width: '100%', zIndex: 1 }}
          />
          {(searching || resolvingPin) && (
            <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
              <Spin size="small" />
            </div>
          )}
        </div>

        <div className="px-3 py-1.5 bg-[#fafafa] border-t border-shp-border flex flex-wrap items-center justify-between gap-2 text-[11px] text-shp-muted">
          <span>Google Maps Việt Nam · Click bản đồ hoặc kéo ghim đỏ để tự động điền đúng Tỉnh / Quận / Phường</span>
          <span className="font-mono">
            VN: {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
          </span>
        </div>
      </div>
    </div>
  );
}
