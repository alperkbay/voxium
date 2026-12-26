/**
 * VOXIUM DATABASE MODULE
 * Relational SQLite Database Engine using Node.js built-in 'node:sqlite'
 * Authors: Alper Kutlubay, Arda Balcı, Furkan Enes Özmen
 */

const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { DEFAULT_PRODUCTS, VOXIUM_CATALOG_REPAIRS } = require('./productsData');
const Catalog = require('./catalog');

const SCRYPT_KEYLEN = 64;

function hashPassword(plain) {
  const pwd = String(plain ?? '');
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pwd, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function isPasswordHashed(stored) {
  return typeof stored === 'string' && stored.startsWith('scrypt$') && stored.split('$').length === 3;
}

function verifyPassword(plain, stored) {
  if (typeof stored !== 'string' || !stored.length) return false;
  const pwd = String(plain ?? '');
  if (isPasswordHashed(stored)) {
    const [, salt, hashHex] = stored.split('$');
    if (!salt || !hashHex) return false;
    try {
      const expected = Buffer.from(hashHex, 'hex');
      const actual = crypto.scryptSync(pwd, salt, expected.length);
      return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }
  const a = Buffer.from(pwd);
  const b = Buffer.from(stored);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const DB_PATH = process.env.VOXIUM_DB_PATH || path.join(__dirname, 'voxium.db');
fs.mkdirSync(path.dirname(path.resolve(DB_PATH)), { recursive: true });

// Veritabanı bağlantısı
const db = new DatabaseSync(DB_PATH);

// Eşzamanlı (Concurrent) Kilitlenme Önleyici Ayarlar (Database Lock Fix)
// 1. Kilit durumunda hemen hata vermek yerine 5 saniye bekle
db.exec('PRAGMA busy_timeout = 5000;');

// 2. WAL (Write-Ahead Logging) Modu: Okuma ve yazma işlemlerinin birbirini kilitlemesini önler
try {
  db.exec('PRAGMA journal_mode = WAL;');
} catch (e) {
  // Eğer başka bir bağlantı açıkken WAL geçişi yapılamazsa sessizce devam et
}

// 3. Yabancı anahtar (Foreign Key) kısıtlamalarını ve performans optimizasyonlarını etkinleştir
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA synchronous = NORMAL;');

/**
 * Veritabanı Şemasını Başlatma (Rapor ERD Tabloları)
 */
function initSchema() {
  db.exec(`
    -- 1. KULLANICILAR (Müşteriler & Atölye Yöneticileri)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'customer', -- 'admin' veya 'customer'
      interest TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. FİGÜRLER / ÜRÜN KATALOĞU
    CREATE TABLE IF NOT EXISTS figures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      base_price REAL NOT NULL,
      image TEXT NOT NULL,
      description TEXT,
      default_scale TEXT DEFAULT '1/8',
      resin_type TEXT DEFAULT '8K Tough Gri Reçine',
      badge TEXT,
      specs TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. SİPARİŞLER (Orders)
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      item_name TEXT NOT NULL,
      specs TEXT NOT NULL,
      total_price REAL NOT NULL,
      current_stage_index INTEGER DEFAULT 1, -- 1..8
      assigned_printer TEXT,
      resin_type TEXT,
      eta TEXT,
      qc_status TEXT,
      items_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 4. 3D YAZICILAR (Printer Farm)
    CREATE TABLE IF NOT EXISTS printers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tech TEXT NOT NULL,
      status TEXT DEFAULT 'idle', -- 'printing', 'idle', 'maintenance'
      status_text TEXT DEFAULT 'Hazır / Boşta',
      active_job TEXT DEFAULT 'Yeni İş Bekleniyor',
      resin_tank TEXT DEFAULT '90%',
      temp TEXT DEFAULT '24.5°C',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 5. REÇİNE HAMMADDE ENVANTERİ
    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      resin_type TEXT NOT NULL,
      amount REAL NOT NULL,
      total REAL NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 6. QC & KIRILMA GÜNLÜĞÜ (Quality Control & Breakage Logs)
    CREATE TABLE IF NOT EXISTS qc_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL,
      issue TEXT NOT NULL,
      action_taken TEXT NOT NULL,
      result TEXT DEFAULT 'Başarılı (QC Onaylandı)',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 7. ÜRÜN DEĞERLENDİRME & YORUMLARI (Product Reviews & Ratings)
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      figure_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      photos_json TEXT NOT NULL DEFAULT '[]',
      verified_purchase INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (figure_id) REFERENCES figures(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_reviews_figure_id ON reviews(figure_id);

    -- 8. ÜRÜN STOK HAREKET GÜNLÜĞÜ (Stock Movements)
    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      figure_id INTEGER NOT NULL,
      delta INTEGER NOT NULL,
      previous_qty INTEGER NOT NULL,
      new_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT 'Admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (figure_id) REFERENCES figures(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_stock_movements_figure_id ON stock_movements(figure_id);

    -- 9. KUPON & İNDİRİM KODLARI (Coupons)
    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
      discount_value REAL NOT NULL CHECK (discount_value > 0),
      min_order_amount REAL NOT NULL DEFAULT 0,
      max_uses INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      description TEXT NOT NULL DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 10. GÜVENLİ SUNUCU OTURUMLARI (Sessions / SSO)
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  `);

  // Kolon kontrolü ve şema güncelleme
  try {
    const cols = db.prepare('PRAGMA table_info(orders)').all();
    if (!cols.some(c => c.name === 'items_json')) {
      db.exec('ALTER TABLE orders ADD COLUMN items_json TEXT;');
    }
    if (!cols.some(c => c.name === 'coupon_code')) {
      db.exec('ALTER TABLE orders ADD COLUMN coupon_code TEXT;');
    }
    if (!cols.some(c => c.name === 'discount_amount')) {
      db.exec('ALTER TABLE orders ADD COLUMN discount_amount REAL NOT NULL DEFAULT 0;');
    }
  } catch (err) { }

  try {
    const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
    if (userCols.includes('student_id')) {
      db.exec('ALTER TABLE users DROP COLUMN student_id;');
    }
  } catch (err) { }

  const figureColumns = db.prepare('PRAGMA table_info(figures)').all();
  if (!figureColumns.some(column => column.name === 'details_json')) {
    db.exec("ALTER TABLE figures ADD COLUMN details_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!figureColumns.some(column => column.name === 'catalog_edited')) {
    db.exec('ALTER TABLE figures ADD COLUMN catalog_edited INTEGER NOT NULL DEFAULT 0');
  }
  if (!figureColumns.some(column => column.name === 'stock_qty')) {
    db.exec('ALTER TABLE figures ADD COLUMN stock_qty INTEGER NOT NULL DEFAULT 10');
  }
  if (!figureColumns.some(column => column.name === 'min_stock_threshold')) {
    db.exec('ALTER TABLE figures ADD COLUMN min_stock_threshold INTEGER NOT NULL DEFAULT 3');
  }
  const reviewColumns = db.prepare('PRAGMA table_info(reviews)').all();
  if (!reviewColumns.some(column => column.name === 'photos_json')) {
    db.exec("ALTER TABLE reviews ADD COLUMN photos_json TEXT NOT NULL DEFAULT '[]'");
  }
  seedInitialData();

  // Mevcut düz metin parolaları otomatik olarak scrypt ile güvenli hash formatına dönüştür
  try {
    const legacyUsers = db.prepare('SELECT id, password FROM users').all();
    const updPass = db.prepare('UPDATE users SET password = ? WHERE id = ?');
    for (const u of legacyUsers) {
      if (u.password && !isPasswordHashed(u.password)) {
        updPass.run(hashPassword(u.password), u.id);
      }
    }
  } catch (e) { }
  const repairImage = db.prepare('UPDATE figures SET image = ? WHERE id = ? AND name = ? AND image = ? AND catalog_edited = 0');
  const repairCategory = db.prepare('UPDATE figures SET category = ? WHERE id = ? AND name = ? AND category = ? AND catalog_edited = 0');
  for (const fix of VOXIUM_CATALOG_REPAIRS) {
    repairImage.run(fix.image, fix.id, fix.name, fix.oldImage);
    for (const oldImage of fix.previousImages || []) repairImage.run(fix.image, fix.id, fix.name, oldImage);
    repairImage.run(fix.image, fix.id, fix.name, `product-placeholders/${fix.id}.svg`);
    repairImage.run(fix.image, fix.id, fix.name, `generated-products/product-${fix.id}.png`);
    repairCategory.run(fix.category, fix.id, fix.name, fix.oldCategory);
  }
}

/**
 * İlk Gerçek Verileri (Yöneticiler, Ürün Kataloğu, Yazıcılar, Hammadde) Yükleme
 * Not: Siparişler tablosu tamamen BOŞ tutulur (sahte siparişler silindi).
 */
function seedInitialData() {
  // 1. Yönetici Hesaplarını Ekle (Alper, Arda, Furkan - Parolalar Okul No)
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password, role, interest)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertUser.run('Alper Kutlubay', 'alper@voxium.com', hashPassword('220337014'), 'admin', 'Studio Management');
    insertUser.run('Arda Balcı', 'arda@voxium.com', hashPassword('220337010'), 'admin', 'Printer Farm');
    insertUser.run('Furkan Enes Özmen', 'furkan@voxium.com', hashPassword('220337025'), 'admin', 'QC & Systems');
    console.log('✅ Gerçek yönetici hesapları veritabanına kaydedildi.');
  }

  // 2. Ürün Kataloğunu Ekle (6 Kategori x 10'ar Ürün = 60 Profesyonel Ürün)
  const figureCount = db.prepare('SELECT COUNT(*) as cnt FROM figures').get().cnt;
  if (figureCount === 0) {
    const insertFig = db.prepare(`
      INSERT INTO figures (id, name, category, base_price, image, description, default_scale, resin_type, badge, specs)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    DEFAULT_PRODUCTS.forEach(p => {
      insertFig.run(
        p.id,
        p.name,
        p.category,
        p.basePrice || p.base_price,
        p.image,
        p.desc || p.description,
        p.defaultScale || p.default_scale,
        p.resin || p.resin_type,
        p.badge,
        p.specs
      );
    });
    console.log(`✅ 60 parçalık genişletilmiş ürün kataloğu veritabanına kaydedildi (${DEFAULT_PRODUCTS.length} ürün).`);
  }

  // 3. Yazıcı Çiftliğini Ekle
  const printerCount = db.prepare('SELECT COUNT(*) as cnt FROM printers').get().cnt;
  if (printerCount === 0) {
    const insertPrinter = db.prepare(`
      INSERT INTO printers (id, name, tech, status, status_text, active_job, resin_tank, temp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPrinter.run('p1', 'Elegoo Saturn 4 Ultra #01', '12K Mono LCD SLA', 'idle', 'Hazır / Boşta', 'Yeni İş Bekleniyor', '85%', '24.8°C');
    insertPrinter.run('p2', 'Elegoo Saturn 4 Ultra #02', '12K Mono LCD SLA', 'idle', 'Hazır / Boşta', 'Yeni İş Bekleniyor', '90%', '25.1°C');
    insertPrinter.run('p3', 'Phrozen Sonic Mega 8K', '8K Büyük Hacim SLA', 'idle', 'Hazır / Boşta', 'Yeni İş Bekleniyor', '75%', '23.5°C');
    insertPrinter.run('p4', 'Formlabs Form 4 SLA', 'LFD Endüstriyel Reçine', 'idle', 'Hazır / Boşta', 'Yeni İş Bekleniyor', '95%', '26.0°C');
  }

  // 4. Reçine Envanterini Ekle
  const resinCount = db.prepare('SELECT COUNT(*) as cnt FROM inventory').get().cnt;
  if (resinCount === 0) {
    const insertResin = db.prepare(`
      INSERT INTO inventory (id, name, resin_type, amount, total)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertResin.run('r1', 'Siraya Tech Fast 8K', 'Navy Grey (Tough)', 5.0, 6.0);
    insertResin.run('r2', 'Formlabs Tough 2000', 'Mühendislik Reçinesi', 4.0, 4.0);
    insertResin.run('r3', 'Anycubic High Clear', 'Saydam Efekt Reçinesi', 2.5, 3.0);
    insertResin.run('r4', 'Phrozen Aqua 8K', 'Ultra Detay Heykel Reçinesi', 6.0, 8.0);
  }
}

// Şemayı hemen kur
initSchema();

function formatOrderRow(row) {
  if (!row) return null;
  let items = [];
  try {
    if (row.items_json) {
      items = JSON.parse(row.items_json);
    }
  } catch (e) {
    items = [];
  }
  if (!Array.isArray(items) || items.length === 0) {
    items = [{
      name: row.item_name,
      specs: row.specs,
      price: row.total_price,
      qty: 1,
      lineTotal: row.total_price,
      image: 'dragon.webp'
    }];
  }
  return {
    ...row,
    items
  };
}

function getReviewSummaryForFigure(figureId) {
  const rows = db.prepare(`
    SELECT rating, COUNT(*) as cnt
    FROM reviews
    WHERE figure_id = ?
    GROUP BY rating
  `).all(figureId);

  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalCount = 0;
  let totalScore = 0;

  for (const row of rows) {
    const r = Number(row.rating);
    const c = Number(row.cnt);
    if (r >= 1 && r <= 5) {
      breakdown[r] = c;
      totalCount += c;
      totalScore += r * c;
    }
  }

  return {
    figure_id: Number(figureId),
    avg_rating: totalCount > 0 ? Math.round((totalScore / totalCount) * 10) / 10 : 0,
    review_count: totalCount,
    breakdown
  };
}

function hasVerifiedPurchase(userId, figure) {
  if (!userId || !figure) return 0;
  try {
    const orders = db.prepare('SELECT item_name, items_json FROM orders WHERE user_id = ?').all(userId);
    for (const ord of orders) {
      if (ord.items_json) {
        try {
          const items = JSON.parse(ord.items_json);
          if (Array.isArray(items) && items.some(it => Number(it.productId) === Number(figure.id) || it.name === figure.name)) {
            return 1;
          }
        } catch (e) { }
      }
      if (ord.item_name && figure.name && ord.item_name.includes(figure.name)) {
        return 1;
      }
    }
  } catch (e) { }
  return 0;
}

function computeStockStatus(qty, threshold) {
  const nQty = Number(qty) || 0;
  const nMin = Number(threshold) || 0;
  if (nQty <= 0) return 'out_of_stock';
  if (nQty <= nMin) return 'low_stock';
  return 'in_stock';
}

function getStockOverviewData() {
  const rows = db.prepare(`
    SELECT id, name, category, base_price, image, default_scale, resin_type,
           COALESCE(stock_qty, 10) AS stock_qty,
           COALESCE(min_stock_threshold, 3) AS min_stock_threshold
    FROM figures
    ORDER BY stock_qty ASC, id ASC
  `).all();

  let totalUnits = 0;
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let totalValue = 0;

  const items = rows.map(r => {
    const qty = Number(r.stock_qty) || 0;
    const threshold = Number(r.min_stock_threshold) || 0;
    const status = computeStockStatus(qty, threshold);
    const stockValue = Math.round(qty * (Number(r.base_price) || 0) * 100) / 100;
    totalUnits += qty;
    totalValue += stockValue;
    if (status === 'out_of_stock') outOfStockCount++;
    else if (status === 'low_stock') lowStockCount++;
    else inStockCount++;
    return {
      ...r,
      stock_qty: qty,
      min_stock_threshold: threshold,
      stock_status: status,
      stock_value: stockValue
    };
  });

  const recentMovements = db.prepare(`
    SELECT m.id, m.figure_id, m.delta, m.previous_qty, m.new_qty, m.reason, m.note, m.actor, m.created_at,
           f.name AS figure_name, f.image AS figure_image
    FROM stock_movements m
    LEFT JOIN figures f ON f.id = m.figure_id
    ORDER BY m.id DESC
    LIMIT 60
  `).all();

  return {
    summary: {
      total_products: items.length,
      total_units: totalUnits,
      in_stock_count: inStockCount,
      low_stock_count: lowStockCount,
      out_of_stock_count: outOfStockCount,
      alert_count: lowStockCount + outOfStockCount,
      total_inventory_value: Math.round(totalValue * 100) / 100
    },
    items,
    recent_movements: recentMovements
  };
}

function createHttpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

const REVIEW_PHOTO_URL_RE = /^\/?assets\/review-photos\/([a-zA-Z0-9_.-]+\.(?:png|jpe?g|webp|gif))$/i;

function normalizeReviewPhotos(photos) {
  if (photos === undefined || photos === null) return [];
  if (!Array.isArray(photos)) {
    throw createHttpError('Yorum fotoğrafları geçerli bir liste olmalıdır.', 400);
  }
  if (photos.length > 4) {
    throw createHttpError('Bir yoruma en fazla 4 fotoğraf eklenebilir.', 400);
  }
  const normalized = [];
  for (const raw of photos) {
    if (typeof raw !== 'string') {
      throw createHttpError('Geçersiz fotoğraf referansı.', 400);
    }
    const trimmed = raw.trim();
    if (!trimmed || trimmed.includes('..')) {
      throw createHttpError('Geçersiz fotoğraf yolu.', 400);
    }
    const match = trimmed.match(REVIEW_PHOTO_URL_RE);
    if (!match) {
      throw createHttpError('Yalnızca yüklenmiş geçerli yorum fotoğrafları (PNG, JPG, WEBP, GIF) eklenebilir.', 400);
    }
    const canonical = `/assets/review-photos/${match[1]}`;
    if (!normalized.includes(canonical)) {
      normalized.push(canonical);
    }
  }
  return normalized;
}

function parseReviewPhotos(photosJson) {
  try {
    const parsed = typeof photosJson === 'string' ? JSON.parse(photosJson || '[]') : photosJson;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(p => typeof p === 'string' && REVIEW_PHOTO_URL_RE.test(p) && !p.includes('..'));
  } catch {
    return [];
  }
}

function formatReviewRow(row) {
  if (!row) return null;
  return {
    ...row,
    photos: parseReviewPhotos(row.photos_json)
  };
}

function cleanupUnusedReviewPhotos(photoUrls) {
  if (!Array.isArray(photoUrls) || !photoUrls.length) return;
  for (const url of photoUrls) {
    const match = typeof url === 'string' && url.match(/^\/?assets\/review-photos\/(rev_[a-zA-Z0-9_.-]+\.(?:png|jpe?g|webp|gif))$/i);
    if (!match) continue;
    const canonical = `/assets/review-photos/${match[1]}`;
    try {
      const ref = db.prepare('SELECT COUNT(*) as cnt FROM reviews WHERE photos_json LIKE ?').get(`%${canonical}%`);
      if (ref && Number(ref.cnt) === 0) {
        const uploadBase = process.env.VOXIUM_UPLOAD_DIR
          ? path.resolve(process.env.VOXIUM_UPLOAD_DIR)
          : path.join(__dirname, 'assets');
        const fullPath = path.join(uploadBase, 'review-photos', match[1]);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      }
    } catch { }
  }
}

module.exports = {
  db,
  // Figure işlemleri
  getFigures: () => db.prepare(`
    SELECT f.*,
      COALESCE(r.avg_rating, 0) AS avg_rating,
      COALESCE(r.review_count, 0) AS review_count
    FROM figures f
    LEFT JOIN (
      SELECT figure_id,
             ROUND(AVG(rating), 1) AS avg_rating,
             COUNT(*) AS review_count
      FROM reviews
      GROUP BY figure_id
    ) r ON r.figure_id = f.id
    ORDER BY f.id ASC
  `).all(),
  getFigureById: (id) => db.prepare(`
    SELECT f.*,
      COALESCE(r.avg_rating, 0) AS avg_rating,
      COALESCE(r.review_count, 0) AS review_count
    FROM figures f
    LEFT JOIN (
      SELECT figure_id,
             ROUND(AVG(rating), 1) AS avg_rating,
             COUNT(*) AS review_count
      FROM reviews
      GROUP BY figure_id
    ) r ON r.figure_id = f.id
    WHERE f.id = ?
  `).get(id),
  addFigure: (f) => {
    f = { ...f, ...Catalog.validatePatch(f) };
    if (!f.name || !f.category || !f.image || !(f.base_price > 0)) throw new Error('Ürün adı, kategori, fiyat ve görsel zorunludur.');
    let attempts = 0;
    while (attempts < 5) {
      try {
        const stmt = db.prepare(`
          INSERT INTO figures (name, category, base_price, image, description, default_scale, resin_type, badge, specs, details_json)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const info = stmt.run(
          f.name,
          f.category,
          f.base_price,
          f.image,
          f.description || '',
          f.default_scale || '1/8',
          f.resin_type || '8K Tough',
          f.badge || 'Yeni',
          f.specs || '',
          f.details_json || '{}'
        );
        return info.lastInsertRowid;
      } catch (err) {
        if (err.code === 'ERR_SQLITE_ERROR' && (err.errstr === 'database is locked' || err.message?.includes('locked'))) {
          attempts++;
          const start = Date.now();
          while (Date.now() - start < 100);
        } else {
          throw err;
        }
      }
    }
    throw new Error('Veritabanı kilitli olduğu için işlem tamamlanamadı.');
  },
  updateFigurePrice: (id, price) => {
    return db.prepare('UPDATE figures SET base_price = ? WHERE id = ?').run(price, id);
  },
  updateFigure: (id, body) => {
    const existing = db.prepare('SELECT * FROM figures WHERE id = ?').get(id);
    if (!existing) return null;
    const patch = Catalog.validatePatch(body);
    const next = { ...existing, ...patch };
    db.prepare(`UPDATE figures SET name=?, category=?, base_price=?, image=?, description=?, default_scale=?, resin_type=?, badge=?, specs=?, details_json=?, catalog_edited=1 WHERE id=?`)
      .run(next.name, next.category, next.base_price, next.image, next.description ?? '', next.default_scale, next.resin_type, next.badge ?? '', next.specs ?? '', next.details_json, id);
    return module.exports.getFigureById(id);
  },
  deleteFigure: (id) => {
    const revRows = db.prepare('SELECT photos_json FROM reviews WHERE figure_id = ?').all(id);
    const oldPhotos = revRows.flatMap(r => parseReviewPhotos(r.photos_json));
    const result = db.prepare('DELETE FROM figures WHERE id = ?').run(id);
    cleanupUnusedReviewPhotos(oldPhotos);
    return result;
  },

  // Sipariş işlemleri (Orders)
  getOrders: () => db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(formatOrderRow),
  getOrderByCode: (code) => formatOrderRow(db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)').get(code)),
  getOrdersByUser: (userId) => db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all().map(formatOrderRow),
  createOrder: (ord) => {
    // 1. Mevcut yazıcılar listesinden uygun olanı belirle (Elegoo #01, #02, Phrozen 8K, Formlabs Form 4 vb.)
    let validPrinters = [];
    try {
      validPrinters = db.prepare('SELECT name FROM printers').all().map(p => p.name);
    } catch (e) {
      validPrinters = [
        'Elegoo Saturn 4 Ultra #01',
        'Elegoo Saturn 4 Ultra #02',
        'Phrozen Sonic Mega 8K',
        'Formlabs Form 4 SLA'
      ];
    }

    let printer = ord.assigned_printer;
    if (!printer || !validPrinters.includes(printer)) {
      const fullTxt = `${ord.item_name || ''} ${ord.specs || ''} ${ord.resin_type || ''}`;
      if (fullTxt.includes('1/6') || fullTxt.includes('Harabe') || fullTxt.includes('Büst') || fullTxt.includes('Diorama')) {
        printer = 'Phrozen Sonic Mega 8K';
      } else if (fullTxt.includes('Clear') || fullTxt.includes('Tough 2000') || fullTxt.includes('Mühendislik')) {
        printer = 'Formlabs Form 4 SLA';
      } else {
        // En az yüklü Elegoo Saturn 4'e ata
        try {
          const c1 = db.prepare("SELECT COUNT(*) as cnt FROM orders WHERE assigned_printer = 'Elegoo Saturn 4 Ultra #01' AND current_stage_index < 8").get().cnt;
          const c2 = db.prepare("SELECT COUNT(*) as cnt FROM orders WHERE assigned_printer = 'Elegoo Saturn 4 Ultra #02' AND current_stage_index < 8").get().cnt;
          printer = c1 <= c2 ? 'Elegoo Saturn 4 Ultra #01' : 'Elegoo Saturn 4 Ultra #02';
        } catch (e) {
          printer = 'Elegoo Saturn 4 Ultra #01';
        }
      }
    }

    const itemsJsonStr = typeof ord.items === 'string'
      ? ord.items
      : JSON.stringify(Array.isArray(ord.items) ? ord.items : []);

    const cleanCouponCode = typeof ord.coupon_code === 'string' && ord.coupon_code.trim()
      ? ord.coupon_code.trim().toUpperCase()
      : null;
    const discountAmount = Math.max(0, Number(ord.discount_amount) || 0);

    const stmt = db.prepare(`
      INSERT INTO orders (order_code, user_id, customer_name, item_name, specs, total_price, current_stage_index, assigned_printer, resin_type, eta, qc_status, items_json, coupon_code, discount_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      ord.order_code,
      ord.user_id || null,
      ord.customer_name,
      ord.item_name,
      ord.specs,
      ord.total_price,
      ord.current_stage_index || 1,
      printer,
      ord.resin_type || '8K Tough Reçine',
      ord.eta || '3 İş Günü',
      ord.qc_status || 'Üretim biletine alındı ✓',
      itemsJsonStr,
      cleanCouponCode,
      discountAmount
    );

    // Kupon kullanıldıysa kullanım sayacını artır
    if (cleanCouponCode) {
      try {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)').run(cleanCouponCode);
      } catch (e) { }
    }

    // Mevcut yazıcının durumunu ve aktif işini güncelle
    try {
      db.prepare(`
        UPDATE printers 
        SET status = 'printing', status_text = 'Baskıda (%15)', active_job = ?
        WHERE name = ?
      `).run(`#${ord.order_code} ${ord.item_name.substring(0, 24)}`, printer);
    } catch (e) { }

    // Siparişteki katalog ürünleri için otomatik stok düşümü & hareket kaydı
    try {
      const parsedItems = typeof ord.items === 'string'
        ? JSON.parse(ord.items || '[]')
        : (Array.isArray(ord.items) ? ord.items : []);
      if (Array.isArray(parsedItems)) {
        const getFigStmt = db.prepare('SELECT id, stock_qty FROM figures WHERE id = ?');
        const updStockStmt = db.prepare('UPDATE figures SET stock_qty = ? WHERE id = ?');
        const logMoveStmt = db.prepare(`
          INSERT INTO stock_movements (figure_id, delta, previous_qty, new_qty, reason, note, actor)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const item of parsedItems) {
          const figId = Number(item.productId);
          const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
          if (!Number.isSafeInteger(figId) || figId <= 0) continue;
          const fig = getFigStmt.get(figId);
          if (!fig) continue;
          const prevQty = Number(fig.stock_qty) || 0;
          const nextQty = Math.max(0, prevQty - qty);
          const actualDelta = nextQty - prevQty;
          if (actualDelta !== 0) {
            updStockStmt.run(nextQty, figId);
            logMoveStmt.run(
              figId,
              actualDelta,
              prevQty,
              nextQty,
              'Sipariş Çıkışı',
              `#${ord.order_code}`,
              (ord.customer_name || 'Müşteri').slice(0, 80)
            );
          }
        }
      }
    } catch (e) { }

    return info.lastInsertRowid;
  },
  advanceOrderStage: (orderCode) => {
    const ord = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)').get(orderCode);
    if (!ord) return null;
    const nextStage = Math.min(8, ord.current_stage_index + 1);
    let eta = ord.eta;
    let qc = ord.qc_status;
    if (nextStage === 8) {
      eta = 'Kargoya Teslim Edildi ✓';
      qc = 'Sevkiyat öncesi tüm QC kontrolleri onaylandı ✓';
    }
    db.prepare(`
      UPDATE orders
      SET current_stage_index = ?, eta = ?, qc_status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(nextStage, eta, qc, ord.id);
    return nextStage;
  },
  setOrderStage: (orderCode, newStage) => {
    const ord = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)').get(orderCode);
    if (!ord) return null;
    const stage = Math.max(1, Math.min(8, Number(newStage)));
    let eta = ord.eta || 'Üretim planında';
    let qc = ord.qc_status || 'İşlemde';
    if (stage === 8) {
      eta = 'Kargoya Teslim Edildi ✓';
      qc = 'Sevkiyat öncesi tüm QC kontrolleri onaylandı ✓';
    }
    db.prepare(`
      UPDATE orders
      SET current_stage_index = ?, eta = ?, qc_status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(stage, eta, qc, ord.id);
    return stage;
  },
  deleteOrder: (orderCode) => {
    return db.prepare('DELETE FROM orders WHERE UPPER(order_code) = UPPER(?)').run(orderCode);
  },

  // Kullanıcı işlemleri (Users)
  getUserByEmail: (email) => db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get((email || '').trim()),
  getUserByIdentifier: (id) => {
    const clean = (id || '').trim();
    return db.prepare(`
      SELECT * FROM users 
      WHERE LOWER(email) = LOWER(?) 
         OR LOWER(name) = LOWER(?)
         OR LOWER(email) LIKE (LOWER(?) || '@%')
         OR LOWER(name) LIKE (LOWER(?) || '%')
      ORDER BY 
        CASE 
          WHEN LOWER(email) = LOWER(?) THEN 1
          WHEN LOWER(name) = LOWER(?) THEN 2
          WHEN LOWER(email) LIKE (LOWER(?) || '@%') THEN 3
          ELSE 4
        END
      LIMIT 1
    `).get(clean, clean, clean, clean, clean, clean, clean);
  },
  getUserByIdOrStudent: (id) => {
    const clean = (id || '').trim();
    return db.prepare(`SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(name) = LOWER(?) OR LOWER(name) LIKE (LOWER(?) || '%') LIMIT 1`).get(clean, clean, clean);
  },
  createUser: (u) => {
    const stmt = db.prepare(`
      INSERT INTO users (name, email, password, role, interest)
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(u.name, u.email, hashPassword(u.password), u.role || 'customer', u.interest || 'Genel Koleksiyon');
    return info.lastInsertRowid;
  },
  hashPassword,
  verifyPassword,
  createSession: (userId, ttlDays = 7) => {
    const numId = Number(userId);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kullanıcı oturumu.', 400);
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, numId, expiresAt);
    return { token, expiresAt };
  },
  getSessionUser: (token) => {
    if (typeof token !== 'string' || token.length < 32) return null;
    const row = db.prepare(`
      SELECT s.token, s.expires_at, u.id, u.name, u.email, u.role, u.interest
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `).get(token);
    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      return null;
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      interest: row.interest
    };
  },
  deleteSession: (token) => {
    if (typeof token !== 'string' || !token) return;
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  },
  deleteUserSessions: (userId) => {
    const numId = Number(userId);
    if (!Number.isSafeInteger(numId) || numId <= 0) return;
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(numId);
  },

  // Yazıcı işlemleri
  getPrinters: () => db.prepare('SELECT * FROM printers ORDER BY id ASC').all(),
  updatePrinterStatus: (id, status, statusText, jobName) => {
    return db.prepare('UPDATE printers SET status = ?, status_text = ?, active_job = ? WHERE id = ?').run(status, statusText, jobName, id);
  },
  addPrinter: (p) => {
    return db.prepare(`
      INSERT INTO printers (id, name, tech, status, status_text, active_job, resin_tank, temp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      p.id,
      p.name,
      p.tech || 'SLA / DLP',
      p.status || 'idle',
      p.status_text || (p.status === 'printing' ? 'Baskıda (%10)' : (p.status === 'maintenance' ? 'Bakımda / Kalibrasyon' : 'Hazır / Boşta')),
      p.active_job || 'Yeni İş Bekleniyor',
      p.resin_tank || '100%',
      p.temp || '24.5°C'
    );
  },
  deletePrinter: (id) => {
    return db.prepare('DELETE FROM printers WHERE id = ?').run(id);
  },

  // Reçine Envanteri
  getInventory: () => db.prepare('SELECT * FROM inventory ORDER BY id ASC').all(),
  addResinStock: (id, amountKg) => {
    return db.prepare('UPDATE inventory SET amount = MIN(total, amount + ?) WHERE id = ?').run(amountKg, id);
  },

  // QC Logları
  getQcLogs: () => db.prepare('SELECT * FROM qc_logs ORDER BY id DESC').all(),
  addQcLog: (log) => {
    return db.prepare(`
      INSERT INTO qc_logs (order_code, issue, action_taken, result)
      VALUES (?, ?, ?, ?)
    `).run(log.order_code, log.issue, log.action_taken, log.result || 'Başarılı (QC Onaylandı)');
  },

  // Ürün Değerlendirme & Yorum İşlemleri (Reviews)
  getReviewSummary: (figureId) => getReviewSummaryForFigure(figureId),
  getReviewsByFigure: (figureId) => {
    const fig = db.prepare('SELECT id FROM figures WHERE id = ?').get(figureId);
    if (!fig) return null;
    const reviews = db.prepare(`
      SELECT id, figure_id, user_id, author_name, rating, comment, photos_json, verified_purchase, created_at, updated_at
      FROM reviews
      WHERE figure_id = ?
      ORDER BY id DESC
    `).all(figureId).map(formatReviewRow);
    return {
      ...getReviewSummaryForFigure(figureId),
      reviews
    };
  },
  getAllReviews: () => db.prepare(`
    SELECT r.id, r.figure_id, r.user_id, r.author_name, r.rating, r.comment, r.photos_json,
           r.verified_purchase, r.created_at, r.updated_at,
           f.name AS figure_name, f.category AS figure_category, f.image AS figure_image
    FROM reviews r
    LEFT JOIN figures f ON f.id = r.figure_id
    ORDER BY r.id DESC
  `).all().map(formatReviewRow),
  getReviewById: (id) => formatReviewRow(db.prepare('SELECT * FROM reviews WHERE id = ?').get(id)),
  addOrUpdateReview: (figureId, payload = {}) => {
    const numFigId = Number(figureId);
    if (!Number.isSafeInteger(numFigId) || numFigId <= 0) {
      throw createHttpError('Geçersiz ürün numarası.', 400);
    }
    const figure = db.prepare('SELECT id, name FROM figures WHERE id = ?').get(numFigId);
    if (!figure) {
      throw createHttpError('Değerlendirilmek istenen ürün bulunamadı.', 404);
    }

    const rawRating = Number(payload.rating);
    if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
      throw createHttpError('Puan 1 ile 5 arasında tam sayı olmalıdır.', 400);
    }

    const comment = typeof payload.comment === 'string' ? payload.comment.trim() : '';
    if (comment.length < 3 || comment.length > 1000) {
      throw createHttpError('Yorum en az 3, en fazla 1000 karakter olmalıdır.', 400);
    }

    const hasPhotosField = Object.hasOwn(payload, 'photos');
    const photos = hasPhotosField ? normalizeReviewPhotos(payload.photos) : [];

    let resolvedUserId = null;
    let dbUser = null;
    if (payload.user_id != null && payload.user_id !== '') {
      const numUserId = Number(payload.user_id);
      if (Number.isSafeInteger(numUserId) && numUserId > 0) {
        dbUser = db.prepare('SELECT id, name FROM users WHERE id = ?').get(numUserId);
        if (dbUser) resolvedUserId = dbUser.id;
      }
    }

    const authorName = (
      (dbUser && dbUser.name) ||
      (typeof payload.author_name === 'string' ? payload.author_name : '')
    ).trim();

    if (authorName.length < 2 || authorName.length > 80) {
      throw createHttpError('Yorum yapan adı en az 2, en fazla 80 karakter olmalıdır.', 400);
    }

    const verifiedPurchase = hasVerifiedPurchase(resolvedUserId, figure);

    if (resolvedUserId !== null) {
      const existing = db.prepare('SELECT id, photos_json FROM reviews WHERE figure_id = ? AND user_id = ?').get(numFigId, resolvedUserId);
      if (existing) {
        const oldPhotos = parseReviewPhotos(existing.photos_json);
        const nextPhotosJson = hasPhotosField ? JSON.stringify(photos) : (existing.photos_json || '[]');
        db.prepare(`
          UPDATE reviews
          SET author_name = ?, rating = ?, comment = ?, photos_json = ?,
              verified_purchase = CASE WHEN verified_purchase = 1 OR ? = 1 THEN 1 ELSE 0 END,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(authorName, rawRating, comment, nextPhotosJson, verifiedPurchase, existing.id);
        if (hasPhotosField) {
          const removed = oldPhotos.filter(p => !photos.includes(p));
          cleanupUnusedReviewPhotos(removed);
        }
        const review = formatReviewRow(db.prepare('SELECT * FROM reviews WHERE id = ?').get(existing.id));
        return { updated: true, review, summary: getReviewSummaryForFigure(numFigId) };
      }
    }

    const info = db.prepare(`
      INSERT INTO reviews (figure_id, user_id, author_name, rating, comment, photos_json, verified_purchase)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(numFigId, resolvedUserId, authorName, rawRating, comment, JSON.stringify(photos), verifiedPurchase);

    const review = formatReviewRow(db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(info.lastInsertRowid)));
    return { updated: false, review, summary: getReviewSummaryForFigure(numFigId) };
  },
  deleteReview: (reviewId) => {
    const numId = Number(reviewId);
    if (!Number.isSafeInteger(numId) || numId <= 0) return null;
    const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(numId);
    if (!existing) return null;
    const oldPhotos = parseReviewPhotos(existing.photos_json);
    db.prepare('DELETE FROM reviews WHERE id = ?').run(numId);
    cleanupUnusedReviewPhotos(oldPhotos);
    return { deleted: formatReviewRow(existing), summary: getReviewSummaryForFigure(existing.figure_id) };
  },

  // Ürün Stok Takibi & Hareket Günlüğü (Stock Tracking)
  getStockOverview: () => getStockOverviewData(),
  getStockMovements: (figureId = null, limit = 60) => {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit) || 60)));
    if (figureId != null && figureId !== '') {
      const numFigId = Number(figureId);
      if (!Number.isSafeInteger(numFigId) || numFigId <= 0) {
        throw createHttpError('Geçersiz ürün numarası.', 400);
      }
      return db.prepare(`
        SELECT m.id, m.figure_id, m.delta, m.previous_qty, m.new_qty, m.reason, m.note, m.actor, m.created_at,
               f.name AS figure_name, f.image AS figure_image
        FROM stock_movements m
        LEFT JOIN figures f ON f.id = m.figure_id
        WHERE m.figure_id = ?
        ORDER BY m.id DESC
        LIMIT ?
      `).all(numFigId, safeLimit);
    }
    return db.prepare(`
      SELECT m.id, m.figure_id, m.delta, m.previous_qty, m.new_qty, m.reason, m.note, m.actor, m.created_at,
             f.name AS figure_name, f.image AS figure_image
      FROM stock_movements m
      LEFT JOIN figures f ON f.id = m.figure_id
      ORDER BY m.id DESC
      LIMIT ?
    `).all(safeLimit);
  },
  adjustFigureStock: (figureId, payload = {}) => {
    const numFigId = Number(figureId);
    if (!Number.isSafeInteger(numFigId) || numFigId <= 0) {
      throw createHttpError('Geçersiz ürün numarası.', 400);
    }
    const existing = db.prepare('SELECT id, name, stock_qty, min_stock_threshold FROM figures WHERE id = ?').get(numFigId);
    if (!existing) {
      throw createHttpError('Stok güncellenecek ürün bulunamadı.', 404);
    }

    const prevQty = Number(existing.stock_qty) || 0;
    const prevThreshold = Number(existing.min_stock_threshold) || 3;
    const mode = payload.mode === 'set' ? 'set' : 'delta';

    let nextQty = prevQty;
    let nextThreshold = prevThreshold;

    if (payload.amount !== undefined && payload.amount !== null && payload.amount !== '') {
      const numAmount = Number(payload.amount);
      if (!Number.isInteger(numAmount)) {
        throw createHttpError('Stok miktarı tam sayı olmalıdır.', 400);
      }
      if (mode === 'set') {
        if (numAmount < 0 || numAmount > 999999) {
          throw createHttpError('Stok miktarı 0 ile 999999 arasında olmalıdır.', 400);
        }
        nextQty = numAmount;
      } else {
        if (numAmount === 0) {
          throw createHttpError('Değişim miktarı sıfırdan farklı olmalıdır.', 400);
        }
        nextQty = prevQty + numAmount;
        if (nextQty < 0) {
          throw createHttpError('Stok miktarı sıfırın altına düşemez.', 400);
        }
        if (nextQty > 999999) {
          throw createHttpError('Stok miktarı 999999 sınırını aşamaz.', 400);
        }
      }
    } else if (payload.min_stock_threshold === undefined || payload.min_stock_threshold === null || payload.min_stock_threshold === '') {
      throw createHttpError('Güncellenecek stok miktarı veya kritik eşik belirtilmelidir.', 400);
    }

    if (payload.min_stock_threshold !== undefined && payload.min_stock_threshold !== null && payload.min_stock_threshold !== '') {
      const numThresh = Number(payload.min_stock_threshold);
      if (!Number.isInteger(numThresh) || numThresh < 0 || numThresh > 9999) {
        throw createHttpError('Kritik stok eşiği 0 ile 9999 arasında tam sayı olmalıdır.', 400);
      }
      nextThreshold = numThresh;
    }

    const delta = nextQty - prevQty;
    const reason = (typeof payload.reason === 'string' && payload.reason.trim())
      ? payload.reason.trim().slice(0, 80)
      : (delta > 0 ? 'Stok Girişi' : (delta < 0 ? 'Stok Çıkışı' : 'Eşik Güncelleme'));
    const note = (typeof payload.note === 'string' ? payload.note.trim() : '').slice(0, 240);
    const actor = (typeof payload.actor === 'string' && payload.actor.trim())
      ? payload.actor.trim().slice(0, 80)
      : 'Admin';

    db.prepare('UPDATE figures SET stock_qty = ?, min_stock_threshold = ? WHERE id = ?')
      .run(nextQty, nextThreshold, numFigId);

    let movement = null;
    if (delta !== 0 || nextThreshold !== prevThreshold) {
      const effectiveNote = delta === 0 && nextThreshold !== prevThreshold
        ? (note ? `${note} (Eşik: ${prevThreshold} → ${nextThreshold})` : `Kritik eşik: ${prevThreshold} → ${nextThreshold}`)
        : note;
      const info = db.prepare(`
        INSERT INTO stock_movements (figure_id, delta, previous_qty, new_qty, reason, note, actor)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(numFigId, delta, prevQty, nextQty, reason, effectiveNote, actor);
      movement = db.prepare(`
        SELECT m.*, f.name AS figure_name, f.image AS figure_image
        FROM stock_movements m
        LEFT JOIN figures f ON f.id = m.figure_id
        WHERE m.id = ?
      `).get(Number(info.lastInsertRowid));
    }

    const updatedFigure = module.exports.getFigureById(numFigId);
    return {
      figure: {
        ...updatedFigure,
        stock_status: computeStockStatus(updatedFigure.stock_qty, updatedFigure.min_stock_threshold)
      },
      movement
    };
  },

  // ==========================================================================
  // MÜŞTERİ & EKİP YÖNETİMİ (CRM)
  // ==========================================================================
  getUsersWithStats: () => {
    const users = db.prepare(`
      SELECT id, name, email, role, interest, created_at
      FROM users
      ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, id ASC
    `).all();

    const orders = db.prepare('SELECT user_id, customer_name, total_price FROM orders').all();
    const reviewCounts = db.prepare('SELECT user_id, COUNT(*) as cnt FROM reviews WHERE user_id IS NOT NULL GROUP BY user_id').all();
    const revMap = new Map(reviewCounts.map(r => [Number(r.user_id), Number(r.cnt)]));

    return users.map(u => {
      const firstName = (u.name || '').trim().split(/\s+/)[0]?.toLowerCase() || '';
      const matchedOrders = orders.filter(o =>
        (o.user_id != null && Number(o.user_id) === Number(u.id)) ||
        (o.user_id == null && firstName && (o.customer_name || '').toLowerCase().includes(firstName))
      );
      const totalSpent = Math.round(matchedOrders.reduce((s, o) => s + (Number(o.total_price) || 0), 0) * 100) / 100;
      return {
        ...u,
        order_count: matchedOrders.length,
        total_spent: totalSpent,
        review_count: revMap.get(Number(u.id)) || 0
      };
    });
  },
  createUserByAdmin: (payload = {}) => {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password.trim() : '';
    const role = payload.role === 'admin' ? 'admin' : 'customer';
    const interest = (typeof payload.interest === 'string' && payload.interest.trim()) ? payload.interest.trim().slice(0, 80) : 'Genel Koleksiyon';

    if (name.length < 2 || name.length > 80) throw createHttpError('Ad soyad en az 2, en fazla 80 karakter olmalıdır.', 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createHttpError('Geçerli bir e-posta adresi girin.', 400);
    if (password.length < 3 || password.length > 100) throw createHttpError('Parola en az 3 karakter olmalıdır.', 400);

    const dup = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
    if (dup) throw createHttpError('Bu e-posta adresiyle kayıtlı bir kullanıcı zaten var.', 400);

    const info = db.prepare(`
      INSERT INTO users (name, email, password, role, interest)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, email, hashPassword(password), role, interest);

    return db.prepare('SELECT id, name, email, role, interest, created_at FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  },
  updateUserRole: (userId, role) => {
    const numId = Number(userId);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kullanıcı numarası.', 400);
    if (role !== 'admin' && role !== 'customer') throw createHttpError('Geçersiz rol seçimi.', 400);

    const existing = db.prepare('SELECT id, role FROM users WHERE id = ?').get(numId);
    if (!existing) throw createHttpError('Kullanıcı bulunamadı.', 404);

    if (existing.role === 'admin' && role === 'customer') {
      const adminCount = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get().cnt;
      if (Number(adminCount) <= 1) {
        throw createHttpError('Sistemde en az bir yönetici hesabı kalmalıdır.', 400);
      }
    }

    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, numId);
    return db.prepare('SELECT id, name, email, role, interest, created_at FROM users WHERE id = ?').get(numId);
  },
  updateUserPassword: (userId, newPassword) => {
    const numId = Number(userId);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kullanıcı numarası.', 400);
    const cleanPass = typeof newPassword === 'string' ? newPassword.trim() : '';
    if (cleanPass.length < 3 || cleanPass.length > 100) throw createHttpError('Yeni parola en az 3 karakter olmalıdır.', 400);

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(numId);
    if (!existing) throw createHttpError('Kullanıcı bulunamadı.', 404);

    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(cleanPass), numId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(numId);
    return { id: numId, updated: true };
  },
  deleteUser: (userId) => {
    const numId = Number(userId);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kullanıcı numarası.', 400);

    const existing = db.prepare('SELECT id, role FROM users WHERE id = ?').get(numId);
    if (!existing) throw createHttpError('Kullanıcı bulunamadı.', 404);

    if (existing.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get().cnt;
      if (Number(adminCount) <= 1) {
        throw createHttpError('Son yönetici hesabı silinemez.', 400);
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(numId);
    return { deleted: true, id: numId };
  },

  // ==========================================================================
  // KUPON & İNDİRİM KODU YÖNETİMİ (Coupons)
  // ==========================================================================
  getCoupons: () => db.prepare('SELECT * FROM coupons ORDER BY id DESC').all(),
  createCoupon: (payload = {}) => {
    const code = typeof payload.code === 'string' ? payload.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      throw createHttpError('Kupon kodu 3–32 karakter olmalı; yalnızca harf, rakam, tire veya alt çizgi içerebilir.', 400);
    }
    const discountType = payload.discount_type === 'fixed' ? 'fixed' : (payload.discount_type === 'percent' ? 'percent' : '');
    if (!discountType) throw createHttpError('İndirim türü yüzde (percent) veya sabit tutar (fixed) olmalıdır.', 400);

    const discountValue = Number(payload.discount_value);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      throw createHttpError('İndirim değeri sıfırdan büyük olmalıdır.', 400);
    }
    if (discountType === 'percent' && discountValue > 90) {
      throw createHttpError('Yüzde indirimi en fazla %90 olabilir.', 400);
    }
    if (discountType === 'fixed' && discountValue > 100000) {
      throw createHttpError('Sabit tutar indirimi 100.000 TL sınırını aşamaz.', 400);
    }

    const minOrder = payload.min_order_amount === '' || payload.min_order_amount == null ? 0 : Number(payload.min_order_amount);
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      throw createHttpError('Minimum sepet tutarı 0 veya daha büyük olmalıdır.', 400);
    }

    let maxUses = null;
    if (payload.max_uses !== '' && payload.max_uses != null) {
      const parsedMax = Number(payload.max_uses);
      if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1000000) {
        throw createHttpError('Kullanım limiti en az 1 tam sayı olmalıdır.', 400);
      }
      maxUses = parsedMax;
    }

    let expiresAt = null;
    if (typeof payload.expires_at === 'string' && payload.expires_at.trim()) {
      const cleanDate = payload.expires_at.trim();
      const parsedDate = new Date(cleanDate.includes('T') ? cleanDate : `${cleanDate}T23:59:59`);
      if (Number.isNaN(parsedDate.getTime())) {
        throw createHttpError('Geçerli bir son kullanma tarihi girin.', 400);
      }
      expiresAt = cleanDate;
    }

    const description = (typeof payload.description === 'string' ? payload.description.trim() : '').slice(0, 200);

    const dup = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = UPPER(?)').get(code);
    if (dup) throw createHttpError('Bu kupon kodu zaten mevcut.', 400);

    const info = db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, expires_at, active, description)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(code, discountType, Math.round(discountValue * 100) / 100, Math.round(minOrder * 100) / 100, maxUses, expiresAt, description);

    return db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(info.lastInsertRowid));
  },
  toggleCouponActive: (id, active) => {
    const numId = Number(id);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kupon numarası.', 400);
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(numId);
    if (!existing) throw createHttpError('Kupon bulunamadı.', 404);
    const nextActive = active === undefined ? (existing.active ? 0 : 1) : (active ? 1 : 0);
    db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(nextActive, numId);
    return db.prepare('SELECT * FROM coupons WHERE id = ?').get(numId);
  },
  deleteCoupon: (id) => {
    const numId = Number(id);
    if (!Number.isSafeInteger(numId) || numId <= 0) throw createHttpError('Geçersiz kupon numarası.', 400);
    const existing = db.prepare('SELECT id FROM coupons WHERE id = ?').get(numId);
    if (!existing) throw createHttpError('Kupon bulunamadı.', 404);
    db.prepare('DELETE FROM coupons WHERE id = ?').run(numId);
    return { deleted: true, id: numId };
  },
  validateCoupon: (rawCode, rawSubtotal) => {
    const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
    const subtotal = Number(rawSubtotal) || 0;
    if (!code) throw createHttpError('Lütfen bir kupon kodu girin.', 400);

    const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)').get(code);
    if (!coupon) throw createHttpError('Geçersiz kupon kodu.', 404);
    if (!coupon.active) throw createHttpError('Bu kupon şu anda aktif değil.', 400);

    if (coupon.expires_at) {
      const expDate = new Date(coupon.expires_at.includes('T') ? coupon.expires_at : `${coupon.expires_at}T23:59:59`);
      if (!Number.isNaN(expDate.getTime()) && Date.now() > expDate.getTime()) {
        throw createHttpError('Bu kuponun geçerlilik süresi dolmuş.', 400);
      }
    }

    if (coupon.max_uses != null && Number(coupon.used_count) >= Number(coupon.max_uses)) {
      throw createHttpError('Bu kuponun kullanım limiti dolmuştur.', 400);
    }

    if (subtotal < Number(coupon.min_order_amount || 0)) {
      throw createHttpError(`Bu kupon için en az ₺${Number(coupon.min_order_amount).toFixed(2)} sepet tutarı gerekir.`, 400);
    }

    const rawDiscount = coupon.discount_type === 'percent'
      ? subtotal * (Number(coupon.discount_value) / 100)
      : Number(coupon.discount_value);
    const discountAmount = Math.round(Math.min(subtotal, Math.max(0, rawDiscount)) * 100) / 100;
    const finalTotal = Math.round(Math.max(0, subtotal - discountAmount) * 100) / 100;

    return {
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        min_order_amount: coupon.min_order_amount,
        description: coupon.description
      },
      subtotal,
      discount_amount: discountAmount,
      final_total: finalTotal
    };
  },

  // ==========================================================================
  // CANLI SATIŞ & PERFORMANS ANALİTİĞİ (Dashboard Analytics)
  // ==========================================================================
  getAdminAnalytics: () => {
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(formatOrderRow);
    const figures = module.exports.getFigures();
    const usersCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
    const customerCount = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role != 'admin'").get().cnt;
    const reviewStats = db.prepare('SELECT COUNT(*) as cnt, COALESCE(ROUND(AVG(rating), 1), 0) as avg FROM reviews').get();
    const qcCount = db.prepare('SELECT COUNT(*) as cnt FROM qc_logs').get().cnt;
    const resinSum = db.prepare('SELECT COALESCE(SUM(amount), 0) as total_kg, COUNT(*) as cnt FROM inventory').get();
    const activeCoupons = db.prepare('SELECT COUNT(*) as cnt FROM coupons WHERE active = 1').get().cnt;

    const totalRevenue = Math.round(orders.reduce((s, o) => s + (Number(o.total_price) || 0), 0) * 100) / 100;
    const totalOrders = orders.length;
    const activeOrders = orders.filter(o => Number(o.current_stage_index) < 8).length;
    const completedOrders = orders.filter(o => Number(o.current_stage_index) >= 8).length;
    const avgOrderValue = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;
    const qcSuccessRate = totalOrders > 0
      ? Math.max(0, Math.min(100, Math.round(((totalOrders - Math.min(qcCount, totalOrders)) / totalOrders) * 1000) / 10))
      : 100;

    // Son 7 gün gelir ve sipariş sayısı
    const dayMap = new Map();
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
      dayMap.set(key, { date: key, label, revenue: 0, orders: 0 });
    }
    for (const o of orders) {
      if (!o.created_at) continue;
      const key = String(o.created_at).slice(0, 10);
      if (dayMap.has(key)) {
        const entry = dayMap.get(key);
        entry.revenue = Math.round((entry.revenue + (Number(o.total_price) || 0)) * 100) / 100;
        entry.orders += 1;
      }
    }
    const revenueByDay = [...dayMap.values()];

    // Kategori bazlı satış ve ürün dağılımı
    const figById = new Map(figures.map(f => [Number(f.id), f]));
    const figByName = new Map(figures.map(f => [f.name, f]));
    const catStats = new Map();
    for (const cat of Catalog.CATEGORIES) {
      catStats.set(cat, { category: cat, revenue: 0, units_sold: 0, catalog_count: 0 });
    }
    for (const f of figures) {
      if (!catStats.has(f.category)) catStats.set(f.category, { category: f.category, revenue: 0, units_sold: 0, catalog_count: 0 });
      catStats.get(f.category).catalog_count += 1;
    }

    const productSales = new Map();
    for (const o of orders) {
      const items = Array.isArray(o.items) ? o.items : [];
      for (const it of items) {
        const matched = (it.productId && figById.get(Number(it.productId))) || figByName.get(it.name);
        const cat = matched ? matched.category : 'Özel STL';
        if (!catStats.has(cat)) catStats.set(cat, { category: cat, revenue: 0, units_sold: 0, catalog_count: 0 });
        const lineRev = Number(it.lineTotal) || ((Number(it.price) || 0) * (Number(it.qty) || 1));
        const qty = Number(it.qty) || 1;
        catStats.get(cat).revenue = Math.round((catStats.get(cat).revenue + lineRev) * 100) / 100;
        catStats.get(cat).units_sold += qty;

        const pKey = matched ? matched.name : (it.name || 'Özel Model');
        const prev = productSales.get(pKey) || { name: pKey, category: cat, units_sold: 0, revenue: 0, avg_rating: matched ? Number(matched.avg_rating) || 0 : 0 };
        prev.units_sold += qty;
        prev.revenue = Math.round((prev.revenue + lineRev) * 100) / 100;
        productSales.set(pKey, prev);
      }
    }

    const revenueByCategory = [...catStats.values()].sort((a, b) => (b.revenue - a.revenue) || (b.catalog_count - a.catalog_count));
    const topSellingProducts = [...productSales.values()].sort((a, b) => (b.units_sold - a.units_sold) || (b.revenue - a.revenue)).slice(0, 5);
    const topRatedProducts = figures
      .filter(f => Number(f.review_count) > 0)
      .sort((a, b) => (Number(b.avg_rating) - Number(a.avg_rating)) || (Number(b.review_count) - Number(a.review_count)))
      .slice(0, 5)
      .map(f => ({ id: f.id, name: f.name, category: f.category, avg_rating: Number(f.avg_rating), review_count: Number(f.review_count) }));

    // 8 aşama dağılımı
    const stageDistribution = Array.from({ length: 8 }, (_, idx) => ({
      stage: idx + 1,
      count: orders.filter(o => Number(o.current_stage_index) === idx + 1).length
    }));

    return {
      kpis: {
        total_revenue: totalRevenue,
        total_orders: totalOrders,
        active_orders: activeOrders,
        completed_orders: completedOrders,
        avg_order_value: avgOrderValue,
        qc_success_rate: qcSuccessRate,
        qc_logs_count: Number(qcCount),
        resin_total_kg: Math.round((Number(resinSum.total_kg) || 0) * 10) / 10,
        resin_types_count: Number(resinSum.cnt) || 0,
        total_users: Number(usersCount),
        total_customers: Number(customerCount),
        total_reviews: Number(reviewStats.cnt),
        avg_store_rating: Number(reviewStats.avg) || 0,
        active_coupons: Number(activeCoupons)
      },
      revenue_by_day: revenueByDay,
      revenue_by_category: revenueByCategory,
      top_selling_products: topSellingProducts,
      top_rated_products: topRatedProducts,
      stage_distribution: stageDistribution
    };
  },

  // ==========================================================================
  // CANLI BİLDİRİM MERKEZİ (Notifications)
  // ==========================================================================
  getAdminNotifications: () => {
    const items = [];

    // 1. Tükenen & Kritik Stok Uyarıları
    const lowOrOut = db.prepare(`
      SELECT id, name, stock_qty, min_stock_threshold
      FROM figures
      WHERE COALESCE(stock_qty, 10) <= COALESCE(min_stock_threshold, 3)
      ORDER BY stock_qty ASC, id ASC
      LIMIT 15
    `).all();

    for (const f of lowOrOut) {
      const qty = Number(f.stock_qty) || 0;
      items.push({
        id: `stock_${f.id}_${qty}`,
        type: 'stock',
        severity: qty <= 0 ? 'critical' : 'warning',
        icon: qty <= 0 ? '🚨' : '⚠️',
        title: qty <= 0 ? `Stok Tükendi: ${f.name}` : `Kritik Stok: ${f.name}`,
        message: qty <= 0 ? 'Ürün 0 adede düştü ve vitrinde siparişe kapandı.' : `Kalan stok ${qty} adet (eşik: ≤ ${f.min_stock_threshold}).`,
        target_tab: 'stock',
        created_at: new Date().toISOString()
      });
    }

    // 2. Son Siparişler
    const recentOrders = db.prepare(`
      SELECT id, order_code, customer_name, item_name, total_price, current_stage_index, created_at
      FROM orders
      ORDER BY id DESC
      LIMIT 5
    `).all();
    for (const o of recentOrders) {
      items.push({
        id: `order_${o.id}_${o.current_stage_index}`,
        type: 'order',
        severity: 'info',
        icon: '📦',
        title: `Sipariş #${o.order_code}`,
        message: `${o.customer_name} · ${o.item_name} (Aşama ${o.current_stage_index}/8)`,
        target_tab: 'orders',
        created_at: o.created_at
      });
    }

    // 3. Son Müşteri Yorumları
    const recentReviews = db.prepare(`
      SELECT r.id, r.author_name, r.rating, r.created_at, f.name AS figure_name
      FROM reviews r
      LEFT JOIN figures f ON f.id = r.figure_id
      ORDER BY r.id DESC
      LIMIT 5
    `).all();
    for (const r of recentReviews) {
      items.push({
        id: `review_${r.id}`,
        type: 'review',
        severity: Number(r.rating) <= 2 ? 'warning' : 'info',
        icon: '⭐',
        title: `Yeni Yorum (${r.rating}/5): ${r.figure_name || 'Ürün'}`,
        message: `${r.author_name} yeni bir değerlendirme bıraktı.`,
        target_tab: 'reviews',
        created_at: r.created_at
      });
    }

    // 4. Limiti Dolan / Süresi Geçen Aktif Kuponlar
    const activeCoupons = db.prepare('SELECT * FROM coupons WHERE active = 1').all();
    for (const c of activeCoupons) {
      const limitHit = c.max_uses != null && Number(c.used_count) >= Number(c.max_uses);
      const expHit = c.expires_at && !Number.isNaN(new Date(`${c.expires_at}T23:59:59`).getTime()) && Date.now() > new Date(`${c.expires_at}T23:59:59`).getTime();
      if (limitHit || expHit) {
        items.push({
          id: `coupon_${c.id}_${limitHit ? 'lim' : 'exp'}`,
          type: 'coupon',
          severity: 'warning',
          icon: '🎟️',
          title: `Kupon ${c.code} ${limitHit ? 'Limiti Doldu' : 'Süresi Doldu'}`,
          message: limitHit ? `${c.used_count}/${c.max_uses} kullanıma ulaştı.` : `Son tarih (${c.expires_at}) geçti.`,
          target_tab: 'coupons',
          created_at: c.created_at
        });
      }
    }

    return {
      total_count: items.length,
      critical_count: items.filter(i => i.severity === 'critical').length,
      warning_count: items.filter(i => i.severity === 'warning').length,
      items
    };
  }
};
