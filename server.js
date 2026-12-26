/**
 * VOXIUM FULL-STACK BACKEND SERVER
 * Built-in Node.js HTTP Server with SQLite REST API
 * Port: 3000
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const db = require('./database');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

function getUploadDir() {
  return process.env.VOXIUM_UPLOAD_DIR
    ? path.resolve(process.env.VOXIUM_UPLOAD_DIR)
    : path.join(__dirname, 'assets');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const SESSION_COOKIE_NAME = 'voxium_sid';
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

function parseCookies(req) {
  const header = req.headers && req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try { out[key] = decodeURIComponent(val); } catch { out[key] = val; }
  }
  return out;
}

function getAuthUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  return db.getSessionUser(token);
}

function isSecureRequest(req) {
  const proto = req && req.headers && req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  return Boolean(req && req.socket && req.socket.encrypted);
}

function buildSessionCookie(token, req) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE_SEC}${secure}`;
}

function buildClearSessionCookie(req) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

// JSON Helper
function sendJSON(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function requireAdmin(req, res) {
  const user = getAuthUser(req);
  if (!user) {
    sendJSON(res, 401, { success: false, error: 'Bu işlem için yönetici girişi gerekiyor.' });
    return null;
  }
  if (user.role !== 'admin') {
    sendJSON(res, 403, { success: false, error: 'Bu işlem için yönetici yetkisi gerekiyor.' });
    return null;
  }
  return user;
}

// Body Parser Helper
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // CORS Preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  // ==========================================================================
  // REST API ENDPOINTS
  // ==========================================================================

  // 0. SAĞLIK KONTROLÜ (Health Check)
  if (pathname === '/api/health' && method === 'GET') {
    return sendJSON(res, 200, {
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      node: process.version
    });
  }

  // 1. ÜRÜNLER (Figures)
  if (pathname === '/api/figures' && method === 'GET') {
    const list = db.getFigures();
    return sendJSON(res, 200, list);
  }

  // 1.1 GÖRSEL YÜKLEME (Admin & Product Image Upload)
  if (pathname === '/api/upload-image' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const { filename, data } = await parseBody(req);
      if (!data || !filename) {
        return sendJSON(res, 400, { success: false, error: 'Eksik dosya verisi' });
      }

      // Base64 veri çözümleme
      const matches = typeof data === 'string' && data.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/);
      if (!matches) return sendJSON(res, 400, { error: 'PNG, JPG, WEBP veya GIF görseli yükleyin.' });
      const buffer = Buffer.from(matches[2], 'base64');
      if (!buffer.length || buffer.length > 8 * 1024 * 1024) return sendJSON(res, 400, { error: 'Görsel boyutu 8 MB sınırını aşıyor veya dosya boş.' });

      // Güvenli ve benzersiz dosya adı oluştur
      const safeBase = path.parse(path.basename(filename)).name.replace(/[^a-zA-Z0-9-]/g, '_').toLowerCase().slice(0, 80) || 'image';
      const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1];
      const uniqueName = `fig_${Date.now()}_${randomUUID().slice(0, 8)}_${safeBase}.${extension}`;
      const uploadDir = getUploadDir();
      fs.mkdirSync(uploadDir, { recursive: true });
      const savePath = path.join(uploadDir, uniqueName);

      fs.writeFileSync(savePath, buffer);

      return sendJSON(res, 200, {
        success: true,
        filename: uniqueName,
        url: `/assets/${uniqueName}`
      });
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // 1.1.5 YORUM FOTOĞRAFI YÜKLEME (Customer Review Photo Upload)
  if (pathname === '/api/upload-review-photo' && method === 'POST') {
    try {
      const { filename, data } = await parseBody(req);
      if (!data || !filename) {
        return sendJSON(res, 400, { success: false, error: 'Eksik fotoğraf verisi.' });
      }

      const matches = typeof data === 'string' && data.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/);
      if (!matches) {
        return sendJSON(res, 400, { success: false, error: 'Yalnızca PNG, JPG, WEBP veya GIF fotoğraf yükleyebilirsiniz.' });
      }

      const buffer = Buffer.from(matches[2], 'base64');
      if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
        return sendJSON(res, 400, { success: false, error: 'Her fotoğraf en fazla 5 MB olabilir ve boş olamaz.' });
      }

      const safeBase = path.parse(path.basename(String(filename))).name
        .replace(/[^a-zA-Z0-9-]/g, '_')
        .toLowerCase()
        .slice(0, 60) || 'photo';
      const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1];
      const uniqueName = `rev_${Date.now()}_${randomUUID().slice(0, 8)}_${safeBase}.${extension}`;
      const reviewDir = path.join(getUploadDir(), 'review-photos');
      fs.mkdirSync(reviewDir, { recursive: true });
      const savePath = path.join(reviewDir, uniqueName);

      fs.writeFileSync(savePath, buffer);

      return sendJSON(res, 200, {
        success: true,
        filename: uniqueName,
        url: `/assets/review-photos/${uniqueName}`
      });
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // 1.2 ÜRÜN DEĞERLENDİRME & YORUMLARI (Figure Reviews)
  const figureReviewsMatch = pathname.match(/^\/api\/figures\/([^/]+)\/reviews$/);
  if (figureReviewsMatch && method === 'GET') {
    const figId = Number(figureReviewsMatch[1]);
    if (!Number.isSafeInteger(figId) || figId <= 0) {
      return sendJSON(res, 400, { success: false, error: 'Geçersiz ürün numarası.' });
    }
    const payload = db.getReviewsByFigure(figId);
    if (!payload) {
      return sendJSON(res, 404, { success: false, error: 'Ürün bulunamadı.' });
    }
    return sendJSON(res, 200, payload);
  }

  if (figureReviewsMatch && method === 'POST') {
    try {
      const figId = Number(figureReviewsMatch[1]);
      const body = await parseBody(req);
      const result = db.addOrUpdateReview(figId, body);
      return sendJSON(res, result.updated ? 200 : 201, {
        success: true,
        updated: result.updated,
        review: result.review,
        summary: result.summary
      });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  if (pathname === '/api/reviews' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getAllReviews());
  }

  const singleReviewMatch = pathname.match(/^\/api\/reviews\/([^/]+)$/);
  if (singleReviewMatch && method === 'DELETE') {
    const reviewId = Number(singleReviewMatch[1]);
    if (!Number.isSafeInteger(reviewId) || reviewId <= 0) {
      return sendJSON(res, 400, { success: false, error: 'Geçersiz yorum numarası.' });
    }
    const existing = db.getReviewById(reviewId);
    if (!existing) {
      return sendJSON(res, 404, { success: false, error: 'Yorum bulunamadı.' });
    }
    const authUser = getAuthUser(req);
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    if (!isAdmin && existing.user_id !== null) {
      if (!authUser || Number(existing.user_id) !== Number(authUser.id)) {
        return sendJSON(res, 403, { success: false, error: 'Sadece kendi yorumunuzu silebilirsiniz.' });
      }
    }
    const result = db.deleteReview(reviewId);
    return sendJSON(res, 200, { success: true, summary: result.summary });
  }

  // 1.3 ÜRÜN STOK TAKİBİ (Stock Tracking)
  if (pathname === '/api/stock' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getStockOverview());
  }

  if (pathname === '/api/stock/movements' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    try {
      const figureId = parsedUrl.searchParams.get('figureId');
      const limit = parsedUrl.searchParams.get('limit');
      return sendJSON(res, 200, db.getStockMovements(figureId, limit));
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const figureStockMatch = pathname.match(/^\/api\/figures\/([^/]+)\/stock$/);
  if (figureStockMatch && (method === 'PUT' || method === 'POST')) {
    const adminUser = requireAdmin(req, res);
    if (!adminUser) return;
    try {
      const figId = Number(figureStockMatch[1]);
      const body = await parseBody(req);
      body.actor = body.actor || adminUser.name;
      const result = db.adjustFigureStock(figId, body);
      return sendJSON(res, 200, {
        success: true,
        figure: result.figure,
        movement: result.movement,
        overview: db.getStockOverview()
      });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  if (pathname === '/api/figures' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const newId = db.addFigure(body);
      return sendJSON(res, 201, { success: true, id: newId });
    } catch (err) {
      console.warn('⚠️ Ürün veritabanına eklenirken hata:', err.message);
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  if (pathname.startsWith('/api/figures/') && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    try {
      const id = Number(pathname.split('/')[3]);
      if (!Number.isSafeInteger(id) || id <= 0) return sendJSON(res, 400, { error: 'Geçersiz ürün numarası.' });
      const body = await parseBody(req);
      const figure = db.updateFigure(id, body);
      if (!figure) return sendJSON(res, 404, { error: 'Ürün bulunamadı.' });
      return sendJSON(res, 200, { success: true, figure });
    } catch (error) {
      return sendJSON(res, 400, { success: false, error: error.message });
    }
  }

  if (pathname.startsWith('/api/figures/') && method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const id = Number(pathname.split('/')[3]);
    db.deleteFigure(id);
    return sendJSON(res, 200, { success: true });
  }

  // 2. SİPARİŞLER (Orders)
  if (pathname === '/api/orders' && method === 'GET') {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return sendJSON(res, 200, []);
    }
    if (authUser.role === 'admin') {
      const userId = parsedUrl.searchParams.get('userId');
      const list = userId ? db.getOrdersByUser(Number(userId)) : db.getOrders();
      return sendJSON(res, 200, list);
    }
    return sendJSON(res, 200, db.getOrdersByUser(authUser.id));
  }

  if (pathname.startsWith('/api/orders/') && method === 'GET') {
    const code = pathname.split('/')[3];
    const ord = db.getOrderByCode(code);
    if (!ord) return sendJSON(res, 404, { error: 'Sipariş bulunamadı' });
    return sendJSON(res, 200, ord);
  }

  if (pathname === '/api/orders' && method === 'POST') {
    const body = await parseBody(req);
    const authUser = getAuthUser(req);
    if (authUser && !body.user_id) {
      body.user_id = authUser.id;
    }
    // Benzersiz kod oluştur (varsa koru)
    const orderCode = body.order_code || ('VX-' + Math.floor(1000 + Math.random() * 9000));
    body.order_code = orderCode;
    const newId = db.createOrder(body);
    const created = db.getOrderByCode(orderCode);
    return sendJSON(res, 201, { success: true, order: created });
  }

  if (pathname.includes('/advance') && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    const parts = pathname.split('/');
    const code = parts[3];
    const newStage = db.advanceOrderStage(code);
    return sendJSON(res, 200, { success: true, newStage });
  }

  if (pathname.includes('/stage') && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    const parts = pathname.split('/');
    const code = parts[3];
    const body = await parseBody(req);
    const newStage = db.setOrderStage(code, body.stage);
    return sendJSON(res, 200, { success: true, newStage });
  }

  if (pathname.startsWith('/api/orders/') && method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const code = pathname.split('/')[3];
    db.deleteOrder(code);
    return sendJSON(res, 200, { success: true });
  }

  // 3. KİMLİK DOĞRULAMA & TEK OTURUM (Authentication & SSO)
  if (pathname === '/api/auth/me' && method === 'GET') {
    const authUser = getAuthUser(req);
    return sendJSON(res, 200, {
      authenticated: Boolean(authUser),
      user: authUser || null
    });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const cookies = parseCookies(req);
    if (cookies[SESSION_COOKIE_NAME]) {
      db.deleteSession(cookies[SESSION_COOKIE_NAME]);
    }
    return sendJSON(res, 200, { success: true }, { 'Set-Cookie': buildClearSessionCookie(req) });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const { identifier, password } = await parseBody(req);
    const cleanId = (identifier || '').trim();
    const cleanPass = (password || '').trim();
    const user = db.getUserByIdentifier(cleanId);

    if (!user || !db.verifyPassword(cleanPass, user.password)) {
      return sendJSON(res, 401, { error: 'Kullanıcı adı / E-posta veya şifre hatalı!' });
    }

    const session = db.createSession(user.id);
    return sendJSON(res, 200, {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        interest: user.interest
      }
    }, { 'Set-Cookie': buildSessionCookie(session.token, req) });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await parseBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const name = (body.name || '').trim();
    const password = (body.password || '').trim();
    if (name.length < 2 || !email || password.length < 3) {
      return sendJSON(res, 400, { error: 'Lütfen ad, geçerli e-posta ve en az 3 karakterlik parola girin.' });
    }
    const existing = db.getUserByEmail(email);
    if (existing) {
      return sendJSON(res, 400, { error: 'Bu e-posta adresiyle zaten bir hesap var.' });
    }

    const newId = Number(db.createUser({ ...body, name, email, password, role: 'customer' }));
    const session = db.createSession(newId);
    return sendJSON(res, 201, {
      success: true,
      user: {
        id: newId,
        name,
        email,
        role: 'customer',
        interest: body.interest || 'Genel Koleksiyon'
      }
    }, { 'Set-Cookie': buildSessionCookie(session.token, req) });
  }

  // 4. YAZICI ÇİFTLİĞİ & ENVANTER
  if (pathname === '/api/printers' && method === 'GET') {
    return sendJSON(res, 200, db.getPrinters());
  }

  if (pathname === '/api/printers' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    db.addPrinter(body);
    return sendJSON(res, 201, { success: true });
  }

  if (pathname.startsWith('/api/printers/') && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    const id = pathname.split('/')[3];
    const { status, status_text, active_job } = await parseBody(req);
    db.updatePrinterStatus(id, status, status_text, active_job);
    return sendJSON(res, 200, { success: true });
  }

  if (pathname.startsWith('/api/printers/') && method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const id = pathname.split('/')[3];
    db.deletePrinter(id);
    return sendJSON(res, 200, { success: true });
  }

  if (pathname === '/api/inventory' && method === 'GET') {
    return sendJSON(res, 200, db.getInventory());
  }

  if (pathname.includes('/add-stock') && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const id = pathname.split('/')[3];
    const { amount } = await parseBody(req);
    db.addResinStock(id, amount || 1.0);
    return sendJSON(res, 200, { success: true });
  }

  // 5. QC LOGLARI
  if (pathname === '/api/qc-logs' && method === 'GET') {
    return sendJSON(res, 200, db.getQcLogs());
  }

  if (pathname === '/api/qc-logs' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = await parseBody(req);
    db.addQcLog(body);
    return sendJSON(res, 201, { success: true });
  }

  // 5.5 ANALİTİK & CANLI BİLDİRİMLER
  if (pathname === '/api/analytics' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getAdminAnalytics());
  }

  if (pathname === '/api/notifications' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getAdminNotifications());
  }

  // 5.6 MÜŞTERİ & EKİP YÖNETİMİ (CRM)
  if (pathname === '/api/users' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getUsersWithStats());
  }

  if (pathname === '/api/users' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const user = db.createUserByAdmin(body);
      return sendJSON(res, 201, { success: true, user });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const userRoleMatch = pathname.match(/^\/api\/users\/([^/]+)\/role$/);
  if (userRoleMatch && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const user = db.updateUserRole(userRoleMatch[1], body.role);
      return sendJSON(res, 200, { success: true, user });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const userPassMatch = pathname.match(/^\/api\/users\/([^/]+)\/password$/);
  if (userPassMatch && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const result = db.updateUserPassword(userPassMatch[1], body.password);
      return sendJSON(res, 200, { success: true, ...result });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const singleUserMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
  if (singleUserMatch && method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    try {
      const result = db.deleteUser(singleUserMatch[1]);
      return sendJSON(res, 200, { success: true, ...result });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  // 5.7 KUPON & İNDİRİM KODLARI (Coupons)
  if (pathname === '/api/coupons' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    return sendJSON(res, 200, db.getCoupons());
  }

  if (pathname === '/api/coupons' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const coupon = db.createCoupon(body);
      return sendJSON(res, 201, { success: true, coupon });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  if (pathname === '/api/coupons/validate' && method === 'POST') {
    try {
      const body = await parseBody(req);
      const result = db.validateCoupon(body.code, body.subtotal);
      return sendJSON(res, 200, { success: true, ...result });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const couponToggleMatch = pathname.match(/^\/api\/coupons\/([^/]+)\/toggle$/);
  if (couponToggleMatch && method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    try {
      const body = await parseBody(req);
      const coupon = db.toggleCouponActive(couponToggleMatch[1], body.active);
      return sendJSON(res, 200, { success: true, coupon });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  const singleCouponMatch = pathname.match(/^\/api\/coupons\/([^/]+)$/);
  if (singleCouponMatch && method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    try {
      const result = db.deleteCoupon(singleCouponMatch[1]);
      return sendJSON(res, 200, { success: true, ...result });
    } catch (err) {
      return sendJSON(res, err.statusCode || 400, { success: false, error: err.message });
    }
  }

  // 6. VERİTABANI GEZGİNİ (Database Overview)
  if (pathname === '/api/database/overview' && method === 'GET') {
    if (!requireAdmin(req, res)) return;
    try {
      const dbPath = process.env.VOXIUM_DB_PATH || path.join(__dirname, 'voxium.db');
      const stats = fs.statSync(dbPath);
      const tablesList = ['users', 'figures', 'orders', 'printers', 'inventory', 'qc_logs', 'reviews', 'stock_movements', 'coupons'];
      const data = {};
      const counts = {};

      tablesList.forEach(t => {
        try {
          let rows = db.db.prepare(`SELECT * FROM ${t} ORDER BY rowid DESC LIMIT 100`).all();
          if (t === 'users') {
            rows = rows.map(r => ({ ...r, password: '•••••••• (scrypt hash)' }));
          }
          data[t] = rows;
          counts[t] = db.db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get().c;
        } catch (e) {
          data[t] = [];
          counts[t] = 0;
        }
      });

      return sendJSON(res, 200, {
        file: dbPath,
        sizeBytes: stats.size,
        sizeKB: (stats.size / 1024).toFixed(1),
        nodeVersion: process.version,
        engine: 'SQLite (node:sqlite built-in)',
        counts,
        data
      });
    } catch (e) {
      return sendJSON(res, 500, { error: e.message });
    }
  }

  // 6.1 VERİTABANI GÜVENLİ İÇE AKTARIM (Admin-only Idempotent Snapshot Import)
  if (pathname === '/api/database/import' && method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const payload = await parseBody(req);
      const users = Array.isArray(payload.users) ? payload.users : [];
      const orders = Array.isArray(payload.orders) ? payload.orders : [];
      const reviews = Array.isArray(payload.reviews) ? payload.reviews : [];
      const stockMovements = Array.isArray(payload.stock_movements) ? payload.stock_movements : [];
      const figureStocks = Array.isArray(payload.figure_stocks) ? payload.figure_stocks : [];

      const imported = { users: 0, orders: 0, reviews: 0, stock_movements: 0, figure_stocks: 0 };
      const userIdMap = new Map();

      db.db.exec('BEGIN IMMEDIATE');
      try {
        const findUserByEmail = db.db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)');
        const insertUser = db.db.prepare(`
          INSERT INTO users (name, email, password, role, interest, created_at)
          VALUES (?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))
        `);

        for (const u of users) {
          if (!u || !u.email || !u.name || !u.password) continue;
          const existing = findUserByEmail.get(u.email);
          if (existing) {
            if (u.id != null) userIdMap.set(Number(u.id), Number(existing.id));
            continue;
          }
          const resIns = insertUser.run(
            u.name,
            u.email,
            u.password,
            u.role === 'admin' ? 'admin' : 'customer',
            u.interest || null,
            u.created_at || null
          );
          if (u.id != null) userIdMap.set(Number(u.id), Number(resIns.lastInsertRowid));
          imported.users++;
        }

        const findOrderByCode = db.db.prepare('SELECT id FROM orders WHERE order_code = ?');
        const insertOrder = db.db.prepare(`
          INSERT INTO orders (
            order_code, user_id, customer_name, item_name, specs, total_price,
            current_stage_index, assigned_printer, resin_type, eta, qc_status,
            items_json, coupon_code, discount_amount, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP), COALESCE(?, CURRENT_TIMESTAMP))
        `);

        for (const o of orders) {
          if (!o || !o.order_code || findOrderByCode.get(o.order_code)) continue;
          const mappedUserId = o.user_id != null && userIdMap.has(Number(o.user_id))
            ? userIdMap.get(Number(o.user_id))
            : null;
          insertOrder.run(
            o.order_code,
            mappedUserId,
            o.customer_name || 'Müşteri',
            o.item_name || 'Özel Figür',
            o.specs || '',
            Number(o.total_price) || 0,
            Number(o.current_stage_index) || 1,
            o.assigned_printer || null,
            o.resin_type || null,
            o.eta || null,
            o.qc_status || null,
            o.items_json || null,
            o.coupon_code || null,
            Number(o.discount_amount) || 0,
            o.created_at || null,
            o.updated_at || null
          );
          imported.orders++;
        }

        const findReview = db.db.prepare('SELECT id FROM reviews WHERE figure_id = ? AND author_name = ? AND comment = ?');
        const insertReview = db.db.prepare(`
          INSERT INTO reviews (
            figure_id, user_id, author_name, rating, comment, photos_json,
            verified_purchase, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, COALESCE(?, '[]'), ?, COALESCE(?, CURRENT_TIMESTAMP), COALESCE(?, CURRENT_TIMESTAMP))
        `);

        for (const r of reviews) {
          if (!r || !r.figure_id || !r.author_name || !r.comment) continue;
          if (findReview.get(r.figure_id, r.author_name, r.comment)) continue;
          const mappedUserId = r.user_id != null && userIdMap.has(Number(r.user_id))
            ? userIdMap.get(Number(r.user_id))
            : null;
          insertReview.run(
            Number(r.figure_id),
            mappedUserId,
            r.author_name,
            Number(r.rating) || 5,
            r.comment,
            r.photos_json || '[]',
            Number(r.verified_purchase) ? 1 : 0,
            r.created_at || null,
            r.updated_at || null
          );
          imported.reviews++;
        }

        const findMovement = db.db.prepare('SELECT id FROM stock_movements WHERE figure_id = ? AND delta = ? AND reason = ? AND created_at = ?');
        const insertMovement = db.db.prepare(`
          INSERT INTO stock_movements (figure_id, delta, previous_qty, new_qty, reason, note, actor, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))
        `);

        for (const m of stockMovements) {
          if (!m || !m.figure_id || m.delta == null || !m.reason) continue;
          if (m.created_at && findMovement.get(m.figure_id, m.delta, m.reason, m.created_at)) continue;
          insertMovement.run(
            Number(m.figure_id),
            Number(m.delta),
            Number(m.previous_qty) || 0,
            Number(m.new_qty) || 0,
            m.reason,
            m.note || '',
            m.actor || 'Admin',
            m.created_at || null
          );
          imported.stock_movements++;
        }

        const updateFigureStock = db.db.prepare('UPDATE figures SET stock_qty = ?, min_stock_threshold = ? WHERE id = ?');
        for (const fsRow of figureStocks) {
          if (!fsRow || !fsRow.id || fsRow.stock_qty == null) continue;
          updateFigureStock.run(Number(fsRow.stock_qty), Number(fsRow.min_stock_threshold) || 3, Number(fsRow.id));
          imported.figure_stocks++;
        }

        db.db.exec('COMMIT');
      } catch (innerErr) {
        db.db.exec('ROLLBACK');
        throw innerErr;
      }

      return sendJSON(res, 200, { success: true, imported });
    } catch (e) {
      return sendJSON(res, 400, { success: false, error: e.message });
    }
  }

  // ==========================================================================
  // STATİK DOSYA SUNUCUSU (Static File Serving)
  // ==========================================================================
  const publicFiles = new Set(['index.html', 'styles.css', 'script.js', 'productsData.js', 'product-gallery.js', 'catalog.js', 'admin.html', 'admin.css', 'admin.js', 'admin-product-editor.js', 'favicon.ico']);
  let filePath;
  try { filePath = path.resolve(__dirname, pathname === '/' ? 'index.html' : '.' + decodeURIComponent(pathname)); }
  catch { return sendJSON(res, 400, { error: 'Geçersiz dosya yolu.' }); }
  const relativePath = path.relative(__dirname, filePath).replace(/\\/g, '/');
  if (relativePath.startsWith('../') || path.isAbsolute(relativePath) || (!publicFiles.has(relativePath) && !relativePath.startsWith('assets/'))) {
    return sendJSON(res, 404, { error: 'Dosya bulunamadı.' });
  }

  // Kalıcı disk (VOXIUM_UPLOAD_DIR) tanımlıysa önce yüklenen dosyaları orada ara
  let resolvedFilePath = filePath;
  if (relativePath.startsWith('assets/') && process.env.VOXIUM_UPLOAD_DIR) {
    const uploadRoot = path.resolve(process.env.VOXIUM_UPLOAD_DIR);
    const uploadCandidate = path.resolve(uploadRoot, relativePath.slice('assets/'.length));
    const relUpload = path.relative(uploadRoot, uploadCandidate).replace(/\\/g, '/');
    if (!relUpload.startsWith('../') && !path.isAbsolute(relUpload) && fs.existsSync(uploadCandidate)) {
      resolvedFilePath = uploadCandidate;
    }
  }

  fs.stat(resolvedFilePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Sayfa Bulunamadı');
    }

    const ext = path.extname(resolvedFilePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(resolvedFilePath).pipe(res);
  });
});

if (require.main === module) {
  const dbDisplayPath = process.env.VOXIUM_DB_PATH || path.join(__dirname, 'voxium.db');
  server.listen(PORT, HOST, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 VOXIUM SERVER BAŞLATILDI!`);
    console.log(`📡 URL: http://localhost:${PORT} (bind: ${HOST})`);
    console.log(`🗄️ Veritabanı: SQLite (${dbDisplayPath})`);
    if (process.env.VOXIUM_UPLOAD_DIR) {
      console.log(`🖼️ Yükleme Dizini: ${path.resolve(process.env.VOXIUM_UPLOAD_DIR)}`);
    }
    console.log(`⚡ furkanizer, alperizer, ardaizer`);
    console.log(`======================================================\n`);
  });

  const shutdown = (signal) => {
    console.log(`\n🛑 ${signal} alındı, sunucu ve SQLite veritabanı güvenle kapatılıyor...`);
    server.close(() => {
      try { db.db.close(); } catch { }
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
module.exports = server;
