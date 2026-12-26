const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'assets', 'product-angles');
const records = fs.readdirSync(directory).filter(file => /^product-\d+-(side|rear|unpainted)\.json$/.test(file)).map(file => JSON.parse(fs.readFileSync(path.join(directory,file),'utf8')));
const gallery = { ...require('../product-gallery') };
const grouped = new Map();
for (const record of records) {
  if (!fs.existsSync(path.join(root,'assets',record.src))) continue;
  if (!grouped.has(record.id)) grouped.set(record.id, []);
  grouped.get(record.id).push(record);
}
const db = new DatabaseSync(process.env.VOXIUM_DB_PATH || path.join(root,'voxium.db'));
db.exec('PRAGMA busy_timeout=5000');
const update = db.prepare('UPDATE figures SET details_json=? WHERE id=? AND name=? AND image=?');
const skipped = [];
let complete = 0;
db.exec('BEGIN IMMEDIATE');
try {
  for (const [id, rows] of grouped) {
    if (!['side','rear','unpainted'].every(view => rows.some(row => row.view === view))) continue;
    const selected = ['side','rear','unpainted'].map(view => rows.find(row => row.view === view));
    const current = db.prepare('SELECT * FROM figures WHERE id=?').get(id);
    if (!current || selected.some(row => row.name !== current.name || row.originalImage !== current.image)) { skipped.push(id); continue; }
    const imageRows = selected.map(({src,label,kind,variant}) => ({src,label,kind,variant}));
    const details = JSON.parse(current.details_json || '{}');
    gallery[id] = {name:current.name,originalImage:current.image,images:imageRows};
    if (details.generatedViewsRevision === 1) { complete++; continue; }
    const priorImages = (details.images || []).filter(image => !image.src.startsWith(`product-angles/product-${id}-`));
    if (priorImages.length + 3 > 12) { skipped.push(id); continue; }
    details.images = [...priorImages, ...imageRows];
    details.galleryRevision = 1;
    details.generatedViewsRevision = 1;
    update.run(JSON.stringify(details),id,current.name,current.image);
    complete++;
  }
  db.exec('COMMIT');
} catch (error) { db.exec('ROLLBACK'); throw error; }
db.close();
const script = `/* Generated concept views; original images and user photo galleries are preserved. */\n(function(root) {\n  const gallery = ${JSON.stringify(gallery,null,2)};\n  if (typeof module !== 'undefined' && module.exports) module.exports = gallery;\n  if (root) root.VOXIUM_PRODUCT_GALLERY = gallery;\n})(typeof window !== 'undefined' ? window : null);\n`;
fs.writeFileSync(path.join(root,'product-gallery.js'),script);
fs.writeFileSync(path.join(directory,'generation-manifest.json'),JSON.stringify(records,null,2));
console.log(JSON.stringify({completeProducts:complete,images:complete*3,stagedImages:records.length,skipped}));
