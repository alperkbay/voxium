/**
 * VOXIUM ADMIN & WORKSHOP DASHBOARD CONTROLLER
 * Full Workshop, Order & Inventory Management Engine
 */

// ============================================================================
// 0. SUNUCU TARAFLI KİMLİK DOĞRULAMA & TEK OTURUM (SSO AUTHENTICATION)
// ============================================================================
let currentAdminUser = null;

function formatAdminProfile(user) {
  const name = user.name || 'Yönetici';
  const initials = name
    .trim()
    .split(/\s+/)
    .map(p => p[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'AD';
  return {
    id: user.id,
    name,
    email: user.email,
    role: user.interest || 'Atölye Yöneticisi',
    accountRole: user.role,
    avatar: initials
  };
}

function applyLoggedInUser(user) {
  currentAdminUser = user;
  const avatarEl = $('#activeUserAvatar');
  const nameEl = $('#activeUserName');
  const roleEl = $('#activeUserRole');

  if (avatarEl) avatarEl.textContent = user.avatar;
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role;
}

async function checkAdminAuth() {
  const gateEl = $('#authGate');
  const appEl = $('#adminApp');

  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      if (data.authenticated && data.user && data.user.role === 'admin') {
        const profile = formatAdminProfile(data.user);
        applyLoggedInUser(profile);
        localStorage.setItem('voxium-customer-auth', JSON.stringify(data.user));
        if (gateEl) gateEl.hidden = true;
        if (appEl) appEl.style.display = 'flex';
        return true;
      }
    }
  } catch (e) { }

  // Yetkili yönetici oturumu yok -> giriş kapısını göster
  localStorage.removeItem('voxium-admin-auth');
  currentAdminUser = null;
  if (gateEl) gateEl.hidden = false;
  if (appEl) appEl.style.display = 'none';
  return false;
}

async function handleLogin(identifier, password) {
  const idClean = (identifier || '').trim();
  const passClean = (password || '').trim();
  const errorEl = $('#authErrorMsg');
  const submitBtn = $('#loginSubmitBtn');

  if (errorEl) errorEl.hidden = true;
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Doğrulanıyor...'; }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ identifier: idClean, password: passClean })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.success || !data.user) {
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = `❌ ${data.error || 'Geçersiz kullanıcı adı veya parola!'}`;
      }
      return false;
    }

    if (data.user.role !== 'admin') {
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = '❌ Bu panel yalnızca yönetici (admin) hesaplarına açıktır.';
      }
      return false;
    }

    const profile = formatAdminProfile(data.user);
    localStorage.setItem('voxium-customer-auth', JSON.stringify(data.user));
    applyLoggedInUser(profile);

    $('#authGate').hidden = true;
    $('#adminApp').style.display = 'flex';

    toast(`👋 Hoş geldiniz, ${profile.name}!`);
    initAdmin();
    return true;
  } catch {
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent = '❌ Sunucuya ulaşılamadı. Lütfen sunucunun çalıştığından emin olun.';
    }
    return false;
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Güvenli Giriş Yap 🔐'; }
  }
}

async function handleLogout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } catch { }
  localStorage.removeItem('voxium-admin-auth');
  localStorage.removeItem('voxium-customer-auth');
  currentAdminUser = null;
  const gateEl = $('#authGate');
  const appEl = $('#adminApp');
  if (gateEl) gateEl.hidden = false;
  if (appEl) appEl.style.display = 'none';
  toast('🔒 Oturum başarıyla kapatıldı.');
}

// ============================================================================
// 1. VERİ YAPILARI & LOCALSTORAGE ENTEGRASYONU
// ============================================================================
const DEFAULT_PRODUCTS = (typeof VOXIUM_PRODUCTS !== 'undefined' && Array.isArray(VOXIUM_PRODUCTS))
  ? VOXIUM_PRODUCTS
  : ((typeof window !== 'undefined' && Array.isArray(window.VOXIUM_PRODUCTS)) ? window.VOXIUM_PRODUCTS : []);

const DEFAULT_ORDERS = [];

const DEFAULT_PRINTERS = [
  {
    id: 'p1',
    name: 'Elegoo Saturn 4 Ultra #01',
    tech: '12K Mono LCD SLA',
    status: 'printing',
    statusText: 'Baskıda (%74)',
    activeJob: '#VX-4401 Siber Kaşif',
    resinTank: '85%',
    temp: '24.8°C'
  },
  {
    id: 'p2',
    name: 'Elegoo Saturn 4 Ultra #02',
    tech: '12K Mono LCD SLA',
    status: 'printing',
    statusText: 'Baskıda (%92)',
    activeJob: '#VX-1082 Gölge Ejderhası',
    resinTank: '62%',
    temp: '25.1°C'
  },
  {
    id: 'p3',
    name: 'Phrozen Sonic Mega 8K',
    tech: '8K Büyük Hacim SLA',
    status: 'printing',
    statusText: 'Baskıda (%38)',
    activeJob: '#VX-3105 Valkyrie Büstü',
    resinTank: '90%',
    temp: '23.5°C'
  },
  {
    id: 'p4',
    name: 'Formlabs Form 4 SLA',
    tech: 'LFD Endüstriyel Reçine',
    status: 'idle',
    statusText: 'Hazır / Boşta',
    activeJob: 'Yeni İş Bekleniyor',
    resinTank: '95%',
    temp: '26.0°C'
  }
];

const DEFAULT_RESINS = [
  { id: 'r1', name: 'Siraya Tech Fast 8K', type: 'Navy Grey (Tough)', amount: 4.5, total: 6.0 },
  { id: 'r2', name: 'Formlabs Tough 2000', type: 'Mühendislik Reçinesi', amount: 3.2, total: 4.0 },
  { id: 'r3', name: 'Anycubic High Clear', type: 'Saydam Efekt Reçinesi', amount: 1.8, total: 3.0 },
  { id: 'r4', name: 'Phrozen Aqua 8K', type: 'Ultra Detay Heykel Reçinesi', amount: 5.0, total: 8.0 }
];

const DEFAULT_QC_LOGS = [];

const STAGE_NAMES = {
  1: '1. Dosya & Dilimleme',
  2: '2. Kuyrukta Bekliyor',
  3: '3. 3D Baskı Aşamasında',
  4: '4. IPA Yıkama & UV Kür',
  5: '5. Destek & Zımpara',
  6: '6. Astar & Boyama',
  7: '7. Kalite Kontrol (QC)',
  8: '8. Kargolandı'
};

// Eski demo/mock verileri önbellekten temizle
let storedOrders = JSON.parse(localStorage.getItem('voxium-orders') || 'null');
if (storedOrders && storedOrders.some(o => o.orderId === 'VX-1082' || o.orderId === 'VX-4401')) {
  localStorage.removeItem('voxium-orders');
  storedOrders = null;
}

let storedQc = JSON.parse(localStorage.getItem('voxium-qc-logs') || 'null');
if (storedQc && storedQc.some(q => q.orderId === 'VX-1082')) {
  localStorage.removeItem('voxium-qc-logs');
  storedQc = null;
}

// State
const Catalog = VOXIUM_CATALOG;
const storedProducts = JSON.parse(localStorage.getItem('voxium-products') || 'null');
let products = (storedProducts && storedProducts.length >= DEFAULT_PRODUCTS.length && DEFAULT_PRODUCTS.length > 0) ? storedProducts : DEFAULT_PRODUCTS;
products = repairVoxiumProducts(products);
let orders = storedOrders || DEFAULT_ORDERS;
let printers = JSON.parse(localStorage.getItem('voxium-printers') || 'null') || DEFAULT_PRINTERS;
let resins = JSON.parse(localStorage.getItem('voxium-resins') || 'null') || DEFAULT_RESINS;
let qcLogs = storedQc || DEFAULT_QC_LOGS;

// Gerçek Veritabanı (SQLite REST API) Entegrasyonu
async function loadDataFromAPI() {
  try {
    const [figRes, ordRes, printRes, invRes, qcRes] = await Promise.all([
      fetch('/api/figures').catch(() => null),
      fetch('/api/orders').catch(() => null),
      fetch('/api/printers').catch(() => null),
      fetch('/api/inventory').catch(() => null),
      fetch('/api/qc-logs').catch(() => null)
    ]);

    if (figRes && figRes.ok) {
      const dbFigures = await figRes.json();
      if (Array.isArray(dbFigures) && dbFigures.length > 0) {
        products = dbFigures.map(f => ({
          id: f.id,
          name: f.name,
          category: f.category,
          basePrice: f.base_price,
          image: f.image,
          desc: f.description,
          defaultScale: f.default_scale,
          resin: f.resin_type,
          badge: f.badge,
          specs: f.specs,
          stockQty: f.stock_qty != null ? Number(f.stock_qty) : 10,
          minStockThreshold: f.min_stock_threshold != null ? Number(f.min_stock_threshold) : 3,
          details: Catalog.details(f)
        }));
      }
    }

    if (ordRes && ordRes.ok) {
      const dbOrders = await ordRes.json();
      if (Array.isArray(dbOrders)) {
        orders = dbOrders.map(o => ({
          orderId: o.order_code,
          itemName: o.item_name,
          specs: o.specs,
          stageIndex: o.current_stage_index,
          printer: o.assigned_printer,
          resin: o.resin_type,
          eta: o.eta,
          qcStatus: o.qc_status,
          customer: o.customer_name,
          price: o.total_price,
          items: o.items || []
        }));
      }
    }

    if (printRes && printRes.ok) {
      const dbPrinters = await printRes.json();
      if (Array.isArray(dbPrinters) && dbPrinters.length > 0) {
        printers = dbPrinters.map(p => ({
          id: p.id,
          name: p.name,
          tech: p.tech,
          status: p.status,
          statusText: p.status_text,
          activeJob: p.active_job,
          resinTank: p.resin_tank,
          temp: p.temp
        }));
        populatePrinterSelects();
      }
    }

    if (invRes && invRes.ok) {
      const dbInv = await invRes.json();
      if (Array.isArray(dbInv) && dbInv.length > 0) {
        resins = dbInv.map(r => ({
          id: r.id,
          name: r.name,
          type: r.resin_type,
          amount: r.amount,
          total: r.total
        }));
      }
    }

    if (qcRes && qcRes.ok) {
      const dbQc = await qcRes.json();
      if (Array.isArray(dbQc)) {
        qcLogs = dbQc.map(q => ({
          id: 'qc_' + q.id,
          orderId: q.order_code,
          issue: q.issue,
          action: q.action_taken,
          result: q.result
        }));
      }
    }

    saveAll();
    renderDashboard();
    renderOrdersTable();
    renderAdminKanban();
    renderPrinters();
    renderResins();
    renderAdminProducts();
    renderQcLogs();
  } catch (e) {
    console.log('SQLite REST API henüz aktif değil veya çevrimdışı, yerel depolama kullanılıyor.');
  }
}

function saveAll() {
  localStorage.setItem('voxium-products', JSON.stringify(products));
  localStorage.setItem('voxium-orders', JSON.stringify(orders));
  localStorage.setItem('voxium-printers', JSON.stringify(printers));
  localStorage.setItem('voxium-resins', JSON.stringify(resins));
  localStorage.setItem('voxium-qc-logs', JSON.stringify(qcLogs));
}

// Format Helper
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const money = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n);

function toast(msg) {
  const el = $('#adminToast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.adminToastTimer);
  window.adminToastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

// Canlı Saat
function updateClock() {
  const now = new Date();
  $('#currentTime').textContent = now.toLocaleTimeString('tr-TR');
}
setInterval(updateClock, 1000);
updateClock();

// ============================================================================
// 2. TAB NAVİGASYON YÖNETİMİ
// ============================================================================
const tabTitles = {
  'dashboard': { title: 'Atölye Kontrol Merkezi', bread: 'Yönetim Paneli / Genel Bakış' },
  'orders': { title: 'Sipariş & Üretim Biletleri', bread: 'Yönetim Paneli / Sipariş Yönetimi' },
  'kanban': { title: '8 Aşamalı Üretim Hattı (Kanban)', bread: 'Yönetim Paneli / Atölye Hattı' },
  'printers': { title: 'Yazıcı Çiftliği & Reçine Envanteri', bread: 'Yönetim Paneli / Makine Parkuru' },
  'products': { title: 'Ürün & Koleksiyon Kataloğu', bread: 'Yönetim Paneli / Ürünler' },
  'stock': { title: 'Ürün Stok Takibi & Envanter', bread: 'Yönetim Paneli / Stok Takibi' },
  'qc-breakage': { title: 'Kalite Kontrol & Kırılma Günlüğü', bread: 'Yönetim Paneli / QC Protokolü' },
  'reviews': { title: 'Müşteri Yorum & Puan Yönetimi', bread: 'Yönetim Paneli / Değerlendirmeler' },
  'customers': { title: 'Müşteri & Ekip Yönetimi (CRM)', bread: 'Yönetim Paneli / Müşteriler & Ekip' },
  'coupons': { title: 'Kupon & İndirim Kodu Yönetimi', bread: 'Yönetim Paneli / Kuponlar' },
  'database': { title: 'SQLite İlişkisel Veritabanı Gezgini', bread: 'Yönetim Paneli / voxium.db' }
};

function switchTab(tabId) {
  $$('.sidebar-nav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  $$('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${tabId}`));

  const meta = tabTitles[tabId] || { title: 'Yönetim Paneli', bread: 'Voxium Studio' };
  $('#pageTitle').textContent = meta.title;
  $('#pageBreadcrumb').textContent = meta.bread;

  if (tabId === 'database') {
    renderDatabaseViewer();
    return;
  }
  if (tabId === 'reviews') {
    loadAdminReviews();
    return;
  }
  if (tabId === 'stock') {
    loadAdminStock();
    return;
  }
  if (tabId === 'customers') {
    loadAdminCustomers();
    return;
  }
  if (tabId === 'coupons') {
    loadAdminCoupons();
    return;
  }
  if (tabId === 'dashboard') {
    loadAdminAnalytics();
  }

  // Yeniden render
  renderDashboard();
  renderOrdersTable();
  renderAdminKanban();
  renderPrinters();
  renderResins();
  renderAdminProducts();
  renderQcLogs();
}

$('.sidebar-nav').addEventListener('click', e => {
  const item = e.target.closest('.nav-item');
  if (item) switchTab(item.dataset.tab);
});

document.addEventListener('click', e => {
  const go = e.target.closest('[data-go-tab]');
  if (go) switchTab(go.dataset.goTab);
});

// Mobil Sidebar Aç/Kapat
$('#adminMenuToggle').addEventListener('click', () => {
  $('.admin-sidebar').classList.toggle('open');
});

// ============================================================================
// 3. GENEL BAKIŞ & KPI HESAPLAMALARI
// ============================================================================
function renderDashboard() {
  // Ciro
  const totalRevenue = orders.reduce((sum, o) => sum + (o.price || 450), 0);
  $('#kpiRevenue').textContent = money(totalRevenue);

  // Aktif Üretimdekiler (Aşama 1..7)
  const activeCount = orders.filter(o => o.stageIndex < 8).length;
  $('#kpiActivePrints').textContent = activeCount;

  // Reçine Miktarı
  const totalResin = resins.reduce((sum, r) => sum + r.amount, 0).toFixed(1);
  $('#kpiResinStatus').textContent = `${totalResin} kg`;

  // Badge
  $('#orderBadgeCount').textContent = orders.length;

  // Son Siparişler Tablosu (5 adet)
  const recentOrders = orders.slice(0, 5);
  $('#dashOrdersTable').innerHTML = recentOrders.map(o => `
    <tr>
      <td><span class="t-id">#${o.orderId}</span></td>
      <td><strong>${o.itemName}</strong><br><small style="color:var(--text-dim)">${o.customer || 'Müşteri'}</small></td>
      <td><span class="t-badge ${o.stageIndex === 8 ? 'done' : 'active'}">${STAGE_NAMES[o.stageIndex] || 'Aşama ' + o.stageIndex}</span></td>
      <td><code>${o.printer}</code></td>
      <td>
        <button class="t-action-btn" data-advance="${o.orderId}">İlerlet →</button>
      </td>
    </tr>
  `).join('');

  // Yazıcı Çiftliği Özet
  $('#dashFarmStatus').innerHTML = printers.map(p => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:var(--panel-elevated); border-radius:8px; margin-bottom:8px;">
      <div>
        <strong>${p.name}</strong><br>
        <small style="color:var(--text-muted)">${p.activeJob}</small>
      </div>
      <div style="text-align:right">
        <span class="t-badge ${p.status === 'printing' ? 'active' : 'done'}">${p.statusText}</span><br>
        <small style="color:var(--text-dim); font-family:var(--font-mono)">Tank: ${p.resinTank}</small>
      </div>
    </div>
  `).join('');
}

// ============================================================================
// 4. SİPARİŞ YÖNETİMİ
// ============================================================================
function renderOrdersTable() {
  const search = $('#orderSearchInput').value.trim().toLowerCase();
  const filter = $('#orderStageFilter').value;

  let filtered = [...orders];

  if (filter !== 'all') {
    filtered = filtered.filter(o => o.stageIndex === Number(filter));
  }

  if (search) {
    filtered = filtered.filter(o => 
      o.orderId.toLowerCase().includes(search) ||
      (o.customer && o.customer.toLowerCase().includes(search)) ||
      o.itemName.toLowerCase().includes(search)
    );
  }

  const tbody = $('#ordersFullTable');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-dim)">Kriterlere uygun sipariş bulunamadı.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(o => {
    const isStl = o.orderId.includes('STL') || (o.specs && o.specs.includes('STL')) || Boolean(o.uploaded_file);
    const mainItem = (o.items && o.items[0]) ? o.items[0] : null;
    const thumbImg = o.uploaded_image || (mainItem && mainItem.image) || 'dragon.webp';

    return `
      <tr>
        <td>
          <span class="t-id">#${o.orderId}</span>
          ${isStl ? '<br><span style="font-size:9.5px; background:rgba(52,211,153,0.15); color:#34d399; padding:1px 5px; border-radius:3px; font-weight:700;">📐 3D STL</span>' : ''}
        </td>
        <td><strong>${o.customer || 'İsimsiz Müşteri'}</strong></td>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:36px; height:36px; border-radius:6px; overflow:hidden; background:#1b122c; border:1px solid var(--border-subtle); flex-shrink:0; display:grid; place-items:center;">
              ${isStl && !o.uploaded_image ? '<span style="font-size:18px;">📐</span>' : `<img src="${o.uploaded_image || 'assets/' + thumbImg}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='assets/dragon.webp'">`}
            </div>
            <div>
              <strong>${o.itemName}</strong><br>
              <small style="color:var(--text-muted)">${o.specs}</small>
            </div>
          </div>
        </td>
        <td>
          <span class="t-badge ${o.stageIndex === 8 ? 'done' : 'active'}">
            ${STAGE_NAMES[o.stageIndex] || 'Aşama ' + o.stageIndex}
          </span>
        </td>
        <td><code>${o.printer}</code></td>
        <td><small style="font-family:var(--font-mono)">${o.eta}</small></td>
        <td>
          <div style="display:flex; gap:6px; align-items:center;">
            <button class="t-action-btn" data-view-order="${o.orderId}" style="background:rgba(200,162,106,0.12); border-color:rgba(200,162,106,0.34); color:#d8b580;" title="Fotoğraf & 3D Modeli İncele">👁️ İncele</button>
            ${o.stageIndex < 8 ? `
              <button class="t-action-btn" data-advance="${o.orderId}" title="Sonraki Aşamaya Geçir">İlerlet →</button>
            ` : `
              <span style="color:var(--emerald); font-size:11px; font-weight:700">✓</span>
            `}
            <button class="t-del-btn" data-delete-order="${o.orderId}" title="Siparişi İptal Et / Sil">✕</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

$('#orderSearchInput').addEventListener('input', renderOrdersTable);
$('#orderStageFilter').addEventListener('change', renderOrdersTable);

// Siparişi İlerlet & Sil
document.addEventListener('click', e => {
  const advBtn = e.target.closest('[data-advance]');
  if (advBtn) {
    const ordId = advBtn.dataset.advance;
    const ord = orders.find(o => o.orderId === ordId);
    if (ord && ord.stageIndex < 8) {
      ord.stageIndex += 1;
      if (ord.stageIndex === 8) {
        ord.eta = 'Kargoya Teslim Edildi ✓';
        ord.qcStatus = 'Sevkiyat öncesi 5 maddelik QC onaylandı ✓';
      }
      saveAll();
      renderDashboard();
      renderOrdersTable();
      renderAdminKanban();
      toast(`⚙️ #${ord.orderId} "${STAGE_NAMES[ord.stageIndex]}" aşamasına geçirildi!`);
      fetch(`/api/orders/${ord.orderId}/advance`, { method: 'PUT' }).catch(() => {});
    }
    return;
  }

  const viewBtn = e.target.closest('[data-view-order]');
  if (viewBtn) {
    openViewOrderModal(viewBtn.dataset.viewOrder);
    return;
  }

  const delBtn = e.target.closest('[data-delete-order]');
  if (delBtn) {
    const ordId = delBtn.dataset.deleteOrder;
    if (confirm(`#${ordId} numaralı siparişi silmek istediğinize emin misiniz?`)) {
      orders = orders.filter(o => o.orderId !== ordId);
      saveAll();
      renderDashboard();
      renderOrdersTable();
      renderAdminKanban();
      toast(`🗑️ #${ordId} silindi.`);
      fetch(`/api/orders/${ordId}`, { method: 'DELETE' }).catch(() => {});
    }
    return;
  }
});

// ============================================================================
// 4.5. SİPARİŞ & 3D MODEL İNCELEME MODALI
// ============================================================================
let viewingOrderId = null;

function openViewOrderModal(orderId) {
  const ord = orders.find(o => o.orderId === orderId);
  if (!ord) return;
  viewingOrderId = orderId;

  const isStl = ord.orderId.includes('STL') || (ord.specs && ord.specs.includes('STL')) || Boolean(ord.uploaded_file);

  if ($('#voTypeTag')) {
    $('#voTypeTag').textContent = isStl ? 'ÖZEL 3D STL / CAD BASKISI' : 'KATALOG FİGÜR SİPARİŞİ';
    $('#voTypeTag').style.color = isStl ? '#66b892' : '#d8b580';
  }
  if ($('#voOrderTitle')) $('#voOrderTitle').textContent = `#${ord.orderId} — ${ord.itemName}`;

  // 1. Sol Önizleme Kutusu (Görsel veya 3D CAD Modeli)
  const previewBox = $('#voPreviewBox');
  const mainItem = (ord.items && ord.items[0]) ? ord.items[0] : null;
  const imgUrl = ord.uploaded_image || (mainItem && mainItem.image) || 'dragon.webp';
  const fileName = ord.uploaded_file || (mainItem && mainItem.uploaded_file) || (isStl ? 'ozel_model.stl' : '');
  const fileSize = ord.file_size || (mainItem && mainItem.file_size) || '24.5 MB';

  if (previewBox) {
    if (ord.uploaded_image) {
      // Müşterinin yüklediği gerçek fotoğraf
      previewBox.innerHTML = `
        <div style="width:100%; text-align:left; font-size:11px; color:#34d399; font-weight:700;">📸 MÜŞTERİNİN YÜKLEDİĞİ FOTOĞRAF</div>
        <img src="${ord.uploaded_image}" class="vo-preview-img" alt="Yüklenen Görsel">
        <small style="color:var(--text-muted); font-size:11.5px; line-height:1.4;">Müşteri bu görselin heykel modellemesini ve 3D SLA baskısını talep etti.</small>
      `;
    } else if (isStl) {
      // 3D CAD STL Kartı
      previewBox.innerHTML = `
        <div class="vo-cad-card">
          <div class="vo-cad-icon">📐</div>
          <div class="vo-cad-title">${fileName || 'ozel_model.stl'}</div>
          <div class="vo-cad-meta">Format: Stereolithography (STL / SLA Mesh)</div>
          <div class="vo-cad-meta" style="color:#34d399; font-weight:700;">Geometri: Watertight (Manifold) ✓</div>
          <div class="vo-cad-meta">Dosya Boyutu: ${fileSize}</div>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:6px; padding:6px 10px; width:100%; font-size:11px; color:var(--text-dim); text-align:left;">
            Katman: 0.02mm Mikron<br>
            Dilimleme: Chitubox / Lychee Uyumlu
          </div>
          <button type="button" class="btn primary small" style="margin-top:8px; width:100%;" onclick="simulateStlDownload('${fileName || 'model.stl'}')">
            📥 STL Dosyasını CAD İstasyonuna İndir
          </button>
        </div>
      `;
    } else {
      // Katalog figür görseli
      previewBox.innerHTML = `
        <img src="assets/${imgUrl}" class="vo-preview-img" alt="${ord.itemName}" onerror="this.src='assets/dragon.webp'">
        <div style="font-size:12.5px; color:#fff; font-weight:700; margin-top:4px;">${ord.itemName}</div>
        <small style="color:var(--text-muted); font-size:11px;">Voxium Orijinal Koleksiyon Figürü</small>
      `;
    }
  }

  // 2. Sağ Detay Alanı
  if ($('#voCustomerName')) $('#voCustomerName').textContent = ord.customer || 'İsimsiz Müşteri';
  if ($('#voCustomerEmail')) $('#voCustomerEmail').textContent = ord.customer_email || 'Kayıtlı E-posta (Profilde)';
  if ($('#voPrinter')) $('#voPrinter').textContent = ord.printer || 'Elegoo Saturn 4 Ultra #01';
  if ($('#voResin')) $('#voResin').textContent = ord.resin || '8K Tough Gri Reçine';
  if ($('#voStageBadge')) {
    $('#voStageBadge').textContent = STAGE_NAMES[ord.stageIndex] || `Aşama ${ord.stageIndex}`;
    $('#voStageBadge').className = `t-badge ${ord.stageIndex === 8 ? 'done' : 'active'}`;
  }
  if ($('#voPrice')) $('#voPrice').textContent = money(ord.price || 499);
  if ($('#voSpecs')) $('#voSpecs').textContent = ord.specs || 'Standart üretim';

  // Notlar / Link
  const notes = ord.customer_notes || (mainItem && mainItem.customer_notes) || '';
  if ($('#voNotesWrap') && $('#voNotes')) {
    if (notes || isStl) {
      $('#voNotesWrap').style.display = 'flex';
      $('#voNotes').textContent = notes ? notes : (isStl ? 'Müşteri STL dosyasını doğrudan arayüzden yükledi.' : 'Özel not bulunmuyor.');
    } else {
      $('#voNotesWrap').style.display = 'none';
    }
  }

  // Aşama select kutusunu senkronize et
  if ($('#voStageSelect')) $('#voStageSelect').value = String(ord.stageIndex);

  openModal('modalViewOrder');
}

// Modal içinden aşama güncelleme
$('#voUpdateStageBtn')?.addEventListener('click', () => {
  if (!viewingOrderId) return;
  const ord = orders.find(o => o.orderId === viewingOrderId);
  if (!ord) return;

  const newStage = Number($('#voStageSelect').value);
  ord.stageIndex = newStage;
  if (ord.stageIndex === 8) {
    ord.eta = 'Kargoya Teslim Edildi ✓';
    ord.qcStatus = 'Sevkiyat öncesi 5 maddelik QC onaylandı ✓';
  }
  saveAll();
  renderDashboard();
  renderOrdersTable();
  renderAdminKanban();
  if ($('#voStageBadge')) {
    $('#voStageBadge').textContent = STAGE_NAMES[ord.stageIndex];
    $('#voStageBadge').className = `t-badge ${ord.stageIndex === 8 ? 'done' : 'active'}`;
  }
  toast(`⚙️ #${ord.orderId} "${STAGE_NAMES[ord.stageIndex]}" aşamasına güncellendi!`);
  fetch(`/api/orders/${ord.orderId}/advance`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage: newStage })
  }).catch(() => {});
});

// Modal içinden doğrudan QC muayene kaydı açma
$('#voOpenQcBtn')?.addEventListener('click', () => {
  closeModal('modalViewOrder');
  switchTab('qc-breakage');
  openModal('modalNewQcLog');
  if ($('#newQcOrderId')) $('#newQcOrderId').value = viewingOrderId || '';
});

window.simulateStlDownload = function(fileName) {
  toast(`📥 "${fileName}" 3D CAD dilimleme istasyonuna indiriliyor...`);
};

// ============================================================================
// 5. KANBAN ÜRETİM HATTI (ADMIN)
// ============================================================================
const ADMIN_KANBAN_COLS = [
  { id: 'c1', title: '1. Dosya & Dilimleme', stages: [1, 2], color: 'var(--cyan)' },
  { id: 'c2', title: '2. 3D SLA Baskı & Yıkama', stages: [3, 4], color: 'var(--purple)' },
  { id: 'c3', title: '3. Destek Söküm & Boyama', stages: [5, 6], color: 'var(--amber)' },
  { id: 'c4', title: '4. QC Muayene & Kargo', stages: [7, 8], color: 'var(--emerald)' }
];

function renderAdminKanban() {
  const board = $('#adminKanbanBoard');
  board.innerHTML = ADMIN_KANBAN_COLS.map(col => {
    const colOrders = orders.filter(o => col.stages.includes(o.stageIndex));

    return `
      <div class="kanban-col-admin">
        <div class="k-head">
          <span class="k-title" style="color:${col.color}">● ${col.title}</span>
          <span class="k-badge">${colOrders.length} İş</span>
        </div>
        <div class="k-body">
          ${colOrders.map(o => {
            const isStl = o.orderId.includes('STL') || (o.specs && o.specs.includes('STL')) || Boolean(o.uploaded_file);
            return `
            <div class="k-card">
              <div class="kc-head">
                <span class="t-id">#${o.orderId}</span>
                <span class="t-badge ${o.stageIndex === 8 ? 'done' : 'active'}">Aşama ${o.stageIndex}</span>
              </div>
              <div class="kc-item" style="display:flex; align-items:center; gap:6px;">
                ${isStl ? '<span style="color:#34d399;">📐</span>' : '<span>🎨</span>'}
                <span>${o.itemName}</span>
              </div>
              <div class="kc-details">${o.specs}</div>
              <div class="kc-foot">
                <small style="color:var(--text-dim)">${o.printer}</small>
                <div style="display:flex; gap:4px; align-items:center;">
                  <button class="t-action-btn" data-view-order="${o.orderId}" style="background:rgba(200,162,106,0.12); border-color:rgba(200,162,106,0.34); color:#d8b580; font-size:11px; padding:3px 8px;" title="Model & Fotoğraf İncele">👁️ İncele</button>
                  ${o.stageIndex < 8 ? `
                    <button class="t-action-btn" data-advance="${o.orderId}">İlerlet →</button>
                  ` : `
                    <span style="color:var(--emerald); font-size:10px; font-weight:700">Teslim Edildi ✓</span>
                  `}
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

$('#refreshKanbanBtn').addEventListener('click', () => {
  renderAdminKanban();
  toast('Kanban panosu yenilendi.');
});

// ============================================================================
// 6. YAZICI ÇİFTLİĞİ & REÇİNE ENVANTERİ
// ============================================================================
function populatePrinterSelects() {
  const select = $('#newOrderPrinter');
  if (select && printers && printers.length > 0) {
    select.innerHTML = printers.map(p => `
      <option value="${p.name}">${p.name} (${p.tech})</option>
    `).join('');
  }
}

function renderPrinters() {
  const grid = $('#printersList');
  if (!grid) return;

  if (!printers || printers.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: var(--panel-bg); border-radius: 8px; border: 1px dashed var(--border-line);">
        <p style="color: var(--text-muted); margin-bottom: 12px;">Makine parkurunda henüz kayıtlı yazıcı bulunmuyor.</p>
        <button class="btn primary small" onclick="openModal('modalNewPrinter')">+ Yeni Yazıcı Ekle</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = printers.map(p => `
    <div class="printer-card-admin ${p.status === 'printing' ? 'active' : (p.status === 'maintenance' ? 'maintenance' : 'idle')}">
      <div class="pca-header">
        <strong class="pca-name">${p.name}</strong>
        <span class="pca-status ${p.status}">${p.statusText}</span>
      </div>
      <div class="pca-job">
        <span style="color:var(--text-dim); font-size:11px;">Aktif İş:</span><br>
        ${p.activeJob}
      </div>
      <div class="pca-specs">
        <div><span>Teknoloji:</span> <strong>${p.tech}</strong></div>
        <div><span>Tank Doluluğu:</span> <strong>${p.resinTank}</strong></div>
        <div><span>Operasyon Isısı:</span> <strong>${p.temp}</strong></div>
        <div><span>Durum:</span> <strong>${p.status.toUpperCase()}</strong></div>
      </div>
      <div class="pca-actions">
        <button class="btn secondary small" style="flex:1" data-toggle-printer="${p.id}">
          ${p.status === 'printing' ? 'Boşta / Tamamla' : (p.status === 'maintenance' ? 'Hazır Yap' : 'Baskı Başlat')}
        </button>
        <button class="btn danger small icon-btn" data-delete-printer="${p.id}" title="Yazıcıyı Parkurdan Sil" style="padding: 0 10px;">
          🗑️
        </button>
      </div>
    </div>
  `).join('');
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-toggle-printer]');
  if (btn) {
    const pId = btn.dataset.togglePrinter;
    const p = printers.find(x => x.id === pId);
    if (p) {
      if (p.status === 'printing') {
        p.status = 'idle';
        p.statusText = 'Hazır / Boşta';
        p.activeJob = 'Yeni İş Bekleniyor';
      } else if (p.status === 'maintenance') {
        p.status = 'idle';
        p.statusText = 'Hazır / Boşta';
        p.activeJob = 'Yeni İş Bekleniyor';
      } else {
        p.status = 'printing';
        p.statusText = 'Baskıda (%15)';
        p.activeJob = 'Manuel Atölye İşi';
      }
      saveAll();
      renderPrinters();
      renderDashboard();
      toast(`🖨️ ${p.name} durumu güncellendi: ${p.statusText}`);

      fetch(`/api/printers/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: p.status,
          status_text: p.statusText,
          active_job: p.activeJob
        })
      }).catch(() => {});
    }
    return;
  }

  const delPrinterBtn = e.target.closest('[data-delete-printer]');
  if (delPrinterBtn) {
    const pId = delPrinterBtn.dataset.deletePrinter;
    const p = printers.find(x => x.id === pId);
    if (p && confirm(`"${p.name}" adlı 3D yazıcıyı makine parkurundan kaldırmak istediğinize emin misiniz?`)) {
      printers = printers.filter(x => x.id !== pId);
      saveAll();
      renderPrinters();
      renderDashboard();
      populatePrinterSelects();
      toast(`🗑️ ${p.name} makine parkurundan kaldırıldı.`);

      fetch(`/api/printers/${pId}`, { method: 'DELETE' }).catch(() => {});
    }
    return;
  }
});

function renderResins() {
  const grid = $('#resinStockList');
  grid.innerHTML = resins.map(r => {
    const pct = Math.round((r.amount / r.total) * 100);
    const isLow = pct < 25;
    return `
      <div class="resin-tile">
        <div style="display:flex; justify-content:space-between; align-items:flex-start">
          <div>
            <strong>${r.name}</strong><br>
            <small style="color:var(--text-muted)">${r.type}</small>
          </div>
          ${isLow ? '<span style="color:var(--rose); font-size:10px; font-weight:700">KRİTİK STOK</span>' : ''}
        </div>
        <div class="resin-amount">${r.amount.toFixed(1)} kg <small style="font-size:12px; color:var(--text-dim)">/ ${r.total} kg</small></div>
        <div class="resin-bar">
          <div class="fill" style="width:${pct}%; ${isLow ? 'background:var(--rose)' : ''}"></div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
          <small style="color:var(--text-dim)">Tank Kapasitesi: %${pct}</small>
          <button class="text-link" data-add-resin-amount="${r.id}">+1 kg Ekle</button>
        </div>
      </div>
    `;
  }).join('');
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-add-resin-amount]');
  if (btn) {
    const rId = btn.dataset.addResinAmount;
    const r = resins.find(x => x.id === rId);
    if (r) {
      r.amount = Math.min(r.total, r.amount + 1.0);
      saveAll();
      renderResins();
      renderDashboard();
      toast(`🧪 ${r.name} stoğuna +1 kg eklendi!`);
      fetch(`/api/inventory/${encodeURIComponent(rId)}/add-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 1.0 })
      }).catch(() => {});
    }
  }
});

// ============================================================================
// 7. ÜRÜN & KATALOG YÖNETİMİ
function getProductImgSrc(img) {
  if (!img) return 'assets/mystery.webp';
  if (img.startsWith('data:') || img.startsWith('http') || img.startsWith('blob:')) return img;
  if (img.startsWith('/') || img.startsWith('assets/')) return img;
  return `assets/${img}`;
}

// ============================================================================
function renderAdminProducts() {
  const tbody = $('#adminProductsTable');
  tbody.innerHTML = products.map(p => {
    const qty = Number(p.stockQty ?? p.stock_qty ?? 10);
    const threshold = Number(p.minStockThreshold ?? p.min_stock_threshold ?? 3);
    const st = qty <= 0 ? 'out_of_stock' : (qty <= threshold ? 'low_stock' : 'in_stock');
    const stLabel = st === 'out_of_stock' ? 'Tükendi (0)' : (st === 'low_stock' ? `Kritik (${qty})` : `Stokta (${qty})`);
    return `
    <tr>
      <td>
        <img src="${Catalog.escapeHtml(getProductImgSrc(p.image))}" alt="" style="width:54px; height:54px; object-fit:contain; border-radius:6px;">
      </td>
      <td>
        <strong>${Catalog.escapeHtml(p.name)}</strong><br>
        <small style="color:var(--text-dim)">${Catalog.escapeHtml(p.badge || 'Standart')}</small>
      </td>
      <td><span class="t-badge active">${Catalog.escapeHtml(p.category)}</span></td>
      <td><strong style="font-family:var(--font-mono)">${money(p.basePrice)}</strong></td>
      <td>
        <button type="button" class="stock-status-pill ${st}" data-open-stock-modal="${p.id}" style="cursor:pointer;" title="Stok düzenle">
          ${stLabel}
        </button>
      </td>
      <td><code>${Catalog.escapeHtml(p.resin)}</code></td>
      <td>${Catalog.escapeHtml(p.defaultScale)}</td>
      <td>
        <div style="display:flex; gap:6px;">
          <button class="t-action-btn" data-edit-product="${p.id}">Ürünü Düzenle</button>
          <button class="t-del-btn" data-del-product="${p.id}">Sil</button>
        </div>
      </td>
    </tr>
  `;
  }).join('');
}

document.addEventListener('click', e => {
  const editBtn = e.target.closest('[data-edit-product]');
  if (editBtn) {
    openProductEditor(Number(editBtn.dataset.editProduct));
    return;
  }

  const delBtn = e.target.closest('[data-del-product]');
  if (delBtn) {
    const pId = Number(delBtn.dataset.delProduct);
    if (confirm('Bu ürünü mağazadan kaldırmak istediğinize emin misiniz?')) {
      products = products.filter(x => x.id !== pId);
      saveAll();
      renderAdminProducts();
      toast('🗑️ Ürün mağazadan kaldırıldı.');
    }
    return;
  }
});

// ============================================================================
// 8. QC & KIRILMA GÜNLÜĞÜ
// ============================================================================
function renderQcLogs() {
  const tbody = $('#qcLogsTable');
  tbody.innerHTML = qcLogs.map(log => `
    <tr>
      <td><span class="t-id">#${log.orderId}</span></td>
      <td><strong>${log.issue}</strong></td>
      <td><small style="color:var(--text-muted)">${log.action}</small></td>
      <td><span class="t-badge done">${log.result}</span></td>
    </tr>
  `).join('');
}

// ============================================================================
// 9. MODALLAR & FORMLAR
// ============================================================================
// Modal Açma / Kapama Yardımcıları
function openModal(id) {
  $(`#${id}`).showModal();
}

function closeModal(id) {
  $(`#${id}`).close();
}

document.addEventListener('click', e => {
  const closeBtn = e.target.closest('[data-close-modal]');
  if (closeBtn) {
    closeModal(closeBtn.dataset.closeModal);
  }
});

// 1. Yeni İş Emri Modalı
$('#openNewOrderModal').addEventListener('click', () => {
  // Select'i ürünlerle doldur
  $('#newOrderProductSelect').innerHTML = products.map(p => `
    <option value="${p.name}">${p.name} (${money(p.basePrice)})</option>
  `).join('');
  openModal('modalNewOrder');
});

$('#formNewOrder').addEventListener('submit', e => {
  e.preventDefault();
  const customer = $('#newOrderCustomer').value.trim();
  const itemName = $('#newOrderProductSelect').value;
  const scale = $('#newOrderScale').value;
  const finish = $('#newOrderFinish').value;
  const printer = $('#newOrderPrinter').value;

  const newOrdId = 'VX-' + Math.floor(1000 + Math.random() * 9000);
  const newOrder = {
    orderId: newOrdId,
    itemName: itemName,
    specs: `Ölçek: ${scale} • Bitiş: ${finish} • Atölye Emri`,
    stageIndex: 1, // Dosya Doğrulama
    printer: printer,
    resin: '8K Tough Grey (Parti #A)',
    eta: '3 İş Günü',
    qcStatus: 'Üretim biletine alındı ✓',
    customer: customer,
    price: 499
  };

  orders.unshift(newOrder);
  saveAll();
  closeModal('modalNewOrder');
  renderDashboard();
  renderOrdersTable();
  renderAdminKanban();
  toast(`🎉 #${newOrdId} yeni iş emri başarıyla oluşturuldu!`);
});

// 2. Yeni Ürün Ekleme Modalı & Görsel Yükleme Motoru
let newProdImageMode = 'upload'; // 'upload' | 'preset'
let customUploadedProdImage = null; // { filename: string, base64: string }

const btnModeUpload = $('#btnModeUpload');
const btnModePreset = $('#btnModePreset');
const boxUploadCustom = $('#boxUploadCustom');
const boxSelectPreset = $('#boxSelectPreset');
const prodImgDropzone = $('#prodImgDropzone');
const newProdFileInput = $('#newProdFileInput');
const dropzonePrompt = $('#dropzonePrompt');
const dropzonePreview = $('#dropzonePreview');
const newProdPreviewImg = $('#newProdPreviewImg');
const newProdFileName = $('#newProdFileName');
const btnRemoveProdImg = $('#btnRemoveProdImg');

// Sekme Değişimi
btnModeUpload?.addEventListener('click', () => {
  newProdImageMode = 'upload';
  btnModeUpload.classList.add('active');
  btnModePreset.classList.remove('active');
  boxUploadCustom.style.display = 'block';
  boxSelectPreset.style.display = 'none';
});

btnModePreset?.addEventListener('click', () => {
  newProdImageMode = 'preset';
  btnModePreset.classList.add('active');
  btnModeUpload.classList.remove('active');
  boxSelectPreset.style.display = 'block';
  boxUploadCustom.style.display = 'none';
});

// Dropzone & Dosya Seçimi
prodImgDropzone?.addEventListener('click', e => {
  if (e.target.closest('#btnRemoveProdImg')) return;
  newProdFileInput?.click();
});

prodImgDropzone?.addEventListener('dragover', e => {
  e.preventDefault();
  prodImgDropzone.classList.add('dragover');
});

prodImgDropzone?.addEventListener('dragleave', () => {
  prodImgDropzone.classList.remove('dragover');
});

prodImgDropzone?.addEventListener('drop', e => {
  e.preventDefault();
  prodImgDropzone.classList.remove('dragover');
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    handleNewProductImageFile(files[0]);
  }
});

newProdFileInput?.addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (file) {
    handleNewProductImageFile(file);
  }
});

function handleNewProductImageFile(file) {
  if (!file.type.startsWith('image/')) {
    toast('⚠️ Lütfen geçerli bir görsel dosyası (PNG, JPG, WEBP) seçin!');
    return;
  }

  const reader = new FileReader();
  reader.onload = evt => {
    const base64 = evt.target.result;
    customUploadedProdImage = {
      filename: file.name,
      base64: base64
    };

    newProdPreviewImg.src = base64;
    newProdFileName.textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
    dropzonePrompt.style.display = 'none';
    dropzonePreview.style.display = 'flex';
  };
  reader.readAsDataURL(file);
}

btnRemoveProdImg?.addEventListener('click', e => {
  e.stopPropagation();
  customUploadedProdImage = null;
  newProdFileInput.value = '';
  newProdPreviewImg.src = '';
  dropzonePreview.style.display = 'none';
  dropzonePrompt.style.display = 'flex';
});

function resetNewProductForm() {
  $('#formNewProduct')?.reset();
  customUploadedProdImage = null;
  if (newProdFileInput) newProdFileInput.value = '';
  if (dropzonePreview) dropzonePreview.style.display = 'none';
  if (dropzonePrompt) dropzonePrompt.style.display = 'flex';
  if (btnModeUpload) btnModeUpload.click();
}

$('#openAddProductModal')?.addEventListener('click', () => {
  resetNewProductForm();
  $('#newProdImageSelect').innerHTML = products.map(p => `<option value="${Catalog.escapeHtml(p.image)}">${Catalog.escapeHtml(p.name)}</option>`).join('');
  openModal('modalNewProduct');
});

$('#formNewProduct')?.addEventListener('submit', async e => {
  e.preventDefault();
  const btnSubmit = $('#btnSubmitNewProduct');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = '⏳ Yayınlanıyor...';
  }

  const name = $('#newProdName')?.value.trim();
  if (!name) {
    toast('⚠️ Lütfen ürün adını girin!');
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Ürünü Yayınla';
    }
    return;
  }

  const category = $('#newProdCategory')?.value;
  const price = Number($('#newProdPrice')?.value) || 299;
  const resin = $('#newProdResin')?.value.trim() || '8K Tough Grey';
  const desc = $('#newProdDesc')?.value.trim() || `${name} - 8K mikron SLA reçine ile üretilmiş vitrin koleksiyon heykeli.`;

  let finalImage = 'dragon.webp';

  try {
    if (newProdImageMode === 'upload' && !customUploadedProdImage) throw new Error('Bu ürüne ait bir görsel yükleyin veya hazır görsel seçin.');
    // 1. Görsel belirleme: Özel yükleme mi, hazır preset mi?
    if (newProdImageMode === 'upload' && customUploadedProdImage) {
      try {
        const upRes = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: customUploadedProdImage.filename,
            data: customUploadedProdImage.base64
          })
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          finalImage = upData.filename;
        } else {
          finalImage = customUploadedProdImage.base64;
        }
      } catch (err) {
        finalImage = customUploadedProdImage.base64;
      }
    } else {
      finalImage = $('#newProdImageSelect')?.value || 'dragon.webp';
    }

    // 2. SQLite Veritabanına kaydet
    let newDbId = Date.now();
    try {
      const res = await fetch('/api/figures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name,
          category: category,
          base_price: price,
          image: finalImage,
          description: desc,
          default_scale: '1/8',
          resin_type: resin,
          badge: 'Yeni Eklenen',
          specs: 'Mikron: 22µm • Atölye Tasarımı'
        })
      });
      const resJson = await res.json();
      if (!res.ok || !resJson.id) throw new Error(resJson.error || 'Ürün kaydedilemedi.');
      newDbId = resJson.id;
    } catch (err) {
      throw new Error('Ürün kaydedilemedi: ' + err.message);
    }

    const newProd = {
      id: newDbId,
      name: name,
      category: category,
      basePrice: price,
      image: finalImage,
      desc: desc,
      defaultScale: '1/8',
      resin: resin,
      badge: 'Yeni Eklenen',
      specs: 'Mikron: 22µm • Atölye Tasarımı'
    };

    products.unshift(newProd);
    saveAll();
    closeModal('modalNewProduct');
    renderAdminProducts();
    renderDashboard();
    toast(`🎨 "${name}" mağaza kataloğuna eklendi!`);
  } catch (globalErr) {
    console.error('Ürün ekleme hatası:', globalErr);
    toast('⚠️ Ürün eklenirken bir hata oluştu: ' + globalErr.message);
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Ürünü Yayınla';
    }
  }
});

// 3. Yeni Reçine Partisi Modalı
$('#openAddResinModal').addEventListener('click', () => openModal('modalNewResin'));

$('#formNewResin').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#newResinName').value.trim();
  const color = $('#newResinColor').value.trim();
  const amount = Number($('#newResinAmount').value);

  const newResin = {
    id: 'r_' + Date.now(),
    name: name,
    type: color,
    amount: amount,
    total: amount + 2.0
  };

  resins.push(newResin);
  saveAll();
  closeModal('modalNewResin');
  renderResins();
  renderDashboard();
  toast(`🧪 Yeni reçine partisi stoğa eklendi: ${name}`);
});

// 4. Yeni QC / Kırılma Kaydı Modalı
$('#openNewQcLogModal').addEventListener('click', () => openModal('modalNewQcLog'));

$('#formNewQcLog').addEventListener('submit', e => {
  e.preventDefault();
  const orderId = $('#newQcOrderId').value.trim();
  const issue = $('#newQcIssue').value.trim();
  const action = $('#newQcAction').value.trim();
  const result = $('#newQcResult').value;

  const newLog = {
    id: 'qc_' + Date.now(),
    orderId: orderId,
    issue: issue,
    action: action,
    result: result
  };

  qcLogs.unshift(newLog);
  saveAll();
  closeModal('modalNewQcLog');
  renderQcLogs();
  toast(`🔬 #${orderId} için QC muayene kaydı işlendi.`);
});

// 5. Yeni 3D Yazıcı Modalı
$('#openAddPrinterModal')?.addEventListener('click', () => openModal('modalNewPrinter'));
$('#openAddPrinterModalDash')?.addEventListener('click', () => openModal('modalNewPrinter'));

$('#formNewPrinter')?.addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#newPrinterName').value.trim();
  const tech = $('#newPrinterTech').value;
  const status = $('#newPrinterStatus').value;
  const tankVal = $('#newPrinterTank').value;
  const tempVal = $('#newPrinterTemp').value;
  const job = $('#newPrinterJob').value.trim();

  let statusText = 'Hazır / Boşta';
  if (status === 'printing') {
    statusText = 'Baskıda (%10)';
  } else if (status === 'maintenance') {
    statusText = 'Bakımda / Kalibrasyon';
  }

  const newPrinter = {
    id: 'p' + Date.now(),
    name: name,
    tech: tech,
    status: status,
    statusText: statusText,
    activeJob: job || (status === 'printing' ? 'Manuel Atölye İşi' : 'Yeni İş Bekleniyor'),
    resinTank: (tankVal ? tankVal.toString() : '100') + '%',
    temp: (tempVal ? tempVal.toString() : '25.0') + '°C'
  };

  printers.push(newPrinter);
  saveAll();
  closeModal('modalNewPrinter');
  $('#formNewPrinter').reset();
  renderPrinters();
  renderDashboard();
  populatePrinterSelects();
  toast(`🖨️ Yeni 3D yazıcı parkura eklendi: ${name}`);

  try {
    await fetch('/api/printers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newPrinter.id,
        name: newPrinter.name,
        tech: newPrinter.tech,
        status: newPrinter.status,
        status_text: newPrinter.statusText,
        active_job: newPrinter.activeJob,
        resin_tank: newPrinter.resinTank,
        temp: newPrinter.temp
      })
    });
  } catch (err) {
    console.log('Sunucu senkronizasyonu atlandı (çevrimdışı mod).');
  }
});

// Demo Verilerini Sıfırlama
$('#resetDemoDataBtn').addEventListener('click', () => {
  if (confirm('Tüm sipariş, ürün ve envanter verilerini varsayılana sıfırlamak istiyor musunuz?')) {
    localStorage.removeItem('voxium-products');
    localStorage.removeItem('voxium-orders');
    localStorage.removeItem('voxium-printers');
    localStorage.removeItem('voxium-resins');
    localStorage.removeItem('voxium-qc-logs');

    products = [...DEFAULT_PRODUCTS];
    orders = [...DEFAULT_ORDERS];
    printers = [...DEFAULT_PRINTERS];
    resins = [...DEFAULT_RESINS];
    qcLogs = [...DEFAULT_QC_LOGS];

    saveAll();
    renderDashboard();
    renderOrdersTable();
    renderAdminKanban();
    renderPrinters();
    renderResins();
    renderAdminProducts();
    renderQcLogs();
    toast('🔄 Sistem verileri fabrika ayarlarına sıfırlandı.');
  }
});

// ============================================================================
// 9.5. SQLITE VERİTABANI GEZGİNİ (DATABASE VIEWER)
// ============================================================================
let dbViewerCache = null;
let currentDbTable = 'users';

async function renderDatabaseViewer() {
  const metaCardsEl = $('#dbMetaCards');
  const tableBtnsEl = $('#dbTableButtons');
  const activeTableEl = $('#activeDbTableName');
  const activeCountEl = $('#activeDbRowCount');
  const theadEl = $('#dbLiveThead');
  const tbodyEl = $('#dbLiveTbody');

  if (!metaCardsEl || !theadEl || !tbodyEl) return;

  theadEl.innerHTML = `<tr><th colspan="10" style="text-align:center; padding:24px;">⏳ Veritabanı sorgulanıyor...</th></tr>`;
  tbodyEl.innerHTML = '';

  try {
    const res = await fetch('/api/database/overview');
    if (!res.ok) throw new Error('API Hatası: ' + res.status);
    const data = await res.json();
    dbViewerCache = data;

    // 1. Meta Kartlar
    metaCardsEl.innerHTML = `
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Veritabanı Dosyası</span>
        <strong style="color:var(--text-main); font-size:14px; word-break:break-all;">voxium.db</strong>
        <div style="font-size:12px; color:var(--accent); margin-top:2px;">${data.sizeKB || 0} KB</div>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Veritabanı Motoru</span>
        <strong style="color:var(--text-main); font-size:13px;">${data.engine || 'SQLite'}</strong>
        <div style="font-size:12px; color:var(--accent); margin-top:2px;">Node.js ${data.nodeVersion || ''}</div>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Aktif Tablo Sayısı</span>
        <strong style="color:var(--text-main); font-size:18px;">${Object.keys(data.counts || {}).length} Tablo</strong>
        <div style="font-size:12px; color:var(--accent); margin-top:2px;">İlişkisel Şema Aktif</div>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Kullanıcı / Müşteri</span>
        <strong style="color:var(--text-main); font-size:18px;">${data.counts?.users || 0} Kayıt</strong>
        <div style="font-size:12px; color:var(--accent); margin-top:2px;">Yönetici + Üyeler</div>
      </div>
    `;

    // 2. Tablo Seçici Butonlar
    const tables = Object.keys(data.counts || {});
    tableBtnsEl.innerHTML = tables.map(t => {
      const cnt = data.counts[t] || 0;
      const isActive = t === currentDbTable;
      const activeStyle = isActive 
        ? 'background:var(--accent); color:#000; font-weight:700;' 
        : 'background:var(--bg-card); color:var(--text-main); border:1px solid var(--line);';
      return `<button type="button" class="btn small db-tab-btn" data-table="${t}" style="${activeStyle}">
        📁 ${t} (${cnt})
      </button>`;
    }).join('');

    renderSelectedDbTable(currentDbTable);

  } catch (err) {
    console.error('Database overview fetch error:', err);
    theadEl.innerHTML = `<tr><th style="color:#ef4444; padding:20px; text-align:center;">❌ Veritabanına ulaşılamadı. Sunucunun çalıştığından emin olun.</th></tr>`;
  }
}

function renderSelectedDbTable(tableName) {
  if (!dbViewerCache || !dbViewerCache.data) return;
  currentDbTable = tableName;

  // Buton aktifliklerini güncelle
  $$('.db-tab-btn').forEach(btn => {
    const isAct = btn.dataset.table === tableName;
    btn.style.background = isAct ? 'var(--accent)' : 'var(--bg-card)';
    btn.style.color = isAct ? '#000' : 'var(--text-main)';
    btn.style.fontWeight = isAct ? '700' : '500';
  });

  const activeTableEl = $('#activeDbTableName');
  const activeCountEl = $('#activeDbRowCount');
  const theadEl = $('#dbLiveThead');
  const tbodyEl = $('#dbLiveTbody');

  const rows = dbViewerCache.data[tableName] || [];
  if (activeTableEl) activeTableEl.textContent = `Tablo: ${tableName}`;
  if (activeCountEl) activeCountEl.textContent = `${rows.length} Kayıt`;

  if (!rows || rows.length === 0) {
    theadEl.innerHTML = `<tr><th style="padding:16px;">Bilgi</th></tr>`;
    tbodyEl.innerHTML = `<tr><td style="padding:24px; text-align:center; color:var(--text-muted);">Bu tabloda henüz kayıt bulunmuyor.</td></tr>`;
    return;
  }

  const columns = Object.keys(rows[0]);

  // Thead
  theadEl.innerHTML = `<tr>${columns.map(c => `<th style="padding:10px 14px; text-align:left; font-size:12px; color:var(--accent); text-transform:uppercase;">${c}</th>`).join('')}</tr>`;

  // Tbody
  tbodyEl.innerHTML = rows.map(r => {
    return `<tr style="border-bottom:1px solid var(--line); transition:background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'">
      ${columns.map(c => {
        let val = r[c];
        if (typeof val === 'object' && val !== null) val = JSON.stringify(val);
        if (c === 'password') val = '•••••••• (Şifreli)';
        if (val === null || val === undefined) {
          return `<td style="padding:10px 14px; font-size:13px;"><span style="color:var(--text-muted); font-style:italic;">NULL</span></td>`;
        }
        const safeVal = VOXIUM_CATALOG.escapeHtml(String(val));
        return `<td style="padding:10px 14px; font-size:13px; max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${safeVal}">${safeVal}</td>`;
      }).join('')}
    </tr>`;
  }).join('');
}

// ============================================================================
// 9.5. MÜŞTERİ YORUM & PUAN MODERASYONU
// ============================================================================
let adminReviewsCache = [];

async function loadAdminReviews() {
  try {
    const res = await fetch('/api/reviews');
    if (res.ok) {
      const rows = await res.json();
      adminReviewsCache = Array.isArray(rows) ? rows : [];
      renderAdminReviews();
      return;
    }
  } catch (e) { }
  renderAdminReviews();
}

function renderAdminReviews() {
  const badgeEl = $('#reviewBadgeCount');
  if (badgeEl) badgeEl.textContent = adminReviewsCache.length;

  const statsEl = $('#adminReviewStats');
  const tbodyEl = $('#adminReviewsTbody');
  if (!tbodyEl) return;

  const total = adminReviewsCache.length;
  const avg = total > 0
    ? (adminReviewsCache.reduce((s, r) => s + (Number(r.rating) || 0), 0) / total).toFixed(1)
    : '—';
  const fiveStarPct = total > 0
    ? Math.round((adminReviewsCache.filter(r => Number(r.rating) === 5).length / total) * 100)
    : 0;
  const uniqueProducts = new Set(adminReviewsCache.map(r => r.figure_id)).size;
  const withPhotosCount = adminReviewsCache.filter(r => Array.isArray(r.photos) && r.photos.length > 0).length;

  if (statsEl) {
    statsEl.innerHTML = `
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Toplam Yorum</span>
        <strong style="color:var(--text-main); font-size:20px;">${total}</strong>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Ortalama Puan</span>
        <strong style="color:#facc15; font-size:20px;">★ ${avg}</strong>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">5 Yıldız Oranı</span>
        <strong style="color:#34d399; font-size:20px;">%${fiveStarPct}</strong>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Fotoğraflı Yorum</span>
        <strong style="color:#38bdf8; font-size:20px;">📷 ${withPhotosCount}</strong>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--line); border-radius:8px; padding:12px 14px;">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted); display:block; margin-bottom:4px;">Değerlendirilen Ürün</span>
        <strong style="color:#d8b580; font-size:20px;">${uniqueProducts}</strong>
      </div>
    `;
  }

  const q = ($('#adminReviewSearch')?.value || '').trim().toLocaleLowerCase('tr');
  const ratingFilter = $('#adminReviewRatingFilter')?.value || 'all';

  const filtered = adminReviewsCache.filter(r => {
    if (ratingFilter !== 'all' && Number(r.rating) !== Number(ratingFilter)) return false;
    if (!q) return true;
    return `${r.figure_name || ''} ${r.author_name || ''} ${r.comment || ''}`.toLocaleLowerCase('tr').includes(q);
  });

  if (!filtered.length) {
    tbodyEl.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:28px; color:var(--text-muted);">${total === 0 ? 'Henüz hiç müşteri yorumu yapılmadı.' : 'Filtreye uygun yorum bulunamadı.'}</td></tr>`;
    return;
  }

  tbodyEl.innerHTML = filtered.map(r => {
    const stars = '★'.repeat(Number(r.rating) || 0) + '☆'.repeat(Math.max(0, 5 - (Number(r.rating) || 0)));
    const safeFig = VOXIUM_CATALOG.escapeHtml(r.figure_name || `Ürün #${r.figure_id}`);
    const safeAuthor = VOXIUM_CATALOG.escapeHtml(r.author_name || 'Koleksiyoncu');
    const safeComment = VOXIUM_CATALOG.escapeHtml(r.comment || '');
    const verifiedTag = Number(r.verified_purchase) === 1
      ? '<span style="display:inline-block; margin-left:6px; font-size:10px; color:#34d399; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.3); padding:1px 6px; border-radius:999px;">✓ Alıcı</span>'
      : '';
    const dt = r.created_at ? new Date(r.created_at.includes('T') ? r.created_at : r.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('tr-TR') : '-';
    const photos = Array.isArray(r.photos) ? r.photos : [];
    const photosHtml = photos.length
      ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">${photos.map((src, i) => `
          <a href="${VOXIUM_CATALOG.escapeHtml(src)}" target="_blank" rel="noopener noreferrer" title="Fotoğrafı büyüt (${i + 1})"
             style="display:block; width:44px; height:44px; border-radius:6px; overflow:hidden; border:1px solid var(--line);">
            <img src="${VOXIUM_CATALOG.escapeHtml(src)}" alt="Yorum fotoğrafı ${i + 1}" style="width:100%; height:100%; object-fit:cover; display:block;">
          </a>
        `).join('')}</div>`
      : '';
    return `
      <tr>
        <td><strong>${safeFig}</strong></td>
        <td>${safeAuthor}${verifiedTag}</td>
        <td style="color:#facc15; white-space:nowrap; font-family:var(--font-mono);">${stars} (${Number(r.rating)})</td>
        <td style="max-width:340px; white-space:normal; line-height:1.45;">
          <div>${safeComment}</div>
          ${photosHtml}
        </td>
        <td style="white-space:nowrap; color:var(--text-muted); font-size:12px;">${dt}</td>
        <td style="text-align:right;">
          <button type="button" class="btn small" data-admin-delete-review="${r.id}" style="background:rgba(244,63,94,0.14); border:1px solid rgba(244,63,94,0.35); color:#fda4af;">🗑️ Sil</button>
        </td>
      </tr>
    `;
  }).join('');
}

async function deleteAdminReview(reviewId) {
  try {
    const res = await fetch(`/api/reviews/${Number(reviewId)}?role=admin`, { method: 'DELETE' });
    if (!res.ok) {
      toast('❌ Yorum silinemedi.');
      return;
    }
    adminReviewsCache = adminReviewsCache.filter(r => Number(r.id) !== Number(reviewId));
    renderAdminReviews();
    toast('🗑️ Yorum başarıyla silindi.');
  } catch {
    toast('❌ Sunucuya ulaşılamadı.');
  }
}

$('#adminReviewSearch')?.addEventListener('input', renderAdminReviews);
$('#adminReviewRatingFilter')?.addEventListener('change', renderAdminReviews);

// ============================================================================
// 9.6. ÜRÜN STOK TAKİBİ & HAREKET GÜNLÜĞÜ (STOCK TRACKING)
// ============================================================================
let adminStockCache = {
  summary: {
    total_products: 0,
    total_units: 0,
    in_stock_count: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    alert_count: 0,
    total_inventory_value: 0
  },
  items: [],
  recent_movements: []
};
let activeStockModalProductId = null;
const pendingStockOps = new Set();

function syncLocalProductsStockFromOverview(items) {
  if (!Array.isArray(items)) return;
  const byId = new Map(items.map(it => [Number(it.id), it]));
  let changed = false;
  products.forEach(p => {
    const match = byId.get(Number(p.id));
    if (match) {
      p.stockQty = Number(match.stock_qty) || 0;
      p.minStockThreshold = Number(match.min_stock_threshold) || 0;
      p.stock_qty = p.stockQty;
      p.min_stock_threshold = p.minStockThreshold;
      changed = true;
    }
  });
  if (changed) {
    saveAll();
    renderAdminProducts();
  }
}

async function loadAdminStock() {
  try {
    const res = await fetch('/api/stock');
    if (res.ok) {
      const data = await res.json();
      if (data && data.summary && Array.isArray(data.items)) {
        adminStockCache = data;
        syncLocalProductsStockFromOverview(data.items);
        renderAdminStock();
        return;
      }
    }
  } catch (e) { }

  // Çevrimdışı fallback: yerel products listesinden hesapla
  const items = products.map(p => {
    const qty = Number(p.stockQty ?? p.stock_qty ?? 10);
    const threshold = Number(p.minStockThreshold ?? p.min_stock_threshold ?? 3);
    const status = qty <= 0 ? 'out_of_stock' : (qty <= threshold ? 'low_stock' : 'in_stock');
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      base_price: Number(p.basePrice) || 0,
      image: p.image,
      stock_qty: qty,
      min_stock_threshold: threshold,
      stock_status: status,
      stock_value: Math.round(qty * (Number(p.basePrice) || 0) * 100) / 100
    };
  });
  const lowCount = items.filter(i => i.stock_status === 'low_stock').length;
  const outCount = items.filter(i => i.stock_status === 'out_of_stock').length;
  adminStockCache = {
    summary: {
      total_products: items.length,
      total_units: items.reduce((s, i) => s + i.stock_qty, 0),
      in_stock_count: items.length - lowCount - outCount,
      low_stock_count: lowCount,
      out_of_stock_count: outCount,
      alert_count: lowCount + outCount,
      total_inventory_value: items.reduce((s, i) => s + i.stock_value, 0)
    },
    items,
    recent_movements: adminStockCache.recent_movements || []
  };
  renderAdminStock();
}

function formatStockDateTime(dtStr) {
  if (!dtStr) return '-';
  const normalized = typeof dtStr === 'string' && !dtStr.includes('T') && !dtStr.includes('Z')
    ? dtStr.replace(' ', 'T') + 'Z'
    : dtStr;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function renderAdminStock() {
  const { summary, items, recent_movements } = adminStockCache;

  // Sidebar uyarı rozeti
  const alertBadge = $('#stockAlertBadge');
  if (alertBadge) {
    const alertCount = Number(summary.alert_count) || 0;
    alertBadge.textContent = alertCount;
    alertBadge.hidden = alertCount === 0;
  }

  // KPI kartları
  const kpiEl = $('#stockKpiGrid');
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="stock-kpi-card">
        <span class="stock-kpi-lbl">Toplam Ürün</span>
        <strong class="stock-kpi-val">${summary.total_products || 0}</strong>
        <span class="stock-kpi-sub">${summary.in_stock_count || 0} ürün stokta yeterli</span>
      </div>
      <div class="stock-kpi-card">
        <span class="stock-kpi-lbl">Toplam Stok Adedi</span>
        <strong class="stock-kpi-val" style="color:#38bdf8;">${summary.total_units || 0}</strong>
        <span class="stock-kpi-sub">Depo & vitrin toplamı</span>
      </div>
      <div class="stock-kpi-card">
        <span class="stock-kpi-lbl">Kritik Stok</span>
        <strong class="stock-kpi-val" style="color:#fbbf24;">${summary.low_stock_count || 0}</strong>
        <span class="stock-kpi-sub">Eşik altı üretim uyarısı</span>
      </div>
      <div class="stock-kpi-card">
        <span class="stock-kpi-lbl">Tükenen Ürün</span>
        <strong class="stock-kpi-val" style="color:#fda4af;">${summary.out_of_stock_count || 0}</strong>
        <span class="stock-kpi-sub">Siparişe kapalı (0 adet)</span>
      </div>
      <div class="stock-kpi-card">
        <span class="stock-kpi-lbl">Tahmini Envanter Değeri</span>
        <strong class="stock-kpi-val" style="color:#34d399; font-size:19px;">${money(summary.total_inventory_value || 0)}</strong>
        <span class="stock-kpi-sub">Temel fiyat bazlı</span>
      </div>
    `;
  }

  // Kritik / Tükenen uyarı şeridi
  const banner = $('#stockAlertBanner');
  const bannerTxt = $('#stockAlertBannerText');
  if (banner && bannerTxt) {
    const outCnt = Number(summary.out_of_stock_count) || 0;
    const lowCnt = Number(summary.low_stock_count) || 0;
    if (outCnt + lowCnt > 0) {
      banner.hidden = false;
      banner.classList.toggle('has-out', outCnt > 0);
      const parts = [];
      if (outCnt > 0) parts.push(`<strong>${outCnt} ürün tamamen tükendi</strong>`);
      if (lowCnt > 0) parts.push(`<strong>${lowCnt} ürün kritik stok seviyesinde</strong>`);
      bannerTxt.innerHTML = `${parts.join(' ve ')}. Hızlı stok girişi yapabilir veya üretim planlayabilirsiniz.`;
      const btnOut = $('#btnFilterOutOfStock');
      const btnLow = $('#btnFilterLowStock');
      if (btnOut) btnOut.style.display = outCnt > 0 ? '' : 'none';
      if (btnLow) btnLow.style.display = lowCnt > 0 ? '' : 'none';
    } else {
      banner.hidden = true;
    }
  }

  // Tablo filtreleme & sıralama
  const tbody = $('#adminStockTable');
  if (tbody) {
    const q = ($('#stockSearchInput')?.value || '').trim().toLocaleLowerCase('tr');
    const cat = $('#stockCategoryFilter')?.value || 'all';
    const statusF = $('#stockStatusFilter')?.value || 'all';
    const sortBy = $('#stockSortSelect')?.value || 'qty-asc';

    let list = items.filter(item => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (statusF !== 'all' && item.stock_status !== statusF) return false;
      if (q && !`${item.name} ${item.category}`.toLocaleLowerCase('tr').includes(q)) return false;
      return true;
    });

    if (sortBy === 'qty-asc') list.sort((a, b) => (a.stock_qty - b.stock_qty) || (a.id - b.id));
    else if (sortBy === 'qty-desc') list.sort((a, b) => (b.stock_qty - a.stock_qty) || (a.id - b.id));
    else if (sortBy === 'value-desc') list.sort((a, b) => (b.stock_value - a.stock_value) || (a.id - b.id));
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:26px; color:var(--text-muted);">Filtreye uygun ürün bulunamadı.</td></tr>`;
    } else {
      tbody.innerHTML = list.map(item => {
        const statusText = item.stock_status === 'out_of_stock'
          ? '✕ Tükendi'
          : (item.stock_status === 'low_stock' ? '⚠ Kritik Stok' : '✓ Stokta');
        const maxRef = Math.max(15, item.min_stock_threshold * 4);
        const pct = Math.min(100, Math.round((item.stock_qty / maxRef) * 100));
        const busy = pendingStockOps.has(item.id);
        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                <img src="${VOXIUM_CATALOG.escapeHtml(getProductImgSrc(item.image))}" alt="" style="width:42px; height:42px; object-fit:contain; border-radius:6px; background:#100e18;">
                <div>
                  <strong>${VOXIUM_CATALOG.escapeHtml(item.name)}</strong><br>
                  <small style="color:var(--text-dim); font-family:var(--font-mono);">${money(item.base_price)}</small>
                </div>
              </div>
            </td>
            <td><span class="t-badge active">${VOXIUM_CATALOG.escapeHtml(item.category)}</span></td>
            <td><span class="stock-status-pill ${item.stock_status}">${statusText}</span></td>
            <td>
              <div class="stock-qty-cell">
                <span class="stock-qty-num">${item.stock_qty} <small style="font-size:11px; font-weight:500; color:var(--text-dim);">adet</small></span>
                <div class="stock-qty-bar"><div class="stock-qty-fill ${item.stock_status}" style="width:${pct}%"></div></div>
              </div>
            </td>
            <td style="font-family:var(--font-mono); color:var(--text-muted);">≤ ${item.min_stock_threshold}</td>
            <td style="font-family:var(--font-mono); font-weight:700;">${money(item.stock_value)}</td>
            <td style="text-align:right;">
              <div class="stock-quick-actions">
                <button type="button" class="stock-step-btn minus" data-quick-stock-id="${item.id}" data-quick-delta="-1" ${busy || item.stock_qty <= 0 ? 'disabled' : ''} title="1 adet düş">−1</button>
                <button type="button" class="stock-step-btn plus" data-quick-stock-id="${item.id}" data-quick-delta="1" ${busy ? 'disabled' : ''} title="1 adet ekle">+1</button>
                <button type="button" class="stock-step-btn plus" data-quick-stock-id="${item.id}" data-quick-delta="5" ${busy ? 'disabled' : ''} title="5 adet ekle">+5</button>
                <button type="button" class="t-action-btn" data-open-stock-modal="${item.id}" title="Detaylı stok düzenle">⚙️ Düzenle</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // Stok hareketleri tablosu
  const movTbody = $('#stockMovementsTable');
  const movCountEl = $('#stockMovementsCount');
  const movements = Array.isArray(recent_movements) ? recent_movements : [];
  if (movCountEl) movCountEl.textContent = `${movements.length} hareket`;
  if (movTbody) {
    if (!movements.length) {
      movTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:22px; color:var(--text-muted);">Henüz stok hareketi kaydedilmedi.</td></tr>`;
    } else {
      movTbody.innerHTML = movements.map(m => {
        const delta = Number(m.delta) || 0;
        const deltaClass = delta > 0 ? 'pos' : (delta < 0 ? 'neg' : 'zero');
        const deltaTxt = delta > 0 ? `+${delta}` : (delta < 0 ? `${delta}` : '0');
        const safeNote = m.note ? `<br><small style="color:var(--text-dim);">${VOXIUM_CATALOG.escapeHtml(m.note)}</small>` : '';
        return `
          <tr>
            <td style="white-space:nowrap; font-size:12px; color:var(--text-muted);">${formatStockDateTime(m.created_at)}</td>
            <td><strong>${VOXIUM_CATALOG.escapeHtml(m.figure_name || `Ürün #${m.figure_id}`)}</strong></td>
            <td><span class="stock-delta-badge ${deltaClass}">${deltaTxt}</span></td>
            <td style="font-family:var(--font-mono); font-size:12.5px;">${m.previous_qty} → <strong>${m.new_qty}</strong></td>
            <td><strong>${VOXIUM_CATALOG.escapeHtml(m.reason || 'Stok Güncelleme')}</strong>${safeNote}</td>
            <td style="font-size:12.5px; color:var(--text-muted);">${VOXIUM_CATALOG.escapeHtml(m.actor || 'Admin')}</td>
          </tr>
        `;
      }).join('');
    }
  }
}

async function quickAdjustStock(figureId, delta) {
  const numId = Number(figureId);
  if (pendingStockOps.has(numId)) return;
  pendingStockOps.add(numId);
  renderAdminStock();

  try {
    const res = await fetch(`/api/figures/${numId}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'delta',
        amount: Number(delta),
        reason: Number(delta) > 0 ? 'Hızlı Stok Girişi' : 'Hızlı Stok Çıkışı',
        actor: currentAdminUser ? currentAdminUser.name : 'Admin'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast(`❌ ${data.error || 'Stok güncellenemedi.'}`);
      return;
    }
    if (data.overview) {
      adminStockCache = data.overview;
      syncLocalProductsStockFromOverview(data.overview.items);
    }
    const figName = data.figure?.name || `Ürün #${numId}`;
    toast(`📦 ${figName}: Yeni stok ${data.figure?.stock_qty ?? ''} adet`);
  } catch {
    toast('❌ Sunucuya ulaşılamadı.');
  } finally {
    pendingStockOps.delete(numId);
    renderAdminStock();
  }
}

function openStockModal(figureId) {
  const numId = Number(figureId);
  const item = adminStockCache.items.find(i => Number(i.id) === numId)
    || products.find(p => Number(p.id) === numId);
  if (!item) return;

  activeStockModalProductId = numId;
  const qty = Number(item.stock_qty ?? item.stockQty ?? 10);
  const threshold = Number(item.min_stock_threshold ?? item.minStockThreshold ?? 3);

  $('#stockModalImg').src = getProductImgSrc(item.image);
  $('#stockModalProdName').textContent = item.name;
  $('#stockModalCurrentInfo').textContent = `Mevcut stok: ${qty} adet · Kritik eşik: ${threshold} adet`;
  $('#stockAdjMode').value = 'add';
  $('#stockAdjAmount').value = 5;
  $('#stockAdjThreshold').value = threshold;
  $('#stockAdjReason').value = 'Stok Girişi';
  $('#stockAdjNote').value = '';
  $('#stockModalError').hidden = true;
  updateStockModalPreview();
  openModal('modalStockAdjust');
}

function updateStockModalPreview() {
  const item = adminStockCache.items.find(i => Number(i.id) === Number(activeStockModalProductId))
    || products.find(p => Number(p.id) === Number(activeStockModalProductId));
  const previewEl = $('#stockModalResultPreview');
  const labelEl = $('#stockAdjAmountLabel');
  if (!item || !previewEl) return;

  const currentQty = Number(item.stock_qty ?? item.stockQty ?? 10);
  const mode = $('#stockAdjMode').value;
  const amount = Math.floor(Number($('#stockAdjAmount').value) || 0);
  const threshold = Math.floor(Number($('#stockAdjThreshold').value) || 0);

  if (labelEl) {
    labelEl.textContent = mode === 'set' ? 'Yeni Stok Adedi' : (mode === 'sub' ? 'Düşülecek Adet' : 'Eklenecek Adet');
  }

  let nextQty = currentQty;
  if (mode === 'add') nextQty = currentQty + amount;
  else if (mode === 'sub') nextQty = currentQty - amount;
  else nextQty = amount;

  if (nextQty < 0) {
    previewEl.innerHTML = `<span style="color:#fda4af;">⚠️ Sonuç stok sıfırın altına düşemez (${currentQty} − ${amount} = ${nextQty}).</span>`;
  } else {
    const statusTxt = nextQty === 0 ? 'Tükendi' : (nextQty <= threshold ? 'Kritik Stok' : 'Stokta Yeterli');
    previewEl.innerHTML = `Önizleme: <strong>${currentQty} adet → ${nextQty} adet</strong> · Durum: <strong>${statusTxt}</strong> (Kritik eşik: ≤ ${threshold})`;
  }
}

$('#stockAdjMode')?.addEventListener('change', () => {
  const mode = $('#stockAdjMode').value;
  const reasonEl = $('#stockAdjReason');
  if (reasonEl) {
    if (mode === 'sub') reasonEl.value = 'Manuel Çıkış';
    else if (mode === 'set') reasonEl.value = 'Sayım Düzeltme';
    else reasonEl.value = 'Stok Girişi';
  }
  updateStockModalPreview();
});
$('#stockAdjAmount')?.addEventListener('input', updateStockModalPreview);
$('#stockAdjThreshold')?.addEventListener('input', updateStockModalPreview);

$('#formStockAdjust')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!activeStockModalProductId) return;

  const mode = $('#stockAdjMode').value;
  const rawAmount = Number($('#stockAdjAmount').value);
  const threshold = Number($('#stockAdjThreshold').value);
  const reason = $('#stockAdjReason').value;
  const note = ($('#stockAdjNote').value || '').trim();
  const errEl = $('#stockModalError');
  const submitBtn = $('#stockModalSubmitBtn');

  errEl.hidden = true;
  if (!Number.isInteger(rawAmount) || rawAmount < 0) {
    errEl.textContent = 'Lütfen geçerli bir tam sayı girin.';
    errEl.hidden = false;
    return;
  }

  const payload = {
    mode: mode === 'set' ? 'set' : 'delta',
    amount: mode === 'sub' ? -rawAmount : rawAmount,
    min_stock_threshold: threshold,
    reason,
    note,
    actor: currentAdminUser ? currentAdminUser.name : 'Admin'
  };

  if (payload.mode === 'delta' && payload.amount === 0) {
    // Sadece kritik eşiği güncellemek istiyorsa amount'u kaldır
    delete payload.amount;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Kaydediliyor...';
  try {
    const res = await fetch(`/api/figures/${activeStockModalProductId}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      errEl.textContent = data.error || 'Stok güncellenemedi.';
      errEl.hidden = false;
      return;
    }
    if (data.overview) {
      adminStockCache = data.overview;
      syncLocalProductsStockFromOverview(data.overview.items);
    }
    renderAdminStock();
    closeModal('modalStockAdjust');
    toast(`✅ ${data.figure?.name || 'Ürün'} stoğu güncellendi (${data.figure?.stock_qty} adet).`);
  } catch {
    errEl.textContent = 'Sunucuya ulaşılamadı.';
    errEl.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Stoğu Güncelle ✓';
  }
});

$('#stockSearchInput')?.addEventListener('input', renderAdminStock);
$('#stockCategoryFilter')?.addEventListener('change', renderAdminStock);
$('#stockStatusFilter')?.addEventListener('change', renderAdminStock);
$('#stockSortSelect')?.addEventListener('change', renderAdminStock);
$('#btnFilterOutOfStock')?.addEventListener('click', () => {
  if ($('#stockStatusFilter')) $('#stockStatusFilter').value = 'out_of_stock';
  renderAdminStock();
});
$('#btnFilterLowStock')?.addEventListener('click', () => {
  if ($('#stockStatusFilter')) $('#stockStatusFilter').value = 'low_stock';
  renderAdminStock();
});

// ============================================================================
// 9.7. CANLI SATIŞ & PERFORMANS ANALİTİĞİ (ANALYTICS)
// ============================================================================
let adminAnalyticsCache = null;

async function loadAdminAnalytics() {
  try {
    const res = await fetch('/api/analytics');
    if (res.ok) {
      adminAnalyticsCache = await res.json();
      renderAdminAnalytics();
      return;
    }
  } catch { }
}

function renderAdminAnalytics() {
  if (!adminAnalyticsCache) return;
  const { kpis, revenue_by_day, revenue_by_category, top_rated_products } = adminAnalyticsCache;

  // Gerçek KPI değerleri
  if ($('#kpiRevenue')) $('#kpiRevenue').textContent = money(kpis.total_revenue || 0);
  if ($('#kpiRevenueSub')) {
    $('#kpiRevenueSub').textContent = kpis.total_orders > 0
      ? `${kpis.total_orders} sipariş · Ort: ${money(kpis.avg_order_value)}`
      : 'Henüz sipariş yok';
  }
  if ($('#kpiActivePrints')) $('#kpiActivePrints').textContent = kpis.active_orders || 0;
  if ($('#kpiActiveSub')) $('#kpiActiveSub').textContent = `${kpis.completed_orders || 0} teslim edildi · 8 aşamalı hat`;
  if ($('#kpiQcValue')) $('#kpiQcValue').textContent = `%${kpis.qc_success_rate}`;
  if ($('#kpiQcSub')) $('#kpiQcSub').textContent = `${kpis.qc_logs_count || 0} kalite / kırılma kaydı`;
  if ($('#kpiResinStatus')) $('#kpiResinStatus').textContent = `${(Number(kpis.resin_total_kg) || 0).toFixed(1)} kg`;
  if ($('#kpiResinSub')) $('#kpiResinSub').textContent = `${kpis.resin_types_count || 0} farklı reçine partisi`;

  // 7 Günlük Bar Grafik
  const days = Array.isArray(revenue_by_day) ? revenue_by_day : [];
  const weekTotal = days.reduce((s, d) => s + (Number(d.revenue) || 0), 0);
  if ($('#analyticsWeekTotal')) $('#analyticsWeekTotal').textContent = money(weekTotal);

  const chartEl = $('#analyticsRevenueChart');
  if (chartEl) {
    const maxRev = Math.max(1, ...days.map(d => Number(d.revenue) || 0));
    chartEl.innerHTML = days.map(d => {
      const rev = Number(d.revenue) || 0;
      const pct = rev > 0 ? Math.max(8, Math.round((rev / maxRev) * 100)) : 3;
      const shortVal = rev >= 1000 ? `₺${(rev / 1000).toFixed(1)}k` : (rev > 0 ? `₺${Math.round(rev)}` : '₺0');
      return `
        <div class="chart-col" title="${VOXIUM_CATALOG.escapeHtml(d.label)}: ${money(rev)} (${d.orders} sipariş)">
          <span class="chart-val-lbl">${shortVal}</span>
          <div class="chart-bar-track">
            <div class="chart-bar-fill" style="height:${pct}%; ${rev === 0 ? 'opacity:0.25;' : ''}"></div>
          </div>
          <span class="chart-day-lbl">${VOXIUM_CATALOG.escapeHtml(d.label)}</span>
        </div>
      `;
    }).join('');
  }

  const miniEl = $('#analyticsMiniStats');
  if (miniEl) {
    miniEl.innerHTML = `
      <div class="analytics-mini-pill">
        <span>Kayıtlı Üye</span>
        <strong>${kpis.total_users || 0}</strong>
      </div>
      <div class="analytics-mini-pill">
        <span>Mağaza Puanı</span>
        <strong style="color:#facc15;">★ ${kpis.total_reviews > 0 ? Number(kpis.avg_store_rating).toFixed(1) : '—'} (${kpis.total_reviews || 0})</strong>
      </div>
      <div class="analytics-mini-pill">
        <span>Aktif Kupon</span>
        <strong style="color:#d8b580;">${kpis.active_coupons || 0}</strong>
      </div>
    `;
  }

  // Kategori Dağılım Çubukları
  const catEl = $('#analyticsCategoryBars');
  if (catEl) {
    const cats = Array.isArray(revenue_by_category) ? revenue_by_category.slice(0, 6) : [];
    const hasSales = cats.some(c => Number(c.revenue) > 0);
    const maxMetric = Math.max(1, ...cats.map(c => hasSales ? Number(c.revenue) : Number(c.catalog_count)));
    catEl.innerHTML = cats.map(c => {
      const val = hasSales ? Number(c.revenue) : Number(c.catalog_count);
      const pct = Math.max(6, Math.round((val / maxMetric) * 100));
      const rightText = hasSales ? `${money(c.revenue)} (${c.units_sold} adet)` : `${c.catalog_count} ürün`;
      return `
        <div class="cat-bar-item">
          <div class="cat-bar-head">
            <span>${VOXIUM_CATALOG.escapeHtml(c.category)}</span>
            <small>${rightText}</small>
          </div>
          <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');
  }

  // En Yüksek Puanlı Ürünler
  const topRatedEl = $('#analyticsTopRated');
  if (topRatedEl) {
    const rated = Array.isArray(top_rated_products) ? top_rated_products : [];
    if (!rated.length) {
      topRatedEl.innerHTML = `<h4>⭐ En Yüksek Puanlı Ürünler</h4><p style="font-size:12px; color:var(--text-muted); margin:0;">Henüz puanlanmış ürün bulunmuyor.</p>`;
    } else {
      topRatedEl.innerHTML = `
        <h4>⭐ En Yüksek Puanlı Ürünler</h4>
        ${rated.map(r => `
          <div class="top-rated-row">
            <span>${VOXIUM_CATALOG.escapeHtml(r.name)}</span>
            <strong>★ ${Number(r.avg_rating).toFixed(1)} <small style="color:var(--text-muted); font-weight:400;">(${r.review_count})</small></strong>
          </div>
        `).join('')}
      `;
    }
  }
}

// ============================================================================
// 9.8. CANLI BİLDİRİM MERKEZİ (NOTIFICATION CENTER)
// ============================================================================
let adminNotifCache = { total_count: 0, items: [] };

function getReadNotifIds() {
  try {
    const arr = JSON.parse(localStorage.getItem('voxium-admin-read-notifs') || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveReadNotifIds(ids) {
  try {
    localStorage.setItem('voxium-admin-read-notifs', JSON.stringify(ids.slice(-200)));
  } catch { }
}

async function loadAdminNotifications() {
  try {
    const res = await fetch('/api/notifications');
    if (res.ok) {
      adminNotifCache = await res.json();
      renderAdminNotifications();
    }
  } catch { }
}

function renderAdminNotifications() {
  const items = Array.isArray(adminNotifCache.items) ? adminNotifCache.items : [];
  const readIds = new Set(getReadNotifIds());
  const unreadCount = items.filter(i => !readIds.has(i.id)).length;

  const badge = $('#adminNotifBadge');
  if (badge) {
    badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    badge.hidden = unreadCount === 0;
  }

  const listEl = $('#adminNotifList');
  if (!listEl) return;
  if (!items.length) {
    listEl.innerHTML = `<div class="admin-notif-empty">✨ Şu anda bekleyen uyarı veya bildirim yok.</div>`;
    return;
  }

  listEl.innerHTML = items.map(n => {
    const isUnread = !readIds.has(n.id);
    return `
      <button type="button" class="admin-notif-item ${VOXIUM_CATALOG.escapeHtml(n.severity || 'info')} ${isUnread ? 'unread' : ''}"
        data-notif-id="${VOXIUM_CATALOG.escapeHtml(n.id)}" data-notif-tab="${VOXIUM_CATALOG.escapeHtml(n.target_tab || 'dashboard')}">
        <span class="admin-notif-icon">${VOXIUM_CATALOG.escapeHtml(n.icon || '🔔')}</span>
        <div class="admin-notif-body">
          <strong>${VOXIUM_CATALOG.escapeHtml(n.title)}</strong>
          <p>${VOXIUM_CATALOG.escapeHtml(n.message)}</p>
        </div>
      </button>
    `;
  }).join('');
}

$('#adminNotifBtn')?.addEventListener('click', e => {
  e.stopPropagation();
  const panel = $('#adminNotifPanel');
  if (!panel) return;
  const willOpen = panel.hidden;
  panel.hidden = !willOpen;
  if (willOpen) loadAdminNotifications();
});

$('#markAllNotifsReadBtn')?.addEventListener('click', e => {
  e.stopPropagation();
  const allIds = (adminNotifCache.items || []).map(i => i.id);
  const merged = [...new Set([...getReadNotifIds(), ...allIds])];
  saveReadNotifIds(merged);
  renderAdminNotifications();
  toast('✓ Tüm bildirimler okundu olarak işaretlendi.');
});

document.addEventListener('click', e => {
  if (!e.target.closest('#adminNotifWrap')) {
    const panel = $('#adminNotifPanel');
    if (panel) panel.hidden = true;
  }
  const notifItem = e.target.closest('[data-notif-tab]');
  if (notifItem) {
    const id = notifItem.dataset.notifId;
    const tab = notifItem.dataset.notifTab;
    const readIds = getReadNotifIds();
    if (id && !readIds.includes(id)) {
      readIds.push(id);
      saveReadNotifIds(readIds);
    }
    const panel = $('#adminNotifPanel');
    if (panel) panel.hidden = true;
    renderAdminNotifications();
    switchTab(tab);
  }
});

// ============================================================================
// 9.9. MÜŞTERİ & EKİP YÖNETİMİ (CRM)
// ============================================================================
let adminCustomersCache = [];

async function loadAdminCustomers() {
  try {
    const res = await fetch('/api/users');
    if (res.ok) {
      const rows = await res.json();
      adminCustomersCache = Array.isArray(rows) ? rows : [];
      renderAdminCustomers();
    }
  } catch { }
}

function renderAdminCustomers() {
  const badge = $('#customerBadgeCount');
  if (badge) badge.textContent = adminCustomersCache.length;

  const kpiEl = $('#crmKpiGrid');
  if (kpiEl) {
    const total = adminCustomersCache.length;
    const admins = adminCustomersCache.filter(u => u.role === 'admin').length;
    const customers = total - admins;
    const totalSpent = adminCustomersCache.reduce((s, u) => s + (Number(u.total_spent) || 0), 0);
    kpiEl.innerHTML = `
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Toplam Üye</span><strong class="stock-kpi-val">${total}</strong></div>
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Müşteriler</span><strong class="stock-kpi-val" style="color:#38bdf8;">${customers}</strong></div>
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Yöneticiler</span><strong class="stock-kpi-val" style="color:#d8b580;">${admins}</strong></div>
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Toplam Üye Harcaması</span><strong class="stock-kpi-val" style="color:#34d399; font-size:19px;">${money(totalSpent)}</strong></div>
    `;
  }

  const tbody = $('#adminCustomersTable');
  if (!tbody) return;
  const q = ($('#crmSearchInput')?.value || '').trim().toLocaleLowerCase('tr');
  const roleF = $('#crmRoleFilter')?.value || 'all';

  const list = adminCustomersCache.filter(u => {
    if (roleF !== 'all' && u.role !== roleF) return false;
    if (q && !`${u.name} ${u.email} ${u.interest || ''}`.toLocaleLowerCase('tr').includes(q)) return false;
    return true;
  });

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">Kriterlere uygun kullanıcı bulunamadı.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(u => {
    const isAdmin = u.role === 'admin';
    const nextRole = isAdmin ? 'customer' : 'admin';
    return `
      <tr>
        <td>
          <strong>${VOXIUM_CATALOG.escapeHtml(u.name)}</strong><br>
          <small style="color:var(--text-dim);">${VOXIUM_CATALOG.escapeHtml(u.email)}</small>
        </td>
        <td><span class="role-pill ${isAdmin ? 'admin' : 'customer'}">${isAdmin ? '🛡️ Admin' : '👤 Müşteri'}</span></td>
        <td style="font-size:12.5px; color:var(--text-muted);">${VOXIUM_CATALOG.escapeHtml(u.interest || '-')}</td>
        <td style="font-family:var(--font-mono);">${Number(u.order_count) || 0}</td>
        <td style="font-family:var(--font-mono); font-weight:700; color:#34d399;">${money(u.total_spent || 0)}</td>
        <td style="font-family:var(--font-mono);">${Number(u.review_count) || 0}</td>
        <td style="text-align:right; white-space:nowrap;">
          <button type="button" class="t-action-btn" data-toggle-user-role="${u.id}" data-next-role="${nextRole}" title="Rol Değiştir">
            ${isAdmin ? 'Müşteri Yap' : 'Admin Yap'}
          </button>
          <button type="button" class="t-action-btn" data-reset-user-pass="${u.id}" data-user-name="${VOXIUM_CATALOG.escapeHtml(u.name)}" title="Parola Güncelle">🔑</button>
          <button type="button" class="t-del-btn" data-delete-user="${u.id}" data-user-name="${VOXIUM_CATALOG.escapeHtml(u.name)}">Sil</button>
        </td>
      </tr>
    `;
  }).join('');
}

$('#crmSearchInput')?.addEventListener('input', renderAdminCustomers);
$('#crmRoleFilter')?.addEventListener('change', renderAdminCustomers);
$('#openNewUserModal')?.addEventListener('click', () => {
  $('#formNewUser')?.reset();
  if ($('#newUserError')) $('#newUserError').hidden = true;
  openModal('modalNewUser');
});

$('#formNewUser')?.addEventListener('submit', async e => {
  e.preventDefault();
  const errEl = $('#newUserError');
  const btn = $('#newUserSubmitBtn');
  errEl.hidden = true;
  btn.disabled = true;
  btn.textContent = 'Oluşturuluyor...';
  try {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('#newUserName').value,
        email: $('#newUserEmail').value,
        password: $('#newUserPassword').value,
        role: $('#newUserRole').value,
        interest: $('#newUserInterest').value
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      errEl.textContent = data.error || 'Kullanıcı oluşturulamadı.';
      errEl.hidden = false;
      return;
    }
    closeModal('modalNewUser');
    await loadAdminCustomers();
    loadAdminAnalytics();
    toast(`✅ ${data.user.name} başarıyla eklendi.`);
  } catch {
    errEl.textContent = 'Sunucuya ulaşılamadı.';
    errEl.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Hesabı Oluştur ✓';
  }
});

// ============================================================================
// 9.10. KUPON & İNDİRİM KODU YÖNETİMİ (COUPONS)
// ============================================================================
let adminCouponsCache = [];

async function loadAdminCoupons() {
  try {
    const res = await fetch('/api/coupons');
    if (res.ok) {
      const rows = await res.json();
      adminCouponsCache = Array.isArray(rows) ? rows : [];
      renderAdminCoupons();
    }
  } catch { }
}

function renderAdminCoupons() {
  const activeCnt = adminCouponsCache.filter(c => Number(c.active) === 1).length;
  const totalUses = adminCouponsCache.reduce((s, c) => s + (Number(c.used_count) || 0), 0);

  const badge = $('#couponBadgeCount');
  if (badge) badge.textContent = activeCnt;

  const kpiEl = $('#couponKpiGrid');
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Toplam Kupon</span><strong class="stock-kpi-val">${adminCouponsCache.length}</strong></div>
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Aktif Kupon</span><strong class="stock-kpi-val" style="color:#34d399;">${activeCnt}</strong></div>
      <div class="stock-kpi-card"><span class="stock-kpi-lbl">Toplam Kullanım</span><strong class="stock-kpi-val" style="color:#d8b580;">${totalUses}</strong></div>
    `;
  }

  const tbody = $('#adminCouponsTable');
  if (!tbody) return;
  if (!adminCouponsCache.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:26px; color:var(--text-muted);">Henüz kupon kodu oluşturulmadı. Soldaki formdan ilk kampanya kodunu ekleyebilirsiniz.</td></tr>`;
    return;
  }

  tbody.innerHTML = adminCouponsCache.map(c => {
    const isActive = Number(c.active) === 1;
    const discTxt = c.discount_type === 'percent' ? `%${c.discount_value}` : money(c.discount_value);
    const usageTxt = c.max_uses != null ? `${c.used_count} / ${c.max_uses}` : `${c.used_count} / ∞`;
    const expTxt = c.expires_at ? VOXIUM_CATALOG.escapeHtml(c.expires_at) : 'Süresiz';
    const descHtml = c.description ? `<br><small style="color:var(--text-dim);">${VOXIUM_CATALOG.escapeHtml(c.description)}</small>` : '';
    return `
      <tr>
        <td><span class="coupon-code-pill">${VOXIUM_CATALOG.escapeHtml(c.code)}</span>${descHtml}</td>
        <td><strong style="color:#34d399; font-family:var(--font-mono);">${discTxt}</strong></td>
        <td style="font-family:var(--font-mono);">${c.min_order_amount > 0 ? money(c.min_order_amount) : 'Yok'}</td>
        <td style="font-family:var(--font-mono);">${usageTxt}</td>
        <td style="font-size:12px; color:var(--text-muted);">${expTxt}</td>
        <td><span class="stock-status-pill ${isActive ? 'in_stock' : 'out_of_stock'}">${isActive ? '✓ Aktif' : '⏸ Pasif'}</span></td>
        <td style="text-align:right; white-space:nowrap;">
          <button type="button" class="t-action-btn" data-toggle-coupon="${c.id}" data-next-active="${isActive ? '0' : '1'}">${isActive ? 'Duraklat' : 'Aktifleştir'}</button>
          <button type="button" class="t-del-btn" data-delete-coupon="${c.id}">Sil</button>
        </td>
      </tr>
    `;
  }).join('');
}

$('#formCreateCoupon')?.addEventListener('submit', async e => {
  e.preventDefault();
  const errEl = $('#couponFormError');
  const btn = $('#couponCreateBtn');
  errEl.hidden = true;
  btn.disabled = true;
  btn.textContent = 'Oluşturuluyor...';
  try {
    const res = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: $('#couponCodeInput').value,
        discount_type: $('#couponTypeSelect').value,
        discount_value: Number($('#couponValueInput').value),
        min_order_amount: Number($('#couponMinOrderInput').value || 0),
        max_uses: $('#couponMaxUsesInput').value ? Number($('#couponMaxUsesInput').value) : null,
        expires_at: $('#couponExpiresInput').value || null,
        description: $('#couponDescInput').value
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      errEl.textContent = data.error || 'Kupon oluşturulamadı.';
      errEl.hidden = false;
      return;
    }
    $('#formCreateCoupon').reset();
    await loadAdminCoupons();
    loadAdminAnalytics();
    toast(`🎟️ ${data.coupon.code} kupon kodu yayınlandı!`);
  } catch {
    errEl.textContent = 'Sunucuya ulaşılamadı.';
    errEl.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = '🎟️ Kuponu Oluştur & Yayınla';
  }
});

// ============================================================================
// 9.11. CSV / EXCEL RAPOR DIŞA AKTARIM MOTORU
// ============================================================================
function escapeCsvCell(val) {
  let str = val == null ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\n\r;]/.test(str)) str = `"${str.replace(/"/g, '""')}"`;
  return str;
}

function downloadCsvReport(filename, headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map(row => row.map(escapeCsvCell).join(';'))
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast(`📥 ${filename} indirildi (${rows.length} satır).`);
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

$('#exportOrdersCsvBtn')?.addEventListener('click', () => {
  downloadCsvReport(
    `voxium-siparisler-${todayStamp()}.csv`,
    ['Sipariş Kodu', 'Müşteri', 'Ürün', 'Özellikler', 'Tutar (TL)', 'Aşama', 'Yazıcı', 'Reçine', 'ETA'],
    orders.map(o => [o.orderId, o.customer, o.itemName, o.specs, o.price, `${o.stageIndex}/8`, o.printer, o.resin, o.eta])
  );
});

$('#exportStockCsvBtn')?.addEventListener('click', () => {
  downloadCsvReport(
    `voxium-stok-envanteri-${todayStamp()}.csv`,
    ['Ürün ID', 'Ürün Adı', 'Kategori', 'Temel Fiyat (TL)', 'Mevcut Stok', 'Kritik Eşik', 'Durum', 'Stok Değeri (TL)'],
    (adminStockCache.items || []).map(i => [i.id, i.name, i.category, i.base_price, i.stock_qty, i.min_stock_threshold, i.stock_status, i.stock_value])
  );
});

$('#exportMovementsCsvBtn')?.addEventListener('click', () => {
  downloadCsvReport(
    `voxium-stok-hareketleri-${todayStamp()}.csv`,
    ['Tarih', 'Ürün', 'Değişim', 'Önceki Stok', 'Yeni Stok', 'Sebep', 'Not', 'İşlemi Yapan'],
    (adminStockCache.recent_movements || []).map(m => [m.created_at, m.figure_name || `#${m.figure_id}`, m.delta, m.previous_qty, m.new_qty, m.reason, m.note, m.actor])
  );
});

$('#exportCustomersCsvBtn')?.addEventListener('click', () => {
  downloadCsvReport(
    `voxium-uyeler-${todayStamp()}.csv`,
    ['ID', 'Ad Soyad', 'E-posta', 'Rol', 'İlgi Alanı', 'Sipariş Sayısı', 'Toplam Harcama (TL)', 'Yorum Sayısı'],
    adminCustomersCache.map(u => [u.id, u.name, u.email, u.role, u.interest, u.order_count, u.total_spent, u.review_count])
  );
});

$('#exportReviewsCsvBtn')?.addEventListener('click', () => {
  downloadCsvReport(
    `voxium-yorumlar-${todayStamp()}.csv`,
    ['ID', 'Ürün', 'Kullanıcı', 'Puan', 'Yorum', 'Doğrulanmış Alıcı', 'Fotoğraf Sayısı', 'Tarih'],
    adminReviewsCache.map(r => [r.id, r.figure_name || `#${r.figure_id}`, r.author_name, r.rating, r.comment, r.verified_purchase ? 'Evet' : 'Hayır', (r.photos || []).length, r.created_at])
  );
});

// Tablo değiştirme butonları ve yenileme
document.addEventListener('click', async e => {
  const tableBtn = e.target.closest('.db-tab-btn');
  if (tableBtn) {
    renderSelectedDbTable(tableBtn.dataset.table);
  }
  if (e.target.closest('#refreshDbBtn')) {
    renderDatabaseViewer();
  }
  if (e.target.closest('#refreshReviewsBtn')) {
    loadAdminReviews();
  }
  if (e.target.closest('#refreshStockBtn')) {
    loadAdminStock();
  }
  if (e.target.closest('#refreshCustomersBtn')) {
    loadAdminCustomers();
  }
  if (e.target.closest('#refreshCouponsBtn')) {
    loadAdminCoupons();
  }
  const quickBtn = e.target.closest('[data-quick-stock-id]');
  if (quickBtn) {
    quickAdjustStock(quickBtn.dataset.quickStockId, quickBtn.dataset.quickDelta);
    loadAdminNotifications();
    return;
  }
  const openStockBtn = e.target.closest('[data-open-stock-modal]');
  if (openStockBtn) {
    openStockModal(openStockBtn.dataset.openStockModal);
    return;
  }
  const delRevBtn = e.target.closest('[data-admin-delete-review]');
  if (delRevBtn) {
    deleteAdminReview(delRevBtn.dataset.adminDeleteReview);
    return;
  }
  // CRM İşlemleri
  const roleBtn = e.target.closest('[data-toggle-user-role]');
  if (roleBtn) {
    const uid = roleBtn.dataset.toggleUserRole;
    const nextRole = roleBtn.dataset.nextRole;
    try {
      const res = await fetch(`/api/users/${uid}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { toast(`❌ ${data.error || 'Rol güncellenemedi.'}`); return; }
      await loadAdminCustomers();
      toast(`✅ ${data.user.name} rolü "${nextRole}" olarak güncellendi.`);
    } catch { toast('❌ Sunucuya ulaşılamadı.'); }
    return;
  }
  const passBtn = e.target.closest('[data-reset-user-pass]');
  if (passBtn) {
    const uid = passBtn.dataset.resetUserPass;
    const uname = passBtn.dataset.userName || 'Kullanıcı';
    const nextPass = prompt(`"${uname}" için yeni parola (en az 3 karakter):`);
    if (nextPass && nextPass.trim().length >= 3) {
      try {
        const res = await fetch(`/api/users/${uid}/password`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: nextPass.trim() })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { toast(`❌ ${data.error || 'Parola güncellenemedi.'}`); return; }
        toast(`🔑 ${uname} parolası güncellendi.`);
      } catch { toast('❌ Sunucuya ulaşılamadı.'); }
    } else if (nextPass !== null) {
      toast('❌ Parola en az 3 karakter olmalıdır.');
    }
    return;
  }
  const delUserBtn = e.target.closest('[data-delete-user]');
  if (delUserBtn) {
    const uid = delUserBtn.dataset.deleteUser;
    const uname = delUserBtn.dataset.userName || 'Kullanıcı';
    if (!confirm(`"${uname}" hesabını kalıcı olarak silmek istiyor musunuz?`)) return;
    try {
      const res = await fetch(`/api/users/${uid}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { toast(`❌ ${data.error || 'Kullanıcı silinemedi.'}`); return; }
      await loadAdminCustomers();
      loadAdminAnalytics();
      toast(`🗑️ ${uname} hesabı silindi.`);
    } catch { toast('❌ Sunucuya ulaşılamadı.'); }
    return;
  }
  // Kupon İşlemleri
  const toggleCpnBtn = e.target.closest('[data-toggle-coupon]');
  if (toggleCpnBtn) {
    const cid = toggleCpnBtn.dataset.toggleCoupon;
    const nextActive = toggleCpnBtn.dataset.nextActive === '1';
    try {
      const res = await fetch(`/api/coupons/${cid}/toggle`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive })
      });
      if (!res.ok) { toast('❌ Kupon durumu değiştirilemedi.'); return; }
      await loadAdminCoupons();
      loadAdminAnalytics();
      toast(nextActive ? '✅ Kupon aktifleştirildi.' : '⏸ Kupon duraklatıldı.');
    } catch { toast('❌ Sunucuya ulaşılamadı.'); }
    return;
  }
  const delCpnBtn = e.target.closest('[data-delete-coupon]');
  if (delCpnBtn) {
    const cid = delCpnBtn.dataset.deleteCoupon;
    if (!confirm('Bu kupon kodunu silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`/api/coupons/${cid}`, { method: 'DELETE' });
      if (!res.ok) { toast('❌ Kupon silinemedi.'); return; }
      await loadAdminCoupons();
      loadAdminAnalytics();
      toast('🗑️ Kupon silindi.');
    } catch { toast('❌ Sunucuya ulaşılamadı.'); }
  }
});

// ============================================================================
// 10. AUTH & BAŞLATMA
// ============================================================================
// Login Form Gönderimi
$('#adminLoginForm').addEventListener('submit', e => {
  e.preventDefault();
  const u = $('#loginUsername').value;
  const p = $('#loginPassword').value;
  handleLogin(u, p);
});

// Logout Butonu
$('#logoutBtn').addEventListener('click', (e) => {
  e.preventDefault();
  handleLogout();
});

function initAdmin() {
  saveAll();
  renderDashboard();
  renderOrdersTable();
  renderAdminKanban();
  renderPrinters();
  renderResins();
  renderAdminProducts();
  renderQcLogs();
  populatePrinterSelects();
  loadDataFromAPI();
  loadAdminReviews();
  loadAdminStock();
  loadAdminAnalytics();
  loadAdminNotifications();
  loadAdminCustomers();
  loadAdminCoupons();
}

// Sayfa ilk yüklendiğinde sunucu oturumu (SSO) kontrolü
checkAdminAuth().then(isAuthenticated => {
  if (isAuthenticated) {
    initAdmin();
  }
});


