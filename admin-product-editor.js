/* Product editing: local drafts are committed only after the API confirms persistence. */
let editingProductId = null;
let editingGallery = [];
let editingMainFile = null;
let editingMainPreview = '';

function releaseEditorPreviews() {
  if (editingMainPreview) URL.revokeObjectURL(editingMainPreview);
  for (const image of editingGallery) if (image.file) URL.revokeObjectURL(image.src);
  editingMainPreview = '';
}
function openProductEditor(id) {
  const p = products.find(p => p.id === id);
  if (!p) return;
  releaseEditorPreviews();
  editingProductId = id;
  editingMainFile = null;
  const d = Catalog.details(p);
  editingGallery = d.images.map(image => ({ ...image }));
  $('#formEditProduct').reset();
  const fields = { editProdName:p.name, editProdCategory:p.category, editProdPrice:p.basePrice,
    editProdScale:p.defaultScale, editProdResin:p.resin, editProdBadge:p.badge || '', editProdDesc:p.desc,
    editProdSpecs:p.specs || '', editProdDimensions:d.dimensions, editProdSize:d.sizeGroup,
    editProdImageKind:d.mainImageKind, editProdMinDays:d.productionMin, editProdMaxDays:d.productionMax,
    editProdPaintingDays:d.paintingDays, editProdShipping:d.shippingNote, editProdBoxContents:d.boxContents.join('\n') };
  for (const [id, value] of Object.entries(fields)) $('#' + id).value = value;
  $('#editProdImagePreview').src = getProductImgSrc(p.image);
  $$('[name="editFinish"]').forEach(input => { input.checked = d.availableFinishes.includes(input.value); });
  $('#editProductTitle').textContent = 'Ürünü düzenle · ' + p.name;
  $('#editProductError').hidden = true;
  renderEditingGallery();
  openModal('modalEditProduct');
}
function renderEditingGallery() {
  $('#editProdGallery').innerHTML = editingGallery.map((image, i) => `<div class="edit-gallery-row"><img src="${Catalog.escapeHtml(getProductImgSrc(image.src))}" alt="Galeri görseli"><label>Görsel açıklaması<input data-gallery-label="${i}" value="${Catalog.escapeHtml(image.label)}" maxlength="100" required></label><label>Tür<select data-gallery-kind="${i}"><option value="photo" ${image.kind === 'photo' ? 'selected' : ''}>Ürün fotoğrafı</option><option value="concept" ${image.kind === 'concept' ? 'selected' : ''}>Temsili tasarım</option></select></label><button type="button" class="t-del-btn" data-remove-gallery="${i}" aria-label="${Catalog.escapeHtml(image.label)} görselini galeriden çıkar">Çıkar</button></div>`).join('');
  for (const [i, row] of [...$('#editProdGallery').children].entries()) {
    const label = document.createElement('label');
    label.textContent = 'Görseldeki bitiş';
    const select = document.createElement('select');
    select.dataset.galleryVariant = i;
    for (const [value, text] of [['painted','Boyalı / genel görünüm'],['unpainted','Boyasız reçine']]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    }
    select.value = editingGallery[i].variant || (editingGallery[i].src.includes('-unpainted.') ? 'unpainted' : 'painted');
    label.append(select);
    row.insertBefore(label, row.lastElementChild);
  }
}
function checkProductImageFile(file) {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) throw new Error('PNG, JPG, WEBP veya GIF görseli seçin.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Her görsel en fazla 8 MB olabilir.');
}
$('#editProdImageFile').addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    checkProductImageFile(file);
    if (editingMainPreview) URL.revokeObjectURL(editingMainPreview);
    editingMainFile = file;
    editingMainPreview = URL.createObjectURL(file);
    $('#editProdImagePreview').src = editingMainPreview;
    $('#editProdImageKind').value = 'photo';
  } catch (error) { event.target.value = ''; toast(error.message); }
});
$('#editProdGalleryFiles').addEventListener('change', event => {
  const files = [...event.target.files];
  try {
    if (editingGallery.length + files.length > 12) throw new Error('Galeriye en fazla 12 ek görsel ekleyebilirsiniz.');
    files.forEach(checkProductImageFile);
    for (const file of files) editingGallery.push({ src:URL.createObjectURL(file), file, label:`Görünüm ${editingGallery.length + 2}`, kind:'photo' });
    renderEditingGallery();
  } catch (error) { toast(error.message); }
  event.target.value = '';
});
$('#editProdGallery').addEventListener('input', event => {
  if (event.target.dataset.galleryLabel != null) editingGallery[Number(event.target.dataset.galleryLabel)].label = event.target.value;
  if (event.target.dataset.galleryKind != null) editingGallery[Number(event.target.dataset.galleryKind)].kind = event.target.value;
});
$('#editProdGallery').addEventListener('change', event => {
  if (event.target.dataset.galleryKind != null) editingGallery[Number(event.target.dataset.galleryKind)].kind = event.target.value;
  if (event.target.dataset.galleryVariant != null) editingGallery[Number(event.target.dataset.galleryVariant)].variant = event.target.value;
});
$('#editProdGallery').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-gallery]');
  if (!button) return;
  const [image] = editingGallery.splice(Number(button.dataset.removeGallery), 1);
  if (image.file) URL.revokeObjectURL(image.src);
  renderEditingGallery();
});
async function uploadEditorImage(file) {
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Görsel okunamadı. Lütfen yeniden seçin.'));
    reader.readAsDataURL(file);
  });
  const response = await fetch('/api/upload-image', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({filename:file.name,data}) });
  const result = await response.json();
  if (!response.ok || !result.filename) throw new Error(result.error || 'Görsel yüklenemedi.');
  return result.filename;
}
$('#formEditProduct').addEventListener('submit', async event => {
  event.preventDefault();
  const p = products.find(p => p.id === editingProductId);
  if (!p) return;
  const button = $('#saveEditedProduct');
  button.disabled = true;
  button.textContent = 'Kaydediliyor…';
  $('#editProductError').hidden = true;
  try {
    const details = { ...Catalog.details(p), dimensions:$('#editProdDimensions').value.trim(), sizeGroup:$('#editProdSize').value,
      productionMin:Number($('#editProdMinDays').value), productionMax:Number($('#editProdMaxDays').value), paintingDays:Number($('#editProdPaintingDays').value),
      shippingNote:$('#editProdShipping').value.trim(), boxContents:$('#editProdBoxContents').value.split('\n').map(x=>x.trim()).filter(Boolean),
      availableFinishes:[...$$('[name="editFinish"]:checked')].map(input=>input.value), mainImageKind:$('#editProdImageKind').value,
      images:editingGallery.map(image=>({src:image.file ? 'pending.jpg' : image.src,label:image.label.trim(),kind:image.kind,variant:image.variant || (image.src.includes('-unpainted.') ? 'unpainted' : 'painted')})) };
    Catalog.validateDetails(details);
    const body = { name:$('#editProdName').value.trim(), category:$('#editProdCategory').value, base_price:Number($('#editProdPrice').value),
      default_scale:$('#editProdScale').value, resin_type:$('#editProdResin').value.trim(), badge:$('#editProdBadge').value.trim(), description:$('#editProdDesc').value.trim(),
      specs:$('#editProdSpecs').value.trim(), image:p.image, details };
    Catalog.validatePatch(body);
    if (editingMainFile) body.image = await uploadEditorImage(editingMainFile);
    for (let i = 0; i < editingGallery.length; i++) {
      const image = editingGallery[i];
      if (image.file) {
        details.images[i].src = await uploadEditorImage(image.file);
      }
    }
    const response = await fetch(`/api/figures/${p.id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result = await response.json();
    if (!response.ok || !result.figure) throw new Error(result.error || 'Ürün kaydedilemedi. Sunucuyu yeniden başlatıp tekrar deneyin.');
    products = products.map(item => item.id === p.id ? Catalog.fromRecord(result.figure) : item);
    saveAll();
    renderAdminProducts();
    renderDashboard();
    closeModal('modalEditProduct');
    toast('Ürün, görselleri ve detaylarıyla kaydedildi.');
  } catch (error) {
    $('#editProductError').textContent = error.message;
    $('#editProductError').hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = 'Değişiklikleri kaydet';
  }
});
$('#modalEditProduct').addEventListener('close', releaseEditorPreviews);
