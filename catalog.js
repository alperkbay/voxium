/* Shared catalog rules used by the storefront, admin panel and API. */
(function (root) {
  'use strict';
  const DEFAULT_GALLERY = typeof module !== 'undefined' && module.exports ? require('./product-gallery') : (root.VOXIUM_PRODUCT_GALLERY || {});
  const CATEGORIES = ['Anime', 'Gaming', 'Fantasy / Sci-Fi', 'Tabletop Miniatures', 'Diorama Accessories', 'Busts & Statues'];
  const SCALES = { tabletop: { mult: .65, label: '32 mm (Tabletop)' }, '1/12': { mult: .85, label: '1/12 (~15 cm)' }, '1/8': { mult: 1, label: '1/8 (~25–28 cm)' }, '1/6': { mult: 1.45, label: '1/6 (~35 cm)' }, '1/4': { mult: 1.8, label: '1/4 (büyük ölçek)' } };
  const FINISHES = { raw: { cost: -50, label: 'Ham reçine' }, primed: { cost: 0, label: 'Astarlı, boyamaya hazır' }, handpainted: { cost: 280, label: 'El boyaması' } };
  const ADDONS = { base: { cost: 65, label: 'Manyetik kaide' }, case: { cost: 120, label: 'Akrilik fanus' }, paintKit: { cost: 95, label: 'Boya başlangıç seti' } };
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function parseDetails(value) { try { return typeof value === 'string' ? JSON.parse(value || '{}') : (value || {}); } catch { return {}; } }
  function details(p) {
    const value = parseDetails(p.details ?? p.details_json) || {};
    const generated = DEFAULT_GALLERY[p.id];
    const defaultImages = generated && generated.name === p.name && generated.originalImage === p.image ? generated.images : [];
    const images = Array.isArray(value.images) ? [...value.images] : [];
    if (value.generatedViewsRevision !== 1) {
      for (const image of defaultImages) if (!images.some(existing => existing.src === image.src)) images.push(image);
    }
    return { dimensions: '', sizeGroup: '', productionMin: 3, productionMax: 4, paintingDays: 3,
      shippingNote: 'Kargo ücreti ve taşıyıcı, sipariş teyidinde netleşir. Kargo bedeli ürün tutarına dahil değildir.',
      boxContents: ['1 adet seçilen model', 'Seçilen yüzey bitişi', 'Darbe emici koruyucu ambalaj'],
      availableFinishes: ['raw', 'primed', 'handpainted'],
      mainImageKind: String(p.image || '').includes('generated-products/') ? 'concept' : 'photo', mainImageVariant: 'painted', ...value, images, galleryRevision: 1,
      generatedViewsRevision: defaultImages.length ? 1 : (value.generatedViewsRevision || 0) };
  }
  function fromRecord(p) {
    const item = { ...p, basePrice: Number(p.basePrice ?? p.base_price), desc: p.desc ?? p.description ?? '', defaultScale: p.defaultScale ?? p.default_scale ?? '1/8', resin: p.resin ?? p.resin_type ?? '' };
    item.details = details(item);
    return item;
  }
  function sizeGroup(p) {
    const d = details(p);
    if (d.sizeGroup) return d.sizeGroup;
    if (p.category === 'Tabletop Miniatures' || p.defaultScale === 'tabletop') return 'tabletop';
    const match = `${d.dimensions} ${p.specs || ''}`.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
    if (!match) return 'unknown';
    const cm = Number(match[1].replace(',', '.'));
    return cm <= 20 ? 'small' : cm <= 30 ? 'medium' : 'large';
  }
  function gallery(p) {
    const d = details(p);
    const images = [{ src: p.image, label: 'Ana görünüm', kind: d.mainImageKind, variant: d.mainImageVariant }, ...d.images];
    return images.filter((image, i) => image.src && images.findIndex(x => x.src === image.src) === i)
      .map(image => ({...image, variant:image.variant || (image.src.includes('-unpainted.') ? 'unpainted' : 'painted')}));
  }
  function priceBreakdown(p, config) {
    const base = Number(p.basePrice ?? p.base_price);
    const baseline = SCALES[p.defaultScale ?? p.default_scale] || SCALES['1/8'];
    const scale = SCALES[config.scale] || SCALES['1/8'];
    const rows = [{ label: 'Model başlangıç fiyatı', amount: base }, { label: `Ölçek · ${scale.label}`, amount: base * scale.mult / baseline.mult - base },
      { label: 'Reçine seçimi', amount: config.material === 'clear-translucent' ? 75 : 0 },
      { label: FINISHES[config.finish]?.label || 'Yüzey bitişi', amount: FINISHES[config.finish]?.cost ?? 0 }];
    for (const [key, addon] of Object.entries(ADDONS)) if (config.addons?.[key]) rows.push({ label: addon.label, amount: addon.cost });
    const unrounded = rows.reduce((sum, row) => sum + row.amount, 0);
    if (unrounded < 0) rows.push({ label: 'Asgari ürün tutarı düzeltmesi', amount: -unrounded });
    return { rows, total: Math.round(Math.max(0, unrounded) * 100) / 100 };
  }
  function production(p, finish) {
    const d = details(p), extra = finish === 'handpainted' ? d.paintingDays : 0;
    return { min: d.productionMin + extra, max: d.productionMax + extra };
  }
  function filter(items, filters = {}) {
    const query = (filters.query || '').trim().toLocaleLowerCase('tr');
    return items.filter(p => {
      const d = details(p), price = Number(p.basePrice ?? p.base_price);
      return (!filters.category || filters.category === 'all' || p.category === filters.category)
        && (!query || `${p.name} ${p.category} ${p.desc ?? p.description ?? ''}`.toLocaleLowerCase('tr').includes(query))
        && (filters.min === '' || filters.min == null || price >= Number(filters.min))
        && (filters.max === '' || filters.max == null || price <= Number(filters.max))
        && (!filters.size || sizeGroup(p) === filters.size)
        && (!filters.finish || (filters.finish === 'unpainted' ? d.availableFinishes.some(x => x === 'raw' || x === 'primed') : d.availableFinishes.includes(filters.finish)));
    });
  }
  function validateDetails(value) {
    const d = parseDetails(value);
    if (!d || Array.isArray(d) || typeof d !== 'object') throw new Error('Ürün detayları geçersiz.');
    for (const key of ['productionMin', 'productionMax', 'paintingDays']) {
      if (d[key] != null && (!Number.isInteger(d[key]) || d[key] < (key === 'paintingDays' ? 0 : 1) || d[key] > 90)) throw new Error('Üretim süreleri 1–90 gün arasında olmalı.');
    }
    if ((d.productionMax ?? 4) < (d.productionMin ?? 3)) throw new Error('Azami üretim süresi asgari süreden kısa olamaz.');
    if (d.sizeGroup && !['tabletop', 'small', 'medium', 'large', 'unknown'].includes(d.sizeGroup)) throw new Error('Boyut grubu geçersiz.');
    if (d.availableFinishes && (!Array.isArray(d.availableFinishes) || !d.availableFinishes.length || d.availableFinishes.some(x => !FINISHES[x]))) throw new Error('En az bir geçerli yüzey bitişi seçin.');
    if (d.dimensions && (typeof d.dimensions !== 'string' || d.dimensions.length > 200)) throw new Error('Ölçü bilgisi en fazla 200 karakter olabilir.');
    if (d.shippingNote && (typeof d.shippingNote !== 'string' || d.shippingNote.length > 600)) throw new Error('Kargo bilgisi en fazla 600 karakter olabilir.');
    if (d.boxContents && (!Array.isArray(d.boxContents) || d.boxContents.length > 20 || d.boxContents.some(x => typeof x !== 'string' || x.length > 200))) throw new Error('Kutu içeriği geçersiz.');
    if (d.mainImageKind && !['concept', 'photo'].includes(d.mainImageKind)) throw new Error('Görsel türü geçersiz.');
    if (d.mainImageVariant && !['painted', 'unpainted'].includes(d.mainImageVariant)) throw new Error('Görsel bitişi geçersiz.');
    if (Array.isArray(d.images) && d.images.some(image => image?.variant && !['painted', 'unpainted'].includes(image.variant))) throw new Error('Galeri görsel bitişi geçersiz.');
    if (d.images && (!Array.isArray(d.images) || d.images.length > 12 || d.images.some(x => !x || !validImage(x.src) || !['concept', 'photo'].includes(x.kind) || typeof x.label !== 'string' || x.label.length > 100))) throw new Error('Galeri en fazla 12 geçerli görsel içerebilir.');
    return d;
  }
  function validImage(src) {
    return typeof src === 'string' && src.length > 0 && (/^https?:\/\//i.test(src) || /^data:image\/(png|jpeg|webp|gif);base64,/i.test(src) || /^(?:\/?assets\/)?[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(src)) && !src.includes('..');
  }
  function validatePatch(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Ürün verisi geçersiz.');
    const out = {};
    for (const key of ['name', 'category', 'image', 'description', 'default_scale', 'resin_type', 'badge', 'specs']) if (Object.hasOwn(body, key)) {
      if (typeof body[key] !== 'string' || body[key].length > (key === 'image' ? 16 * 1024 * 1024 : key === 'description' ? 5000 : 600)) throw new Error('Ürün metinlerini kontrol edin.');
      out[key] = body[key].trim();
    }
    if (Object.hasOwn(out, 'name') && !out.name) throw new Error('Ürün adı boş bırakılamaz.');
    if (out.category != null && !CATEGORIES.includes(out.category)) throw new Error('Geçerli bir kategori seçin.');
    if (out.default_scale != null && !SCALES[out.default_scale]) throw new Error('Geçerli bir ölçek seçin.');
    if (out.image != null && !validImage(out.image)) throw new Error('Geçerli bir ürün görseli seçin.');
    if (Object.hasOwn(body, 'base_price')) {
      if (typeof body.base_price !== 'number' || !Number.isFinite(body.base_price) || body.base_price <= 0) throw new Error('Fiyat sıfırdan büyük bir sayı olmalı.');
      out.base_price = Math.round(body.base_price * 100) / 100;
    }
    if (Object.hasOwn(body, 'details')) out.details_json = JSON.stringify(validateDetails(body.details));
    return out;
  }
  const api = { CATEGORIES, SCALES, FINISHES, ADDONS, escapeHtml, details, fromRecord, sizeGroup, gallery, priceBreakdown, production, filter, validatePatch, validateDetails, validImage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VOXIUM_CATALOG = api;
})(typeof window !== 'undefined' ? window : null);
