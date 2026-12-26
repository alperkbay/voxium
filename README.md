# Voxium — On-Demand 3D Baskı Koleksiyon & Özel Minyatür Platformu

Bu proje, **Alper Kutlubay (220337014)**, **Arda Balcı (220337010)** ve **Furkan Enes Özmen (220337025)** tarafından hazırlanan *"Design and Development of an On-Demand 3D Printed Collectibles & Custom Miniature E-Commerce Platform"* proje raporu doğrultusunda geliştirilmiş entegre e-ticaret ve atölye üretim takip platformudur.

---

## 🚀 Proje Kapsamı ve Rapor Uyumluluğu

### 1. Müşteri Odaklı Koleksiyon Portalı (Customer-Facing Storefront)
- **Küratörlü Ürün Kataloğu:** Raporda belirtilen 6 temel kategori:
  - `Anime & Manga`
  - `Gaming & Pop-Kültür`
  - `Fantasy & Sci-Fi`
  - `Tabletop Miniatures (28mm / 32mm / 75mm)`
  - `Diorama Accessories`
  - `Busts & Statues`
- **İnteraktif Figür Konfigüratörü (Frictionless Customizer):**
  - **Ölçek Seçimi:** Tabletop (32mm), 1/12 (~15cm), 1/8 (~28cm), 1/6 (~35cm)
  - **Reçine Türü:** 8K Tough Reçine (darbe emici mukavemet), Yarı Saydam / Efekt Reçinesi
  - **Bitiş (Finish):** Ham Kürlenmiş Reçine, Astarlı (Primed Grey), Artisan El Boyaması
  - **Çapraz Satış & Eklentiler (Upsell / Cross-sell):** Manyetik İsimlik Kaide, UV Korumalı Toz Fanusu, Akrilik Minyatür Boya Seti
  - **Anlık Fiyat Hesaplama:** Seçilen parametrelere göre dinamik fiyat hesaplaması ve sepet entegrasyonu.

### 2. 8 Aşamalı Canlı Üretim Durumu Takipçisi (Detailed Production Tracker)
Geleneksel e-ticaret sistemlerinin "Ödendi / Kargolandı" körlüğünü ortadan kaldıran 8 aşamalı durum makinesi (State Machine):
1. **File Verification:** CAD / Dilimleme & Destek Kontrolü
2. **Queued for Printing:** Reçine partisine göre yazıcı çiftliği kuyruğu
3. **3D Printing:** 0.02mm mikron hassasiyetinde 8K SLA fotopolimer baskı
4. **IPA Wash & UV Cure:** %99.9 IPA çift kademeli yıkama ve 405nm UV sertleştirme
5. **Support Removal & Sanding:** Manuel zanaat destek sökümü ve mikro zımparalama
6. **Painting / Priming:** Astar ve opsiyonel stüdyo artisan el boyaması
7. **Quality Inspection (QC):** Dijital mikroskop altında ince uzuv ve çatlak kontrolü
8. **Shipped & Safe Transit:** Darbe emici EVA köpük ambalaj ve sigortalı kargo

*Kullanıcı `#VX-1082`, `#VX-4401`, `#VX-9022` gibi sipariş kodlarıyla veya kendi verdiği yeni siparişle bu 8 aşamayı, atanan makineyi, reçine partisini ve QC onayını anlık olarak izleyebilir.*

### 3. Workshop Farm & Üretim Akış Panosu (Atölye Yönetimi — `admin.html`)
*Müşteri vitrini sadeleştirilmiş olup, tüm atölye üretim ve makine yönetimi yetkili Admin Paneline taşınmıştır:*
- **3D Printer Farm Durumu:** Elegoo Saturn 4 Ultra, Phrozen Sonic Mega 8K ve Formlabs SLA makinelerinin anlık işleri, reçine tankı seviyeleri ve sıcaklık göstergeleri.
- **4 Sütunlu Kanban Panosu:** Atölye ekibinin siparişleri tek tıkla (`İlerlet →`) aşamalar arasında hareket ettirmesi ve müşteri takip ekranıyla çift yönlü senkronizasyon.
- **QC & Breakage Logging:** Narin reçine parçaların kargoda hasar görmesini engelleyen dijital kalite kontrol protokolü.

### 4. 👤 Müşteri Üyelik & Gelişmiş Profil Paneli (Canlı Takip & Detaylı Sipariş Geçmişi)
Müşterinin sipariş ve koleksiyon deneyimini güvenceye alan, detaylı ürün dökümlü üyelik ve kişisel yönetim paneli:
- **Giriş Yapmadan İşlem Kısıtı (Role-based Gate):** Giriş yapmamış ziyaretçiler kataloğu gezebilir; ancak **sepete ekleme**, **favoriye kaydetme** ve **sipariş tamamlama** için üye girişi şart koşulur.
- **Kişiselleştirilmiş Profil Modalı (`userProfileModal`):**
  - **Profil Başlığı & Canlı İstatistikler:** Kullanıcı avatarı, VIP Collector kulüp rozeti ve 4'lü metrik kartı (Toplam Sipariş, Üretim Hattında, Teslim Edilen, Toplam Harcama Tutarı).
  - **1. Canlı Üretim Takibi (8 Aşamalı State Machine):** Kullanıcının üretimdeki figürünün anlık zanaat aşaması (Dilimleme -> 3D Baskı -> IPA Yıkama & UV Kür -> Destek Sökümü -> Boyama -> QC -> Kargo), atanan gerçek SLA yazıcı, reçine partisi, teslimat ve QC onay durumu. Birden fazla sipariş varsa tek tıkla izlenen siparişi değiştirme imkanı.
  - **2. Detaylı Sipariş Geçmişi & Alınan Her Ürün (Detailed Breakdown):**
    - **Sipariş Kartı:** Sipariş No (`#VX-XXXX`), sipariş tarihi, 8 aşamalı durum rozeti ve genel toplam.
    - **Atölye Bilgi Şeridi:** Atanan **mevcut 3D yazıcı** (`Elegoo Saturn 4 Ultra #01 / #02`, `Phrozen Sonic Mega 8K`, `Formlabs Form 4 SLA`), hammadde reçinesi, teslimat süresi ve QC garanti onayı.
    - **Alınan Her Ürünün Ayrı Ayrı Dökümü:** Siparişteki her figürün görseli, başlığı, seçilen mikron ölçeği (`1/8 Scale`, `Tabletop 32mm`), reçine türü, boyama bitişi (`Astarlı`, `Artisan El Boyaması`), opsiyonel eklentileri (`Manyetik Kaide`, `Toz Fanusu`, `Boya Seti`), adedi ve birim fiyatı.
    - **Aksiyon Butonları:** *"⚡ Canlı 8 Aşamalı Takipte İzle"*, *"📄 Fatura & Dijital İş Bileti Görüntüle / Yazdır"* ve *"🛒 Tekrar Sipariş Ver"*.
  - **3. Hesap & Tercihler:** E-posta, favori koleksiyon alanı ve güvenli çıkış yapma kontrolleri.
- **Mevcut Yazıcılara Dinamik Atama:** Siparişler sepet içeriğinin ölçek ve reçine parametrelerine göre parkurdaki mevcut aktif cihazlara (`Elegoo Saturn 4 Ultra #01 / #02`, `Phrozen Sonic Mega 8K`, `Formlabs Form 4 SLA`) akıllıca atanır ve makinenin iş kuyruğu otomatik güncellenir.

### 5. Voxium AI Müşteri Destek Asistanı
- Ekranın sağ altında yer alan sanal yapay zeka asistanı.
- **Sipariş Durumu Sorgulama:** Kullanıcı sipariş kodunu yazdığında üretim aşamasını, makineyi ve teslim tarihini getirir.
- **Teknik Danışmanlık:** 28mm vs 1/6 ölçek farkları, Tough reçinenin dayanıklılığı, minyatür boyama teknikleri ve D&D önerileri.

### 6. 🛡️ Tam Teşekküllü Atölye & Yönetici Paneli (`admin.html`)
Atölye şefleri ve mağaza yöneticileri için bağımsız, modern ve entegre yönetim arayüzü:
- **Güvenlik & Yetkili Ekip Girişi (Authentication Gate):** Yalnızca yetkili proje ekibi üyelerinin erişimine açıktır.
- **Tanımlı Yönetici Hesapları:**
  | Ekip Üyesi | Kullanıcı Adı | Öğrenci No | Parola | Atölye Rolü / Unvanı |
  | :--- | :--- | :--- | :--- | :--- |
  | **Alper Kutlubay** | `alper` | `220337014` | `voxium2026` veya `220337014` | Atölye Direktörü & Kurucu Ortak |
  | **Arda Balcı** | `arda` | `220337010` | `voxium2026` veya `220337010` | Üretim & Yazıcı Çiftliği Yöneticisi |
  | **Furkan Enes Özmen** | `furkan` | `220337025` | `voxium2026` veya `220337025` | Kalite Güvence (QC) & Sistem Mühendisi |
- **Tek Tıkla Hızlı Giriş:** Giriş ekranında yer alan ekip profillerine tek tıkla basılarak anında ilgili hesapla oturum açılabilir.
- **Kişiselleştirilmiş Arayüz:** Giriş yapan kişinin avatarı (`AK`, `AB`, `FE`), ismi ve unvanı sol alttaki profil kutusunda dinamik görüntülenir; istendiğinde *"🚪 Çıkış"* butonuyla oturum güvenle kapatılabilir.
- **Genel Bakış & KPI Metrikleri:** Toplam Satış Cirosu, Aktif Üretimdeki Parçalar, QC İlk Baskı Başarısı (%98.4), Toplam Reçine Stoğu.
- **Sipariş & Üretim Biletleri:** Tüm siparişlerin aşamalarını denetleme, tek tıkla aşama ilerletme, sipariş arama ve filtreleme, silme/iptal.
- **8 Aşamalı Admin Kanban Panosu:** Kartlar üzerinden siparişleri 8 kademeli zanaat hattında dinamik yönlendirme.
- **3D Yazıcı Çiftliği & Reçine Envanteri:** Elegoo, Phrozen ve Formlabs cihazlarının anlık durumu, sıcaklık takibi, hammadde (kg) seviyesi ve kritik stok uyarıları.
- **Ürün & Katalog Yönetimi:** Mağazaya yeni 3D figür ekleme, temel fiyatları düzenleme ve ürün silme (anında müşteri mağazasına senkronize olur).
- **QC Muayene & Kırılma Günlüğü (Breakage Logging):** 5 maddelik sevkiyat öncesi kalite kontrol protokolü ve narin parça hata/aksiyon kayıtları.
- **Hızlı Geçiş:** `index.html` ve `admin.html` arasında tek tıkla geçiş imkanı.

---

### 7. 🗄️ Gerçek Veritabanı (SQLite & REST API Mimarisi)
Tüm sahte/mock sipariş ve kayıtlar temizlenmiş olup, Node.js yerel **`node:sqlite`** motoruyla çalışan ilişkisel veritabanı kurulmuştur:
- **Veritabanı Dosyası:** `voxium.db` (SQLite relational database)
- **Tablolar:**
  - `users`: Ekip yöneticileri ve kayıtlı müşteriler
  - `figures`: Koleksiyon ürün kataloğu (fiyat, ölçek, reçine, açıklama)
  - `orders`: Gerçek müşteri siparişleri ve 8 aşamalı durum makinesi (başlangıçta temiz 0 sipariş)
  - `printers`: 4 adet profesyonel SLA yazıcı çiftliği parkuru
  - `inventory`: Reçine hammadde stok takibi (kg)
  - `qc_logs`: Kalite kontrol ve kırılma önleme muayene kayıtları
- **REST API Uç Noktaları (`server.js`):**
  - `GET /api/figures`, `POST /api/figures`, `PUT /api/figures/:id`
  - `GET /api/orders`, `GET /api/orders/:code`, `POST /api/orders`, `PUT /api/orders/:code/advance`, `PUT /api/orders/:code/stage`
  - `POST /api/auth/login`, `POST /api/auth/register`
  - `GET /api/printers`, `PUT /api/printers/:id`
  - `GET /api/inventory`, `POST /api/inventory/:id/add-stock`
  - `GET /api/qc-logs`, `POST /api/qc-logs`

---

## 💻 Nasıl Çalıştırılır?

### 1. Tam Kapsamlı Full-Stack Mod (Önerilen)
Node.js yerel SQLite veritabanı ve REST API sunucusunu başlatmak için terminalde:
```bash
npm start
# veya doğrudan:
node server.js
```
Tarayıcınızda açın:
👉 **`http://localhost:3000`** (Müşteri Vitrini)  
👉 **`http://localhost:3000/admin.html`** (Yönetici & Atölye Paneli)

### 2. Bağımsız Statik Mod (Offline / Fallback)
Sunucu çalışmadığı durumlarda `index.html` ve `admin.html` dosyaları doğrudan tarayıcıda açılabilir; veriler tarayıcının yerel depolama (`localStorage`) alanında kesintisiz saklanmaya devam eder.

---

## 👥 Geliştirici Ekip
- **Alper Kutlubay** — 220337014
- **Arda Balcı** — 220337010
- **Furkan Enes Özmen** — 220337025
