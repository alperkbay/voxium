const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname,'..');
const Catalog = require('../catalog');
const source = require('../product-gallery');
const prior = JSON.parse(fs.readFileSync(path.join(root,'assets/product-angles/gallery-before.json'),'utf8'));
const reviewed = new Set(JSON.parse(fs.readFileSync(path.join(root,'assets/product-angles/qa-reviewed.json'),'utf8')));
const fixes = JSON.parse(fs.readFileSync(path.join(root,'assets/product-angles/qa-fixes.json'),'utf8'));
const failures = fs.readdirSync(path.join(root,'assets/product-angles')).filter(file=>/^failed-\d+-(side|rear|unpainted)\.json$/.test(file)).map(file=>JSON.parse(fs.readFileSync(path.join(root,'assets/product-angles',file),'utf8')));
for (const failure of failures) assert.ok(failure.error.includes('moderation_blocked'),'Unexpected generation failure requires review');
const blockedIds = new Set(failures.map(failure=>failure.id));
for (const id of blockedIds) assert.ok(['side','rear','unpainted'].every(view=>failures.some(failure=>failure.id===id && failure.view===view)),'Partial generation needs manual review');
assert.ok(fixes.every(fix=>fix.resolved),'Outstanding angle corrections');
const db = new DatabaseSync(path.join(root,'voxium.db'),{readOnly:true});
const rows = db.prepare('SELECT * FROM figures ORDER BY id').all();
const hashes = [], files = [];
for (const before of prior) {
  const current = rows.find(row=>row.id===before.id);
  assert.ok(current,`Missing product ${before.id}`);
  assert.equal(current.name,before.name,`Original product name changed: ${before.id}`);
  assert.equal(current.image,before.image,`Original product photo changed: ${before.id}`);
  if (blockedIds.has(before.id)) {
    assert.ok(fs.existsSync(path.join(root,'assets',before.image)),`Blocked product must keep its original photo ${before.id}`);
    continue;
  }
  const p = Catalog.fromRecord(current), gallery = Catalog.gallery(p);
  assert.ok(gallery.length >= 4,`Product ${p.id} needs four views`);
  assert.ok(gallery.some(image=>image.variant==='unpainted'),`Missing unpainted view ${p.id}`);
  Catalog.validateDetails(p.details);
  assert.equal(source[p.id]?.images.length,3,`Missing portable gallery defaults ${p.id}`);
  for (const view of ['side','rear','unpainted']) assert.ok(reviewed.has(`${p.id}-${view}`),`Unreviewed view ${p.id}-${view}`);
  for (const image of source[p.id].images) {
    assert.equal(image.kind,'concept');
    assert.ok(gallery.some(entry=>entry.src===image.src),`Database gallery mismatch ${p.id}`);
    const fullPath = path.resolve(root,'assets',image.src);
    assert.ok(fullPath.startsWith(path.resolve(root,'assets/product-angles')+path.sep));
    const buffer = fs.readFileSync(fullPath);
    assert.equal(buffer[0],0xff); assert.equal(buffer[1],0xd8);
    assert.ok(buffer.length > 10000,`Empty or undersized image ${image.src}`);
    hashes.push(crypto.createHash('sha256').update(buffer).digest('hex'));
    files.push(image.src);
  }
}
assert.equal(files.length,(prior.length-blockedIds.size)*3);
assert.equal(new Set(files).size,files.length);
assert.equal(new Set(hashes).size,hashes.length,'Duplicate generated image bytes');
assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
db.close();
console.log(`PASS: ${prior.length-blockedIds.size} products have four or more views; ${files.length} distinct additional JPG images; ${blockedIds.size} tool-blocked products keep their original photos; original names preserved; all successful views reviewed; DB integrity OK.`);
