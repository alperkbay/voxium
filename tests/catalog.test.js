const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { Readable, Writable } = require('node:stream');
const { execFileSync } = require('node:child_process');
const Catalog = require('../catalog');

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'voxium-catalog-test-'));
process.env.VOXIUM_DB_PATH = path.join(temporaryRoot, 'catalog.db');
const engine = require('../database');
const server = require('../server');
const uploaded = [];
after(() => {
  engine.db.close();
  for (const file of uploaded) fs.unlinkSync(file);
  const resolved = path.resolve(temporaryRoot);
  assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
  assert.ok(path.basename(resolved).startsWith('voxium-catalog-test-'));
  fs.rmSync(resolved, { recursive:true });
});

let defaultCookie = '';

function request(method, url, body, cookie = defaultCookie) {
  return new Promise((resolve, reject) => {
    const req = Readable.from(body === undefined ? [] : [JSON.stringify(body)]);
    req.method = method; req.url = url; req.headers = { host: 'localhost', ...(cookie ? { cookie } : {}) };
    const chunks = [];
    const res = new Writable({write(chunk, encoding, done) { chunks.push(Buffer.from(chunk)); done(); }});
    res.writeHead = (status, headers) => { res.statusCode = status; res.headers = headers; return res; };
    res.on('finish', () => { const text = Buffer.concat(chunks).toString('utf8'); resolve({status:res.statusCode,headers:res.headers,text,json:()=>JSON.parse(text)}); });
    res.on('error', reject);
    Promise.resolve(server.listeners('request')[0](req,res)).catch(reject);
  });
}

async function loginCookie(identifier, password) {
  const res = await request('POST', '/api/auth/login', { identifier, password }, '');
  assert.equal(res.status, 200, `login failed for ${identifier}`);
  const setCookie = res.headers['Set-Cookie'] || res.headers['set-cookie'] || '';
  assert.ok(setCookie.includes('HttpOnly'), 'session cookie must be HttpOnly');
  return setCookie.split(';')[0];
}

test('password hashing (scrypt), HttpOnly cookie SSO, 401/403 admin guards and logout invalidation', async () => {
  // 1. Passwords in SQLite are scrypt hashed, never plaintext
  const rawAdmin = engine.db.prepare("SELECT password FROM users WHERE email = 'alper@voxium.com'").get();
  assert.ok(rawAdmin.password.startsWith('scrypt$'), 'seeded admin password must be scrypt hashed');
  assert.notEqual(rawAdmin.password, '220337014');

  // 2. Unauthenticated requests to admin endpoints return 401
  assert.equal((await request('GET', '/api/auth/me', undefined, '')).json().authenticated, false);
  for (const [m, u, b] of [
    ['GET', '/api/stock'],
    ['PUT', '/api/figures/1/stock', { mode: 'delta', amount: 1 }],
    ['POST', '/api/figures', { name: 'X', category: 'Gaming', base_price: 100, image: 'a.jpg' }],
    ['GET', '/api/users'],
    ['GET', '/api/coupons'],
    ['GET', '/api/analytics'],
    ['GET', '/api/notifications'],
    ['GET', '/api/database/overview']
  ]) {
    assert.equal((await request(m, u, b, '')).status, 401, `${m} ${u} must require auth`);
  }

  // 3. Regular customer session gets 403 on admin endpoints, but works on /api/auth/me
  const regRes = await request('POST', '/api/auth/register', {
    name: 'Test Müşteri',
    email: 'musteri-sec@voxium.com',
    password: 'custpass123',
    interest: 'Gaming'
  }, '');
  assert.equal(regRes.status, 201);
  const custCookie = (regRes.headers['Set-Cookie'] || '').split(';')[0];
  assert.ok(custCookie.startsWith('voxium_sid='));
  const custMe = (await request('GET', '/api/auth/me', undefined, custCookie)).json();
  assert.equal(custMe.authenticated, true);
  assert.equal(custMe.user.role, 'customer');
  assert.equal((await request('GET', '/api/users', undefined, custCookie)).status, 403);
  assert.equal((await request('GET', '/api/database/overview', undefined, custCookie)).status, 403);
  assert.equal((await request('PUT', '/api/figures/1/stock', { mode: 'delta', amount: 1 }, custCookie)).status, 403);

  // 4. Admin login sets HttpOnly cookie, /api/auth/me confirms SSO, DB overview masks password hashes
  const tempAdminCookie = await loginCookie('alper@voxium.com', '220337014');
  const adminMe = (await request('GET', '/api/auth/me', undefined, tempAdminCookie)).json();
  assert.equal(adminMe.authenticated, true);
  assert.equal(adminMe.user.role, 'admin');
  const dbView = (await request('GET', '/api/database/overview', undefined, tempAdminCookie)).json();
  assert.ok(dbView.data.users.every(u => !String(u.password).startsWith('scrypt$') && String(u.password).includes('scrypt hash')));

  // 5. Logout invalidates session token in SQLite
  const outRes = await request('POST', '/api/auth/logout', undefined, tempAdminCookie);
  assert.equal(outRes.status, 200);
  assert.equal((await request('GET', '/api/auth/me', undefined, tempAdminCookie)).json().authenticated, false);
  assert.equal((await request('GET', '/api/users', undefined, tempAdminCookie)).status, 401);

  // Clean up test customer & establish default admin cookie for subsequent admin API tests
  defaultCookie = await loginCookie('alper@voxium.com', '220337014');
  assert.equal((await request('DELETE', `/api/users/${regRes.json().user.id}`)).status, 200);
});

test('price rows reconcile with the cart amount, including scale baseline and all extras', () => {
  const p = {basePrice:500,defaultScale:'1/8'};
  const result = Catalog.priceBreakdown(p,{scale:'1/6',material:'clear-translucent',finish:'handpainted',addons:{base:true,case:true,paintKit:true}});
  assert.equal(result.total,1360);
  assert.equal(result.rows.reduce((sum,row)=>sum+row.amount,0),result.total);
  assert.equal(Catalog.priceBreakdown({...p,defaultScale:'tabletop'},{scale:'tabletop',finish:'primed'}).total,500);
  assert.equal(Catalog.priceBreakdown({basePrice:10},{scale:'tabletop',finish:'raw'}).total,0);
});

test('combined category, Turkish search, price, size and finish filters intersect', () => {
  const p = [{id:1,name:'Gölge Şövalyesi',category:'Gaming',basePrice:500,specs:'28 cm',details:{availableFinishes:['raw','primed']}},
    {id:2,name:'Gölge Ejderhası',category:'Gaming',basePrice:800,specs:'35 cm',details:{availableFinishes:['handpainted']}},
    {id:3,name:'Orman Korucusu',category:'Tabletop Miniatures',basePrice:250}];
  assert.deepEqual(Catalog.filter(p,{category:'Gaming',query:'ŞÖVALYE',min:400,max:600,size:'medium',finish:'unpainted'}).map(x=>x.id),[1]);
  assert.deepEqual(Catalog.filter(p,{finish:'handpainted',category:'Gaming'}).map(x=>x.id),[2]);
  assert.deepEqual(Catalog.filter(p,{size:'tabletop'}).map(x=>x.id),[3]);
  assert.equal(Catalog.filter(p,{min:900,max:100}).length,0);
});

test('gallery keeps actual images in order, deduplicates main view and marks concepts', () => {
  const p={image:'generated-products/product-1.jpg',details:{images:[{src:'generated-products/product-1.jpg',label:'Same',kind:'concept'},{src:'side.jpg',label:'Yan görünüm',kind:'photo'}]}};
  assert.equal(Catalog.gallery(p).length,2);
  assert.equal(Catalog.gallery(p)[0].kind,'concept');
  assert.equal(Catalog.gallery(p)[1].label,'Yan görünüm');
  assert.deepEqual(Catalog.production({details:{productionMin:2,productionMax:5,paintingDays:4}},'handpainted'),{min:6,max:9});
});

test('details reject invalid dates, missing finishes and unsafe image references', () => {
  assert.throws(()=>Catalog.validateDetails({productionMin:9,productionMax:3}));
  assert.throws(()=>Catalog.validateDetails({availableFinishes:[]}));
  assert.throws(()=>Catalog.validatePatch({image:'javascript:alert(1)'}));
  assert.throws(()=>Catalog.validatePatch({category:'Wrong'}));
  assert.throws(()=>Catalog.validatePatch({base_price:-1}));
  assert.throws(()=>Catalog.validateDetails({images:[{src:'../secret.jpg',label:'bad',kind:'photo'}]}));
  assert.equal(Catalog.escapeHtml('<img onerror="bad">'),'&lt;img onerror=&quot;bad&quot;&gt;');
});

test('generated angle defaults upgrade old caches but respect later gallery edits', () => {
  const defaults = require('../product-gallery');
  const id = 987654321;
  defaults[id] = {name:'Gallery fixture',originalImage:'main.jpg',images:[{src:'side.jpg',label:'Yan',kind:'concept',variant:'painted'},{src:'rear.jpg',label:'Arka',kind:'concept',variant:'painted'},{src:'model-unpainted.jpg',label:'Boyasız',kind:'concept',variant:'unpainted'}]};
  try {
    const p = {id,name:'Gallery fixture',image:'main.jpg',details:{images:[]}};
    const result = Catalog.gallery(p);
    assert.equal(result.length,4);
    assert.equal(result[3].variant,'unpainted');
    assert.equal(Catalog.gallery({...p,details:{galleryRevision:1,generatedViewsRevision:1,images:[]}}).length,1,'an intentional admin removal stays removed');
    assert.equal(Catalog.gallery({...p,details:{galleryRevision:1,images:[]}}).length,4,'an old normalized cache still receives new angles');
    assert.equal(Catalog.gallery({...p,name:'Different product'}).length,1,'do not attach another product’s angles');
    Catalog.validateDetails(Catalog.details(p));
  } finally { delete defaults[id]; }
});

test('API persists full edits and multi-image uploads, rejects invalid changes atomically', async () => {
  const before = (await request('GET','/api/figures')).json();
  assert.equal(before.length,60);
  const data='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWQAAAABJRU5ErkJggg==';
  const images=await Promise.all([request('POST','/api/upload-image',{filename:'same-name.png',data}),request('POST','/api/upload-image',{filename:'same-name.png',data})]);
  for(const response of images) { assert.equal(response.status,200); uploaded.push(path.join(__dirname,'..','assets',response.json().filename)); }
  assert.notEqual(images[0].json().filename,images[1].json().filename);
  const product=before.find(p=>p.id===2);
  const details={galleryRevision:1,generatedViewsRevision:1,dimensions:'28 cm × 16 cm',productionMin:2,productionMax:4,paintingDays:3,availableFinishes:['primed','handpainted'],boxContents:['1 model','Koruyucu ambalaj'],images:images.map((response,i)=>({src:response.json().filename,label:`Açı ${i+1}`,kind:'photo'}))};
  const edited=await request('PUT','/api/figures/2',{name:product.name,category:'Anime',base_price:650,description:'Yeni açıklama: Türkçe ıİşŞğĞüÜ',image:product.image,details});
  assert.equal(edited.status,200);
  const persisted=(await request('GET','/api/figures')).json().find(p=>p.id===2);
  assert.equal(persisted.category,'Anime');
  assert.equal(persisted.base_price,650);
  assert.equal(JSON.parse(persisted.details_json).images.length,2);
  assert.equal(Catalog.gallery(Catalog.fromRecord(persisted)).length,3);
  assert.equal(persisted.description,'Yeni açıklama: Türkçe ıİşŞğĞüÜ');
  const invalid=await request('PUT','/api/figures/2',{base_price:1000,details:{availableFinishes:[]}});
  assert.equal(invalid.status,400);
  assert.equal(engine.getFigureById(2).base_price,650);
  assert.equal((await request('PUT','/api/figures/99999',{base_price:10})).status,404);
  const cold = JSON.parse(execFileSync(process.execPath,['-e',"const d=require('./database');console.log(JSON.stringify(d.getFigureById(2)));d.db.close()"],{cwd:path.join(__dirname,'..'),env:{...process.env},encoding:'utf8'}));
  assert.equal(cold.category,'Anime','catalog repair must not overwrite an admin edit after restart');
  assert.equal(JSON.parse(cold.details_json).images.length,2);
});

test('new products persist metadata and can be edited or deleted without affecting other products', async () => {
  const response=await request('POST','/api/figures',{name:'Yeni model',category:'Gaming',base_price:450,image:'generated-products/product-13.jpg',details:{availableFinishes:['primed']}});
  assert.equal(response.status,201);
  const id=response.json().id;
  assert.deepEqual(JSON.parse(engine.getFigureById(id).details_json).availableFinishes,['primed']);
  assert.equal((await request('PUT',`/api/figures/${id}`,{base_price:475})).status,200);
  assert.equal(engine.getFigureById(id).name,'Yeni model');
  assert.equal((await request('DELETE',`/api/figures/${id}`)).status,200);
  assert.equal(engine.getFigures().length,60);
});

test('backup archives and database files are not downloadable; public app scripts remain available', async () => {
  for(const file of ['/voxium.db','/database.js','/.backups/latest-backup.txt','/.backups/2026-11-02-01-39-11-before-catalog-upgrade.zip','/%2e%2e/database.js']) {
    assert.equal((await request('GET',file)).status,404,file);
  }
  for(const file of ['/catalog.js','/admin-product-editor.js','/']) assert.equal((await request('GET',file)).status,200,file);
});

test('product ratings and reviews support CRUD, validation, user upsert, verified purchase and cascade delete', async () => {
  // 1. Empty reviews state for figure 1
  const emptyRes = await request('GET', '/api/figures/1/reviews');
  assert.equal(emptyRes.status, 200);
  const emptyBody = emptyRes.json();
  assert.equal(emptyBody.avg_rating, 0);
  assert.equal(emptyBody.review_count, 0);
  assert.deepEqual(emptyBody.reviews, []);

  // 2. Reject invalid figure IDs and non-existent figures
  assert.equal((await request('GET', '/api/figures/abc/reviews')).status, 400);
  assert.equal((await request('GET', '/api/figures/999999/reviews')).status, 404);
  assert.equal((await request('POST', '/api/figures/999999/reviews', { author_name: 'Deneme', rating: 5, comment: 'Harika ürün' })).status, 404);

  // 3. Reject invalid ratings, short/long comments, short author names
  for (const bad of [
    { author_name: 'Ali', rating: 0, comment: 'Geçersiz puan' },
    { author_name: 'Ali', rating: 6, comment: 'Geçersiz puan' },
    { author_name: 'Ali', rating: 4.5, comment: 'Ondalık puan' },
    { author_name: 'Ali', rating: 5, comment: 'ab' },
    { author_name: 'Ali', rating: 5, comment: 'x'.repeat(1001) },
    { author_name: 'A', rating: 5, comment: 'Kısa isim' }
  ]) {
    const res = await request('POST', '/api/figures/1/reviews', bad);
    assert.equal(res.status, 400, JSON.stringify(bad));
  }

  // 4. Create guest review and verify stats on /api/figures/1/reviews and /api/figures
  const guestRes = await request('POST', '/api/figures/1/reviews', {
    author_name: 'Mert Kaya',
    rating: 4,
    comment: 'Detaylar çok keskin, paketleme sağlamdı.'
  });
  assert.equal(guestRes.status, 201);
  const guestData = guestRes.json();
  assert.equal(guestData.updated, false);
  assert.equal(guestData.summary.avg_rating, 4);
  assert.equal(guestData.summary.review_count, 1);
  assert.equal(guestData.summary.breakdown[4], 1);

  // 5. Create order for user 1 on figure 1, then post logged-in review -> verified_purchase = 1
  await request('POST', '/api/orders', {
    order_code: 'VX-REV1',
    user_id: 1,
    customer_name: 'Alper Kutlubay',
    item_name: 'Test Sipariş',
    specs: '1/8 • 8K Tough',
    total_price: 500,
    items: [{ productId: 1, name: 'Test', price: 500, qty: 1 }]
  });

  const userRes = await request('POST', '/api/figures/1/reviews', {
    user_id: 1,
    rating: 5,
    comment: 'Baskı kalitesi muazzam!'
  });
  assert.equal(userRes.status, 201);
  const userData = userRes.json();
  assert.equal(userData.review.verified_purchase, 1);
  assert.equal(userData.review.author_name, 'Alper Kutlubay');
  assert.equal(userData.summary.avg_rating, 4.5);
  assert.equal(userData.summary.review_count, 2);

  // 6. Same logged-in user posting again updates their review instead of creating a duplicate
  const updateRes = await request('POST', '/api/figures/1/reviews', {
    user_id: 1,
    rating: 3,
    comment: 'Güncellenmiş yorum: destek izi hafif vardı ama genel olarak iyi.'
  });
  assert.equal(updateRes.status, 200);
  const updateData = updateRes.json();
  assert.equal(updateData.updated, true);
  assert.equal(updateData.summary.review_count, 2);
  assert.equal(updateData.summary.avg_rating, 3.5);
  assert.equal(updateData.review.verified_purchase, 1);

  // 7. Figures endpoint reflects aggregated rating and review_count
  const figs = (await request('GET', '/api/figures')).json();
  const fig1 = figs.find(f => f.id === 1);
  assert.equal(fig1.avg_rating, 3.5);
  assert.equal(fig1.review_count, 2);

  // 8. Admin /api/reviews and /api/database/overview include reviews
  const allReviews = (await request('GET', '/api/reviews')).json();
  assert.equal(allReviews.length, 2);
  assert.ok(allReviews[0].figure_name);
  const dbOverview = (await request('GET', '/api/database/overview')).json();
  assert.equal(dbOverview.counts.reviews, 2);

  // 9. Ownership check on delete: non-owner (unauthenticated or other customer) cannot delete user 1's review; owner/admin can
  assert.equal((await request('DELETE', `/api/reviews/${userData.review.id}`, undefined, '')).status, 403);
  const delRes = await request('DELETE', `/api/reviews/${userData.review.id}`);
  assert.equal(delRes.status, 200);
  assert.equal(delRes.json().summary.review_count, 1);
  assert.equal(delRes.json().summary.avg_rating, 4);

  // Clean up guest review
  assert.equal((await request('DELETE', `/api/reviews/${guestData.review.id}?role=admin`)).status, 200);
  assert.equal((await request('DELETE', '/api/reviews/999999?role=admin')).status, 404);

  // 10. Deleting a figure cascades to its reviews
  const tempFig = await request('POST', '/api/figures', { name: 'Geçici Figür', category: 'Gaming', base_price: 300, image: 'generated-products/product-13.jpg' });
  assert.equal(tempFig.status, 201);
  const tempId = tempFig.json().id;
  assert.equal((await request('POST', `/api/figures/${tempId}/reviews`, { author_name: 'Test Kullanıcı', rating: 5, comment: 'Geçici yorum.' })).status, 201);
  assert.equal((await request('DELETE', `/api/figures/${tempId}`)).status, 200);
  assert.equal((await request('GET', '/api/reviews')).json().length, 0);
});

test('photo reviews upload safely, validate limits/paths, update and clean up files on delete', async () => {
  const pngData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWQAAAABJRU5ErkJggg==';

  // 1. Reject invalid upload payloads
  assert.equal((await request('POST', '/api/upload-review-photo', { filename: 'bad.txt', data: 'data:text/plain;base64,SGVsbG8=' })).status, 400);
  assert.equal((await request('POST', '/api/upload-review-photo', { filename: 'empty.png', data: '' })).status, 400);

  // 2. Upload two valid review photos
  const up1 = await request('POST', '/api/upload-review-photo', { filename: 'baski-detay.png', data: pngData });
  const up2 = await request('POST', '/api/upload-review-photo', { filename: 'kutu-acilisi.png', data: pngData });
  assert.equal(up1.status, 200);
  assert.equal(up2.status, 200);
  const url1 = up1.json().url;
  const url2 = up2.json().url;
  assert.ok(url1.startsWith('/assets/review-photos/rev_'));
  assert.ok(url2.startsWith('/assets/review-photos/rev_'));
  const file1 = path.join(__dirname, '..', 'assets', 'review-photos', up1.json().filename);
  const file2 = path.join(__dirname, '..', 'assets', 'review-photos', up2.json().filename);
  assert.ok(fs.existsSync(file1));
  assert.ok(fs.existsSync(file2));

  // 3. Uploaded review photo is served statically
  const served = await request('GET', url1);
  assert.equal(served.status, 200);
  assert.equal(served.headers['Content-Type'], 'image/png');

  // 4. Reject invalid photo lists (>4 or unsafe paths)
  assert.equal((await request('POST', '/api/figures/1/reviews', {
    author_name: 'Test',
    rating: 5,
    comment: 'Fazla fotoğraf',
    photos: [url1, url1, url1, url1, url1]
  })).status, 400);
  assert.equal((await request('POST', '/api/figures/1/reviews', {
    author_name: 'Test',
    rating: 5,
    comment: 'Güvensiz yol',
    photos: ['../database.js']
  })).status, 400);
  assert.equal((await request('POST', '/api/figures/1/reviews', {
    author_name: 'Test',
    rating: 5,
    comment: 'XSS deneme',
    photos: ['javascript:alert(1)']
  })).status, 400);

  // 5. Create user review with both photos
  const created = await request('POST', '/api/figures/1/reviews', {
    user_id: 2,
    rating: 5,
    comment: 'Baskı çok temiz çıktı, fotoğrafları ekledim.',
    photos: [url1, url2]
  });
  assert.equal(created.status, 201);
  assert.deepEqual(created.json().review.photos, [url1, url2]);

  // 6. GET endpoints return photos array
  const fetched = (await request('GET', '/api/figures/1/reviews')).json();
  assert.deepEqual(fetched.reviews[0].photos, [url1, url2]);
  const all = (await request('GET', '/api/reviews')).json();
  assert.deepEqual(all[0].photos, [url1, url2]);

  // 7. Updating review removes url1 -> file1 cleaned up, file2 remains
  const updated = await request('POST', '/api/figures/1/reviews', {
    user_id: 2,
    rating: 4,
    comment: 'Tek fotoğraf bıraktım.',
    photos: [url2]
  });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.json().review.photos, [url2]);
  assert.equal(fs.existsSync(file1), false, 'removed review photo should be cleaned up');
  assert.equal(fs.existsSync(file2), true, 'retained review photo should remain on disk');

  // 8. Deleting review cleans up file2 as well
  const deleted = await request('DELETE', `/api/reviews/${created.json().review.id}?userId=2`);
  assert.equal(deleted.status, 200);
  assert.equal(fs.existsSync(file2), false, 'deleted review photo should be cleaned up');
});

test('stock tracking supports overview KPIs, delta/set adjustments, threshold alerts, movement logs and order deductions', async () => {
  // 1. Initial overview
  const initial = (await request('GET', '/api/stock')).json();
  assert.equal(initial.summary.total_products, 60);
  assert.ok(initial.summary.total_units > 0);
  const fig3 = initial.items.find(i => i.id === 3);
  assert.equal(fig3.stock_qty, 10);
  assert.equal(fig3.min_stock_threshold, 3);
  assert.equal(fig3.stock_status, 'in_stock');

  // 2. Reject invalid stock requests
  assert.equal((await request('PUT', '/api/figures/abc/stock', { mode: 'delta', amount: 1 })).status, 400);
  assert.equal((await request('PUT', '/api/figures/999999/stock', { mode: 'delta', amount: 1 })).status, 404);
  assert.equal((await request('PUT', '/api/figures/3/stock', { mode: 'delta', amount: -50 })).status, 400);
  assert.equal((await request('PUT', '/api/figures/3/stock', { mode: 'set', amount: -1 })).status, 400);
  assert.equal((await request('PUT', '/api/figures/3/stock', { mode: 'delta', amount: 1.5 })).status, 400);

  // 3. Delta deduction drops product into low_stock and logs movement
  const lowRes = await request('PUT', '/api/figures/3/stock', {
    mode: 'delta',
    amount: -8,
    reason: 'Manuel Çıkış',
    note: 'Fuar sergisi',
    actor: 'Alper Kutlubay'
  });
  assert.equal(lowRes.status, 200);
  const lowBody = lowRes.json();
  assert.equal(lowBody.figure.stock_qty, 2);
  assert.equal(lowBody.figure.stock_status, 'low_stock');
  assert.equal(lowBody.movement.delta, -8);
  assert.equal(lowBody.movement.previous_qty, 10);
  assert.equal(lowBody.movement.new_qty, 2);
  assert.equal(lowBody.overview.summary.low_stock_count, 1);

  // 4. Set stock to 0 -> out_of_stock and update threshold
  const outRes = await request('PUT', '/api/figures/3/stock', {
    mode: 'set',
    amount: 0,
    min_stock_threshold: 5,
    reason: 'Sayım Düzeltme',
    actor: 'Arda Balcı'
  });
  assert.equal(outRes.status, 200);
  assert.equal(outRes.json().figure.stock_qty, 0);
  assert.equal(outRes.json().figure.min_stock_threshold, 5);
  assert.equal(outRes.json().figure.stock_status, 'out_of_stock');
  assert.equal(outRes.json().overview.summary.out_of_stock_count, 1);

  // 5. Restock back to 12 -> in_stock
  const restockRes = await request('PUT', '/api/figures/3/stock', {
    mode: 'delta',
    amount: 12,
    reason: 'Stok Girişi',
    actor: 'Alper Kutlubay'
  });
  assert.equal(restockRes.status, 200);
  assert.equal(restockRes.json().figure.stock_qty, 12);
  assert.equal(restockRes.json().figure.stock_status, 'in_stock');

  // 6. Placing an order automatically deducts stock and records movement
  const ordRes = await request('POST', '/api/orders', {
    order_code: 'VX-STK1',
    user_id: 1,
    customer_name: 'Alper Kutlubay',
    item_name: 'Stok Test Siparişi',
    specs: '1/8 • 8K Tough',
    total_price: 900,
    items: [{ productId: 3, name: 'Test', price: 450, qty: 2 }]
  });
  assert.equal(ordRes.status, 201);
  const fig3AfterOrder = (await request('GET', '/api/figures')).json().find(f => f.id === 3);
  assert.equal(fig3AfterOrder.stock_qty, 10);

  // 7. Movement history endpoint and DB overview include stock_movements
  const fig3Movements = (await request('GET', '/api/stock/movements?figureId=3')).json();
  assert.equal(fig3Movements.length, 4);
  assert.equal(fig3Movements[0].reason, 'Sipariş Çıkışı');
  assert.equal(fig3Movements[0].delta, -2);
  const dbOverview = (await request('GET', '/api/database/overview')).json();
  assert.ok(dbOverview.counts.stock_movements >= 4);
});

test('CRM, coupons, analytics and live notifications work end-to-end with validation', async () => {
  // 1. CRM: list users without leaking passwords
  const usersRes = await request('GET', '/api/users');
  assert.equal(usersRes.status, 200);
  const initialUsers = usersRes.json();
  assert.equal(initialUsers.length, 3);
  assert.equal(initialUsers[0].password, undefined, 'passwords must not be exposed in CRM list');

  // Create customer, toggle role, update password, reject duplicate email, delete
  const createdUser = await request('POST', '/api/users', {
    name: 'Zeynep Demir',
    email: 'zeynep@voxium.com',
    password: 'secret123',
    role: 'customer',
    interest: 'Anime & Manga'
  });
  assert.equal(createdUser.status, 201);
  const uid = createdUser.json().user.id;
  assert.equal((await request('POST', '/api/users', { name: 'Dup', email: 'zeynep@voxium.com', password: '123' })).status, 400);
  const promoted = await request('PUT', `/api/users/${uid}/role`, { role: 'admin' });
  assert.equal(promoted.status, 200);
  assert.equal(promoted.json().user.role, 'admin');
  assert.equal((await request('PUT', `/api/users/${uid}/password`, { password: 'ab' })).status, 400);
  assert.equal((await request('PUT', `/api/users/${uid}/password`, { password: 'newpass' })).status, 200);
  assert.equal((await request('DELETE', `/api/users/${uid}`)).status, 200);

  // 2. Coupons: create, validate, pause, order redemption increments used_count
  assert.equal((await request('POST', '/api/coupons', { code: 'BAD!', discount_type: 'percent', discount_value: 15 })).status, 400);
  assert.equal((await request('POST', '/api/coupons', { code: 'TOO95', discount_type: 'percent', discount_value: 95 })).status, 400);

  const cpnRes = await request('POST', '/api/coupons', {
    code: 'voxium20',
    discount_type: 'percent',
    discount_value: 20,
    min_order_amount: 400,
    max_uses: 1,
    description: 'Hoş geldin indirimi'
  });
  assert.equal(cpnRes.status, 201);
  const cpn = cpnRes.json().coupon;
  assert.equal(cpn.code, 'VOXIUM20');

  // Below min order amount rejected
  assert.equal((await request('POST', '/api/coupons/validate', { code: 'VOXIUM20', subtotal: 300 })).status, 400);
  // Valid redemption calculation
  const valRes = await request('POST', '/api/coupons/validate', { code: 'VOXIUM20', subtotal: 500 });
  assert.equal(valRes.status, 200);
  assert.equal(valRes.json().discount_amount, 100);
  assert.equal(valRes.json().final_total, 400);

  // Pause and reject validation while paused
  assert.equal((await request('PUT', `/api/coupons/${cpn.id}/toggle`, { active: false })).status, 200);
  assert.equal((await request('POST', '/api/coupons/validate', { code: 'VOXIUM20', subtotal: 500 })).status, 400);
  assert.equal((await request('PUT', `/api/coupons/${cpn.id}/toggle`, { active: true })).status, 200);

  // Use coupon in order -> increments used_count to 1 (reaches max_uses=1)
  const ordWithCpn = await request('POST', '/api/orders', {
    order_code: 'VX-CPN1',
    user_id: 1,
    customer_name: 'Alper Kutlubay',
    item_name: 'Kuponlu Sipariş',
    specs: '1/8',
    total_price: 400,
    coupon_code: 'VOXIUM20',
    discount_amount: 100,
    items: [{ productId: 4, name: 'Test', price: 500, qty: 1 }]
  });
  assert.equal(ordWithCpn.status, 201);
  // Limit now reached -> next validation fails
  assert.equal((await request('POST', '/api/coupons/validate', { code: 'VOXIUM20', subtotal: 500 })).status, 400);

  // 3. Analytics returns real aggregated KPIs and 7-day buckets
  const analytics = (await request('GET', '/api/analytics')).json();
  assert.equal(analytics.revenue_by_day.length, 7);
  assert.equal(analytics.stage_distribution.length, 8);
  assert.ok(analytics.kpis.total_revenue > 0);
  assert.ok(analytics.kpis.total_orders >= 1);
  assert.equal(analytics.kpis.active_coupons, 1);

  // 4. Live notifications include depleted coupon and recent order
  const notifs = (await request('GET', '/api/notifications')).json();
  assert.ok(notifs.total_count >= 2);
  assert.ok(notifs.items.some(n => n.type === 'coupon'));
  assert.ok(notifs.items.some(n => n.type === 'order'));

  // 5. DB overview includes coupons table & cleanup
  const overview = (await request('GET', '/api/database/overview')).json();
  assert.equal(overview.counts.coupons, 1);
  assert.equal((await request('DELETE', `/api/coupons/${cpn.id}`)).status, 200);
});
