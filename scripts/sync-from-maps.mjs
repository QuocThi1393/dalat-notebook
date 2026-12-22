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
  }

  console.log('Resolving shared list:', SOURCE_URL);
  const res = await fetch(SOURCE_URL, { headers: HEADERS, redirect: 'follow' });
  const html = await res.text();

  // Extract list ID from redirected URL (e.g., !2s<LIST_ID>!3e2)
  const listIdMatch = res.url.match(/!2s([A-Za-z0-9_-]{15,})!3e2/) || html.match(/entitylist\/getlist[^"']+pb=([^"'&]+)/);
  if (!listIdMatch) {
    console.log('Could not extract entitylist token automatically (page may require JS). Keeping existing data and updating timestamp.');
    existing.meta.lastCheckedAt = new Date().toISOString();
    fs.writeFileSync(DATA_PATH, JSON.stringify(existing, null, 2));
    return;
  }

  const listId = listIdMatch[1];
  const apiUrl = `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=vi&gl=vn&pb=!1m2!1s${encodeURIComponent(listId)}!2e2!2m2!1i500!2i0!4b1!16b1`;
  const listRes = await fetch(apiUrl, { headers: HEADERS });
  const rawText = await listRes.text();
  if (!rawText.includes('[[')) {
    console.log('Entitylist response was not JSON (status', listRes.status, '). Keeping existing data.');
    existing.meta.lastCheckedAt = new Date().toISOString();
    fs.writeFileSync(DATA_PATH, JSON.stringify(existing, null, 2));
    return;
  }

  const parsed = JSON.parse(rawText.replace(/^\)\]\}'\s*/, ''));
  const items = parsed?.[0]?.[8] || [];
  console.log('Fetched total items from Google Maps:', items.length);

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

    const key = `${name}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    const found = existingByKey.get(key) || existingByKey.get(name.toLowerCase());
    if (found) {
      if (note && !found.originalNote) found.originalNote = note;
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
      open: cat === 'stay' ? null : '07:30',
      close: cat === 'stay' ? null : '21:30',
      closedDays: [],
      hoursText: cat === 'stay' ? 'Nhận phòng 14:00' : '07:30 – 21:30',
      tags: nearbyArea ? ['nearby'] : [],
      summary: {
        pros: note ? `Điểm mới đồng bộ từ Google Maps kèm ghi chú của bạn.` : `Địa điểm mới được thêm từ danh sách Google Maps Want to go.`,
        tip: `Mở Google Maps kiểm tra giờ mở cửa và đánh giá chi tiết.`
      },
      originalNote: note,
      img: '',
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    });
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
