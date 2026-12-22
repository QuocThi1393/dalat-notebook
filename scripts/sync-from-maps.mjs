import fs from 'node:fs';
import path from 'node:path';

const SOURCE_URL = process.env.MAPS_LIST_URL || 'https://maps.app.goo.gl/pYQRpzhp3ZhPBeAY8';
const DATA_PATH = path.resolve('data/places.json');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
};

function isInDalatBox(lat, lng) {
  return lat >= 11.75 && lat <= 12.18 && lng >= 108.20 && lng <= 108.70;
}

function guessCategory(name) {
  const n = (name || '').toLowerCase();
  if (/homestay|hotel|villa|house|home|resort|cottage|lưu trú|khách sạn/.test(n)) return 'stay';
  if (/cafe|coffee|cà phê|trà|tea/.test(n)) return 'cafe';
  if (/lẩu|nướng|bún|phở|cơm|bánh|quán|bếp|tiệm ăn|nem|chè|súp|cháo|xôi|xắp/.test(n)) return 'food';
  if (/vườn|đồi|thác|suối|hồ|thung lũng|farm|du lịch|cảnh/.test(n)) return 'visit';
  return 'other';
}

function inferArea(lat, lng) {
  if (lat > 12.10 && lng > 108.55) return "QL27C · K'Long K'lanh (Lân cận)";
  if (lat > 12.00 && lng < 108.45) return 'Lạc Dương · Langbiang (Lân cận)';
  if (lat < 11.93 && lng < 108.36) return 'Tà Nung (Lân cận)';
  if (lng > 108.495) return 'Xuân Thọ / Trại Mát (Lân cận)';
  return 'TP. Đà Lạt';
}

async function run() {
  const existing = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const existingByKey = new Map();
  for (const p of existing.places) {
    existingByKey.set(`${p.rawName || p.name}|${p.lat.toFixed(4)}|${p.lng.toFixed(4)}`, p);
    existingByKey.set(p.name.toLowerCase(), p);
    if (p.cid) existingByKey.set(p.cid, p);
  }

  console.log('Resolving shared list:', SOURCE_URL);
  const res = await fetch(SOURCE_URL, { headers: HEADERS, redirect: 'follow' });
  const html = await res.text();

  // Mã danh sách nằm trong địa chỉ sau khi chuyển hướng (…!2s<MÃ>!3e2…)
  const listId = res.url.match(/!2s([A-Za-z0-9_-]{15,})!3e/)?.[1];
  if (!listId) throw new Error(`Không tìm thấy mã danh sách trong ${res.url}`);

  // Địa chỉ không chính thức của Google Maps, có thể đổi bất cứ lúc nào.
  // Nếu lỗi thì dừng hẳn để GitHub Actions báo đỏ, không ghi đè dữ liệu cũ.
  const apiUrl = `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=vi&gl=vn&pb=!1m4!1s${listId}!2e1!3m1!1e1!2e2!3e2!4i500!16b1`;
  const listRes = await fetch(apiUrl, { headers: HEADERS });
  if (!listRes.ok) throw new Error(`Google Maps trả lỗi ${listRes.status} khi đọc danh sách`);
  const parsed = JSON.parse((await listRes.text()).replace(/^\)\]\}'\s*/, ''));
  const items = parsed?.[0]?.[8];
  if (!Array.isArray(items) || !items.length) throw new Error('Google Maps trả về danh sách trống hoặc sai định dạng');
  console.log('Fetched total items from Google Maps:', items.length);

  // it[9] = [giây, nano]: lúc bạn lưu quán vào danh sách
  const savedAt = (it) => (Number.isFinite(it[9]?.[0]) ? new Date(it[9][0] * 1000).toISOString() : '');
  const newest = [...items].sort((a, b) => savedAt(b).localeCompare(savedAt(a))).slice(0, 3);
  console.log('Lưu gần nhất:', newest.map((it) => `${it[2]} (${savedAt(it)})`).join('; '));

  let added = 0;
  const maxNum = existing.places.reduce((m, p) => Math.max(m, p.num || 0), 0);
  let nextNum = maxNum + 1;

  for (const it of items) {
    const geo = it[1]?.[5];
    const lat = geo?.[2];
    const lng = geo?.[3];
    const name = it[2];
    const note = it[3] || '';
    if (!lat || !lng || !name || !isInDalatBox(lat, lng)) continue;

    // Mã riêng của quán trên Google Maps, dùng cho nút "Google Maps" và để không thêm trùng khi quán đổi tên
    const ftid = it[1]?.[6];
    const cid = Array.isArray(ftid) && ftid[1] ? BigInt.asUintN(64, BigInt(ftid[1])).toString() : '';

    const key = `${name}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    const found = (cid && existingByKey.get(cid)) || existingByKey.get(key) || existingByKey.get(name.toLowerCase());
    if (found) {
      if (note && !found.originalNote) found.originalNote = note;
      if (savedAt(it)) found.addedAt = savedAt(it);
      continue;
    }

    const cat = guessCategory(name);
    const nearbyArea = lat > 11.995 || lng > 108.495 || lng < 108.37 || lat < 11.91;
    existing.places.push({
      id: `p-${nextNum}`,
      num: nextNum++,
      name,
      rawName: name,
      category: cat,
      googleCategory: '',
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      area: inferArea(lat, lng),
      nearbyArea,
      rating: null,
      reviews: 0,
      status: 'active',
      closedReason: '',
      alwaysOpen: cat === 'stay',
      open: null,
      close: null,
      closedDays: [],
      hoursText: cat === 'stay' ? 'Nhận phòng 14:00' : 'Chưa rõ giờ',
      tags: nearbyArea ? ['nearby'] : [],
      summary: {
        pros: note ? `Điểm mới đồng bộ từ Google Maps kèm ghi chú của bạn.` : `Địa điểm mới được thêm từ danh sách Google Maps Want to go.`,
        tip: `Mở Google Maps kiểm tra giờ mở cửa và đánh giá chi tiết.`
      },
      originalNote: note,
      img: '',
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      addedAt: savedAt(it) || new Date().toISOString(),
      ...(cid && { cid })
    });
    console.log('Thêm:', name);
    added++;
  }

  existing.meta.totalRawList = items.length || existing.meta.totalRawList;
  existing.meta.dalatTotal = existing.places.length;
  existing.meta.activeCount = existing.places.filter(p => p.status === 'active').length;
  existing.meta.closedCount = existing.places.filter(p => p.status !== 'active').length;
  existing.meta.updatedAt = new Date().toISOString();

  fs.writeFileSync(DATA_PATH, JSON.stringify(existing, null, 2));
  console.log(`Sync complete. Added ${added} new Dalat/nearby places.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
