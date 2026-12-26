/**
 * VOXIUM — 3D PRINTED COLLECTIBLES & CUSTOM MINIATURE PLATFORM
 * Core Application Engine & State Machine
 * Authors: Alper Kutlubay, Arda Balcı, Furkan Enes Özmen
 */

// ============================================================================
// 0. GÖRSEL YARDIMCI MOTORU
// ============================================================================
function getProductImgSrc(img) {
  if (!img) return 'assets/mystery.webp';
  if (img.startsWith('data:') || img.startsWith('http') || img.startsWith('blob:')) return img;
  if (img.startsWith('/') || img.startsWith('assets/')) return img;
  return `assets/${img}`;
}

// ============================================================================
// 1. ÜRÜN VERİTABANI (Curated Collectible Catalog - 60 Ürün)
// ============================================================================
const DEFAULT_PRODUCTS = (typeof VOXIUM_PRODUCTS !== 'undefined' && Array.isArray(VOXIUM_PRODUCTS))
  ? VOXIUM_PRODUCTS
  : ((typeof window !== 'undefined' && Array.isArray(window.VOXIUM_PRODUCTS)) ? window.VOXIUM_PRODUCTS : []);
const Catalog = VOXIUM_CATALOG;

const savedProducts = JSON.parse(localStorage.getItem('voxium-products') || 'null');
let products = (savedProducts && savedProducts.length >= DEFAULT_PRODUCTS.length && DEFAULT_PRODUCTS.length > 0) ? savedProducts : DEFAULT_PRODUCTS;
products = repairVoxiumProducts(products);

// ============================================================================
// 2. 8 AŞAMALI STATE MACHINE TANIMI (Rapor Kapsamı)
// ============================================================================
const PRODUCTION_STAGES = [
  {
    id: 1,
    key: 'file_verification',
    name: 'Dosya & Dilimleme Kontrolü',
    shortName: '1. STL Analiz',
    icon: '📐',
    desc: '3D model dilimleme yazılımında (Chitubox Pro) analiz edildi. Mikron düzeyinde destek açıları hesaplandı ve reçine akış kanalları doğrulandı.',
    defaultDuration: '2 Saat',
    dept: 'CAD & Dilimleme Laboratuvarı'
  },
  {
    id: 2,
    key: 'queued',
    name: 'Yazıcı Çiftliği Kuyruğuna Alındı',
    shortName: '2. Kuyrukta',
    icon: '⏳',
    desc: 'Sipariş reçine türüne (8K Tough) ve renk partisine göre gruplanarak uygun SLA fotopolimer yazıcı havuzuna atandı.',
    defaultDuration: '4 Saat',
    dept: 'Yazıcı Çiftliği Planlama'
  },
  {
    id: 3,
    key: 'printing',
    name: '3D SLA Baskı Devam Ediyor',
    shortName: '3. Baskıda',
    icon: '⚡',
    desc: '0.02mm (20 mikron) katman kalınlığında monokrom 8K LCD ışık kaynağıyla fotopolimer reçine katman katman kürleniyor.',
    defaultDuration: '8-14 Saat',
    dept: 'Elegoo & Phrozen Farm #A'
  },
  {
    id: 4,
    key: 'wash_cure',
    name: 'IPA Yıkama & UV Kürleme',
    shortName: '4. Yıkama/Kür',
    icon: '🧪',
    desc: 'Parça çift kademeli %99.9 saflıkta izopropil alkol banyosunda artık reçineden arındırıldı ve 405nm UV fırınında nihai moleküler sertliğe ulaştırıldı.',
    defaultDuration: '3 Saat',
    dept: 'Kimyasal Yıkama İstasyonu'
  },
  {
    id: 5,
    key: 'support_sanding',
    name: 'Destek Sökümü & Mikro Zımpara',
    shortName: '5. Destek & Zımpara',
    icon: '🪚',
    desc: 'Zanaatkarlarımız mikroskop altında temas noktalarını cerrahi neşterle temizledi; 1500 kum ıslak zımpara ile dikiş izleri pürüzsüzleştirildi.',
    defaultDuration: '4 Saat',
    dept: 'Artisan Zanaat Masası'
  },
  {
    id: 6,
    key: 'painting_priming',
    name: 'Astar & Artisan El Boyama',
    shortName: '6. Astar & Boya',
    icon: '🎨',
    desc: 'Airbrush ile profesyonel mikro-astar (primed grey) uygulandı. Seçilen pakete göre stüdyo sanatçıları tarafından gölgelendirme ve vernik atıldı.',
    defaultDuration: '6-12 Saat',
    dept: 'Boya & Hava Kabini'
  },
  {
    id: 7,
    key: 'qc_inspection',
    name: 'Dijital QC & Kırılgan Parça Kontrolü',
    shortName: '7. Kalite Kontrol (QC)',
    icon: '🔬',
    desc: 'Dijital muayene kontrol listesi uygulandı: İnce uzuvlar, hava kabarcığı testi ve manyetik eklem yuvaları onaylandı.',
    defaultDuration: '2 Saat',
    dept: 'Kalite Güvence Laboratuvarı'
  },
  {
    id: 8,
    key: 'shipped',
    name: 'Kırılma Korumalı Ambalaj & Kargoda',
    shortName: '8. Kargolandı',
    icon: '📦',
    desc: 'Figür darbe emici özel kesim EVA köpük yatağına yerleştirildi, mühürlendi ve takip koduyla sigortalı kuryeye teslim edildi.',
    defaultDuration: 'Tamamlandı',
    dept: 'Lojistik & Güvenli Sevkiyat'
  }
];

// ============================================================================
// 3. GERÇEK SİPARİŞ & ÜRETİM VERİTABANI (SQLite / LocalStorage)
// ============================================================================
// Eski demo/mock siparişleri ve oturumları önbellekten temizle
let storedOrders = JSON.parse(localStorage.getItem('voxium-orders') || 'null');
if (storedOrders && storedOrders.some(o => o.orderId === 'VX-1082' || o.orderId === 'VX-4401')) {
  localStorage.removeItem('voxium-orders');
  storedOrders = null;
}
let trackedOrders = storedOrders || [];

let storedCust = JSON.parse(localStorage.getItem('voxium-customer-auth') || 'null');
if (storedCust && (storedCust.email === 'selin@voxium.com' || storedCust.name === 'Selin Türkmen')) {
  localStorage.removeItem('voxium-customer-auth');
  storedCust = null;
}

// ============================================================================
// 3.5. MÜŞTERİ ÜYELİK & SUNUCU OTURUMU (SSO AUTH)
// ============================================================================
// Eski istemci tarafı düz metin şifre önbelleğini temizle
try { localStorage.removeItem('voxium-customers'); } catch { }
let currentCustomer = storedCust;

async function syncAuthSession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) return;
    const data = await res.json();
    if (data.authenticated && data.user) {
      currentCustomer = data.user;
      localStorage.setItem('voxium-customer-auth', JSON.stringify(currentCustomer));
    } else {
      currentCustomer = null;
      localStorage.removeItem('voxium-customer-auth');
    }
    updateCustomerUI();
  } catch { }
}

function updateCustomerUI() {
  const loginBtn = $('#openAuthModalBtn');
  const loggedWrap = $('#userLoggedWrap');
  const navAvatar = $('#navUserAvatar');
  const navName = $('#navUserName');
  const dropFullName = $('#dropdownFullName');
  const dropEmail = $('#dropdownEmail');
  const annBtn = $('#annLoginBtn');
  const annAdminBtn = $('#annAdminBtn');
  const mobLink = $('#mobileAuthLink');
  const mobLogout = $('#mobileLogoutBtn');
  const navAdminLink = $('#navAdminPanelLink');
  const mobAdminLink = $('#mobileAdminPanelLink');
  const profileAdminBtn = $('#profileAdminPanelBtn');
  const tierTag = $('#dropdownTierTag');
  const adminEmails = ['alper@voxium.com', 'arda@voxium.com', 'furkan@voxium.com'];
  const isAdmin = Boolean(
    currentCustomer && (
      currentCustomer.role === 'admin' ||
      adminEmails.includes(String(currentCustomer.email || '').trim().toLowerCase())
    )
  );

  if (navAdminLink) navAdminLink.hidden = !isAdmin;
  if (mobAdminLink) mobAdminLink.hidden = !isAdmin;
  if (annAdminBtn) annAdminBtn.hidden = !isAdmin;
  if (profileAdminBtn) profileAdminBtn.hidden = !isAdmin;
  if (tierTag) tierTag.textContent = isAdmin ? 'Studio Admin' : 'VIP Collector';

  if (currentCustomer) {
    if (loginBtn) loginBtn.style.display = 'none';
    if (loggedWrap) loggedWrap.style.display = 'block';

    const initials = currentCustomer.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    if (navAvatar) navAvatar.textContent = initials;
    if (navName) navName.textContent = currentCustomer.name.split(' ')[0];
    if (dropFullName) dropFullName.textContent = currentCustomer.name;
    if (dropEmail) dropEmail.textContent = currentCustomer.email;
    if (annBtn) annBtn.textContent = `👤 ${currentCustomer.name.split(' ')[0]} (Profilim)`;
    if (mobLink) mobLink.textContent = `👤 Profilim & Siparişlerim (${currentCustomer.name.split(' ')[0]})`;
    if (mobLogout) mobLogout.style.display = 'block';
  } else {
    if (loginBtn) loginBtn.style.display = 'flex';
    if (loggedWrap) loggedWrap.style.display = 'none';
    const menu = $('#userDropdownMenu');
    if (menu) menu.classList.remove('show');
    if (annBtn) annBtn.textContent = '👤 Üye Girişi / Profilim';
    if (mobLink) mobLink.textContent = '👤 Üye Girişi / Kayıt Ol';
    if (mobLogout) mobLogout.style.display = 'none';
  }

  updateTrackerChips();
  if ($('#configModal')?.open && currentConfig.product) {
    renderReviewAuthorBar();
    renderCurrentProductReviews();
  }
}

function openAuthModal(tab = 'login') {
  const modal = $('#userAuthModal');
  if (!modal) return;
  switchAuthTab(tab);
  modal.showModal();
}

function closeAuthModal() {
  const modal = $('#userAuthModal');
  if (modal) modal.close();
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  $('#tabBtnLogin').classList.toggle('active', isLogin);
  $('#tabBtnRegister').classList.toggle('active', !isLogin);
  $('#formUserLogin').style.display = isLogin ? 'flex' : 'none';
  $('#formUserRegister').style.display = isLogin ? 'none' : 'flex';
  $('#uAuthTitle').textContent = isLogin ? 'Üye Girişi Yap' : 'Yeni Hesap Aç (Kayıt Ol)';
  $('#uAuthDesc').textContent = isLogin
    ? 'Sepetinize ürün eklemek, sipariş oluşturmak ve favorilerinizi kaydetmek için lütfen giriş yapın.'
    : 'Voxium Collectors Club üyesi olun, figür konfigüratörünü kullanın ve siparişlerinizi canlı takip edin.';
  $('#uLoginError').hidden = true;
  $('#uRegError').hidden = true;
}

function checkPendingAfterAuth() {
  if (window.pendingActionAfterLogin === 'custom-stl') {
    window.pendingActionAfterLogin = null;
    setTimeout(() => {
      openCustomStlModal();
    }, 350);
  } else if (window.pendingActionAfterLogin && window.pendingActionAfterLogin.type === 'review') {
    const targetId = window.pendingActionAfterLogin.productId;
    window.pendingActionAfterLogin = null;
    setTimeout(() => {
      if (!$('#configModal')?.open || currentConfig.product?.id !== Number(targetId)) {
        openConfigurator(targetId, { scrollToReviews: true });
      } else {
        renderReviewAuthorBar();
        loadProductReviews(targetId);
        $('#cfgReviewsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        $('#reviewCommentInput')?.focus();
      }
    }, 250);
  }
}

async function loginCustomer(email, password) {
  const idClean = (email || '').trim().toLowerCase();
  const pClean = (password || '').trim();

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ identifier: idClean, password: pClean })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success && data.user) {
      currentCustomer = data.user;
      localStorage.setItem('voxium-customer-auth', JSON.stringify(currentCustomer));
      updateCustomerUI();
      closeAuthModal();
      toast(`🎉 Hoş geldiniz, ${data.user.name}!`);
      loadDataFromAPI();
      checkPendingAfterAuth();
      return true;
    }
    $('#uLoginError').hidden = false;
    $('#uLoginError').textContent = data.error || 'Kullanıcı adı / E-posta veya şifre hatalı!';
    return false;
  } catch (err) {
    $('#uLoginError').hidden = false;
    $('#uLoginError').textContent = 'Sunucuya ulaşılamadı. Lütfen sunucunun çalıştığından emin olun.';
    return false;
  }
}

async function registerCustomer(name, email, password, interest) {
  const eClean = email.trim().toLowerCase();

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        name: name.trim(),
        email: eClean,
        password: password.trim(),
        interest: interest
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success && data.user) {
      currentCustomer = data.user;
      localStorage.setItem('voxium-customer-auth', JSON.stringify(currentCustomer));
      updateCustomerUI();
      closeAuthModal();
      toast(`✨ Tebrikler ${data.user.name}! Hesabınız oluşturuldu.`);
      loadDataFromAPI();
      checkPendingAfterAuth();
      return true;
    }
    $('#uRegError').hidden = false;
    $('#uRegError').textContent = data.error || 'Kayıt işlemi tamamlanamadı.';
    return false;
  } catch (err) {
    $('#uRegError').hidden = false;
    $('#uRegError').textContent = 'Sunucuya ulaşılamadı. Lütfen sunucunun çalıştığından emin olun.';
    return false;
  }
}

function logoutCustomer() {
  fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => { });
  localStorage.removeItem('voxium-customer-auth');
  localStorage.removeItem('voxium-admin-auth');
  currentCustomer = null;
  updateCustomerUI();

  // Açık olan tüm modalları kapat
  const modal = $('#userProfileModal');
  if (modal && modal.open) modal.close();

  const invModal = $('#orderInvoiceDialog');
  if (invModal && invModal.open) invModal.close();

  const menu = $('#userDropdownMenu');
  if (menu) menu.classList.remove('show');

  // Tracker'ı misafir görünümüne al
  currentTrackedOrder = null;
  renderTracker();
  updateTrackerChips();

  toast('🔒 Oturumunuz başarıyla kapatıldı.');
}

// ============================================================================
// 3.6. PROFİL & CANLI SİPARİŞ TAKİBİ & GEÇMİŞ YÖNETİMİ
// ============================================================================
let activeProfileTrackedOrder = null;

function getUserOrders() {
  if (!currentCustomer) return [];
  return trackedOrders.filter(o =>
    (o.customer && o.customer.toLowerCase().includes(currentCustomer.name.split(' ')[0].toLowerCase())) ||
    (o.user_id && currentCustomer.id && o.user_id === currentCustomer.id)
  );
}

function openUserProfileModal(tab = 'live-tracker', orderId = null) {
  if (!currentCustomer) {
    toast('🔒 Profilinizi ve siparişlerinizi görmek için lütfen üye girişi yapın!');
    openAuthModal('login');
    return;
  }

  const modal = $('#userProfileModal');
  if (!modal) return;

  renderUserProfile(orderId);
  switchProfileTab(tab);
  modal.showModal();
}

function closeUserProfileModal() {
  const modal = $('#userProfileModal');
  if (modal) modal.close();
}

function switchProfileTab(tabId) {
  $$('.p-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.ptab === tabId);
  });
  $$('.p-tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `ptab-${tabId}`);
  });
}

function renderUserProfile(targetOrderId = null) {
  if (!currentCustomer) return;

  const userOrders = getUserOrders();

  // Profil Üst Bilgileri & İstatistikler
  const initials = currentCustomer.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  $('#profileModalAvatar').textContent = initials;
  $('#profileModalFullName').textContent = currentCustomer.name;
  $('#profileModalEmail').textContent = currentCustomer.email;
  $('#profileModalInterest').textContent = currentCustomer.interest || 'Anime & Tabletop';

  const totalOrders = userOrders.length;
  const activeOrders = userOrders.filter(o => o.stageIndex < 8).length;
  const deliveredOrders = userOrders.filter(o => o.stageIndex === 8).length;
  const totalSpent = userOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

  if ($('#profileTotalOrdersCount')) $('#profileTotalOrdersCount').textContent = totalOrders;
  if ($('#profileActiveOrdersCount')) $('#profileActiveOrdersCount').textContent = activeOrders;
  if ($('#profileDeliveredOrdersCount')) $('#profileDeliveredOrdersCount').textContent = deliveredOrders;
  if ($('#profileTotalSpentVal')) $('#profileTotalSpentVal').textContent = money(totalSpent);
  if ($('#pHistoryBadge')) $('#pHistoryBadge').textContent = totalOrders;

  // Hesap Detayları Sekmesi
  $('#accNameVal').textContent = currentCustomer.name;
  $('#accEmailVal').textContent = currentCustomer.email;
  $('#accInterestVal').textContent = currentCustomer.interest || 'Masaüstü D&D / Heykeller';

  // 1. Canlı Takip Sekmesi (Live Tracker)
  let orderToTrack = null;
  if (targetOrderId) {
    orderToTrack = trackedOrders.find(o => o.orderId === targetOrderId);
  }
  if (!orderToTrack) {
    orderToTrack = userOrders[0] || null;
  }
  activeProfileTrackedOrder = orderToTrack;

  // Sipariş seçici çipleri
  const selectorBar = $('#profileTrackerSelectorBar');
  const chipsWrap = $('#profileTrackerChips');
  if (selectorBar && chipsWrap) {
    if (userOrders.length > 1) {
      selectorBar.style.display = 'flex';
      chipsWrap.innerHTML = userOrders.map(o => `
        <button type="button" class="tracker-order-chip ${orderToTrack && orderToTrack.orderId === o.orderId ? 'active' : ''}" data-select-profile-order="${o.orderId}">
          #${o.orderId} (${o.stageIndex === 8 ? '✓ Teslim' : 'Aşama ' + o.stageIndex})
        </button>
      `).join('');
    } else {
      selectorBar.style.display = 'none';
    }
  }

  if (orderToTrack) {
    $('#pLiveOrderId').textContent = `#${orderToTrack.orderId}`;
    $('#pLiveItemName').textContent = orderToTrack.itemName;
    $('#pLiveItemSpecs').textContent = orderToTrack.specs;
    $('#pPrinterVal').textContent = orderToTrack.printer || 'Elegoo Saturn 4 Ultra #01';
    $('#pResinVal').textContent = orderToTrack.resin || '8K Tough Gri Reçine';
    $('#pEtaVal').textContent = orderToTrack.eta || '3-4 İş Günü';
    $('#pQcVal').textContent = orderToTrack.qcStatus || 'Tough Uzuv Direnci Onaylandı ✓';

    const curStage = PRODUCTION_STAGES.find(s => s.id === orderToTrack.stageIndex) || PRODUCTION_STAGES[0];
    $('#pLiveStageTitle').textContent = `Aşama ${orderToTrack.stageIndex}/8: ${curStage.name}`;
    $('#pStageIcon').textContent = curStage.icon;
    $('#pStageTitle').textContent = `Aşama ${curStage.id}: ${curStage.name}`;
    $('#pStageDesc').textContent = curStage.desc;

    // Timeline Adımları
    const pTimelineEl = $('#profileStagesTimeline');
    pTimelineEl.innerHTML = PRODUCTION_STAGES.map(stage => {
      let statusClass = 'pending';
      if (stage.id < orderToTrack.stageIndex) statusClass = 'completed';
      else if (stage.id === orderToTrack.stageIndex) statusClass = 'active';

      return `
        <div class="stage-step ${statusClass}" data-p-stage-id="${stage.id}">
          <div class="stage-bubble">
            ${statusClass === 'completed' ? '✓' : stage.icon}
          </div>
          <span class="stage-index">0${stage.id}</span>
          <span class="stage-name">${stage.shortName}</span>
        </div>
      `;
    }).join('');
  } else {
    $('#pLiveOrderId').textContent = '-';
    $('#pLiveItemName').textContent = 'Henüz Aktif Bir Siparişiniz Bulunmuyor';
    $('#pLiveItemSpecs').textContent = 'Katalogdan bir figür siparişi verdiğinizde 8 aşamalı üretim süreci canlı olarak burada görüntülenecektir.';
    $('#pPrinterVal').textContent = 'Beklemede';
    $('#pResinVal').textContent = 'Seçilmedi';
    $('#pEtaVal').textContent = '--';
    $('#pQcVal').textContent = 'Sipariş Bekleniyor';
    $('#pLiveStageTitle').textContent = 'Aktif Sipariş Yok';
    $('#pStageIcon').textContent = '📦';
    $('#pStageTitle').textContent = 'Sipariş Bekleniyor';
    $('#pStageDesc').textContent = 'Katalogdan bir figür siparişi verdiğinizde mikron hassasiyetindeki reçine kürleme yolculuğunu buradan izleyebilirsiniz.';
    $('#profileStagesTimeline').innerHTML = `
      <div style="text-align:center; padding:16px; color:var(--text-muted); font-size:13px; width:100%;">
        Henüz aktif bir üretim biletiniz bulunmuyor.
      </div>
    `;
  }

  // 2. Sipariş Geçmişi Sekmesi (Detaylı Ürün Listesi ile)
  const historyListEl = $('#profileOrderHistoryList');
  if (userOrders.length === 0) {
    historyListEl.innerHTML = `
      <div style="text-align:center; padding:45px 20px; color:var(--text-muted); background:rgba(255,255,255,0.02); border:1px solid var(--line); border-radius:var(--radius-lg);">
        <p style="font-size:36px; margin-bottom:10px">📦</p>
        <h4 style="color:#fff; margin-bottom:6px">Henüz Kayıtlı Bir Siparişiniz Bulunmuyor</h4>
        <p style="font-size:13px; max-width:440px; margin:0 auto 16px;">Kataloğumuzdaki 8K Tough reçine heykellerden dilediğinizi seçip sepetinize ekleyerek sipariş verebilirsiniz.</p>
        <button type="button" class="btn primary small" onclick="document.querySelector('#userProfileModal').close(); location.href='#catalog-section';">
          Figür Kataloğunu İncele →
        </button>
      </div>
    `;
  } else {
    historyListEl.innerHTML = userOrders.map(ord => {
      const stageObj = PRODUCTION_STAGES.find(s => s.id === ord.stageIndex);
      const isDone = ord.stageIndex === 8;

      const orderDate = ord.createdAt
        ? new Date(ord.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : 'Bugün';

      // Siparişteki tüm ürünler
      const orderItems = Array.isArray(ord.items) && ord.items.length > 0
        ? ord.items
        : [{
          name: ord.itemName,
          specs: ord.specs,
          price: ord.price || 450,
          qty: 1,
          lineTotal: ord.price || 450,
          image: 'dragon.webp',
          scale: '1/8 Scale',
          resin: ord.resin || '8K Tough Gri Reçine',
          finish: 'Astarlı (Primed Grey)'
        }];

      const itemsHTML = orderItems.map(item => {
        const matchedFig = products.find(p => p.name === item.name);
        const img = item.image || (matchedFig ? matchedFig.image : 'dragon.webp');

        let addonsHTML = '';
        if (item.addons) {
          const a = [];
          if (item.addons.base) a.push('Manyetik Kaide');
          if (item.addons.case) a.push('Toz Fanusu');
          if (item.addons.paintKit) a.push('Akrilik Boya Seti');
          if (a.length > 0) {
            addonsHTML = `<span class="ocd-p-pill addon">📦 ${a.join(', ')}</span>`;
          }
        }

        return `
          <div class="ocd-product-item">
            <img src="${getProductImgSrc(img)}" alt="${item.name}" class="ocd-p-thumb">
            <div class="ocd-p-info">
              <div class="ocd-p-title">${item.name}</div>
              <div class="ocd-p-pills">
                <span class="ocd-p-pill">📐 ${item.scale || '1/8'}</span>
                <span class="ocd-p-pill">🔬 ${item.resin || '8K Tough'}</span>
                <span class="ocd-p-pill">🎨 ${item.finish || 'Astarlı'}</span>
                ${addonsHTML}
              </div>
            </div>
            <div class="ocd-p-pricing">
              <div class="ocd-p-qty">${item.qty || 1} Adet × ${money(item.price || 450)}</div>
              <div class="ocd-p-price">${money(item.lineTotal || ((item.price || 450) * (item.qty || 1)))}</div>
            </div>
          </div>
        `;
      }).join('');

      return `
        <article class="order-card-detailed" data-order-id="${ord.orderId}">
          <div class="ocd-header-bar">
            <div class="ocd-id-group">
              <span class="ocd-id-badge">#${ord.orderId}</span>
              <span class="ocd-date">📅 ${orderDate}</span>
            </div>
            <div class="ocd-status-price">
              <span class="t-badge ${isDone ? 'done' : 'active'}">
                ${stageObj ? stageObj.icon + ' ' + stageObj.name : 'Aşama ' + ord.stageIndex}
              </span>
              <span class="ocd-total-price">${money(ord.price || 450)}</span>
            </div>
          </div>

          <!-- Atölye & Üretim Parkuru Bilgi Şeridi -->
          <div class="ocd-workshop-strip">
            <div class="ocd-ws-item">
              <span class="ocd-ws-lbl">Atanan SLA Yazıcı</span>
              <span class="ocd-ws-val highlight">🖨️ ${ord.printer || 'Elegoo Saturn 4 Ultra #01'}</span>
            </div>
            <div class="ocd-ws-item">
              <span class="ocd-ws-lbl">Reçine Partisi</span>
              <span class="ocd-ws-val">🧪 ${ord.resin || '8K Tough Gri'}</span>
            </div>
            <div class="ocd-ws-item">
              <span class="ocd-ws-lbl">Teslimat / ETA</span>
              <span class="ocd-ws-val">⏱️ ${ord.eta || '3-4 İş Günü'}</span>
            </div>
            <div class="ocd-ws-item">
              <span class="ocd-ws-lbl">QC Muayene Onayı</span>
              <span class="ocd-ws-val" style="color:var(--emerald)">🛡️ ${ord.qcStatus || 'QC Onaylandı ✓'}</span>
            </div>
          </div>

          <!-- Alınan Ürünler Listesi -->
          <div class="ocd-products-box">
            <div class="ocd-box-title">
              <span>Siparişteki Figürler (${orderItems.length} Kalem)</span>
              <span style="font-size:11px; font-weight:normal; color:var(--text-dim)">0.02mm Mikron Hassasiyetli Baskı</span>
            </div>
            ${itemsHTML}
          </div>

          <!-- Alt İşlem Butonları -->
          <div class="ocd-footer-actions">
            <div class="ocd-fa-left">
              <span>%100 Kırılma Sigortalı Güvenli Ambalaj • CNC EVA Köpük</span>
            </div>
            <div class="ocd-fa-btns">
              <button type="button" class="ocd-btn" data-view-invoice="${ord.orderId}">
                📄 Fatura & İş Bileti
              </button>
              <button type="button" class="ocd-btn" data-reorder="${ord.orderId}">
                🛒 Tekrar Sipariş Ver
              </button>
              <button type="button" class="ocd-btn primary" data-track-history-order="${ord.orderId}">
                ⚡ Canlı 8 Aşamalı Takip
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }
}

// ============================================================================
// 4. KULLANICI SEPETİ & FAVORİLER
// ============================================================================
let cart = JSON.parse(localStorage.getItem('voxium-cart-items') || '[]');
let favorites = JSON.parse(localStorage.getItem('voxium-favorites') || '[]');

let activeCategory = 'all';
let activeSort = 'featured';
let searchQuery = '';

// ============================================================================
// 5. YARDIMCI FORMAT FONKSİYONLARI
// ============================================================================
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const money = n => new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2
}).format(n);

function saveStorage() {
  localStorage.setItem('voxium-cart-items', JSON.stringify(cart));
  localStorage.setItem('voxium-favorites', JSON.stringify(favorites));
  localStorage.setItem('voxium-orders', JSON.stringify(trackedOrders));
  localStorage.setItem('voxium-products', JSON.stringify(products));
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

// ============================================================================
// 6. ÜRÜN KATALOĞU RENDER
// ============================================================================
function renderProducts() {
  const container = $('#products');
  const emptyEl = $('#empty');

  let list = Catalog.filter(products, { category: activeCategory, query: searchQuery,
    min: $('#filterMinPrice').value, max: $('#filterMaxPrice').value,
    size: $('#filterSize').value, finish: $('#filterFinish').value });
  $('#catalogResultCount').textContent = `${list.length} ürün bulundu · ${products.length} ürün içinde`;

  // Sıralama
  if (activeSort === 'price-asc') {
    list.sort((a, b) => a.basePrice - b.basePrice);
  } else if (activeSort === 'price-desc') {
    list.sort((a, b) => b.basePrice - a.basePrice);
  } else if (activeSort === 'rating-desc') {
    list.sort((a, b) => ((Number(b.avgRating) || 0) - (Number(a.avgRating) || 0)) || ((Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0)));
  } else if (activeSort === 'reviews-desc') {
    list.sort((a, b) => ((Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0)) || ((Number(b.avgRating) || 0) - (Number(a.avgRating) || 0)));
  } else if (activeSort === 'name') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }

  // Boş durum kontrolü
  if (list.length === 0) {
    container.innerHTML = '';
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  container.innerHTML = list.map(p => {
    const isFav = favorites.includes(p.id);
    const avg = Number(p.avgRating ?? p.avg_rating) || 0;
    const revCount = Number(p.reviewCount ?? p.review_count) || 0;
    const stockQty = Number(p.stockQty ?? p.stock_qty ?? 10);
    const minThresh = Number(p.minStockThreshold ?? p.min_stock_threshold ?? 3);
    const stockBadgeHtml = stockQty <= 0
      ? '<span class="badge-stock-out">Tükendi</span>'
      : (stockQty <= minThresh ? `<span class="badge-stock-low">Son ${stockQty} adet</span>` : '');
    const ratingRowHtml = revCount > 0
      ? `<button type="button" class="p-rating-row has-reviews" data-open-reviews="${p.id}" aria-label="${Catalog.escapeHtml(p.name)} — 5 üzerinden ${avg.toFixed(1)} puan, ${revCount} yorum">
           <span class="p-rating-stars" aria-hidden="true">${formatStarsString(avg)}</span>
           <strong class="p-rating-val">${avg.toFixed(1)}</strong>
           <span class="p-rating-count">(${revCount} yorum)</span>
         </button>`
      : `<button type="button" class="p-rating-row no-reviews" data-open-reviews="${p.id}" aria-label="${Catalog.escapeHtml(p.name)} ürününü değerlendir">
           <span class="p-rating-stars muted" aria-hidden="true">☆☆☆☆☆</span>
           <span class="p-rating-count">İlk değerlendirmeyi yap</span>
         </button>`;
    return `
      <article class="product-card ${stockQty <= 0 ? 'is-out-of-stock' : ''}" data-product-id="${p.id}">
        <div class="product-media">
          <button type="button" class="product-image-trigger" data-open-config="${p.id}" aria-label="${Catalog.escapeHtml(p.name)} ürününü incele"><img src="${Catalog.escapeHtml(getProductImgSrc(p.image))}" alt="${Catalog.escapeHtml(p.name)}" loading="lazy"></button>
          <div class="product-badges">
            <span class="badge-sla">0.02mm SLA</span>
            ${stockBadgeHtml}
            ${Catalog.details(p).mainImageKind === 'concept' ? '<span class="badge-concept">Temsili görsel</span>' : ''}
          </div>
          <button class="fav-btn ${isFav ? 'active' : ''}" data-fav-id="${p.id}" aria-label="Favorilere ekle">
            ${isFav ? '♥' : '♡'}
          </button>
        </div>

        <div class="product-details">
          <span class="p-cat">${Catalog.escapeHtml(p.category)}</span>
          <h3 class="p-name">${Catalog.escapeHtml(p.name)}</h3>
          ${ratingRowHtml}
          <p class="p-desc">${Catalog.escapeHtml(p.desc)}</p>
          
          <div class="p-spec-row">
            <span>🔬 ${Catalog.escapeHtml(p.resin)}</span>
            <span>📐 ${Catalog.escapeHtml(p.defaultScale)}</span>
          </div>

          <div class="p-footer">
            <div class="p-price-block">
              <span class="p-price-from">Başlangıç:</span>
              <span class="p-price">${money(p.basePrice)}</span>
            </div>
            <button class="btn-config" data-open-config="${p.id}">
              İncele & Özelleştir ↗
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Pill aktiflik & dinamik ürün sayısı güncellemesi
  const allPillBtn = $('#categoryPills [data-filter="all"]');
  if (allPillBtn) {
    allPillBtn.textContent = `Tümü (${products.length})`;
  }

  $$('#categoryPills .pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === activeCategory);
  });
  $('#filterLabel').textContent = activeCategory === 'all' ? `Tümü (${products.length})` : activeCategory;
  $('#favCount').textContent = favorites.length;
}

// ============================================================================
// 7. İNTERAKTİF KONFİGÜRATÖR MOTORU (Modal)
// ============================================================================
let activeProductImage = 0;
let currentConfig = {
  product: null,
  scale: '1/8',
  scaleMult: 1.0,
  scaleDesc: '1/8 (~28cm)',
  material: '8k-tough',
  materialCost: 0,
  materialDesc: '8K Tough Reçine',
  finish: 'primed',
  finishCost: 0,
  finishDesc: 'Astarlı (Primed Grey)',
  addons: {
    base: false,
    case: false,
    paintKit: false
  }
};

function openConfigurator(productId, options = {}) {
  const p = products.find(x => x.id === Number(productId));
  if (!p) return;

  currentConfig.product = p;
  currentConfig.scale = Catalog.SCALES[p.defaultScale] ? p.defaultScale : '1/8';
  currentConfig.scaleMult = Catalog.SCALES[currentConfig.scale].mult;
  currentConfig.scaleDesc = Catalog.SCALES[currentConfig.scale].label;
  currentConfig.material = '8k-tough';
  currentConfig.materialCost = 0;
  currentConfig.materialDesc = '8K Tough Reçine';
  const info = Catalog.details(p);
  currentConfig.finish = info.availableFinishes.includes('primed') ? 'primed' : info.availableFinishes[0];
  currentConfig.finishCost = Catalog.FINISHES[currentConfig.finish].cost;
  currentConfig.finishDesc = Catalog.FINISHES[currentConfig.finish].label;
  currentConfig.addons = { base: false, case: false, paintKit: false };

  // DOM güncelle
  $('#cfgTitle').textContent = p.name;
  $('#cfgCategory').textContent = p.category;
  $('#cfgDescription').textContent = p.desc || '';
  $('#cfgMeasurements').textContent = info.dimensions || p.specs || 'Kesin ürün ölçüsü için atölyeden bilgi alabilirsiniz.';
  $('#cfgShippingNote').textContent = info.shippingNote;
  $$('#scaleOptions .cfg-opt').forEach(button => {
    const difference = p.basePrice * Catalog.SCALES[button.dataset.scale].mult / Catalog.SCALES[currentConfig.scale].mult - p.basePrice;
    button.querySelector('small').textContent = Math.abs(difference) < .005 ? 'Baz ölçek · fiyata dahil' : `${difference > 0 ? '+' : ''}${money(difference)}`;
  });
  $$('#finishOptions .cfg-opt').forEach(button => {
    button.disabled = !info.availableFinishes.includes(button.dataset.finish);
    button.title = button.disabled ? 'Bu ürün için sunulmuyor' : '';
  });
  const unpaintedImage = Catalog.gallery(p).findIndex(image => image.variant === 'unpainted');
  selectProductImage(currentConfig.finish !== 'handpainted' && unpaintedImage >= 0 ? unpaintedImage : 0);
  $('#addonBase').checked = false;
  $('#addonCase').checked = false;
  $('#addonPaintKit').checked = false;

  // Seçenek butonları reset
  syncConfigUI();
  updateConfigPrice();
  initProductReviewsSection(p);

  const modal = $('#configModal');
  if (!modal.open) modal.showModal();
  const modalInner = modal.querySelector('.config-modal-inner');
  if (options.scrollToReviews) {
    requestAnimationFrame(() => {
      $('#cfgReviewsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  } else if (modalInner) {
    modalInner.scrollTop = 0;
  }
}

function syncConfigUI() {
  // Scale butonları
  $$('#scaleOptions .cfg-opt').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.scale === currentConfig.scale);
  });
  // Material butonları
  $$('#materialOptions .cfg-opt').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.mat === currentConfig.material);
  });
  // Finish butonları
  $$('#finishOptions .cfg-opt').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.finish === currentConfig.finish);
  });

  // Badge'ler
  $('#cfgScaleTag').textContent = `Ölçek: ${currentConfig.scaleDesc}`;
  $('#cfgFinishTag').textContent = `Bitiş: ${currentConfig.finishDesc}`;
}

function updateConfigPrice() {
  if (!currentConfig.product) return;
  const breakdown = Catalog.priceBreakdown(currentConfig.product, currentConfig);
  const subtotal = breakdown.total;
  $('#cfgPriceBreakdown').innerHTML = breakdown.rows.map(row => `<div><dt>${Catalog.escapeHtml(row.label)}</dt><dd>${row.amount > 0 ? '+' : ''}${money(row.amount)}</dd></div>`).join('');
  const days = Catalog.production(currentConfig.product, currentConfig.finish);
  $('#cfgEstTime').textContent = `${days.min}–${days.max} iş günü`;
  $('#cfgProductionNote').textContent = `Seçtiğiniz bitişle tahmini üretim: ${days.min}–${days.max} iş günü.`;
  $('#cfgSelectedScale').textContent = Catalog.SCALES[currentConfig.scale].label;
  const box = [...Catalog.details(currentConfig.product).boxContents];
  for (const [key, addon] of Object.entries(Catalog.ADDONS)) if (currentConfig.addons[key]) box.push(addon.label);
  $('#cfgBoxContents').innerHTML = box.map(item => `<li>${Catalog.escapeHtml(item)}</li>`).join('');

  const formatted = money(subtotal);
  $('#cfgCalculatedPrice').textContent = formatted;
  const stockQty = Number(currentConfig.product.stockQty ?? currentConfig.product.stock_qty ?? 10);
  const isOutOfStock = stockQty <= 0;
  const addBtn = $('#cfgAddToCartBtn');
  const instBtn = $('#cfgInstantOrderBtn');
  if (addBtn) {
    addBtn.disabled = isOutOfStock;
    addBtn.innerHTML = isOutOfStock
      ? 'Stokta Tükendi'
      : `Sepete Ekle • <span id="cfgBtnFinalPrice">${formatted}</span>`;
  }
  if (instBtn) {
    instBtn.disabled = isOutOfStock;
  }

  return subtotal;
}

function selectProductImage(index) {
  const p = currentConfig.product;
  if (!p) return;
  const images = Catalog.gallery(p);
  activeProductImage = (index + images.length) % images.length;
  const image = images[activeProductImage];
  $('#cfgImage').src = getProductImgSrc(image.src);
  $('#cfgImage').alt = `${p.name} · ${image.label}`;
  $('#cfgGallery').innerHTML = images.map((entry, i) => `<button type="button" data-gallery-index="${i}" aria-pressed="${i === activeProductImage}" aria-label="${Catalog.escapeHtml(entry.label)}"><img src="${Catalog.escapeHtml(getProductImgSrc(entry.src))}" alt=""><span>${Catalog.escapeHtml(entry.label)}</span></button>`).join('');
  const finishLabel = image.variant === 'unpainted' ? 'Boyasız reçine görünümü' : 'Boyalı görünüm';
  $('#cfgImageType').textContent = image.kind === 'concept' ? `${finishLabel} · Yapay zekâyla hazırlanmış temsili görsel. Gerçek baskı fotoğrafı değildir.` : 'Ürün fotoğrafı · ' + image.label;
  if (currentConfig.finish !== 'handpainted' && !images.some(entry => entry.variant === 'unpainted')) {
    $('#cfgImageType').textContent += ' Boyasız görsel bulunmadığından boyalı örnek gösteriliyor.';
  }
  $('#zoomProductImage').src = getProductImgSrc(image.src);
  $('#zoomProductImage').alt = $('#cfgImage').alt;
  $('#zoomImageTitle').textContent = `${p.name} · ${image.label}`;
  $('#zoomImageCounter').textContent = `${activeProductImage + 1} / ${images.length}`;
  $('#previousProductImage').disabled = images.length < 2;
  $('#nextProductImage').disabled = images.length < 2;
}

$('#cfgGallery').addEventListener('click', event => {
  const button = event.target.closest('[data-gallery-index]');
  if (button) selectProductImage(Number(button.dataset.galleryIndex));
});

function selectProductFinishImage() {
  const images = Catalog.gallery(currentConfig.product);
  const requestedVariant = currentConfig.finish === 'handpainted' ? 'painted' : 'unpainted';
  const index = images[activeProductImage]?.variant === requestedVariant ? activeProductImage : images.findIndex(image => image.variant === requestedVariant);
  selectProductImage(index >= 0 ? index : activeProductImage);
}
let zoomMode = 'product';
let zoomReviewPhotos = [];
let zoomReviewIndex = 0;
let zoomReviewAuthor = '';

function renderReviewZoomImage(index) {
  if (!zoomReviewPhotos.length) return;
  zoomReviewIndex = (index + zoomReviewPhotos.length) % zoomReviewPhotos.length;
  const src = zoomReviewPhotos[zoomReviewIndex];
  $('#zoomProductImage').src = getProductImgSrc(src);
  $('#zoomProductImage').alt = `${zoomReviewAuthor} müşteri fotoğrafı ${zoomReviewIndex + 1}`;
  $('#zoomImageTitle').textContent = `${zoomReviewAuthor} · Müşteri Fotoğrafı`;
  $('#zoomImageCounter').textContent = `${zoomReviewIndex + 1} / ${zoomReviewPhotos.length}`;
  $('#previousProductImage').disabled = zoomReviewPhotos.length < 2;
  $('#nextProductImage').disabled = zoomReviewPhotos.length < 2;
}

function openReviewPhotoZoom(photos, startIndex = 0, authorName = 'Müşteri') {
  if (!Array.isArray(photos) || !photos.length) return;
  zoomMode = 'review';
  zoomReviewPhotos = photos;
  zoomReviewAuthor = authorName || 'Müşteri';
  renderReviewZoomImage(startIndex);
  $('#productImageDialog').showModal();
}

function stepZoomImage(delta) {
  if (zoomMode === 'review') {
    renderReviewZoomImage(zoomReviewIndex + delta);
  } else {
    selectProductImage(activeProductImage + delta);
  }
}

$('#cfgZoomBtn').addEventListener('click', () => {
  zoomMode = 'product';
  selectProductImage(activeProductImage);
  $('#productImageDialog').showModal();
});
$('#closeProductImage').addEventListener('click', () => $('#productImageDialog').close());
$('#productImageDialog').addEventListener('click', event => {
  if (event.target === $('#productImageDialog')) $('#productImageDialog').close();
});
$('#previousProductImage').addEventListener('click', () => stepZoomImage(-1));
$('#nextProductImage').addEventListener('click', () => stepZoomImage(1));
$('#productImageDialog').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepZoomImage(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

// Konfigüratör Ekleme Butonu
$('#cfgAddToCartBtn').addEventListener('click', () => {
  const p = currentConfig.product;
  if (!p) return;

  const finalPrice = updateConfigPrice();

  // Addon metinleri
  const addonList = [];
  if (currentConfig.addons.base) addonList.push('Manyetik Kaide');
  if (currentConfig.addons.case) addonList.push('Akrilik Fanus');
  if (currentConfig.addons.paintKit) addonList.push('Boya Seti');

  const cartItem = {
    cartId: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    productId: p.id,
    name: p.name,
    image: p.image,
    price: finalPrice,
    qty: 1,
    scale: currentConfig.scale,
    resin: currentConfig.material === 'clear-translucent' ? 'Yarı Saydam Reçine' : '8K Tough Gri Reçine',
    finish: currentConfig.finish === 'handpainted' ? 'Artisan El Boyaması' : (currentConfig.finish === 'raw' ? 'Ham Reçine' : 'Astarlı (Primed Grey)'),
    addons: { ...currentConfig.addons },
    productionDays: Catalog.production(p, currentConfig.finish),
    configSummary: `Ölçek: ${currentConfig.scaleDesc} • Materyal: ${currentConfig.materialDesc} • Bitiş: ${currentConfig.finishDesc}${addonList.length ? ' • Eklentiler: ' + addonList.join(', ') : ''}`
  };

  cart.push(cartItem);
  saveStorage();
  renderCart();
  $('#configModal').close();
  toast('Özelleştirilmiş figür sepete eklendi! ✨');
  openCart();
});

// Hızlı Doğrudan Sipariş Butonu
const instantBuyBtn = $('#cfgInstantOrderBtn');
if (instantBuyBtn) {
  instantBuyBtn.addEventListener('click', () => {
    const p = currentConfig.product;
    if (!p) return;

    const finalPrice = updateConfigPrice();
    const addonList = [];
    if (currentConfig.addons.base) addonList.push('Manyetik Kaide');
    if (currentConfig.addons.case) addonList.push('Akrilik Fanus');
    if (currentConfig.addons.paintKit) addonList.push('Boya Seti');

    const cartItem = {
      cartId: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      productId: p.id,
      name: p.name,
      image: p.image,
      price: finalPrice,
      qty: 1,
      scale: currentConfig.scale,
      resin: currentConfig.material === 'clear-translucent' ? 'Yarı Saydam Reçine' : '8K Tough Gri Reçine',
      finish: currentConfig.finish === 'handpainted' ? 'Artisan El Boyaması' : (currentConfig.finish === 'raw' ? 'Ham Reçine' : 'Astarlı (Primed Grey)'),
      addons: { ...currentConfig.addons },
      productionDays: Catalog.production(p, currentConfig.finish),
      configSummary: `Ölçek: ${currentConfig.scaleDesc} • Materyal: ${currentConfig.materialDesc} • Bitiş: ${currentConfig.finishDesc}${addonList.length ? ' • Eklentiler: ' + addonList.join(', ') : ''}`
    };

    cart = [cartItem];
    saveStorage();
    renderCart();
    $('#configModal').close();
    executeCheckout();
  });
}

$('#closeConfigModal').addEventListener('click', () => $('#configModal').close());

// Konfigüratör Tıklama Dinleyicisi
$('#configModal').addEventListener('click', e => {
  const opt = e.target.closest('.cfg-opt');
  if (opt) {
    const type = opt.dataset.type;
    if (type === 'scale') {
      currentConfig.scale = opt.dataset.scale;
      currentConfig.scaleMult = parseFloat(opt.dataset.mult);
      currentConfig.scaleDesc = opt.dataset.desc;
    } else if (type === 'mat') {
      currentConfig.material = opt.dataset.mat;
      currentConfig.materialCost = parseFloat(opt.dataset.cost);
      currentConfig.materialDesc = opt.querySelector('strong').textContent;
    } else if (type === 'finish') {
      currentConfig.finish = opt.dataset.finish;
      currentConfig.finishCost = parseFloat(opt.dataset.cost);
      currentConfig.finishDesc = opt.querySelector('strong').textContent;
      selectProductFinishImage();
    }
    syncConfigUI();
    updateConfigPrice();
  }

  if (e.target.matches('#addonBase, #addonCase, #addonPaintKit')) {
    currentConfig.addons.base = $('#addonBase').checked;
    currentConfig.addons.case = $('#addonCase').checked;
    currentConfig.addons.paintKit = $('#addonPaintKit').checked;
    updateConfigPrice();
  }
});

// ============================================================================
// 7.5. ÜRÜN PUANLAMA & YORUM MOTORU (Ratings & Reviews)
// ============================================================================
const RATING_LABELS = {
  1: '1 / 5 — Çok Kötü',
  2: '2 / 5 — Kötü',
  3: '3 / 5 — Orta',
  4: '4 / 5 — İyi',
  5: '5 / 5 — Mükemmel'
};

let currentProductReviews = {
  figure_id: null,
  avg_rating: 0,
  review_count: 0,
  breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  reviews: []
};
const MAX_REVIEW_PHOTOS = 4;
const MAX_REVIEW_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_REVIEW_PHOTO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

let selectedReviewRating = 0;
let hoveredReviewRating = 0;
let activeReviewSort = 'newest';
let filterPhotosOnly = false;
let pendingReviewPhotos = [];
let isSubmittingReview = false;

function getLocalReviewsStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem('voxium-reviews') || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalReviewsStore(store) {
  try {
    localStorage.setItem('voxium-reviews', JSON.stringify(store));
  } catch { }
}

function getMyReviewIds() {
  try {
    const arr = JSON.parse(localStorage.getItem('voxium-my-review-ids') || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function rememberMyReviewId(id) {
  if (id == null) return;
  const ids = getMyReviewIds();
  if (!ids.includes(id)) {
    ids.push(id);
    try { localStorage.setItem('voxium-my-review-ids', JSON.stringify(ids)); } catch { }
  }
}

function formatStarsString(avg) {
  const rounded = Math.round(Number(avg) || 0);
  let out = '';
  for (let i = 1; i <= 5; i++) out += i <= rounded ? '★' : '☆';
  return out;
}

function computeSummaryFromList(figureId, list) {
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of list) {
    const val = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0)));
    breakdown[val]++;
    sum += val;
  }
  return {
    figure_id: Number(figureId),
    avg_rating: list.length ? Math.round((sum / list.length) * 10) / 10 : 0,
    review_count: list.length,
    breakdown
  };
}

function syncProductRatingSummary(figureId, summary) {
  const prod = products.find(p => Number(p.id) === Number(figureId));
  if (prod && summary) {
    prod.avgRating = Number(summary.avg_rating) || 0;
    prod.reviewCount = Number(summary.review_count) || 0;
    prod.avg_rating = prod.avgRating;
    prod.review_count = prod.reviewCount;
    try { localStorage.setItem('voxium-products', JSON.stringify(products)); } catch { }
    renderProducts();
  }
  updateHeaderRatingPill(summary?.avg_rating || 0, summary?.review_count || 0);
}

function updateHeaderRatingPill(avg, count) {
  const starsEl = $('#cfgHeaderStars');
  const avgEl = $('#cfgHeaderAvg');
  const countEl = $('#cfgHeaderCount');
  if (!starsEl || !avgEl || !countEl) return;
  const nAvg = Number(avg) || 0;
  const nCount = Number(count) || 0;
  starsEl.textContent = nCount > 0 ? formatStarsString(nAvg) : '☆☆☆☆☆';
  starsEl.classList.toggle('has-score', nCount > 0);
  avgEl.textContent = nCount > 0 ? `${nAvg.toFixed(1)} / 5` : 'Henüz puan yok';
  countEl.textContent = `(${nCount} yorum)`;
}

function updateStarPickerUI() {
  const activeVal = hoveredReviewRating || selectedReviewRating;
  $$('#reviewStarPicker .star-pick-btn').forEach(btn => {
    const val = Number(btn.dataset.star);
    btn.classList.toggle('filled', val <= activeVal);
    btn.setAttribute('aria-checked', String(val === selectedReviewRating));
  });
  const labelEl = $('#reviewRatingLabel');
  if (labelEl) {
    labelEl.textContent = activeVal ? RATING_LABELS[activeVal] : 'Puan seçin';
    labelEl.classList.toggle('selected', activeVal > 0);
  }
}

function setReviewFeedback(message, type = 'error') {
  const el = $('#reviewFormFeedback');
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    el.className = 'review-form-feedback';
    return;
  }
  el.hidden = false;
  el.textContent = message;
  el.className = `review-form-feedback ${type}`;
}

function renderReviewAuthorBar() {
  const bar = $('#reviewAuthorBar');
  if (!bar) return;

  if (currentCustomer) {
    const safeName = Catalog.escapeHtml(currentCustomer.name || 'Üye');
    bar.innerHTML = `
      <div class="review-logged-user">
        <span class="review-user-dot">👤</span>
        <span><strong>${safeName}</strong> olarak değerlendiriyorsunuz</span>
      </div>
    `;
  } else {
    const existingInputVal = $('#reviewAuthorInput')?.value || '';
    bar.innerHTML = `
      <div class="review-guest-row">
        <label class="review-guest-label">
          <span>Adınız / Takma Ad</span>
          <input type="text" id="reviewAuthorInput" maxlength="80" placeholder="Örn: Mert K." value="${Catalog.escapeHtml(existingInputVal)}">
        </label>
        <button type="button" class="review-login-link" id="reviewLoginPromptBtn">Üye girişi yap →</button>
      </div>
    `;
  }
}

function renderReviewPhotoPreviews() {
  const wrap = $('#reviewPhotoPreviews');
  const hint = $('#reviewPhotoCountHint');
  const addBtn = $('#reviewPhotoAddBtn');
  const dropzone = $('#reviewPhotoDropzone');

  if (hint) hint.textContent = `${pendingReviewPhotos.length} / ${MAX_REVIEW_PHOTOS} · Maks. 5 MB`;
  const isFull = pendingReviewPhotos.length >= MAX_REVIEW_PHOTOS;
  if (addBtn) addBtn.disabled = isFull;
  if (dropzone) dropzone.classList.toggle('is-full', isFull);

  if (!wrap) return;
  if (!pendingReviewPhotos.length) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    return;
  }

  wrap.hidden = false;
  wrap.innerHTML = pendingReviewPhotos.map((item, idx) => `
    <div class="review-photo-preview-item">
      <img src="${Catalog.escapeHtml(getProductImgSrc(item.previewUrl))}" alt="Eklenen fotoğraf ${idx + 1}">
      <button type="button" class="review-photo-remove-btn" data-remove-review-photo="${Catalog.escapeHtml(item.id)}" aria-label="Fotoğrafı kaldır" title="Fotoğrafı kaldır">✕</button>
    </div>
  `).join('');
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.readAsDataURL(file);
  });
}

async function handleReviewPhotoFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;

  setReviewFeedback('');
  const errors = [];

  for (const file of files) {
    if (pendingReviewPhotos.length >= MAX_REVIEW_PHOTOS) {
      errors.push(`En fazla ${MAX_REVIEW_PHOTOS} fotoğraf ekleyebilirsiniz.`);
      break;
    }
    const typeOk = ALLOWED_REVIEW_PHOTO_TYPES.has(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name || '');
    if (!typeOk) {
      errors.push(`"${file.name}" desteklenmiyor (PNG, JPG, WEBP veya GIF seçin).`);
      continue;
    }
    if (!file.size || file.size > MAX_REVIEW_PHOTO_BYTES) {
      errors.push(`"${file.name}" 5 MB sınırını aşıyor.`);
      continue;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        errors.push(`"${file.name}" geçerli bir görsel değil.`);
        continue;
      }
      pendingReviewPhotos.push({
        id: 'photo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: file.name || 'review-photo.jpg',
        previewUrl: dataUrl,
        uploadedUrl: null,
        dataUrl
      });
    } catch {
      errors.push(`"${file.name}" okunamadı.`);
    }
  }

  renderReviewPhotoPreviews();
  if (errors.length) {
    setReviewFeedback(errors[0], 'error');
  }
}

function applyExistingUserReviewToForm() {
  const editingPill = $('#reviewEditingPill');
  const formTitle = $('#reviewFormTitle');
  const submitBtn = $('#reviewSubmitBtn');
  const commentEl = $('#reviewCommentInput');

  const existing = currentCustomer && currentCustomer.id
    ? currentProductReviews.reviews.find(r => r.user_id != null && Number(r.user_id) === Number(currentCustomer.id))
    : null;

  if (existing) {
    selectedReviewRating = Number(existing.rating) || 0;
    if (commentEl) commentEl.value = existing.comment || '';
    const existingPhotos = Array.isArray(existing.photos) ? existing.photos : [];
    pendingReviewPhotos = existingPhotos.map((url, idx) => ({
      id: `saved_${existing.id}_${idx}`,
      name: `Fotoğraf ${idx + 1}`,
      previewUrl: url,
      uploadedUrl: url,
      dataUrl: null
    }));
    if (editingPill) editingPill.hidden = false;
    if (formTitle) formTitle.textContent = 'Değerlendirmenizi Güncelleyin';
    if (submitBtn) submitBtn.textContent = 'Değerlendirmeyi Güncelle ★';
  } else {
    if (editingPill) editingPill.hidden = true;
    if (formTitle) formTitle.textContent = 'Bu Ürünü Değerlendir';
    if (submitBtn) submitBtn.textContent = 'Yorumu Gönder ★';
  }
  updateStarPickerUI();
  updateReviewCharCount();
  renderReviewPhotoPreviews();
}

function updateReviewCharCount() {
  const commentEl = $('#reviewCommentInput');
  const countEl = $('#reviewCharCount');
  if (!commentEl || !countEl) return;
  countEl.textContent = `${commentEl.value.length} / 1000`;
}

function initProductReviewsSection(product) {
  selectedReviewRating = 0;
  hoveredReviewRating = 0;
  activeReviewSort = 'newest';
  filterPhotosOnly = false;
  pendingReviewPhotos = [];
  if ($('#reviewSortSelect')) $('#reviewSortSelect').value = 'newest';
  if ($('#reviewPhotosOnlyToggle')) $('#reviewPhotosOnlyToggle').checked = false;
  if ($('#reviewCommentInput')) $('#reviewCommentInput').value = '';
  if ($('#reviewPhotoInput')) $('#reviewPhotoInput').value = '';
  setReviewFeedback('');
  updateStarPickerUI();
  updateReviewCharCount();
  renderReviewPhotoPreviews();
  renderReviewAuthorBar();
  updateHeaderRatingPill(product.avgRating ?? product.avg_rating ?? 0, product.reviewCount ?? product.review_count ?? 0);

  const listEl = $('#cfgReviewsList');
  if (listEl) {
    listEl.innerHTML = '<div class="reviews-loading">Değerlendirmeler yükleniyor...</div>';
  }
  loadProductReviews(product.id);
}

async function loadProductReviews(figureId) {
  const targetId = Number(figureId);
  try {
    const res = await fetch(`/api/figures/${targetId}/reviews`);
    if (res.ok) {
      const data = await res.json();
      if (!currentConfig.product || Number(currentConfig.product.id) !== targetId) return;
      currentProductReviews = {
        figure_id: targetId,
        avg_rating: Number(data.avg_rating) || 0,
        review_count: Number(data.review_count) || 0,
        breakdown: data.breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        reviews: Array.isArray(data.reviews) ? data.reviews : []
      };
      // Offline önbelleği güncelle
      const localStore = getLocalReviewsStore();
      localStore[targetId] = currentProductReviews.reviews;
      saveLocalReviewsStore(localStore);

      syncProductRatingSummary(targetId, currentProductReviews);
      renderCurrentProductReviews();
      applyExistingUserReviewToForm();
      return;
    }
  } catch (err) {
    // Çevrimdışı mod: localStorage yedekten yükle
  }

  if (!currentConfig.product || Number(currentConfig.product.id) !== targetId) return;
  const localStore = getLocalReviewsStore();
  const fallbackList = Array.isArray(localStore[targetId]) ? localStore[targetId] : [];
  const summary = computeSummaryFromList(targetId, fallbackList);
  currentProductReviews = { ...summary, reviews: fallbackList };
  syncProductRatingSummary(targetId, summary);
  renderCurrentProductReviews();
  applyExistingUserReviewToForm();
}

function formatReviewDate(dateStr) {
  if (!dateStr) return 'Bugün';
  const normalized = typeof dateStr === 'string' && !dateStr.includes('T') && !dateStr.includes('Z')
    ? dateStr.replace(' ', 'T') + 'Z'
    : dateStr;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return 'Bugün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderCurrentProductReviews() {
  const { avg_rating, review_count, breakdown, reviews } = currentProductReviews;

  // Özet kartı
  if ($('#revAvgScore')) $('#revAvgScore').textContent = review_count > 0 ? avg_rating.toFixed(1) : '—';
  if ($('#revAvgStars')) {
    $('#revAvgStars').textContent = review_count > 0 ? formatStarsString(avg_rating) : '☆☆☆☆☆';
    $('#revAvgStars').classList.toggle('has-score', review_count > 0);
  }
  if ($('#revTotalCount')) {
    $('#revTotalCount').textContent = review_count > 0
      ? `${review_count} müşteri değerlendirmesi`
      : 'Henüz değerlendirme yok';
  }

  // Dağılım çubukları (5 -> 1)
  const barsEl = $('#revBreakdownBars');
  if (barsEl) {
    barsEl.innerHTML = [5, 4, 3, 2, 1].map(star => {
      const cnt = Number(breakdown?.[star]) || 0;
      const pct = review_count > 0 ? Math.round((cnt / review_count) * 100) : 0;
      return `
        <div class="rev-bar-row">
          <span class="rev-bar-lbl">${star} ★</span>
          <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${pct}%"></div></div>
          <span class="rev-bar-cnt">${cnt}</span>
        </div>
      `;
    }).join('');
  }

  // Sıralı yorum listesi
  const listEl = $('#cfgReviewsList');
  if (!listEl) return;

  if (!reviews.length) {
    listEl.innerHTML = `
      <div class="reviews-empty-box">
        <span class="reviews-empty-icon">💬</span>
        <strong>Bu figür için henüz yorum yapılmadı</strong>
        <p>İlk değerlendirmeyi yukarıdaki formdan paylaşarak diğer koleksiyonculara yardımcı olabilirsiniz.</p>
      </div>
    `;
    return;
  }

  const filtered = filterPhotosOnly
    ? reviews.filter(r => Array.isArray(r.photos) && r.photos.length > 0)
    : reviews;

  if (!filtered.length) {
    listEl.innerHTML = `
      <div class="reviews-empty-box">
        <span class="reviews-empty-icon">📷</span>
        <strong>Henüz fotoğraflı yorum yapılmadı</strong>
        <p>Filtreyi kaldırarak tüm yorumları görebilir veya ilk fotoğraflı yorumu siz ekleyebilirsiniz.</p>
      </div>
    `;
    return;
  }

  const sorted = [...filtered];
  if (activeReviewSort === 'highest') {
    sorted.sort((a, b) => (b.rating - a.rating) || (b.id - a.id));
  } else if (activeReviewSort === 'lowest') {
    sorted.sort((a, b) => (a.rating - b.rating) || (b.id - a.id));
  } else {
    sorted.sort((a, b) => Number(b.id) - Number(a.id));
  }

  const myIds = getMyReviewIds();
  listEl.innerHTML = sorted.map(r => {
    const safeAuthor = Catalog.escapeHtml(r.author_name || 'Koleksiyoncu');
    const initials = (r.author_name || 'K')
      .trim()
      .split(/\s+/)
      .map(part => part[0] || '')
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'K';
    const safeComment = Catalog.escapeHtml(r.comment || '');
    const isVerified = Number(r.verified_purchase) === 1;
    const isEdited = r.updated_at && r.created_at && r.updated_at !== r.created_at;
    const isOwner = (currentCustomer && currentCustomer.role === 'admin') ||
      (currentCustomer && r.user_id != null && Number(r.user_id) === Number(currentCustomer.id)) ||
      myIds.includes(r.id);
    const photos = Array.isArray(r.photos) ? r.photos : [];
    const photosHtml = photos.length
      ? `<div class="review-photos-grid">${photos.map((src, idx) => `
          <button type="button" class="review-photo-thumb" data-zoom-review-id="${r.id}" data-zoom-photo-idx="${idx}" aria-label="${safeAuthor} fotoğrafı ${idx + 1} büyüt">
            <img src="${Catalog.escapeHtml(getProductImgSrc(src))}" alt="${safeAuthor} müşteri fotoğrafı ${idx + 1}" loading="lazy">
            <span class="review-photo-zoom-hint" aria-hidden="true">🔍</span>
          </button>
        `).join('')}</div>`
      : '';

    return `
      <article class="review-item-card" data-review-id="${r.id}">
        <div class="review-item-head">
          <div class="review-item-author">
            <div class="review-avatar">${Catalog.escapeHtml(initials)}</div>
            <div>
              <div class="review-author-line">
                <strong>${safeAuthor}</strong>
                ${isVerified ? '<span class="review-verified-badge">✓ Doğrulanmış Alıcı</span>' : ''}
              </div>
              <div class="review-meta-line">
                <span class="review-item-stars" aria-label="5 üzerinden ${Number(r.rating)} puan">${formatStarsString(r.rating)}</span>
                <span class="review-item-date">${formatReviewDate(r.created_at)}${isEdited ? ' · düzenlendi' : ''}</span>
              </div>
            </div>
          </div>
          ${isOwner ? `<button type="button" class="review-delete-btn" data-delete-review="${r.id}" title="Yorumu Sil">🗑️ Sil</button>` : ''}
        </div>
        <p class="review-item-body">${safeComment}</p>
        ${photosHtml}
      </article>
    `;
  }).join('');
}

async function submitProductReview(e) {
  e.preventDefault();
  if (isSubmittingReview || !currentConfig.product) return;

  const figureId = Number(currentConfig.product.id);
  const rating = Number(selectedReviewRating);
  const comment = ($('#reviewCommentInput')?.value || '').trim();
  const authorName = currentCustomer
    ? (currentCustomer.name || '').trim()
    : ($('#reviewAuthorInput')?.value || '').trim();

  if (!rating || rating < 1 || rating > 5) {
    setReviewFeedback('Lütfen 1 ile 5 arasında bir yıldız puanı seçin.', 'error');
    return;
  }
  if (authorName.length < 2) {
    setReviewFeedback('Lütfen en az 2 karakterlik bir ad veya takma ad girin.', 'error');
    $('#reviewAuthorInput')?.focus();
    return;
  }
  if (comment.length < 3) {
    setReviewFeedback('Yorumunuz en az 3 karakter olmalıdır.', 'error');
    $('#reviewCommentInput')?.focus();
    return;
  }
  if (comment.length > 1000) {
    setReviewFeedback('Yorumunuz en fazla 1000 karakter olabilir.', 'error');
    return;
  }

  isSubmittingReview = true;
  const submitBtn = $('#reviewSubmitBtn');
  const prevBtnText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Gönderiliyor...';
  }
  setReviewFeedback('');

  try {
    // 1. Yeni seçilmiş fotoğrafları sunucuya yükle
    const needUpload = pendingReviewPhotos.filter(p => !p.uploadedUrl && p.dataUrl);
    if (needUpload.length && submitBtn) {
      submitBtn.textContent = `Fotoğraflar yükleniyor (${needUpload.length})...`;
    }
    for (const photo of needUpload) {
      const upRes = await fetch('/api/upload-review-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: photo.name, data: photo.dataUrl })
      });
      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok || !upData.url) {
        const err = new Error(upData.error || 'Fotoğraf yüklenemedi.');
        err.isServerError = true;
        throw err;
      }
      photo.uploadedUrl = upData.url;
    }

    if (submitBtn) submitBtn.textContent = 'Gönderiliyor...';

    const uploadedUrls = pendingReviewPhotos.map(p => p.uploadedUrl).filter(Boolean);

    const res = await fetch(`/api/figures/${figureId}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: currentCustomer ? currentCustomer.id : null,
        author_name: authorName,
        rating,
        comment,
        photos: uploadedUrls
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setReviewFeedback(data.error || 'Yorum kaydedilirken bir hata oluştu.', 'error');
      return;
    }

    if (data.review && data.review.id != null) {
      rememberMyReviewId(data.review.id);
    }

    if (!currentCustomer) {
      selectedReviewRating = 0;
      pendingReviewPhotos = [];
      if ($('#reviewCommentInput')) $('#reviewCommentInput').value = '';
      if ($('#reviewPhotoInput')) $('#reviewPhotoInput').value = '';
      updateStarPickerUI();
      updateReviewCharCount();
      renderReviewPhotoPreviews();
    }

    await loadProductReviews(figureId);
    setReviewFeedback(
      data.updated ? '✓ Değerlendirmeniz güncellendi.' : '✓ Değerlendirmeniz eklendi, teşekkür ederiz!',
      'success'
    );
    toast(data.updated ? '⭐ Yorumunuz güncellendi!' : '⭐ Yorumunuz ve puanınız kaydedildi!');
  } catch (err) {
    if (err && err.isServerError) {
      setReviewFeedback(err.message, 'error');
      return;
    }
    // Çevrimdışı / statik mod fallback
    const offlinePhotos = pendingReviewPhotos.map(p => p.uploadedUrl || p.previewUrl).filter(Boolean);
    const localStore = getLocalReviewsStore();
    const list = Array.isArray(localStore[figureId]) ? localStore[figureId] : [];
    const nowIso = new Date().toISOString();
    let updated = false;

    if (currentCustomer && currentCustomer.id) {
      const idx = list.findIndex(r => Number(r.user_id) === Number(currentCustomer.id));
      if (idx >= 0) {
        list[idx] = { ...list[idx], author_name: authorName, rating, comment, photos: offlinePhotos, updated_at: nowIso };
        updated = true;
      }
    }
    if (!updated) {
      const localId = Date.now();
      list.unshift({
        id: localId,
        figure_id: figureId,
        user_id: currentCustomer ? currentCustomer.id : null,
        author_name: authorName,
        rating,
        comment,
        photos: offlinePhotos,
        verified_purchase: 0,
        created_at: nowIso,
        updated_at: nowIso
      });
      rememberMyReviewId(localId);
    }

    localStore[figureId] = list;
    saveLocalReviewsStore(localStore);

    const summary = computeSummaryFromList(figureId, list);
    currentProductReviews = { ...summary, reviews: list };
    syncProductRatingSummary(figureId, summary);
    renderCurrentProductReviews();
    if (!currentCustomer) {
      selectedReviewRating = 0;
      pendingReviewPhotos = [];
      if ($('#reviewCommentInput')) $('#reviewCommentInput').value = '';
      if ($('#reviewPhotoInput')) $('#reviewPhotoInput').value = '';
      updateStarPickerUI();
      updateReviewCharCount();
      renderReviewPhotoPreviews();
    } else {
      applyExistingUserReviewToForm();
    }
    setReviewFeedback(updated ? '✓ Değerlendirmeniz güncellendi.' : '✓ Değerlendirmeniz kaydedildi!', 'success');
    toast('⭐ Değerlendirmeniz kaydedildi!');
  } finally {
    isSubmittingReview = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      if (submitBtn.textContent.startsWith('Gönderiliyor') || submitBtn.textContent.startsWith('Fotoğraflar yükleniyor')) {
        submitBtn.textContent = prevBtnText;
      }
    }
  }
}

async function deleteProductReview(reviewId) {
  if (!currentConfig.product) return;
  const figureId = Number(currentConfig.product.id);
  const numId = Number(reviewId);

  try {
    const params = new URLSearchParams();
    if (currentCustomer?.id) params.set('userId', String(currentCustomer.id));
    if (currentCustomer?.role) params.set('role', currentCustomer.role);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/reviews/${numId}${qs}`, { method: 'DELETE' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      toast(errData.error || 'Yorum silinemedi.');
      return;
    }
    selectedReviewRating = 0;
    pendingReviewPhotos = [];
    if ($('#reviewCommentInput')) $('#reviewCommentInput').value = '';
    if ($('#reviewPhotoInput')) $('#reviewPhotoInput').value = '';
    renderReviewPhotoPreviews();
    setReviewFeedback('');
    await loadProductReviews(figureId);
    toast('🗑️ Yorumunuz silindi.');
  } catch {
    // Çevrimdışı fallback
    const localStore = getLocalReviewsStore();
    const list = (Array.isArray(localStore[figureId]) ? localStore[figureId] : []).filter(r => Number(r.id) !== numId);
    localStore[figureId] = list;
    saveLocalReviewsStore(localStore);
    const summary = computeSummaryFromList(figureId, list);
    currentProductReviews = { ...summary, reviews: list };
    syncProductRatingSummary(figureId, summary);
    renderCurrentProductReviews();
    applyExistingUserReviewToForm();
    toast('🗑️ Yorumunuz silindi.');
  }
}

// Yıldız seçici & form dinleyicileri
const reviewStarPickerEl = $('#reviewStarPicker');
if (reviewStarPickerEl) {
  reviewStarPickerEl.addEventListener('mouseover', e => {
    const btn = e.target.closest('.star-pick-btn');
    if (btn) {
      hoveredReviewRating = Number(btn.dataset.star);
      updateStarPickerUI();
    }
  });
  reviewStarPickerEl.addEventListener('mouseleave', () => {
    hoveredReviewRating = 0;
    updateStarPickerUI();
  });
  reviewStarPickerEl.addEventListener('click', e => {
    const btn = e.target.closest('.star-pick-btn');
    if (btn) {
      selectedReviewRating = Number(btn.dataset.star);
      hoveredReviewRating = 0;
      setReviewFeedback('');
      updateStarPickerUI();
    }
  });
  reviewStarPickerEl.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      selectedReviewRating = Math.min(5, (selectedReviewRating || 0) + 1);
      updateStarPickerUI();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      selectedReviewRating = Math.max(1, (selectedReviewRating || 2) - 1);
      updateStarPickerUI();
    }
  });
}

$('#reviewCommentInput')?.addEventListener('input', () => {
  updateReviewCharCount();
  if ($('#reviewFormFeedback')?.classList.contains('error')) setReviewFeedback('');
});

$('#productReviewForm')?.addEventListener('submit', submitProductReview);

$('#reviewSortSelect')?.addEventListener('change', e => {
  activeReviewSort = e.target.value;
  renderCurrentProductReviews();
});

$('#reviewPhotosOnlyToggle')?.addEventListener('change', e => {
  filterPhotosOnly = e.target.checked;
  renderCurrentProductReviews();
});

// Yorum fotoğrafı seçme & sürükle-bırak
const reviewPhotoInputEl = $('#reviewPhotoInput');
const reviewPhotoDropzoneEl = $('#reviewPhotoDropzone');
$('#reviewPhotoAddBtn')?.addEventListener('click', () => {
  if (pendingReviewPhotos.length < MAX_REVIEW_PHOTOS) {
    reviewPhotoInputEl?.click();
  }
});
reviewPhotoInputEl?.addEventListener('change', async () => {
  if (reviewPhotoInputEl.files && reviewPhotoInputEl.files.length) {
    await handleReviewPhotoFiles(reviewPhotoInputEl.files);
    reviewPhotoInputEl.value = '';
  }
});
if (reviewPhotoDropzoneEl) {
  ['dragenter', 'dragover'].forEach(evt => {
    reviewPhotoDropzoneEl.addEventListener(evt, e => {
      e.preventDefault();
      if (pendingReviewPhotos.length < MAX_REVIEW_PHOTOS) {
        reviewPhotoDropzoneEl.classList.add('drag-over');
      }
    });
  });
  ['dragleave', 'drop'].forEach(evt => {
    reviewPhotoDropzoneEl.addEventListener(evt, e => {
      e.preventDefault();
      reviewPhotoDropzoneEl.classList.remove('drag-over');
    });
  });
  reviewPhotoDropzoneEl.addEventListener('drop', async e => {
    if (e.dataTransfer?.files?.length) {
      await handleReviewPhotoFiles(e.dataTransfer.files);
    }
  });
}

$('#reviewPhotoPreviews')?.addEventListener('click', e => {
  const removeBtn = e.target.closest('[data-remove-review-photo]');
  if (removeBtn) {
    const targetId = removeBtn.dataset.removeReviewPhoto;
    pendingReviewPhotos = pendingReviewPhotos.filter(p => p.id !== targetId);
    renderReviewPhotoPreviews();
  }
});

$('#cfgRatingPill')?.addEventListener('click', () => {
  $('#cfgReviewsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('#reviewAuthorBar')?.addEventListener('click', e => {
  if (e.target.closest('#reviewLoginPromptBtn') && currentConfig.product) {
    window.pendingActionAfterLogin = { type: 'review', productId: currentConfig.product.id };
    openAuthModal('login');
  }
});

$('#cfgReviewsList')?.addEventListener('click', e => {
  const delBtn = e.target.closest('[data-delete-review]');
  if (delBtn) {
    deleteProductReview(delBtn.dataset.deleteReview);
    return;
  }
  const zoomBtn = e.target.closest('[data-zoom-review-id]');
  if (zoomBtn) {
    const revId = Number(zoomBtn.dataset.zoomReviewId);
    const photoIdx = Number(zoomBtn.dataset.zoomPhotoIdx) || 0;
    const rev = currentProductReviews.reviews.find(r => Number(r.id) === revId);
    if (rev && Array.isArray(rev.photos) && rev.photos.length) {
      openReviewPhotoZoom(rev.photos, photoIdx, rev.author_name);
    }
  }
});

// ============================================================================
// 8. SEPET MOTORU & CHECKOUT (Üretime Gönderme)
// ============================================================================
let appliedCoupon = null;

function setCartCouponFeedback(msg, type = 'info') {
  const el = $('#cartCouponFeedback');
  if (!el) return;
  if (!msg) {
    el.hidden = true;
    el.textContent = '';
    el.className = 'cart-coupon-feedback';
    return;
  }
  el.hidden = false;
  el.textContent = msg;
  el.className = `cart-coupon-feedback ${type}`;
}

function getCartSubtotal() {
  return cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.qty) || 1)), 0);
}

function computeAppliedDiscount(subtotal) {
  if (!appliedCoupon || subtotal <= 0) return 0;
  if (subtotal < Number(appliedCoupon.min_order_amount || 0)) return 0;
  const raw = appliedCoupon.discount_type === 'percent'
    ? subtotal * (Number(appliedCoupon.discount_value) / 100)
    : Number(appliedCoupon.discount_value);
  return Math.round(Math.min(subtotal, Math.max(0, raw)) * 100) / 100;
}

function renderCart() {
  const listEl = $('#cartItems');
  let total = 0;
  let count = 0;

  if (cart.length === 0) {
    appliedCoupon = null;
    setCartCouponFeedback('');
    if ($('#cartCouponInput')) { $('#cartCouponInput').value = ''; $('#cartCouponInput').disabled = false; }
    if ($('#applyCouponBtn')) $('#applyCouponBtn').hidden = false;
    if ($('#removeCouponBtn')) $('#removeCouponBtn').hidden = true;
    if ($('#cartDiscountRow')) $('#cartDiscountRow').hidden = true;
    listEl.innerHTML = `
      <div style="text-align:center; padding: 40px 10px; color: var(--text-muted)">
        <p style="font-size: 32px; margin-bottom: 10px;">📦</p>
        <p>Sepetinizde henüz konfigüre edilmiş figür bulunmuyor.</p>
      </div>
    `;
    $('#cartSubtotal').textContent = money(0);
    $('#cartTotal').textContent = money(0);
    $('#cartCount').textContent = 0;
    $('#drawerItemCount').textContent = '0 adet figür';
    return;
  }

  listEl.innerHTML = cart.map(item => {
    const lineTotal = item.price * item.qty;
    total += lineTotal;
    count += item.qty;
    return `
      <div class="cart-item-card">
        <img src="${getProductImgSrc(item.image)}" alt="${item.name}">
        <div class="c-item-info">
          <span class="c-item-title">${item.name}</span>
          <span class="c-item-specs">${item.configSummary}</span>
          <div class="c-item-bottom">
            <span class="c-item-price">${money(lineTotal)}</span>
            <div class="qty-control">
              <button data-cart-delta="-1" data-cart-id="${item.cartId}">−</button>
              <span>${item.qty}</span>
              <button data-cart-delta="1" data-cart-id="${item.cartId}">+</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (appliedCoupon && total < Number(appliedCoupon.min_order_amount || 0)) {
    const reqMin = Number(appliedCoupon.min_order_amount);
    appliedCoupon = null;
    if ($('#cartCouponInput')) $('#cartCouponInput').disabled = false;
    if ($('#applyCouponBtn')) $('#applyCouponBtn').hidden = false;
    if ($('#removeCouponBtn')) $('#removeCouponBtn').hidden = true;
    setCartCouponFeedback(`Sepet tutarı ${money(reqMin)} altına düştüğü için kupon kaldırıldı.`, 'error');
  }

  const discountAmount = computeAppliedDiscount(total);
  const finalTotal = Math.round(Math.max(0, total - discountAmount) * 100) / 100;

  if ($('#cartDiscountRow')) {
    $('#cartDiscountRow').hidden = discountAmount <= 0;
    if (discountAmount > 0 && appliedCoupon) {
      $('#cartDiscountLabel').textContent = `Kupon (${appliedCoupon.code}):`;
      $('#cartDiscountVal').textContent = `−${money(discountAmount)}`;
    }
  }

  $('#cartSubtotal').textContent = money(total);
  $('#cartTotal').textContent = money(finalTotal);
  $('#cartCount').textContent = count;
  $('#drawerItemCount').textContent = `${count} adet figür`;
}

$('#applyCouponBtn')?.addEventListener('click', async () => {
  const input = $('#cartCouponInput');
  const code = (input?.value || '').trim().toUpperCase();
  const subtotal = getCartSubtotal();
  if (!cart.length) {
    setCartCouponFeedback('Kupon uygulamak için önce sepete ürün ekleyin.', 'error');
    return;
  }
  if (!code) {
    setCartCouponFeedback('Lütfen bir kupon kodu girin.', 'error');
    return;
  }
  const btn = $('#applyCouponBtn');
  btn.disabled = true;
  try {
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.valid) {
      setCartCouponFeedback(data.error || 'Kupon geçerli değil.', 'error');
      return;
    }
    appliedCoupon = data.coupon;
    if (input) { input.value = data.coupon.code; input.disabled = true; }
    btn.hidden = true;
    if ($('#removeCouponBtn')) $('#removeCouponBtn').hidden = false;
    setCartCouponFeedback(`✓ ${data.coupon.code} uygulandı (−${money(data.discount_amount)})`, 'success');
    renderCart();
    toast(`🎟️ ${data.coupon.code} kuponu sepete uygulandı!`);
  } catch {
    setCartCouponFeedback('Kupon doğrulamak için sunucu bağlantısı gerekiyor.', 'error');
  } finally {
    btn.disabled = false;
  }
});

$('#removeCouponBtn')?.addEventListener('click', () => {
  appliedCoupon = null;
  if ($('#cartCouponInput')) { $('#cartCouponInput').value = ''; $('#cartCouponInput').disabled = false; }
  if ($('#applyCouponBtn')) $('#applyCouponBtn').hidden = false;
  if ($('#removeCouponBtn')) $('#removeCouponBtn').hidden = true;
  setCartCouponFeedback('');
  renderCart();
  toast('Kupon sepetten kaldırıldı.');
});

function openCart() {
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  $('#overlay').hidden = false;
  renderCart();
}

function closeCart() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#overlay').hidden = true;
}

// Sipariş Tamamlama -> Otomatik Üretim Kuyruğuna Gönderme!
function executeCheckout() {
  if (cart.length === 0) {
    toast('Sipariş vermek için önce bir ürün seçip sepete ekleyin.');
    return;
  }

  // Kullanıcı giriş yapmışsa onun adı, yapmamışsa misafir olarak sipariş verilebilir
  const customerName = currentCustomer && currentCustomer.name ? currentCustomer.name : 'Misafir Koleksiyoncu';
  const customerId = currentCustomer && currentCustomer.id ? currentCustomer.id : null;

  // Yeni Sipariş Kodu Oluştur (örn: VX-4821)
  const newOrderId = 'VX-' + Math.floor(1000 + Math.random() * 9000);

  // Sepetteki tüm ürünleri ayrıntılı olarak yapılandır
  const orderItems = cart.map(item => ({
    cartId: item.cartId,
    productId: item.productId,
    name: item.name,
    image: item.image || 'dragon.webp',
    price: Number(item.price) || 450,
    qty: Number(item.qty) || 1,
    scale: item.scale || '1/8',
    resin: item.resin || '8K Tough Gri Reçine',
    finish: item.finish || 'Astarlı (Primed Grey)',
    addons: item.addons || { base: false, case: false, paintKit: false },
    configSummary: item.configSummary || `${item.scale} • ${item.resin}`,
    lineTotal: (Number(item.price) || 450) * (Number(item.qty) || 1)
  }));

  const rawSubtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountAmount = computeAppliedDiscount(rawSubtotal);
  const usedCouponCode = discountAmount > 0 && appliedCoupon ? appliedCoupon.code : null;
  const totalPrice = Math.round(Math.max(0, rawSubtotal - discountAmount) * 100) / 100;

  // Başlık ve Genel Spesifikasyonlar
  const mainTitle = orderItems.length === 1
    ? orderItems[0].name
    : `${orderItems[0].name} (+${orderItems.length - 1} Figür)`;

  const mainSpecs = orderItems.length === 1
    ? orderItems[0].configSummary
    : `${orderItems.length} Parça Figür Koleksiyonu • ${orderItems.map(i => i.name).join(', ')}`;

  // Mevcut yazıcılar arasından akıllı atama
  // Parkurdaki mevcut yazıcılar: 'Elegoo Saturn 4 Ultra #01', 'Elegoo Saturn 4 Ultra #02', 'Phrozen Sonic Mega 8K', 'Formlabs Form 4 SLA'
  let assignedPrinter = 'Elegoo Saturn 4 Ultra #01';
  const hasBigScale = orderItems.some(i => i.scale === '1/6' || (i.name && (i.name.includes('Harabe') || i.name.includes('Büst'))));
  const hasClearOrTough = orderItems.some(i => (i.resin && i.resin.includes('Clear')) || (i.resin && i.resin.includes('Tough 2000')));

  if (hasBigScale) {
    assignedPrinter = 'Phrozen Sonic Mega 8K';
  } else if (hasClearOrTough) {
    assignedPrinter = 'Formlabs Form 4 SLA';
  } else {
    assignedPrinter = Math.random() > 0.5 ? 'Elegoo Saturn 4 Ultra #01' : 'Elegoo Saturn 4 Ultra #02';
  }

  const mainResin = orderItems[0].resin || '8K Tough Gri Reçine';
  const productionMin = Math.max(...cart.map(item => item.productionDays?.min || 3));
  const productionMax = Math.max(...cart.map(item => item.productionDays?.max || 4));
  const productionEstimate = `${productionMin}–${productionMax} İş Günü (Tahmini)`;

  const newOrder = {
    orderId: newOrderId,
    customer: customerName,
    user_id: customerId,
    itemName: mainTitle,
    specs: mainSpecs,
    price: totalPrice,
    stageIndex: 1, // File Verification (Yeni Başladı)
    printer: assignedPrinter,
    resin: mainResin,
    eta: productionEstimate,
    qcStatus: 'Üretim biletine alındı • Mikron katman kontrolü onay bekliyor ✓',
    items: orderItems,
    createdAt: new Date().toISOString()
  };

  trackedOrders.unshift(newOrder);
  saveStorage();

  // Gerçek SQLite veritabanına kaydet
  fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      order_code: newOrderId,
      customer_name: customerName,
      user_id: customerId,
      item_name: mainTitle,
      specs: mainSpecs,
      total_price: totalPrice,
      current_stage_index: 1,
      assigned_printer: assignedPrinter,
      resin_type: mainResin,
      eta: productionEstimate,
      qc_status: 'Üretim biletine alındı • Mikron katman kontrolü onay bekliyor ✓',
      coupon_code: usedCouponCode,
      discount_amount: discountAmount,
      items: orderItems
    })
  }).then(() => loadDataFromAPI()).catch(() => { });

  // Sepeti ve kuponu temizle, çekmeceyi kapat
  appliedCoupon = null;
  cart = [];
  saveStorage();
  renderCart();
  closeCart();
  updateTrackerChips();

  // Teşekkür Bildirimi & Toast'u ÖNCE ve güvenle aç
  toast('🎉 Siparişiniz başarıyla alındı! Teşekkür ederiz.');
  showThankYouNotification(newOrder);

  // Canlı takipçiye ve kullanıcı profil paneline aktar
  try {
    loadOrderToTracker(newOrderId);
  } catch (err) {
    console.warn('loadOrderToTracker err:', err);
  }
  try {
    renderKanban();
  } catch (err) {
    console.warn('renderKanban err:', err);
  }
  try {
    if (currentCustomer) {
      renderUserProfile(newOrderId);
    }
  } catch (err) {
    console.warn('renderUserProfile err:', err);
  }
}

$('#checkout').addEventListener('click', executeCheckout);

function showThankYouNotification(order) {
  const modal = $('#thankYouModal');
  if (!modal) return;

  const custName = currentCustomer && currentCustomer.name ? currentCustomer.name.split(' ')[0] : '';
  if ($('#tyCustomerTitle')) {
    $('#tyCustomerTitle').textContent = custName ? `Teşekkür Ederiz, ${custName}!` : 'Teşekkür Ederiz!';
  }
  if ($('#tyOrderCode')) $('#tyOrderCode').textContent = `#${order.orderId}`;
  if ($('#tyPrinterName')) $('#tyPrinterName').textContent = `🖨️ ${order.printer || 'Elegoo Saturn 4 Ultra'}`;
  if ($('#tyEta')) $('#tyEta').textContent = order.eta || '3-4 İş Günü';

  try {
    if (modal.open) modal.close();
  } catch (e) { }

  try {
    modal.showModal();
  } catch (e) {
    modal.setAttribute('open', '');
    modal.style.display = 'block';
  }
}

if ($('#closeThankYouModal')) {
  $('#closeThankYouModal').addEventListener('click', () => {
    const m = $('#thankYouModal');
    if (m) {
      if (typeof m.close === 'function') m.close();
      else m.removeAttribute('open');
    }
  });
}
if ($('#tyContinueShoppingBtn')) {
  $('#tyContinueShoppingBtn').addEventListener('click', () => {
    const m = $('#thankYouModal');
    if (m) {
      if (typeof m.close === 'function') m.close();
      else m.removeAttribute('open');
    }
  });
}
if ($('#tyViewOrdersBtn')) {
  $('#tyViewOrdersBtn').addEventListener('click', () => {
    const m = $('#thankYouModal');
    if (m && typeof m.close === 'function') m.close();
    openUserProfileModal('order-history');
  });
}

// Modal dışına tıklayınca kapatma desteği
const thankYouModalEl = $('#thankYouModal');
if (thankYouModalEl) {
  thankYouModalEl.addEventListener('click', e => {
    if (e.target === thankYouModalEl) {
      thankYouModalEl.close();
    }
  });
}

// ============================================================================
// 9. 8 AŞAMALI CANLI TRACKER MOTORU
// ============================================================================
let currentTrackedOrder = trackedOrders[0] || null;

function loadOrderToTracker(orderId) {
  if (!orderId) return;
  const cleanId = orderId.trim().toUpperCase().replace(/^#/, '');
  const ord = trackedOrders.find(o => o.orderId.toUpperCase() === cleanId);
  if (!ord) {
    // API veritabanında ara
    fetch(`/api/orders/${encodeURIComponent(cleanId)}`)
      .then(res => res.ok ? res.json() : null)
      .then(dbOrd => {
        if (dbOrd && dbOrd.order_code) {
          const mapped = {
            orderId: dbOrd.order_code,
            itemName: dbOrd.item_name,
            specs: dbOrd.specs,
            stageIndex: dbOrd.current_stage_index,
            printer: dbOrd.assigned_printer,
            resin: dbOrd.resin_type,
            eta: dbOrd.eta,
            qcStatus: dbOrd.qc_status,
            customer: dbOrd.customer_name,
            price: dbOrd.total_price
          };
          currentTrackedOrder = mapped;
          renderTracker();
        } else {
          toast(`⚠️ #${cleanId} numaralı sipariş bulunamadı!`);
        }
      })
      .catch(() => {
        toast(`⚠️ #${cleanId} numaralı sipariş bulunamadı!`);
      });
    return;
  }

  currentTrackedOrder = ord;
  renderTracker();
}

function renderTracker() {
  const ord = currentTrackedOrder || (trackedOrders.length > 0 ? trackedOrders[0] : null);
  const timelineEl = $('#stagesTimeline');

  if (!ord) {
    if ($('#tOrderId')) $('#tOrderId').textContent = 'BEKLEMEDE';
    if ($('#tItemName')) $('#tItemName').textContent = 'Henüz Aktif Bir Siparişiniz Bulunmuyor';
    if ($('#tItemSpecs')) $('#tItemSpecs').textContent = 'Katalogdan bir model seçip sipariş verdiğinizde 8 aşamalı üretim süreci burada canlı görüntülenecektir.';
    if ($('#tPrinter')) $('#tPrinter').textContent = 'Atölye Boşta';
    if ($('#tResin')) $('#tResin').textContent = 'Seçim Bekleniyor';
    if ($('#tEta')) $('#tEta').textContent = '--:--';
    if ($('#tQc')) $('#tQc').textContent = 'Sipariş Sonrası Başlatılacak';
    if ($('#tCurrentStageTitle')) $('#tCurrentStageTitle').textContent = 'Aşama 0/8: Sipariş Bekleniyor';

    if (timelineEl) {
      timelineEl.innerHTML = PRODUCTION_STAGES.map(stage => `
        <div class="stage-step pending" data-stage-id="${stage.id}">
          <div class="stage-bubble">${stage.icon}</div>
          <span class="stage-index">ADIM 0${stage.id}</span>
          <span class="stage-name">${stage.shortName}</span>
        </div>
      `).join('');
    }

    if ($('#stageDetailIcon')) $('#stageDetailIcon').textContent = '📦';
    if ($('#stageDetailTitle')) $('#stageDetailTitle').textContent = 'Atölye Sipariş Bekliyor';
    if ($('#stageDetailDesc')) $('#stageDetailDesc').textContent = 'Koleksiyon figürünüzü konfigüre edip sipariş ettiğiniz anda dilimleme, SLA baskı, yıkama ve el boyama aşamaları mikron hassasiyetinde burada başlayacaktır.';
    return;
  }

  if ($('#tOrderId')) $('#tOrderId').textContent = ord.orderId;
  if ($('#tItemName')) $('#tItemName').textContent = ord.itemName;
  if ($('#tItemSpecs')) $('#tItemSpecs').textContent = ord.specs;
  if ($('#tPrinter')) $('#tPrinter').textContent = ord.printer;
  if ($('#tResin')) $('#tResin').textContent = ord.resin;
  if ($('#tEta')) $('#tEta').textContent = ord.eta;
  if ($('#tQc')) $('#tQc').textContent = ord.qcStatus;

  const curStage = PRODUCTION_STAGES.find(s => s.id === ord.stageIndex) || PRODUCTION_STAGES[0];
  if ($('#tCurrentStageTitle')) $('#tCurrentStageTitle').textContent = `Aşama ${ord.stageIndex}/8: ${curStage.name}`;

  // Timeline Adımları
  if (timelineEl) {
    timelineEl.innerHTML = PRODUCTION_STAGES.map(stage => {
      let statusClass = 'pending';
      if (stage.id < ord.stageIndex) statusClass = 'completed';
      else if (stage.id === ord.stageIndex) statusClass = 'active';

      return `
        <div class="stage-step ${statusClass}" data-stage-id="${stage.id}">
          <div class="stage-bubble">
            ${statusClass === 'completed' ? '✓' : stage.icon}
          </div>
          <span class="stage-index">ADIM 0${stage.id}</span>
          <span class="stage-name">${stage.shortName}</span>
        </div>
      `;
    }).join('');
  }

  // Seçili aşama detay kutusunu güncelle
  updateStageDetailBox(curStage);
}

function updateStageDetailBox(stage) {
  if ($('#stageDetailIcon')) $('#stageDetailIcon').textContent = stage.icon;
  if ($('#stageDetailTitle')) $('#stageDetailTitle').textContent = `Aşama ${stage.id}: ${stage.name}`;
  if ($('#stageDetailDesc')) $('#stageDetailDesc').textContent = stage.desc;
}

// Timeline adımlarına tıklayarak diğer aşamaları inceleyebilme
if ($('#stagesTimeline')) {
  $('#stagesTimeline').addEventListener('click', e => {
    const step = e.target.closest('.stage-step');
    if (step) {
      const sId = Number(step.dataset.stageId);
      const stage = PRODUCTION_STAGES.find(s => s.id === sId);
      if (stage) {
        updateStageDetailBox(stage);
        toast(`ℹ️ Aşama ${stage.id} teknik detayları görüntülendi.`);
      }
    }
  });
}

function updateTrackerChips() {
  const chipsBox = $('#trackerQuickChips');
  if (!chipsBox) return;

  const relevantOrders = (currentCustomer ? getUserOrders() : trackedOrders).slice(0, 4);

  if (relevantOrders.length === 0) {
    chipsBox.style.display = 'none';
    chipsBox.innerHTML = '';
    return;
  }

  chipsBox.style.display = 'flex';
  chipsBox.innerHTML = `<span>Siparişleriniz:</span>` + relevantOrders.map(o => `
    <button class="chip-btn" data-order="${o.orderId}">#${o.orderId} (${o.itemName.split(' ')[0]})</button>
  `).join('');
}

// Arama ve Sipariş Takip Çipleri
if ($('#trackBtn')) {
  $('#trackBtn').addEventListener('click', () => {
    const val = $('#orderInput')?.value;
    if (val) loadOrderToTracker(val);
  });
}

document.addEventListener('click', e => {
  const chip = e.target.closest('.chip-btn');
  if (chip && chip.dataset.order) {
    $('#orderInput').value = chip.dataset.order;
    loadOrderToTracker(chip.dataset.order);
  }
});

// ============================================================================
// 10. WORKSHOP FARM & KANBAN PANOSU (Atölye Yönetimi)
// ============================================================================
const KANBAN_COLS = [
  {
    id: 'col_prep',
    title: '1. Dosya & Dilimleme Kuyruğu',
    stages: [1, 2],
    color: 'var(--accent-cyan)'
  },
  {
    id: 'col_print',
    title: '2. 3D Baskı & UV Yıkama/Kür',
    stages: [3, 4],
    color: 'var(--purple)'
  },
  {
    id: 'col_artisan',
    title: '3. Destek Söküm & Boyama',
    stages: [5, 6],
    color: 'var(--accent-amber)'
  },
  {
    id: 'col_qc_ship',
    title: '4. Kalite Kontrol (QC) & Kargo',
    stages: [7, 8],
    color: 'var(--accent-emerald)'
  }
];

function renderKanban() {
  const boardEl = $('#kanbanBoard');
  if (!boardEl) return;

  boardEl.innerHTML = KANBAN_COLS.map(col => {
    const colOrders = trackedOrders.filter(o => col.stages.includes(o.stageIndex));

    return `
      <div class="kanban-col">
        <div class="kanban-head">
          <div class="kanban-title">
            <span style="color:${col.color}">●</span> ${col.title}
          </div>
          <span class="kanban-count">${colOrders.length} İş</span>
        </div>

        <div class="kanban-items">
          ${colOrders.map(ord => {
      const stageObj = PRODUCTION_STAGES.find(s => s.id === ord.stageIndex);
      const isFinished = ord.stageIndex >= 8;
      return `
              <div class="kanban-card">
                <div class="kc-top">
                  <span class="kc-id">#${ord.orderId}</span>
                  <span class="kc-tag">${stageObj ? stageObj.icon + ' Adım ' + stageObj.id : ''}</span>
                </div>
                <div class="kc-title">${ord.itemName}</div>
                <div class="kc-specs">${ord.specs}</div>
                <div class="kc-footer">
                  <span style="font-size:11px; color:var(--text-dim)">${ord.printer}</span>
                  ${!isFinished ? `
                    <button class="kc-action-btn" data-advance-order="${ord.orderId}">
                      İlerlet →
                    </button>
                  ` : `
                    <span style="color:var(--accent-emerald); font-size:11px; font-weight:700">Teslim Edildi ✓</span>
                  `}
                </div>
              </div>
            `;
    }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// Kanban Üzerinden Siparişi Bir Sonraki Aşamaya İlerletme (Atölye)
if ($('#kanbanBoard')) {
  $('#kanbanBoard').addEventListener('click', e => {
    const btn = e.target.closest('[data-advance-order]');
    if (btn) {
      const ordId = btn.dataset.advanceOrder;
      const ord = trackedOrders.find(o => o.orderId === ordId);
      if (ord && ord.stageIndex < 8) {
        ord.stageIndex += 1;
        const newStage = PRODUCTION_STAGES.find(s => s.id === ord.stageIndex);

        if (ord.stageIndex === 8) {
          ord.eta = 'Kargoya Teslim Edildi ✓';
          ord.qcStatus = 'Tüm kontrol protokolleri başarıyla onaylandı ✓';
        }

        saveStorage();
        renderKanban();

        // Eğer şu an takip edilen siparişse onu da güncelle
        if (currentTrackedOrder && currentTrackedOrder.orderId === ord.orderId) {
          renderTracker();
        }

        toast(`⚙️ #${ord.orderId} başarıyla "${newStage.name}" aşamasına geçirildi!`);
      }
    }
  });
}

// Yeni Test Siparişi Ekleme (Workshop Demo)
if ($('#addSimulatedOrderBtn')) {
  $('#addSimulatedOrderBtn').addEventListener('click', () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const sampleProduct = products[Math.floor(Math.random() * products.length)];

    const newSimOrder = {
      orderId: 'VX-' + randomNum,
      itemName: sampleProduct.name,
      specs: `Ölçek: 1/8 Scale • Materyal: 8K Tough Reçine • Bitiş: Astarlı (Gri)`,
      stageIndex: 1,
      printer: 'Phrozen Sonic 8K #03',
      resin: 'Siraya Tech Fast 8K',
      eta: '3 Gün İçinde',
      qcStatus: 'Dilimleme kuyruğuna alındı',
      customer: 'Atölye Simülasyonu'
    };

    trackedOrders.unshift(newSimOrder);
    saveStorage();
    renderKanban();
    toast(`➕ Yeni test siparişi oluşturuldu: #${newSimOrder.orderId}`);
  });
}

// ============================================================================
// 11. VOXIUM AI MÜŞTERİ DESTEK ASİSTANI (Rapor Kapsamı & Gelişmiş Motor)
// ============================================================================
const aiChatWidget = $('#aiChatWidget');
const aiChatToggle = $('#aiChatToggle');
const aiChatWindow = $('#aiChatWindow');
const aiCloseChat = $('#aiCloseChat');
const aiClearChat = $('#aiClearChat');
const aiMessages = $('#aiMessages');
const aiInput = $('#aiInput');
const aiSendBtn = $('#aiSendBtn');
const aiUnreadBadge = $('#aiUnreadBadge');

function updateAIWelcome() {
  const welcomeBubble = $('#aiWelcomeBubble');
  if (!welcomeBubble) return;

  if (currentCustomer) {
    const userOrders = getUserOrders();
    const activeCount = userOrders.filter(o => o.stageIndex < 8).length;
    welcomeBubble.innerHTML = `
      Merhaba <strong>${currentCustomer.name}</strong>! 👋 Ben Voxium Yapay Zeka Asistanıyım.<br><br>
      ${activeCount > 0 
        ? `Üretim hattında şu anda <strong style="color:var(--accent-cyan);">${activeCount} aktif siparişiniz</strong> bulunuyor. <em>"Siparişim nerede?"</em> diyerek anlık zanaat aşamasını sorabilir, reçine dayanıklılığı veya kendi 3D modelinizi yükleme hakkında bilgi alabilirsiniz.`
        : `Koleksiyon figürleri, 8K fotopolimer reçine dayanıklılığı, ölçekler (1/6, 1/12, 28mm) veya kendi STL dosyanızı bastırma hakkında bana her şeyi sorabilirsiniz.`
      }
    `;
  } else {
    welcomeBubble.innerHTML = `
      Merhaba! Ben Voxium Yapay Zeka Asistanıyım. 🎨
      Siparişinizin üretim aşaması, reçine dayanıklılığı, ölçekler (1/6, 1/12, 28mm) veya kendi 3D modelinizi bastırma hakkında bana her şeyi sorabilirsiniz.
    `;
  }
}

function toggleAIChat() {
  const isOpen = aiChatWindow.classList.toggle('open');
  if (aiChatWidget) aiChatWidget.classList.toggle('active', isOpen);
  if (isOpen) {
    if (aiUnreadBadge) aiUnreadBadge.style.display = 'none';
    updateAIWelcome();
    setTimeout(() => aiInput?.focus(), 150);
  }
}

aiChatToggle?.addEventListener('click', toggleAIChat);
aiCloseChat?.addEventListener('click', () => {
  aiChatWindow.classList.remove('open');
  if (aiChatWidget) aiChatWidget.classList.remove('active');
});

// Sohbet Temizleme Butonu
aiClearChat?.addEventListener('click', () => {
  aiMessages.innerHTML = `
    <div class="ai-msg bot">
      <div class="msg-bubble" id="aiWelcomeBubble">
        Merhaba! Ben Voxium Yapay Zeka Asistanıyım. 🎨
        Sohbet geçmişi temizlendi. Size nasıl yardımcı olabilirim?
      </div>
    </div>
  `;
  updateAIWelcome();
  toast('🧹 Sohbet geçmişi temizlendi.');
});

function appendAIMessage(sender, text) {
  const msgEl = document.createElement('div');
  msgEl.className = `ai-msg ${sender}`;
  msgEl.innerHTML = `<div class="msg-bubble">${text}</div>`;
  aiMessages.appendChild(msgEl);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function showAITyping() {
  const typingEl = document.createElement('div');
  typingEl.className = 'ai-typing-indicator';
  typingEl.id = 'aiTyping';
  typingEl.innerHTML = '<span></span><span></span><span></span>';
  aiMessages.appendChild(typingEl);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function removeAITyping() {
  const typingEl = $('#aiTyping');
  if (typingEl) typingEl.remove();
}

// AI Zeki Cevaplama Motoru (Gelişmiş Bilgi Tabanı)
function processAIQuery(query) {
  const q = query.toLowerCase('tr').trim();

  // 1. Sipariş Kodu Arama (örn: VX-1082, VX-STL-4821)
  const orderMatch = query.match(/VX-[A-Z0-9-]{3,10}/i);
  if (orderMatch) {
    const code = orderMatch[0].toUpperCase();
    const ord = trackedOrders.find(o => o.orderId.toUpperCase() === code);
    if (ord) {
      const stage = PRODUCTION_STAGES.find(s => s.id === ord.stageIndex) || PRODUCTION_STAGES[0];
      return `
        📦 <strong>Sipariş Detayı Bulundu: #${ord.orderId}</strong>
        <div class="ai-order-card">
          <div class="ai-oc-header">
            <strong>${ord.itemName}</strong>
            <span class="ai-oc-badge">${ord.stageIndex === 8 ? 'Teslim Edildi ✓' : `Aşama ${ord.stageIndex}/8`}</span>
          </div>
          <div style="font-size:11.5px; color:var(--text-muted);">
            • İstasyon: <code style="color:var(--accent-cyan);">${ord.printer}</code><br>
            • Güncel Süreç: <strong>${stage.name}</strong><br>
            • Tahmini Teslim: <strong style="color:var(--emerald);">${ord.eta}</strong>
          </div>
          <div class="ai-actions-row">
            <button type="button" class="ai-action-btn" onclick="openUserProfileModal('live-tracker', '${ord.orderId}')">⚡ Canlı Takibi Aç</button>
            <button type="button" class="ai-action-btn" onclick="openOrderInvoiceModal('${ord.orderId}')">📋 Fatura / İş Emri</button>
          </div>
        </div>
      `;
    } else {
      return `Belirttiğiniz <strong>#${code}</strong> koduna ait bir üretim işi bulunamadı. Lütfen sipariş numaranızı kontrol edin veya profilinizden sipariş geçmişinizi inceleyin.`;
    }
  }

  // 2. Kırılma Garantisi, Güvenli Paketleme & Hasar / İade Sorgusu (Öncelikli)
  if (q.includes('kırıl') || q.includes('kırık') || q.includes('hasar') || q.includes('garanti') || q.includes('iade') || q.includes('kırılmaz') || q.includes('darbe')) {
    return `
      🛡️ <strong>%100 Kırılmasız Teslimat Garantisi:</strong><br><br>
      • <strong>Sıfır Risk:</strong> Figürleriniz kargoda kırılır veya hasar görürse, hiçbir ek ücret talep edilmeden <strong>anında ücretsiz yeniden basılıp</strong> adresinize gönderilir.<br>
      • <strong>Darbe Emici EVA Sünger:</strong> Her figür, modelin uzuvlarına özel CNC ile kesilmiş yüksek yoğunluklu EVA sünger yuvalarında sabitlenerek paketlenir.<br>
      • <strong>Mikro Esnek Reçine:</strong> Standart kırılgan hobi reçineleri yerine tokluğu artırılmış mikro esnek <em>8K Tough Reçine</em> kullanılır.<br><br>
      <em>Hasarlı teslimat durumunda fotoğrafını bize iletmeniz yeterlidir, yeni baskı aynı gün öncelikli sıraya alınır.</em>
    `;
  }

  // 3. Siparişim nerede / durum / kargo takibi sorgusu
  if (q.includes('sipariş') || q.includes('kargo') || q.includes('durum') || q.includes('nerede') || q.includes('takip') || q.includes('teslim')) {
    if (currentCustomer) {
      const userOrders = getUserOrders();
      if (userOrders.length > 0) {
        const latest = userOrders[0];
        const stage = PRODUCTION_STAGES.find(s => s.id === latest.stageIndex) || PRODUCTION_STAGES[0];
        return `
          👋 Sayın <strong>${currentCustomer.name}</strong>, sistemimizde kayıtlı son siparişiniz:
          <div class="ai-order-card">
            <div class="ai-oc-header">
              <strong style="color:#d8b580;">#${latest.orderId}</strong>
              <span class="ai-oc-badge">${latest.stageIndex === 8 ? 'Tamamlandı ✓' : `Aşama ${latest.stageIndex}/8`}</span>
            </div>
            <div style="font-size:12px; font-weight:700; color:#fff;">${latest.itemName}</div>
            <div style="font-size:11.5px; color:var(--text-muted);">
              Aşama: <strong style="color:#e2e8f0;">${stage.name}</strong><br>
              Atanan Yazıcı: <code>${latest.printer}</code><br>
              Tahmini Teslimat: <strong style="color:var(--emerald);">${latest.eta}</strong>
            </div>
            <div class="ai-actions-row">
              <button type="button" class="ai-action-btn" onclick="openUserProfileModal('live-tracker', '${latest.orderId}')">⚡ Canlı Takibi Aç</button>
              <button type="button" class="ai-action-btn" onclick="openOrderInvoiceModal('${latest.orderId}')">📋 Fatura / İş Emri</button>
            </div>
          </div>
          <small style="color:var(--text-dim); display:block; margin-top:6px;">Toplam ${userOrders.length} siparişinizi profilinizdeki "Sipariş Geçmişi" sekmesinden de inceleyebilirsiniz.</small>
        `;
      }
    }
    const sample = trackedOrders[0];
    const sampleTxt = sample ? ` (Örn: <strong>#${sample.orderId}</strong>)` : '';
    return `Siparişinizin güncel üretim aşamasını sorgulamak için lütfen sipariş kodunuzu${sampleTxt} yazın. 
            Sistemimiz anlık olarak 8 aşamalı zanaat hattımızdaki fotopolimer reçine yıkama, UV kürleme veya el boyama istasyonunu getirecektir.`;
  }

  // 4. Kendi Modelini Bastırma / Özel STL Süreci
  if (q.includes('stl') || q.includes('kendi model') || q.includes('özel') || q.includes('bastır') || q.includes('dosya') || q.includes('obj') || q.includes('thingiverse')) {
    return `
      📐 <strong>Kendi 3D Modelinizi Bastırma (Özel STL Hizmeti):</strong><br><br>
      Kendi tasarladığınız veya internetten (Thingiverse, Cults3D vb.) indirdiğiniz 3D modelleri atölyemizde bastırabilirsiniz:<br><br>
      1. <strong>Dosya Yükleme:</strong> STL, OBJ, 3MF veya ZIP dosyanızı sisteme yükleyin.<br>
      2. <strong>Ölçek & Reçine:</strong> 28mm minyatürden 1/6 devasa heykele kadar boyut ve reçine tipini seçin.<br>
      3. <strong>SLA Dilimleme:</strong> 0.02mm katman kalınlığıyla otomatik dilimlenip Phrozen veya Formlabs parkuruna atanır.<br><br>
      <div class="ai-actions-row">
        <button type="button" class="ai-action-btn" onclick="openCustomStlModal()">📐 Özel STL Yükleme Formunu Aç →</button>
      </div>
    `;
  }

  // 5. Reçine Türleri & Malzeme Bilimi
  if (q.includes('reçine') || q.includes('materyal') || q.includes('malzeme') || q.includes('tough') || q.includes('saydam') || q.includes('polimer') || q.includes('formlabs')) {
    return `
      🔬 <strong>Kullandığımız Endüstriyel Reçine Türleri:</strong><br><br>
      • <strong>8K Tough Gri Reçine (Standart):</strong> Yüksek tokluk ve darbe sönümleme özelliğine sahiptir; minyatür parmak ve kılıç uçlarında kırılmayı önler.<br>
      • <strong>Yarı Saydam / Efekt Reçinesi:</strong> Büyü, ateş, buz ve kanat detayları için şeffaf polimer; arkadan ışık geçirir.<br>
      • <strong>Formlabs Tough 2000:</strong> Yüksek modüllü ABS benzeri esneklik. Aşırı darbe emici ve kırılmaz yapı sunar.<br><br>
      Tüm reçinelerimiz baskı sonrası 405nm UV kürleme odalarında moleküler sertleşmeye tabi tutulur.
    `;
  }

  // 6. Ölçek (Scale) Karşılaştırması & Rehber
  if (q.includes('ölçek') || q.includes('scale') || q.includes('boyut') || q.includes('1/6') || q.includes('1/12') || q.includes('1/8') || q.includes('28mm') || q.includes('32mm')) {
    return `
      📏 <strong>Voxium Figür Ölçek Rehberi:</strong><br><br>
      • <strong>28mm - 32mm Tabletop:</strong> D&D, Pathfinder ve masaüstü wargame'ler için standart figür boyu (~3.5 - 4 cm). 25mm ızgara kaidelerine sıfır boşlukla oturur.<br>
      • <strong>1/12 Ölçek (~15 cm):</strong> Masa ve kitaplık rafları için kompakt, zengin detaylı vitrin modeli.<br>
      • <strong>1/8 Ölçek (~25 cm):</strong> En popüler standart koleksiyon heykeli boyutu. Zırh dokuları ve yüz ifadeleri maksimum netliktedir.<br>
      • <strong>1/6 Büyük Heykel (~35 cm+):</strong> Devasa vitrin heykeli. Müze kalitesinde Phrozen Sonic Mega 8K tablasında tek parça basılır.<br>
      • <strong>1/4 Portre Büstü (~18 cm):</strong> Sanat ve karakter portre büstleri için ideal.
    `;
  }

  // 7. Boyama, Astar ve Yüzey Bitişi
  if (q.includes('boya') || q.includes('astar') || q.includes('primed') || q.includes('fırça') || q.includes('artisan') || q.includes('ham')) {
    return `
      🎨 <strong>Yüzey Bitişi ve Boyama Seçenekleri:</strong><br><br>
      • <strong>Ham Kürlenmiş (-₺40):</strong> Destekleri temizlenmiş, saf reçine parça. Kendi astarınızı atmak isterseniz idealdir.<br>
      • <strong>Astarlı (Primed Grey):</strong> 1500 kum ıslak zımparalı ve nötr gri mikro astar kaplı. Citadel/Vallejo akrilik boyalar mükemmel tutunur.<br>
      • <strong>Artisan El Boyaması (+₺280):</strong> Stüdyo sanatçımız tarafından gölgelendirme, kuru fırçalama (dry-brush) ve koruyucu mat/saten vernikle tamamlanıp vitrine hazır teslim edilir.
    `;
  }

  // 8. Fiyatlar & Ödeme & İndirim
  if (q.includes('fiyat') || q.includes('ücret') || q.includes('kaç tl') || q.includes('ödeme') || q.includes('indirim')) {
    return `
      💰 <strong>Fiyatlandırma & Avantajlar:</strong><br><br>
      • 28mm/32mm Tabletop Minyatürler: <strong>₺280 - ₺450</strong> arası.<br>
      • 1/8 Standart Koleksiyon Heykelleri: <strong>₺549 - ₺680</strong> arası.<br>
      • 1/6 Büyük Sergi Figürleri: <strong>₺850 - ₺1.200</strong> arası.<br>
      • Tüm siparişlerde <strong>özel darbe emici ambalaj ÜCRETSİZDİR</strong>.<br><br>
      <div class="ai-actions-row">
        <a href="#urunler" class="ai-action-btn" onclick="toggleAIChat()">🎨 Figür Kataloğunu İncele</a>
      </div>
    `;
  }

  // 9. D&D ve TTRPG Tavsiyeleri
  if (q.includes('d&d') || q.includes('masaüstü') || q.includes('ttrpg') || q.includes('rpg') || q.includes('oyun') || q.includes('öner')) {
    return `
      🎲 <strong>D&D ve TTRPG için Popüler Modellerimiz:</strong><br><br>
      1. <strong>Muhafız Şövalye</strong> (32mm Heroic Scale) - Standart zindan ve ızgara harita uyumlu.<br>
      2. <strong>Kadim Gölge Ejderhası</strong> - Patron savaşları (Boss Encounter) için kanat açıklığı devasa efsane figür.<br>
      3. <strong>Harabe Kaide & Zemin</strong> - Minyatürleri sergilemek ve fotoğraflamak için manyetik taban.<br><br>
      <div class="ai-actions-row">
        <button type="button" class="ai-action-btn" onclick="activeCategory='Tabletop Miniatures'; renderProducts(); $('#urunler').scrollIntoView({behavior:'smooth'}); toggleAIChat();">🎲 Tabletop Minyatürlerini Gör</button>
      </div>
    `;
  }

  // Genel Cevap (Fallback)
  return `
    Harika bir soru! 3D fotopolimer reçine teknolojimiz, 0.02mm SLA dilimleme parametrelerimiz veya siparişinizin canlı üretim aşaması hakkında size yardımcı olabilirim.<br><br>
    Örneğin:<br>
    • <em>"Siparişim nerede?"</em> (veya sipariş kodunuz)<br>
    • <em>"Kendi 3D modelimi nasıl bastırırım?"</em><br>
    • <em>"Kargoda kırılma garantisi var mı?"</em><br>
    • <em>"Hangi reçine türlerini kullanıyorsunuz?"</em><br>
    gibi konularda bana danışabilirsiniz.
  `;
}

function handleAISubmit() {
  const val = aiInput.value.trim();
  if (!val) return;

  appendAIMessage('user', val);
  aiInput.value = '';

  // Gerçekçi "Yapay Zeka Yazıyor..." animasyonu
  showAITyping();

  const delay = Math.min(800, 350 + Math.random() * 300);
  setTimeout(() => {
    removeAITyping();
    const reply = processAIQuery(val);
    appendAIMessage('bot', reply);
  }, delay);
}

aiSendBtn?.addEventListener('click', handleAISubmit);
aiInput?.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAISubmit();
});

// Hızlı Soru Çip Butonları (Dinamik Etkileşim)
$('#aiQuickPrompts')?.addEventListener('click', e => {
  const chip = e.target.closest('.q-chip');
  if (chip) {
    const q = chip.dataset.ask;
    appendAIMessage('user', q);
    showAITyping();
    setTimeout(() => {
      removeAITyping();
      const reply = processAIQuery(q);
      appendAIMessage('bot', reply);
    }, 450);
  }
});

// ============================================================================
// 12. GENEL TIKLAMA & ETKİLEŞİM DİNLEYİCİLERİ
// ============================================================================
const categoriesWrap = $('#navCategoriesWrap');
const categoriesLink = $('#navCategoriesLink');

function closeCategoriesMenu() {
  categoriesWrap?.classList.remove('open');
  categoriesWrap?.classList.add('menu-dismissed');
  categoriesLink?.setAttribute('aria-expanded', 'false');
  if (categoriesWrap?.contains(document.activeElement)) document.activeElement.blur();
}

categoriesLink?.addEventListener('click', e => {
  e.preventDefault();
  if (categoriesWrap.classList.contains('open')) {
    closeCategoriesMenu();
  } else {
    categoriesWrap.classList.remove('menu-dismissed');
    categoriesWrap.classList.add('open');
    categoriesLink.setAttribute('aria-expanded', 'true');
  }
});

categoriesWrap?.addEventListener('pointerenter', () => {
  categoriesWrap.classList.remove('menu-dismissed');
});
categoriesWrap?.addEventListener('focusin', () => {
  categoriesWrap.classList.remove('menu-dismissed');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeCategoriesMenu();
});

document.addEventListener('click', e => {
  if (categoriesWrap && !categoriesWrap.contains(e.target)) closeCategoriesMenu();
  // Favori Butonu
  const favBtn = e.target.closest('[data-fav-id]');
  if (favBtn) {
    if (!currentCustomer) {
      toast('🔒 Figürleri favorilere eklemek için lütfen üye girişi yapın veya kayıt olun!');
      openAuthModal('login');
      return;
    }
    const id = Number(favBtn.dataset.favId);
    if (favorites.includes(id)) {
      favorites = favorites.filter(x => x !== id);
      toast('Figür favorilerden kaldırıldı.');
    } else {
      favorites.push(id);
      toast('Figür favorilere eklendi! ♥');
    }
    saveStorage();
    renderProducts();
    return;
  }

  // Doğrudan Ürün Değerlendirmelerini Açma
  const revBtn = e.target.closest('[data-open-reviews]');
  if (revBtn) {
    openConfigurator(revBtn.dataset.openReviews, { scrollToReviews: true });
    return;
  }

  // Konfigüratör Açma
  const cfgBtn = e.target.closest('[data-open-config]');
  if (cfgBtn) {
    openConfigurator(cfgBtn.dataset.openConfig);
    return;
  }

  // Özel STL / Model Yükleme Tetikleyicileri (Kategori Kartı, Dropdown, Kısayol Hapı)
  const stlTrigger = e.target.closest('[data-action="open-custom-stl"]');
  if (stlTrigger) {
    e.preventDefault();
    closeCategoriesMenu();
    openCustomStlModal();
    const mainNav = $('#mainNav');
    if (mainNav) mainNav.classList.remove('open');
    return;
  }

  // Kategori Butonları (Kategori Kartları, Promo veya Hover Dropdown Menüsü)
  const catCard = e.target.closest('[data-category], [data-go-category]');
  if (catCard) {
    e.preventDefault();
    closeCategoriesMenu();
    const targetCat = catCard.dataset.category || catCard.dataset.goCategory;
    activeCategory = targetCat;
    renderProducts();

    // Mobil menü açıksa kapat
    const mainNav = $('#mainNav');
    if (mainNav) mainNav.classList.remove('open');

    const catLabel = targetCat === 'all' ? 'Tüm Koleksiyon' : targetCat;
    toast(`📂 "${catLabel}" kategorisi listelendi.`);

    $('#urunler').scrollIntoView({ behavior: 'smooth' });
    return;
  }

  // Sepet Miktar Güncelleme
  const qtyBtn = e.target.closest('[data-cart-delta]');
  if (qtyBtn) {
    const cId = qtyBtn.dataset.cartId;
    const delta = Number(qtyBtn.dataset.cartDelta);
    const item = cart.find(x => x.cartId === cId);
    if (item) {
      item.qty += delta;
      if (item.qty <= 0) {
        cart = cart.filter(x => x.cartId !== cId);
        toast('Ürün sepetten silindi.');
      }
      saveStorage();
      renderCart();
    }
    return;
  }
});

// Arama Girişi
$('#search').addEventListener('input', e => {
  searchQuery = e.target.value.trim();
  $('#clearSearch').hidden = !searchQuery;
  renderProducts();
});

$('#clearSearch').addEventListener('click', () => {
  $('#search').value = '';
  searchQuery = '';
  $('#clearSearch').hidden = true;
  renderProducts();
});

// Sıralama
$('#sortSelect').addEventListener('change', e => {
  activeSort = e.target.value;
  renderProducts();
});
$('#catalogRefinements').addEventListener('input', renderProducts);
$('#catalogRefinements').addEventListener('change', renderProducts);
$('#catalogRefinements').addEventListener('submit', event => event.preventDefault());

// Kategori Filtre Butonları (Pills)
$('#categoryPills').addEventListener('click', e => {
  const pill = e.target.closest('.pill');
  if (pill) {
    activeCategory = pill.dataset.filter;
    renderProducts();
  }
});

// Filtreleri Temizleme
$('#showAll').addEventListener('click', () => {
  $('#catalogRefinements').reset();
  activeCategory = 'all';
  searchQuery = '';
  $('#search').value = '';
  $('#clearSearch').hidden = true;
  renderProducts();
});

$('#allCats').addEventListener('click', () => {
  $('#catalogRefinements').reset();
  searchQuery = '';
  $('#search').value = '';
  $('#clearSearch').hidden = true;
  activeCategory = 'all';
  renderProducts();
  $('#urunler').scrollIntoView({ behavior: 'smooth' });
});

$('#resetSearchBtn').addEventListener('click', () => {
  $('#catalogRefinements').reset();
  activeCategory = 'all';
  searchQuery = '';
  $('#search').value = '';
  $('#clearSearch').hidden = true;
  renderProducts();
});

// Sepet Drawer Aç/Kapat
$('#cartBtn').addEventListener('click', openCart);
$('#closeDrawer').addEventListener('click', closeCart);
$('#overlay').addEventListener('click', closeCart);

// Favoriler Butonu (Tıklanınca favorileri listele veya sıfırla)
$('#favoritesBtn').addEventListener('click', () => {
  if (!currentCustomer) {
    toast('🔒 Favorilerinizi görüntülemek için lütfen üye girişi yapın!');
    openAuthModal('login');
    return;
  }

  if (favorites.length === 0) {
    toast('Henüz favoriye eklediğiniz bir figür bulunmuyor.');
    return;
  }
  // Yalnızca favorileri filtrele
  const favItems = products.filter(p => favorites.includes(p.id));
  $('#products').innerHTML = favItems.map(p => `
    <article class="product-card" data-product-id="${p.id}">
      <div class="product-media">
        <img src="${getProductImgSrc(p.image)}" alt="${p.name}">
        <button class="fav-btn active" data-fav-id="${p.id}">♥</button>
      </div>
      <div class="product-details">
        <span class="p-cat">${p.category}</span>
        <h3 class="p-name">${p.name}</h3>
        <p class="p-desc">${p.desc}</p>
        <div class="p-footer">
          <span class="p-price">${money(p.basePrice)}</span>
          <button class="btn-config" data-open-config="${p.id}">Özelleştir ⚙️</button>
        </div>
      </div>
    </article>
  `).join('');
  $('#filterLabel').textContent = 'Favorilerim (' + favorites.length + ')';
  $('#urunler').scrollIntoView({ behavior: 'smooth' });
});

// ============================================================================
// 12.5. MÜŞTERİ ÜYE GİRİŞ & KAYIT ETKİLEŞİMLERİ
// ============================================================================
function handleLiveTrackerClick(e) {
  if (e) e.preventDefault();
  const mainNav = $('#mainNav');
  if (mainNav) mainNav.classList.remove('open');

  if (currentCustomer) {
    openUserProfileModal('live-tracker');
  } else {
    toast('🔒 Canlı üretim takibinizi izlemek için lütfen üye girişi yapın!');
    openAuthModal('login');
  }
}

if ($('#navLiveTrackerLink')) $('#navLiveTrackerLink').addEventListener('click', handleLiveTrackerClick);
if ($('#heroTrackBtn')) $('#heroTrackBtn').addEventListener('click', handleLiveTrackerClick);
if ($('#footerLiveTrackerLink')) $('#footerLiveTrackerLink').addEventListener('click', handleLiveTrackerClick);

$('#openAuthModalBtn').addEventListener('click', () => openAuthModal('login'));

if ($('#annLoginBtn')) {
  $('#annLoginBtn').addEventListener('click', () => {
    if (currentCustomer) openUserProfileModal('live-tracker');
    else openAuthModal('login');
  });
}

if ($('#mobileAuthLink')) {
  $('#mobileAuthLink').addEventListener('click', () => {
    $('#mainNav').classList.remove('open');
    if (currentCustomer) openUserProfileModal('live-tracker');
    else openAuthModal('login');
  });
}
$('#closeUserAuthModal').addEventListener('click', closeAuthModal);

$('#tabBtnLogin').addEventListener('click', () => switchAuthTab('login'));
$('#tabBtnRegister').addEventListener('click', () => switchAuthTab('register'));

// Giriş Formu
$('#formUserLogin').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#uLoginEmail').value;
  const pass = $('#uLoginPassword').value;
  loginCustomer(email, pass);
});

// Kayıt Formu
$('#formUserRegister').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#uRegName').value;
  const email = $('#uRegEmail').value;
  const pass = $('#uRegPassword').value;
  const interest = $('#uRegInterest').value;
  registerCustomer(name, email, pass, interest);
});

// Profil Dropdown Menü Toggle
$('#userMenuToggle').addEventListener('click', e => {
  e.stopPropagation();
  $('#userDropdownMenu').classList.toggle('show');
});

document.addEventListener('click', e => {
  if (!e.target.closest('#userLoggedWrap')) {
    const menu = $('#userDropdownMenu');
    if (menu) menu.classList.remove('show');
  }
});

// Güvenli Müşteri Çıkış Yap Dinleyicisi (Delegated + Direct)
document.addEventListener('click', e => {
  const logoutBtn = e.target.closest('#userLogoutBtn, #profileLogoutBtn, #headerProfileLogoutBtn, #mobileLogoutBtn, .ud-logout');
  if (logoutBtn) {
    e.preventDefault();
    e.stopPropagation();
    logoutCustomer();
  }
});

// Profil Modalı Aç/Kapat Dinleyicileri
$('#navOpenProfileBtn').addEventListener('click', () => {
  const menu = $('#userDropdownMenu');
  if (menu) menu.classList.remove('show');
  openUserProfileModal('live-tracker');
});

$('#navMyOrdersLink').addEventListener('click', () => {
  const menu = $('#userDropdownMenu');
  if (menu) menu.classList.remove('show');
  openUserProfileModal('order-history');
});

$('#closeUserProfileModal').addEventListener('click', closeUserProfileModal);

// Profil Sekme Geçişleri
$$('.profile-tabs-nav .p-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    switchProfileTab(btn.dataset.ptab);
  });
});

// Sipariş Geçmişinden ve Profil Butonlarından İşlemler
document.addEventListener('click', e => {
  const trackBtn = e.target.closest('[data-track-history-order]');
  if (trackBtn) {
    const ordId = trackBtn.dataset.trackHistoryOrder;
    renderUserProfile(ordId);
    switchProfileTab('live-tracker');
    toast(`📦 #${ordId} canlı takip paneline yüklendi.`);
    return;
  }

  // Profil Canlı Takip Sipariş Seçici Çipleri
  const selectOrderBtn = e.target.closest('[data-select-profile-order]');
  if (selectOrderBtn) {
    const ordId = selectOrderBtn.dataset.selectProfileOrder;
    renderUserProfile(ordId);
    toast(`⚡ #${ordId} canlı üretim aşaması görüntülendi.`);
    return;
  }

  // Fatura & İş Bileti Görüntüleme
  const invBtn = e.target.closest('[data-view-invoice]');
  if (invBtn) {
    const ordId = invBtn.dataset.viewInvoice;
    openOrderInvoiceModal(ordId);
    return;
  }

  // Tekrar Sipariş Ver (Re-Order)
  const reorderBtn = e.target.closest('[data-reorder]');
  if (reorderBtn) {
    const ordId = reorderBtn.dataset.reorder;
    const ord = trackedOrders.find(o => o.orderId === ordId);
    if (ord && Array.isArray(ord.items) && ord.items.length > 0) {
      ord.items.forEach(item => {
        cart.push({
          cartId: 'c_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          productId: item.productId || 1,
          name: item.name,
          image: item.image || 'dragon.webp',
          price: Number(item.price) || 450,
          qty: Number(item.qty) || 1,
          scale: item.scale || '1/8',
          resin: item.resin || '8K Tough Gri Reçine',
          finish: item.finish || 'Astarlı (Primed Grey)',
          addons: item.addons || { base: false, case: false, paintKit: false },
          configSummary: item.configSummary || `${item.scale || '1/8'} • ${item.resin || '8K Tough'}`
        });
      });
      saveStorage();
      renderCart();
      const profModal = $('#userProfileModal');
      if (profModal && profModal.open) profModal.close();
      openCart();
      toast(`🛒 #${ordId} siparişindeki ${ord.items.length} figür sepetinize aktarıldı!`);
    } else {
      toast('Sipariş figürleri sepete aktarılamadı.');
    }
    return;
  }

  // Profil Timeline Aşamalarına Tıklanma
  const pStep = e.target.closest('[data-p-stage-id]');
  if (pStep) {
    const sId = Number(pStep.dataset.pStageId);
    const stage = PRODUCTION_STAGES.find(s => s.id === sId);
    if (stage) {
      $('#pStageIcon').textContent = stage.icon;
      $('#pStageTitle').textContent = `Aşama ${stage.id}: ${stage.name}`;
      $('#pStageDesc').textContent = stage.desc;
      toast(`ℹ️ Aşama ${stage.id} detayları görüntülendi.`);
    }
  }
});

// Fatura & İş Bileti Modalı
function openOrderInvoiceModal(orderId) {
  if (!orderId) return;
  const cleanId = String(orderId).trim().toUpperCase().replace(/^#/, '');

  let ord = trackedOrders.find(o => o.orderId && o.orderId.toUpperCase().replace(/^#/, '') === cleanId);
  if (!ord && currentCustomer) {
    const userOrders = getUserOrders();
    ord = userOrders.find(o => o.orderId && o.orderId.toUpperCase().replace(/^#/, '') === cleanId);
  }

  if (ord) {
    renderInvoiceContent(ord);
    return;
  }

  // API'den getirmeyi dene
  fetch(`/api/orders/${encodeURIComponent(cleanId)}`)
    .then(res => res.ok ? res.json() : null)
    .then(dbOrd => {
      if (dbOrd && dbOrd.order_code) {
        const mapped = {
          orderId: dbOrd.order_code,
          itemName: dbOrd.item_name,
          specs: dbOrd.specs,
          stageIndex: dbOrd.current_stage_index || 1,
          printer: dbOrd.assigned_printer || 'Elegoo Saturn 4 Ultra #01',
          resin: dbOrd.resin_type || '8K Tough Gri Reçine',
          price: Number(dbOrd.total_price) || 450,
          eta: dbOrd.eta || '3-4 İş Günü',
          qcStatus: dbOrd.qc_status || 'Üretim biletine alındı ✓',
          customer: dbOrd.customer_name,
          user_id: dbOrd.user_id,
          createdAt: dbOrd.created_at,
          items: (dbOrd.items_json ? JSON.parse(dbOrd.items_json) : null) || [{
            name: dbOrd.item_name,
            specs: dbOrd.specs,
            price: dbOrd.total_price,
            qty: 1,
            lineTotal: dbOrd.total_price
          }]
        };
        renderInvoiceContent(mapped);
      } else {
        toast('Fatura detayları bulunamadı.');
      }
    })
    .catch(() => {
      toast('Fatura bilgisi alınamadı.');
    });
}

function renderInvoiceContent(ord) {
  const modal = $('#orderInvoiceDialog');
  const content = $('#invoiceModalContent');
  if (!modal || !content) return;

  const orderDate = ord.createdAt
    ? new Date(ord.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Bugün';

  const orderItems = Array.isArray(ord.items) && ord.items.length > 0
    ? ord.items
    : [{
      name: ord.itemName,
      specs: ord.specs,
      price: ord.price || 450,
      qty: 1,
      lineTotal: ord.price || 450
    }];

  const subtotal = orderItems.reduce((s, i) => s + (Number(i.lineTotal) || ((Number(i.price) || 0) * (Number(i.qty) || 1))), 0);

  const tableRows = orderItems.map((item, idx) => {
    const scale = item.scale || '1/8';
    const resin = item.resin || '8K Tough Reçine';
    return `
      <tr>
        <td style="color:var(--text-dim);">${idx + 1}</td>
        <td>
          <strong style="color:#fff; font-size:13.5px;">${item.name}</strong><br>
          <small style="color:var(--text-muted); font-size:11.5px;">${scale} • ${resin}</small>
        </td>
        <td style="text-align:center;">${item.qty || 1}</td>
        <td style="text-align:right;">${money(item.price || 450)}</td>
        <td style="text-align:right; font-weight:700; color:#fff;">
          ${money(item.lineTotal || ((item.price || 450) * (item.qty || 1)))}
        </td>
      </tr>
    `;
  }).join('');

  const statusText = ord.stageIndex === 8 ? '✓ Teslim Edildi' : '✓ Sipariş Hazırlanıyor';

  content.innerHTML = `
    <div class="inv-paper">
      <!-- 1. Sade Başlık -->
      <div class="inv-head">
        <div>
          <h2 style="font-size:20px; font-weight:800; color:#fff; letter-spacing:-0.5px;">VOXIUM 3D STUDIO</h2>
          <p style="font-size:12px; color:var(--text-muted); margin-top:2px;">Sipariş Faturası & Makbuz</p>
        </div>
        <div style="text-align:right;">
          <div style="font-size:16px; font-weight:800; color:#d8b580;">#${ord.orderId}</div>
          <span style="font-size:12px; color:var(--text-muted);">${orderDate}</span>
        </div>
      </div>

      <!-- 2. Sade Bilgi Satırı -->
      <div class="inv-info-grid">
        <div>
          <span style="color:var(--text-dim); font-size:11px; text-transform:uppercase; font-weight:600;">Müşteri</span><br>
          <strong style="color:#fff; font-size:13.5px;">${ord.customer || (currentCustomer ? currentCustomer.name : 'Değerli Müşterimiz')}</strong><br>
          <span style="color:var(--text-muted); font-size:12px;">${currentCustomer ? currentCustomer.email : ''}</span>
        </div>
        <div style="text-align:right;">
          <span style="color:var(--text-dim); font-size:11px; text-transform:uppercase; font-weight:600;">Üretim İstasyonu</span><br>
          <strong style="color:var(--accent-cyan); font-size:13px;">${ord.printer || 'Elegoo Saturn 4 Ultra'}</strong><br>
          <span style="color:var(--emerald); font-size:12px; font-weight:600;">${statusText}</span>
        </div>
      </div>

      <!-- 3. Sade Ürün Tablosu -->
      <div style="overflow-x:auto;">
        <table class="inv-table">
          <thead>
            <tr>
              <th style="width:30px">#</th>
              <th>Ürün Açıklaması</th>
              <th style="width:60px; text-align:center">Adet</th>
              <th style="width:100px; text-align:right">Birim Fiyat</th>
              <th style="width:100px; text-align:right">Tutar</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>

      <!-- 4. Toplam Kutusu -->
      <div class="inv-totals-box">
        <div class="inv-total-row">
          <span style="color:var(--text-dim)">Ara Toplam:</span>
          <strong>${money(subtotal)}</strong>
        </div>
        <div class="inv-total-row">
          <span style="color:var(--text-dim)">Kargo:</span>
          <span style="color:var(--emerald); font-weight:600">ÜCRETSİZ</span>
        </div>
        <div class="inv-total-row grand">
          <span>Genel Toplam:</span>
          <span>${money(ord.price || subtotal)}</span>
        </div>
      </div>

      <!-- 5. Alt Aksiyon Butonları -->
      <div class="inv-actions-row">
        <small style="color:var(--text-dim); font-size:11.5px;">Voxium 3D Studio • Koleksiyon Figür ve Minyatür Atölyesi</small>
        <div style="display:flex; gap:10px;">
          <button type="button" class="btn primary small" onclick="window.print()">
            🖨️ Faturayı Yazdır / PDF İndir
          </button>
          <button type="button" class="btn secondary small" onclick="document.querySelector('#orderInvoiceDialog').close()">
            Kapat ✕
          </button>
        </div>
      </div>
    </div>
  `;

  if (typeof modal.showModal === 'function') {
    modal.showModal();
  } else {
    modal.setAttribute('open', '');
  }
}

const closeInvBtn = $('#closeInvoiceModal');
if (closeInvBtn) {
  closeInvBtn.addEventListener('click', () => $('#orderInvoiceDialog').close());
}

// ============================================================================
// 12. ÖZEL STL / MODEL YÜKLEME & DİJİTAL SİPARİŞ MOTORU
// ============================================================================
let uploadedStlFileName = '';
let uploadedStlFileSize = '';
let uploadedImageDataUrl = '';

function calculateCustomStlPrice() {
  const scaleSelect = $('#customScale');
  const resinSelect = $('#customResin');
  const finishSelect = $('#customFinish');
  if (!scaleSelect || !resinSelect || !finishSelect) return 680;

  const basePrice = Number(scaleSelect.selectedOptions[0]?.dataset.price) || 680;
  const resinAdd = Number(resinSelect.selectedOptions[0]?.dataset.add) || 0;
  const finishAdd = Number(finishSelect.selectedOptions[0]?.dataset.add) || 0;

  const total = Math.max(150, basePrice + resinAdd + finishAdd);
  if ($('#customEstimatedPrice')) $('#customEstimatedPrice').textContent = money(total);

  // Akıllı Yazıcı Ataması
  const scaleVal = scaleSelect.value;
  const resinVal = resinSelect.value;
  let printer = 'Elegoo Saturn 4 Ultra #01';
  if (scaleVal === '1/6') {
    printer = 'Phrozen Sonic Mega 8K (Büyük Format)';
  } else if (resinVal.includes('Yarı Saydam') || resinVal.includes('Tough 2000')) {
    printer = 'Formlabs Form 4 SLA (Endüstriyel)';
  }
  if ($('#customTargetPrinter')) $('#customTargetPrinter').textContent = `🖨️ ${printer}`;

  return { total, printer };
}

function openCustomStlModal() {
  if (!currentCustomer) {
    window.pendingActionAfterLogin = 'custom-stl';
    toast('🔒 Özel 3D model yüklemek ve sipariş oluşturmak için lütfen üye girişi yapın!');
    openAuthModal('login');
    return;
  }

  const modal = $('#customDialog');
  if (!modal) return;

  // Giriş yapmış kullanıcının adını/epostasını otomatik doldur
  if ($('#customerName')) $('#customerName').value = currentCustomer.name;
  if ($('#customerEmail')) $('#customerEmail').value = currentCustomer.email;

  calculateCustomStlPrice();
  if (typeof modal.showModal === 'function') modal.showModal();
  else modal.setAttribute('open', '');
}

function closeCustomStlModal() {
  const modal = $('#customDialog');
  if (modal) {
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
  }
}

// Buton dinleyicileri
$('#heroCustomBtn')?.addEventListener('click', openCustomStlModal);
$('#navCustomStlBtn')?.addEventListener('click', openCustomStlModal);
$('#heroStlCtaBtn')?.addEventListener('click', openCustomStlModal);
$('#closeCustomDialogBtn')?.addEventListener('click', closeCustomStlModal);

// Özel STL Kapak Kartı (Cover) Tıklama ve Sürükle-Bırak Motoru
const stlCover = $('#stlCoverCard');
if (stlCover) {
  stlCover.addEventListener('click', openCustomStlModal);
  stlCover.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCustomStlModal();
    }
  });

  ['dragenter', 'dragover'].forEach(evt => {
    stlCover.addEventListener(evt, e => {
      e.preventDefault();
      stlCover.style.borderColor = '#c8a26a';
      stlCover.style.transform = 'translateY(-6px) scale(1.02)';
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    stlCover.addEventListener(evt, e => {
      e.preventDefault();
      stlCover.style.borderColor = '';
      stlCover.style.transform = '';
    });
  });

  stlCover.addEventListener('drop', e => {
    if (e.dataTransfer && e.dataTransfer.files.length) {
      openCustomStlModal();
      handleStlFileSelect(e.dataTransfer.files[0]);
    }
  });
}

// Fiyat değişim dinleyicileri
$('#customScale')?.addEventListener('change', calculateCustomStlPrice);
$('#customResin')?.addEventListener('change', calculateCustomStlPrice);
$('#customFinish')?.addEventListener('change', calculateCustomStlPrice);

// Dosya Seçme & Sürükle-Bırak Mantığı
const stlDropZone = $('#stlDropZone');
const stlFileInput = $('#customStlFile');
const stlBrowseBtn = $('#stlBrowseBtn');

if (stlBrowseBtn && stlFileInput) {
  stlBrowseBtn.addEventListener('click', e => {
    e.stopPropagation();
    stlFileInput.click();
  });
}
if (stlDropZone && stlFileInput) {
  stlDropZone.addEventListener('click', () => stlFileInput.click());

  ['dragenter', 'dragover'].forEach(evt => {
    stlDropZone.addEventListener(evt, e => {
      e.preventDefault();
      stlDropZone.classList.add('drag-active');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    stlDropZone.addEventListener(evt, e => {
      e.preventDefault();
      stlDropZone.classList.remove('drag-active');
    });
  });

  stlDropZone.addEventListener('drop', e => {
    if (e.dataTransfer && e.dataTransfer.files.length) {
      handleStlFileSelect(e.dataTransfer.files[0]);
    }
  });

  stlFileInput.addEventListener('change', () => {
    if (stlFileInput.files && stlFileInput.files.length) {
      handleStlFileSelect(stlFileInput.files[0]);
    }
  });
}

function handleStlFileSelect(file) {
  if (!file) return;
  uploadedStlFileName = file.name;
  uploadedStlFileSize = (file.size / (1024 * 1024)).toFixed(1) + ' MB';

  const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);

  if (isImg) {
    const reader = new FileReader();
    reader.onload = e => {
      uploadedImageDataUrl = e.target.result;
      if ($('#stlIcon')) $('#stlIcon').textContent = '🖼️';
      if ($('#stlFileNameDisplay')) {
        $('#stlFileNameDisplay').textContent = `${file.name} (${uploadedStlFileSize}) ✓`;
        $('#stlFileNameDisplay').style.color = '#34d399';
      }
      if ($('#stlFileSubDisplay')) {
        $('#stlFileSubDisplay').textContent = 'Fotoğraf başarıyla yüklendi. 3D heykel modellemesi için hazır.';
      }
    };
    reader.readAsDataURL(file);
  } else {
    uploadedImageDataUrl = '';
    if ($('#stlIcon')) $('#stlIcon').textContent = '📐';
    if ($('#stlFileNameDisplay')) {
      $('#stlFileNameDisplay').textContent = `${file.name} (${uploadedStlFileSize}) ✓`;
      $('#stlFileNameDisplay').style.color = '#34d399';
    }
    if ($('#stlFileSubDisplay')) {
      $('#stlFileSubDisplay').textContent = '3D CAD dosyası başarıyla hazırlandı. Geometri analizi tamamlandı.';
    }
  }
  toast(`📁 ${file.name} başarıyla seçildi!`);
}

// Form Gönderme -> Gerçek Sipariş & Üretim Bileti Oluşturma
const customStlForm = $('#customStlForm');
if (customStlForm) {
  customStlForm.addEventListener('submit', e => {
    e.preventDefault();

    if (!currentCustomer) {
      toast('🔒 Özel model siparişi oluşturmak için lütfen üye girişi yapın!');
      closeCustomStlModal();
      openAuthModal('login');
      return;
    }

    const name = ($('#customerName')?.value || '').trim() || currentCustomer.name;
    const email = ($('#customerEmail')?.value || '').trim() || currentCustomer.email;
    const scaleSelect = $('#customScale');
    const resinSelect = $('#customResin');
    const finishSelect = $('#customFinish');
    const notes = ($('#designIdea')?.value || '').trim();

    const scaleDesc = scaleSelect?.selectedOptions[0]?.textContent || '1/8 Ölçek';
    const resinDesc = resinSelect?.value || '8K Tough Gri Reçine';
    const finishDesc = finishSelect?.value || 'Astarlı (Primed Grey)';

    const { total, printer } = calculateCustomStlPrice();
    const newOrderId = 'VX-STL-' + Math.floor(1000 + Math.random() * 9000);
    const modelTitle = uploadedStlFileName ? `Özel 3D Model: ${uploadedStlFileName}` : 'Özel STL / Karakter Baskısı';
    const specsSummary = `${scaleDesc} • ${resinDesc} • ${finishDesc}${notes ? ' • ' + notes : ''}`;

    const newOrder = {
      orderId: newOrderId,
      customer: name,
      customer_email: email,
      customer_notes: notes,
      uploaded_file: uploadedStlFileName || '',
      file_size: uploadedStlFileSize || '',
      uploaded_image: uploadedImageDataUrl || '',
      user_id: currentCustomer ? currentCustomer.id : null,
      itemName: modelTitle,
      specs: specsSummary,
      price: total,
      stageIndex: 1, // File Verification (Yeni Başladı)
      printer: printer,
      resin: resinDesc,
      eta: '3-4 İş Günü',
      qcStatus: 'Özel STL geometrisi doğrulandı • Mikron katman kontrolünde ✓',
      items: [{
        cartId: 'item_' + Date.now(),
        productId: 'custom_stl',
        name: modelTitle,
        image: uploadedImageDataUrl || 'dragon.webp',
        uploaded_file: uploadedStlFileName || '',
        file_size: uploadedStlFileSize || '',
        uploaded_image: uploadedImageDataUrl || '',
        customer_notes: notes || '',
        price: total,
        qty: 1,
        scale: scaleDesc,
        resin: resinDesc,
        finish: finishDesc,
        configSummary: specsSummary,
        lineTotal: total
      }],
      createdAt: new Date().toISOString()
    };

    // Belleğe ve LocalStorage'a ekle
    trackedOrders.unshift(newOrder);
    saveStorage();

    // Gerçek SQLite Veritabanına kaydet
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_code: newOrderId,
        customer_name: name,
        user_id: currentCustomer ? currentCustomer.id : null,
        item_name: modelTitle,
        specs: specsSummary,
        total_price: total,
        current_stage_index: 1,
        assigned_printer: printer,
        resin_type: resinDesc,
        eta: '3-4 İş Günü',
        qc_status: 'Özel STL geometrisi doğrulandı • Mikron katman kontrolünde ✓',
        items: newOrder.items
      })
    }).catch(() => { });

    closeCustomStlModal();
    toast('🎉 Özel STL model siparişiniz başarıyla alındı ve üretim kuyruğuna eklendi!');
    showThankYouNotification(newOrder);

    try {
      loadOrderToTracker(newOrderId);
    } catch (err) { }
    try {
      renderKanban();
    } catch (err) { }
    try {
      if (currentCustomer) renderUserProfile(newOrderId);
    } catch (err) { }
  });
}

// Mobil Menü Butonu
$('#menuBtn').addEventListener('click', () => $('#mainNav').classList.toggle('open'));
$('#mainNav').addEventListener('click', e => {
  if (e.target.closest('a') && !e.target.closest('#navCategoriesLink')) {
    $('#mainNav').classList.remove('open');
  }
});

// ============================================================================
// 13. BAŞLATMA & API SENKRONİZASYONU
// ============================================================================
async function loadDataFromAPI() {
  try {
    const [figRes, ordRes] = await Promise.all([
      fetch('/api/figures').catch(() => null),
      fetch('/api/orders').catch(() => null)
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
          avgRating: Number(f.avg_rating) || 0,
          reviewCount: Number(f.review_count) || 0,
          stockQty: f.stock_qty != null ? Number(f.stock_qty) : 10,
          minStockThreshold: f.min_stock_threshold != null ? Number(f.min_stock_threshold) : 3,
          details: Catalog.details(f)
        }));
        localStorage.setItem('voxium-products', JSON.stringify(products));
        if ($('#configModal').open && currentConfig.product) {
          const updated = products.find(p => p.id === currentConfig.product.id);
          if (updated) {
            currentConfig.product = updated;
            updateHeaderRatingPill(updated.avgRating, updated.reviewCount);
            updateConfigPrice();
          }
        }
        renderProducts();
      }
    }

    if (ordRes && ordRes.ok) {
      const dbOrders = await ordRes.json();
      if (Array.isArray(dbOrders)) {
        trackedOrders = dbOrders.map(o => ({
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
          items: o.items || [],
          createdAt: o.created_at
        }));
        saveStorage();
        renderTracker();
        updateTrackerChips();
      }
    }
  } catch (e) {
    console.log('API sync skipped, using local storage.');
  }
}

function init() {
  updateCustomerUI();
  renderProducts();
  renderCart();
  renderTracker();
  renderKanban();
  updateTrackerChips();
  syncAuthSession().finally(() => loadDataFromAPI());
  console.log('Voxium 3D Platform Engine initialized successfully.');
}

window.addEventListener('storage', event => {
  if (event.key !== 'voxium-products' || !event.newValue) return;
  try {
    const updated = JSON.parse(event.newValue);
    if (!Array.isArray(updated)) return;
    products = repairVoxiumProducts(updated).map(Catalog.fromRecord);
    renderProducts();
    if ($('#configModal').open && currentConfig.product) {
      const p = products.find(p => p.id === currentConfig.product.id);
      if (p) { $('#configModal').close(); openConfigurator(p.id); }
      else $('#configModal').close();
    }
  } catch (error) { console.warn('Ürün güncellemesi okunamadı.', error); }
});
init();
