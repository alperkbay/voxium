/**
 * VOXIUM - 60 ÜRÜNLÜK KOLEKSİYON KATALOĞU
 * 6 Kategori x 10'ar Ürün = 60 Profesyonel 3D Baskı Figürü & Modeli
 */

var VOXIUM_PRODUCTS = [
  // ==========================================================================
  // 1. ANIME (10 Ürün)
  // ==========================================================================
  {
    id: 1,
    name: 'Anime Savaşçısı & Ruh Bıçağı',
    category: 'Anime',
    basePrice: 489,
    base_price: 489,
    image: 'generated-products/product-1.jpg',
    desc: 'Dinamik hava sıçrama pozu, rüzgar efektli saç telleri ve saydam enerji dalgalarıyla anime vitrin heykeli.',
    description: 'Dinamik hava sıçrama pozu, rüzgar efektli saç telleri ve saydam enerji dalgalarıyla anime vitrin heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Tough & Clear Hybrid',
    resin_type: 'Tough & Clear Hybrid',
    badge: 'Yeni Çıkan',
    specs: 'Ölçek: 1/8 Scale (26cm) • Çift Kafa Alternatifi'
  },
  {
    id: 2,
    name: 'Siber Samuray: Neon Katana (Ronin 2077)',
    category: 'Fantasy / Sci-Fi',
    basePrice: 520,
    base_price: 520,
    image: 'generated-products/product-2.jpg',
    desc: 'Dinamik rüzgar efektli pelerin, yarı saydam neon kılıç ve kentsel harabe kaidesiyle 1/8 vitrin heykeli.',
    description: 'Dinamik rüzgar efektli pelerin, yarı saydam neon kılıç ve kentsel harabe kaidesiyle 1/8 vitrin heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Tough & Clear Hybrid',
    resin_type: 'Tough & Clear Hybrid',
    badge: 'Yeni Çıkan',
    specs: 'Ölçek: 1/8 Scale (28cm) • Saydam Efekt Kılıç • Manyetik Taban'
  },
  {
    id: 3,
    name: 'Meka Kız Valkyrie (Aegis Wing)',
    category: 'Anime',
    basePrice: 540,
    base_price: 540,
    image: 'generated-products/product-3.jpg',
    desc: 'Genişleyen foton kanatları ve lazer kalkanıyla anime mecha estetiğini zirveye taşıyan koleksiyon heykeli.',
    description: 'Genişleyen foton kanatları ve lazer kalkanıyla anime mecha estetiğini zirveye taşıyan koleksiyon heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Popüler',
    specs: 'Ölçek: 1/8 (27cm) • Modüler Kanat Sistemi • Şeffaf Efekt Parçaları'
  },
  {
    id: 4,
    name: 'Ninja Kunoichi: Gölge Dansı',
    category: 'Anime',
    basePrice: 460,
    base_price: 460,
    image: 'generated-products/product-4.jpg',
    desc: 'Havadaki akrobatik manevrası ve kumaş dokulu peleriniyle narin detaylara sahip shinobi heykeli.',
    description: 'Havadaki akrobatik manevrası ve kumaş dokulu peleriniyle narin detaylara sahip shinobi heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Çok Satan',
    specs: 'Ölçek: 1/8 (25cm) • Dinamik Fırlatma Pozu • Çift Kunai'
  },
  {
    id: 5,
    name: 'Büyücü Cadı & Ruhani Familiar',
    category: 'Anime',
    basePrice: 495,
    base_price: 495,
    image: 'generated-products/product-5.jpg',
    desc: 'Uçuşan cüppe kıvrımları, kadim asa ucu ve saydam reçineden mistik enerji spiral kaidesi.',
    description: 'Uçuşan cüppe kıvrımları, kadim asa ucu ve saydam reçineden mistik enerji spiral kaidesi.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Özel Tasarım',
    specs: 'Ölçek: 1/8 (24cm) • Saydam Büyü Çemberi Kaidesi'
  },
  {
    id: 6,
    name: 'Ejderha Süvarisi Anime Prensesi',
    category: 'Anime',
    basePrice: 580,
    base_price: 580,
    image: 'generated-products/product-6.jpg',
    desc: 'Savaş ejderhasının boynuzuna tünemiş, mızraklı ve süslü göğüs zırhlı görkemli anime figürü.',
    description: 'Savaş ejderhasının boynuzuna tünemiş, mızraklı ve süslü göğüs zırhlı görkemli anime figürü.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Koleksiyonluk',
    specs: 'Ölçek: 1/8 (30cm) • Ejderha Başı Kaide • Çıkarılabilir Pelerin'
  },
  {
    id: 7,
    name: 'Ruh Avcısı Okçu: Ayışığı İğnesi',
    category: 'Anime',
    basePrice: 475,
    base_price: 475,
    image: 'generated-products/product-7.jpg',
    desc: 'Maksimum gerilimde duran enerji yayı ve rüzgarda dalgalanan atkısıyla yüksek dinamizmli heykel.',
    description: 'Maksimum gerilimde duran enerji yayı ve rüzgarda dalgalanan atkısıyla yüksek dinamizmli heykel.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Trend',
    specs: 'Ölçek: 1/8 (26cm) • Gerilmiş Yay & Saydam Ok Efekti'
  },
  {
    id: 8,
    name: 'Demon Lord: Cehennem Muhafızı',
    category: 'Anime',
    basePrice: 560,
    base_price: 560,
    image: 'generated-products/product-8.jpg',
    desc: 'Dev boynuzları, alevli kanat iskeleti ve kas anatomisiyle karanlık fantezi anime patron heykeli.',
    description: 'Dev boynuzları, alevli kanat iskeleti ve kas anatomisiyle karanlık fantezi anime patron heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Boss Serisi',
    specs: 'Ölçek: 1/8 (29cm) • Kavisli Boynuzlar • Alev Efektli Kaide'
  },
  {
    id: 9,
    name: 'Sibernetik Şarkıcı: Hologram Idol',
    category: 'Anime',
    basePrice: 430,
    base_price: 430,
    image: 'generated-products/product-9.jpg',
    desc: 'Işık geçiren yarı saydam çift at kuyruğu saçı ve siber kulaklık tasarımıyla fütüristik idol heykeli.',
    description: 'Işık geçiren yarı saydam çift at kuyruğu saçı ve siber kulaklık tasarımıyla fütüristik idol heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Özel Seri',
    specs: 'Ölçek: 1/8 (23cm) • Mikrofon & Akustik Dalga Kaidesi'
  },
  {
    id: 10,
    name: 'Zaman Bekçisi: Boyutsal Gezgin',
    category: 'Anime',
    basePrice: 510,
    base_price: 510,
    image: 'generated-products/product-10.jpg',
    desc: 'Zaman kumlarını büken pelerini ve arkasındaki devasa şeffaf mekanik dişlilerle büyüleyici bir kompozisyon.',
    description: 'Zaman kumlarını büken pelerini ve arkasındaki devasa şeffaf mekanik dişlilerle büyüleyici bir kompozisyon.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Yeni Çıkan',
    specs: 'Ölçek: 1/8 (25cm) • Mekanik Saat Çarkları Kaidesi'
  },

  // ==========================================================================
  // 2. GAMING (10 Ürün)
  // ==========================================================================
  {
    id: 11,
    name: 'Modüler Mecha Konsol Standı',
    category: 'Gaming',
    basePrice: 299,
    base_price: 299,
    image: 'generated-products/product-11.jpg',
    desc: 'Oyun kolları ve kulaklıklar için endüstriyel mecha zırh tasarımlı dayanıklı masaüstü standı.',
    description: 'Oyun kolları ve kulaklıklar için endüstriyel mecha zırh tasarımlı dayanıklı masaüstü standı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Fonksiyonel',
    specs: 'Taşıma Kapasitesi: 1.5kg • Kaymaz Silikon Taban'
  },
  {
    id: 12,
    name: 'Zen Kedi Heykelciği (Origami Geometrik)',
    category: 'Busts & Statues',
    basePrice: 199,
    base_price: 199,
    image: 'generated-products/product-12.jpg',
    desc: 'Düşük poligonlu modern heykel formunda, pürüzsüz yüzey bitişli estetik çalışma masası refakatçisi.',
    description: 'Düşük poligonlu modern heykel formunda, pürüzsüz yüzey bitişli estetik çalışma masası refakatçisi.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Matte Ceramic Resin',
    resin_type: 'Matte Ceramic Resin',
    badge: 'Tasarım Ödüllü',
    specs: 'Yükseklik: 12cm • Çizilmez Alt Ped'
  },
  {
    id: 13,
    name: 'Jett - Rüzgar Düellocusu',
    category: 'Gaming',
    basePrice: 700,
    base_price: 700,
    image: 'generated-products/product-13.jpg',
    desc: 'Hafif zırhı, havada asılı kunaileri ve akrobatik sıçrayışıyla taktiksel FPS rüzgar ajanı.',
    description: 'Hafif zırhı, havada asılı kunaileri ve akrobatik sıçrayışıyla taktiksel FPS rüzgar ajanı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Grey',
    resin_type: '8K Tough Grey',
    badge: 'Espor Serisi',
    specs: 'Ölçek: 1/8 (25cm) • Kunai Bıçakları • Rüzgar Girdap Kaidesi'
  },
  {
    id: 14,
    name: 'Siberpunk Mantis Blade Suikastçısı',
    category: 'Gaming',
    basePrice: 530,
    base_price: 530,
    image: 'generated-products/product-14.jpg',
    desc: 'Ön kollarından açılan hidrolik bıçakları ve sibernetik omurga ışıklarıyla distopik şehir avcısı.',
    description: 'Ön kollarından açılan hidrolik bıçakları ve sibernetik omurga ışıklarıyla distopik şehir avcısı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Yeni Çıkan',
    specs: 'Ölçek: 1/8 (27cm) • Krom Kaplama Uyumlu Kol Bıçakları'
  },
  {
    id: 15,
    name: 'Kratos: Savaş Tanrısı & Leviathan Baltası',
    category: 'Gaming',
    basePrice: 620,
    base_price: 620,
    image: 'generated-products/product-15.jpg',
    desc: 'Yunan ve İskandinav motifleriyle işlenmiş deri zırh dokusu, öfkeli yüz ifadesi ve Leviathan baltası.',
    description: 'Yunan ve İskandinav motifleriyle işlenmiş deri zırh dokusu, öfkeli yüz ifadesi ve Leviathan baltası.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Efsanevi',
    specs: 'Ölçek: 1/8 (28cm) • Rün İşlemeli Balta • Manyetik Sırt Askısı'
  },
  {
    id: 16,
    name: 'Retro Piksel Mecha Kulaklık Standı',
    category: 'Gaming',
    basePrice: 349,
    base_price: 349,
    image: 'generated-products/product-16.jpg',
    desc: 'Oyuncu masaları için tasarlanmış, kulaklık pedlerine baskı yapmayan ergonomik fütürist robot standı.',
    description: 'Oyuncu masaları için tasarlanmış, kulaklık pedlerine baskı yapmayan ergonomik fütürist robot standı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Matte Ceramic Resin',
    resin_type: 'Matte Ceramic Resin',
    badge: 'Fonksiyonel',
    specs: 'Tüm Profesyonel Kulaklıklarla Uyumlu • Ağırlıklı Alt Gövde'
  },
  {
    id: 17,
    name: 'Ruhlar Dünyası Şövalyesi (Bonfire)',
    category: 'Gaming',
    basePrice: 490,
    base_price: 490,
    image: 'generated-products/product-17.jpg',
    desc: 'Ateş başında dinlenen, kırık kılıcını toprağa saplamış hüzünlü ve detaylı souls-like şövalyesi.',
    description: 'Ateş başında dinlenen, kırık kılıcını toprağa saplamış hüzünlü ve detaylı souls-like şövalyesi.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Popüler',
    specs: 'Ölçek: 1/12 (16cm) • Yanan Ateş (Bonfire) Kaidesi Dahil'
  },
  {
    id: 18,
    name: 'Apex Robotik Kaşif (Pathfinder)',
    category: 'Gaming',
    basePrice: 510,
    base_price: 510,
    image: 'generated-products/product-18.jpg',
    desc: 'Dost canlısı robotik gözlemci; göğüs monitörü, halat atıcı mekanizması ve esnek eklem tasarımları.',
    description: 'Dost canlısı robotik gözlemci; göğüs monitörü, halat atıcı mekanizması ve esnek eklem tasarımları.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Popüler',
    specs: 'Ölçek: 1/8 (25cm) • Ekranda Gülümseme Emojisi • Kanca Tabancası'
  },
  {
    id: 19,
    name: 'Kıyamet Sonrası Çöl Gazisi (Power Armor)',
    category: 'Gaming',
    basePrice: 590,
    base_price: 590,
    image: 'generated-products/product-19.jpg',
    desc: 'Nükleer serpinti zırhı, paslanmış hidrolik boruları ve T-60 esintili kask tasarımıyla dev masaüstü zırhı.',
    description: 'Nükleer serpinti zırhı, paslanmış hidrolik boruları ve T-60 esintili kask tasarımıyla dev masaüstü zırhı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Koleksiyonluk',
    specs: 'Ölçek: 1/8 (30cm) • Mini Lazer Tüfeği • Pas & Zırh Dokusu'
  },
  {
    id: 20,
    name: 'Portal Geçidi Companion Cube Saat',
    category: 'Gaming',
    basePrice: 280,
    base_price: 280,
    image: 'generated-products/product-20.jpg',
    desc: 'Klasik laboratuvar küpü formunda, pembe kalp kabartmalı ve pürüzsüz yüzeyli ikonik oyun hatırası.',
    description: 'Klasik laboratuvar küpü formunda, pembe kalp kabartmalı ve pürüzsüz yüzeyli ikonik oyun hatırası.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Masaüstü',
    specs: '10x10x10cm • Entegre Kalem & Telefon Yuvası'
  },

  // ==========================================================================
  // 3. FANTASY / SCI-FI (10 Ürün)
  // ==========================================================================
  {
    id: 21,
    name: 'Kadim Gölge Ejderhası (Lord of Abyss)',
    category: 'Fantasy / Sci-Fi',
    basePrice: 549,
    base_price: 549,
    image: 'generated-products/product-21.jpg',
    desc: 'Devasa kanat açıklığı ve narin göğüs pullarıyla 8K Tough reçineden üretilmiş koleksiyon heykeli.',
    description: 'Devasa kanat açıklığı ve narin göğüs pullarıyla 8K Tough reçineden üretilmiş koleksiyon heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Çok Satan',
    specs: 'Kanat Açıklığı: 34cm • Parça Sayısı: 5 Manyetik Parça'
  },
  {
    id: 22,
    name: 'Siber Kaşif Astronot Mk-IV',
    category: 'Fantasy / Sci-Fi',
    basePrice: 389,
    base_price: 389,
    image: 'generated-products/product-22.jpg',
    desc: 'Yarı saydam vizör detayı ve oksijen tankı kablolamasıyla cyberpunk temalı masaüstü heykeli.',
    description: 'Yarı saydam vizör detayı ve oksijen tankı kablolamasıyla cyberpunk temalı masaüstü heykeli.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Popüler',
    specs: 'Yükseklik: 18cm • Ayrıntı: 22 Mikron'
  },
  {
    id: 23,
    name: 'Gözcü Mecha Titan Mk-II',
    category: 'Fantasy / Sci-Fi',
    basePrice: 589,
    base_price: 589,
    image: 'generated-products/product-23.jpg',
    desc: 'Hidrolik eklem detayları, omuz füze bataryaları ve ağır makineli tüfek mekanizmasıyla endüstriyel mecha heykeli.',
    description: 'Hidrolik eklem detayları, omuz füze bataryaları ve ağır makineli tüfek mekanizmasıyla endüstriyel mecha heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Popüler',
    specs: 'Yükseklik: 24cm • Parça Sayısı: 7 Modüler Parça'
  },
  {
    id: 24,
    name: 'Yıldızlararası Ağır Zırhlı Dreadnought',
    category: 'Fantasy / Sci-Fi',
    basePrice: 640,
    base_price: 640,
    image: 'generated-products/product-24.jpg',
    desc: 'Gezegen fetihlerinde ön saflarda yer alan, gotik roket bacalarıyla donatılmış yürüyen kale.',
    description: 'Gezegen fetihlerinde ön saflarda yer alan, gotik roket bacalarıyla donatılmış yürüyen kale.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Devasa Model',
    specs: 'Yükseklik: 28cm • Çift Termal Top • Reçine Plakalar'
  },
  {
    id: 25,
    name: 'Kozmik Varlık: Nebulae Void Walker',
    category: 'Fantasy / Sci-Fi',
    basePrice: 490,
    base_price: 490,
    image: 'generated-products/product-25.jpg',
    desc: 'Gövdesinde yıldız bulutsuları barındıran, ışık geçiren mor-mavi saydam reçineden soyut bilim kurgu varlığı.',
    description: 'Gövdesinde yıldız bulutsuları barındıran, ışık geçiren mor-mavi saydam reçineden soyut bilim kurgu varlığı.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Saydam Reçine',
    specs: 'Ölçek: 1/12 (17cm) • Yarı Saydam Yıldız Tozu Gövdesi'
  },
  {
    id: 26,
    name: 'Buz Ejderhası: Donmuş Zirve Hükümdarı',
    category: 'Fantasy / Sci-Fi',
    basePrice: 570,
    base_price: 570,
    image: 'generated-products/product-26.jpg',
    desc: 'Şeffaf sivri buz sırt dikenleri, narin kanat zarları ve dondurucu nefes püskürtme efekti.',
    description: 'Şeffaf sivri buz sırt dikenleri, narin kanat zarları ve dondurucu nefes püskürtme efekti.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Efsanevi',
    specs: 'Kanat Açıklığı: 32cm • Buz Sarkıtlı Kaide'
  },
  {
    id: 27,
    name: 'Siber Kobra Mekanik Avcı',
    category: 'Fantasy / Sci-Fi',
    basePrice: 310,
    base_price: 310,
    image: 'generated-products/product-27.jpg',
    desc: 'Segmanlı zırh plakaları ve zehir enjektör dişleriyle masaüstü bilim kurgu sibernetik yılan heykeli.',
    description: 'Segmanlı zırh plakaları ve zehir enjektör dişleriyle masaüstü bilim kurgu sibernetik yılan heykeli.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Yeni Çıkan',
    specs: 'Uzunluk: 22cm • Bükülebilir Manyetik Kuyruk Parçaları'
  },
  {
    id: 28,
    name: 'Antik Orman Muhafızı: Ağaç Devi (Treant)',
    category: 'Fantasy / Sci-Fi',
    basePrice: 450,
    base_price: 450,
    image: 'generated-products/product-28.jpg',
    desc: 'Asırlık meşe kabuğu dokuları, minik mantar kolonileri ve sırtında kuş yuvası barındıran bilge orman titanı.',
    description: 'Asırlık meşe kabuğu dokuları, minik mantar kolonileri ve sırtında kuş yuvası barındıran bilge orman titanı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Eco Tough Grey',
    resin_type: '8K Eco Tough Grey',
    badge: 'Doğa Temalı',
    specs: 'Yükseklik: 26cm • Kök Dokusu & Sarmaşık Detayları'
  },
  {
    id: 29,
    name: 'Buharlı Cüce Matkap Robotu',
    category: 'Fantasy / Sci-Fi',
    basePrice: 470,
    base_price: 470,
    image: 'generated-products/product-29.jpg',
    desc: 'Basınç göstergeleri, pirinç boruları ve devasa kömür kazanlı robotuyla maden derinliklerinin efendisi.',
    description: 'Basınç göstergeleri, pirinç boruları ve devasa kömür kazanlı robotuyla maden derinliklerinin efendisi.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Steampunk',
    specs: 'Ölçek: 1/12 (15cm) • Dönen Matkap Ucu Mekanizması'
  },
  {
    id: 30,
    name: 'Zaman Gezgini Karadelik Kapsülü',
    category: 'Fantasy / Sci-Fi',
    basePrice: 360,
    base_price: 360,
    image: 'generated-products/product-30.jpg',
    desc: 'Işığı büken kütleçekim halkaları ve merkezindeki asılı füzyon çekirdeğiyle büyüleyici masaüstü objesi.',
    description: 'Işığı büken kütleçekim halkaları ve merkezindeki asılı füzyon çekirdeğiyle büyüleyici masaüstü objesi.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Bilimkurgu',
    specs: 'Çap: 14cm • Akrilik Saydam Küre İçi Minyatür Motor'
  },

  // ==========================================================================
  // 4. TABLETOP MINIATURES (10 Ürün)
  // ==========================================================================
  {
    id: 31,
    name: 'Karakter Minyatürü: Muhafız Şövalye',
    category: 'Tabletop Miniatures',
    basePrice: 229,
    base_price: 229,
    image: 'generated-products/product-31.jpg',
    desc: 'D&D, Pathfinder ve masaüstü wargame uyumlu; kalkan arması ve pelerin kıvrımları mikron düzeyinde net.',
    description: 'D&D, Pathfinder ve masaüstü wargame uyumlu; kalkan arması ve pelerin kıvrımları mikron düzeyinde net.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'TTRPG Seçimi',
    specs: 'Ölçek: 32mm Heroic Scale • 25mm Taban Dahil'
  },
  {
    id: 32,
    name: 'Kadim Gözcü: Eldritch Beholder',
    category: 'Tabletop Miniatures',
    basePrice: 299,
    base_price: 299,
    image: 'generated-products/product-32.jpg',
    desc: 'D&D ve TTRPG patron savaşları için 10 adet esnek göz sapı, narin dişler ve dokunaç detaylı devasa küre minyatürü.',
    description: 'D&D ve TTRPG patron savaşları için 10 adet esnek göz sapı, narin dişler ve dokunaç detaylı devasa küre minyatürü.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Boss Figürü',
    specs: 'Ölçek: 50mm Devasa Kaide • 10x Büyü Işını Gözü • 0.02mm Katman'
  },
  {
    id: 33,
    name: 'Elf Orman Korucusu & Kurt Yoldaşı',
    category: 'Tabletop Miniatures',
    basePrice: 219,
    base_price: 219,
    image: 'generated-products/product-33.jpg',
    desc: 'Ağaç kabuğu desenli zırh, gergin yay ve yanında kükreyen kurduyla orman muhafızı ikilisi.',
    description: 'Ağaç kabuğu desenli zırh, gergin yay ve yanında kükreyen kurduyla orman muhafızı ikilisi.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'TTRPG Seçimi',
    specs: '32mm Heroic Scale • 2x Figür (Elf + Kurt) • 25mm Tabanlar'
  },
  {
    id: 34,
    name: 'Cüce Demirci Şampiyonu & Savaş Çekici',
    category: 'Tabletop Miniatures',
    basePrice: 199,
    base_price: 199,
    image: 'generated-products/product-34.jpg',
    desc: 'Rünik savaş çekici, fıçı bira matarası ve yere kadar uzanan örgülü sakalıyla kaya gibi sağlam cüce savaşçı.',
    description: 'Rünik savaş çekici, fıçı bira matarası ve yere kadar uzanan örgülü sakalıyla kaya gibi sağlam cüce savaşçı.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Wargaming',
    specs: '28mm Scale • Ağır Örgülü Sakal & Zırh Dokusu'
  },
  {
    id: 35,
    name: 'Nekromans Zombi Efendisi & Hortlak',
    category: 'Tabletop Miniatures',
    basePrice: 239,
    base_price: 239,
    image: 'generated-products/product-35.jpg',
    desc: 'Karanlık büyü ritüeli pozunda kemik asasını kaldıran, yırtık cüppeli dehşetengiz ölü çağıran.',
    description: 'Karanlık büyü ritüeli pozunda kemik asasını kaldıran, yırtık cüppeli dehşetengiz ölü çağıran.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Patron Canavarı',
    specs: '32mm Scale • Kemik Asa & Kafatası Yığını Taban'
  },
  {
    id: 36,
    name: 'Gezgin Tiefling Ozan & Minyatür Arp',
    category: 'Tabletop Miniatures',
    basePrice: 189,
    base_price: 189,
    image: 'generated-products/product-36.jpg',
    desc: 'Kıvrık boynuzları, ipek pelerini ve melodik altın arpıyla zindan partilerini coşturan ozan minyatürü.',
    description: 'Kıvrık boynuzları, ipek pelerini ve melodik altın arpıyla zindan partilerini coşturan ozan minyatürü.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'TTRPG Seçimi',
    specs: '32mm Heroic Scale • Sivri Boynuz & Kuyruk Detayı'
  },
  {
    id: 37,
    name: 'Barbar Ork Savaş Şefi: Kanlı Balta',
    category: 'Tabletop Miniatures',
    basePrice: 249,
    base_price: 249,
    image: 'generated-products/product-37.jpg',
    desc: 'Kafatası omuzlukları, diş kolyesi ve çift elli devasa savaş baltasıyla savaş meydanının kabusu.',
    description: 'Kafatası omuzlukları, diş kolyesi ve çift elli devasa savaş baltasıyla savaş meydanının kabusu.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Boss Figürü',
    specs: '40mm Taban • Devasa Kas Anatomisi • Kemik Zırh'
  },
  {
    id: 38,
    name: 'Gölge Hırsızı: Gizli Hançerli Rogue',
    category: 'Tabletop Miniatures',
    basePrice: 179,
    base_price: 179,
    image: 'generated-products/product-38.jpg',
    desc: 'Gotik taş korkuluktan sessizce atlayan, kukuletalı ve zehirli çift hançerli usta suikastçı.',
    description: 'Gotik taş korkuluktan sessizce atlayan, kukuletalı ve zehirli çift hançerli usta suikastçı.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Popüler',
    specs: '28mm Scale • Çift Zehirli Hançer • Duman Efekti Taban'
  },
  {
    id: 39,
    name: 'Gök Gürültüsü Paladini: Kutsal Kalkan',
    category: 'Tabletop Miniatures',
    basePrice: 229,
    base_price: 229,
    image: 'generated-products/product-39.jpg',
    desc: 'Plaka zırhı parlayan, şimşek amblemli kalkanı ve göğe kalkık kutsal kılıcıyla adalet savaşçısı.',
    description: 'Plaka zırhı parlayan, şimşek amblemli kalkanı ve göğe kalkık kutsal kılıcıyla adalet savaşçısı.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'TTRPG Seçimi',
    specs: '32mm Scale • Işık Hüzmeli Kutsal Kalkan • 25mm Taban'
  },
  {
    id: 40,
    name: 'Zindan Sandığı Mimic: Dişli Hazine',
    category: 'Tabletop Miniatures',
    basePrice: 169,
    base_price: 169,
    image: 'generated-products/product-40.jpg',
    desc: 'Masum bir hazine sandığı gibi görünen ama kapağı açıldığında dev dişleri ve dili fırlayan klasik canavar.',
    description: 'Masum bir hazine sandığı gibi görünen ama kapağı açıldığında dev dişleri ve dili fırlayan klasik canavar.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Siraya Tech Fast 8K',
    resin_type: 'Siraya Tech Fast 8K',
    badge: 'Zindan Sürprizi',
    specs: '25mm Taban • Dil & Sivri Diş Detayları • Altın Sikke İçi'
  },

  // ==========================================================================
  // 5. DIORAMA ACCESSORIES (10 Ürün)
  // ==========================================================================
  {
    id: 41,
    name: 'Fantastik Kale Harabesi Diorama Tabanı',
    category: 'Diorama Accessories',
    basePrice: 329,
    base_price: 329,
    image: 'generated-products/product-41.jpg',
    desc: 'Gotik kemerler, taş zemin dokusu ve minyatürler için mıknatıs yuvaları içeren modüler sergileme kaidesi.',
    description: 'Gotik kemerler, taş zemin dokusu ve minyatürler için mıknatıs yuvaları içeren modüler sergileme kaidesi.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: '8K Eco Tough Grey',
    resin_type: '8K Eco Tough Grey',
    badge: 'Diorama',
    specs: 'Çap: 16cm • 3 Adet 28mm Minyatür Yuvası'
  },
  {
    id: 42,
    name: 'Kristal Mağarası & Rünik Portal Kaidesi',
    category: 'Diorama Accessories',
    basePrice: 349,
    base_price: 349,
    image: 'generated-products/product-42.jpg',
    desc: 'Yarı saydam mor kristal sütunlar, antik rün taşları ve figür sergilemek için entegre LED ışık yuvası.',
    description: 'Yarı saydam mor kristal sütunlar, antik rün taşları ve figür sergilemek için entegre LED ışık yuvası.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Diorama',
    specs: 'Çap: 18cm • Saydam Ametist Kristaller • LED Bölmeli'
  },
  {
    id: 43,
    name: 'Gotik Mezarlık & Kırık Mezar Taşları',
    category: 'Diorama Accessories',
    basePrice: 279,
    base_price: 279,
    image: 'generated-products/product-43.jpg',
    desc: 'Yosun tutmuş gotik yazıtlar, kırık melek heykelleri ve açık lahit kapağıyla ürpertici sergileme seti.',
    description: 'Yosun tutmuş gotik yazıtlar, kırık melek heykelleri ve açık lahit kapağıyla ürpertici sergileme seti.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: '8K Eco Tough Grey',
    resin_type: '8K Eco Tough Grey',
    badge: 'Modüler Set',
    specs: '6 Adet Bağımsız Mezar Taşı • 1x Açık Lahit • 1x Gargoyle Kapı'
  },
  {
    id: 44,
    name: 'Karasal Lav Kanyonu & Volkanik Kaide',
    category: 'Diorama Accessories',
    basePrice: 319,
    base_price: 319,
    image: 'generated-products/product-44.jpg',
    desc: 'Derin bazalt çatlakları arasından parlayan yarı saydam reçine lav nehirleri ve yanık kaya dokusu.',
    description: 'Derin bazalt çatlakları arasından parlayan yarı saydam reçine lav nehirleri ve yanık kaya dokusu.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Efekt Kaidesi',
    specs: 'Çap: 17cm • Alttan Aydınlatmaya Uygun Yarı Saydam Magma Kanalları'
  },
  {
    id: 45,
    name: 'Antik Tapınak Sütunları & Yıkık Kemerler',
    category: 'Diorama Accessories',
    basePrice: 259,
    base_price: 259,
    image: 'generated-products/product-45.jpg',
    desc: 'Eski Yunan ve Roma tarzı mermer dokulu yivli sütunlar; minyatür fotoğrafçılığı için ideal arkaplan.',
    description: 'Eski Yunan ve Roma tarzı mermer dokulu yivli sütunlar; minyatür fotoğrafçılığı için ideal arkaplan.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Matte Ceramic Resin',
    resin_type: 'Matte Ceramic Resin',
    badge: 'Klasik Mimari',
    specs: '4x İon Sütunu (Yükseklik: 12cm) • 2x Yıkık Kemer Parçası'
  },
  {
    id: 46,
    name: 'Siber Şehir Sokak Köşesi & Neon Tabela',
    category: 'Diorama Accessories',
    basePrice: 389,
    base_price: 389,
    image: 'generated-products/product-46.jpg',
    desc: 'Mazgallar, kablo demetleri, havalandırma fanı ve holografik neon tabelalarla fütüristik sokak tabanı.',
    description: 'Mazgallar, kablo demetleri, havalandırma fanı ve holografik neon tabelalarla fütüristik sokak tabanı.',
    defaultScale: '1/12',
    default_scale: '1/12',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Cyberpunk',
    specs: 'Genişlik: 20cm • Yükseklik: 18cm • Şeffaf Akrilik Tabela Yuvası'
  },
  {
    id: 47,
    name: 'Büyülü Mantar Ormanı & Peri Halkası',
    category: 'Diorama Accessories',
    basePrice: 249,
    base_price: 249,
    image: 'generated-products/product-47.jpg',
    desc: 'Karanlıkta parlayan yarı saydam mantarlar, sarmal ağaç kökleri ve mistik minyatür sergileme alanı.',
    description: 'Karanlıkta parlayan yarı saydam mantarlar, sarmal ağaç kökleri ve mistik minyatür sergileme alanı.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Doğa Temalı',
    specs: 'Çap: 15cm • 8x Fosforlu Mantar Kümesi • Yosun Dokulu Zemin'
  },
  {
    id: 48,
    name: 'Korsan Batığı & Mercan Kayalığı Kaidesi',
    category: 'Diorama Accessories',
    basePrice: 339,
    base_price: 339,
    image: 'generated-products/product-48.jpg',
    desc: 'Deniz dibinde kuma batmış ahşap güverte kalıntıları, çapa zinciri ve mercan dokulu resif kaidesi.',
    description: 'Deniz dibinde kuma batmış ahşap güverte kalıntıları, çapa zinciri ve mercan dokulu resif kaidesi.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Deniz Teması',
    specs: 'Çap: 19cm • Parçalanmış Gemi Pruvası • Deniz Yıldızları & Midyeler'
  },
  {
    id: 49,
    name: 'Taktiksel Wargame Barikat Seti',
    category: 'Diorama Accessories',
    basePrice: 199,
    base_price: 199,
    image: 'generated-products/product-49.jpg',
    desc: 'Masaüstü savaş oyunları için kurşun delikleriyle dolu çelik plakalar ve gerçekçi kumaş dokulu kum torbaları.',
    description: 'Masaüstü savaş oyunları için kurşun delikleriyle dolu çelik plakalar ve gerçekçi kumaş dokulu kum torbaları.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'High Impact Tough Reçine',
    resin_type: 'High Impact Tough Reçine',
    badge: 'Wargaming',
    specs: '10 Parça Modüler Barikat (Siper, Çelik Tank Kapanı, Tel Örgü)'
  },
  {
    id: 50,
    name: 'Kuzey Buzulu Zirvesi & Kar Kaidesi',
    category: 'Diorama Accessories',
    basePrice: 289,
    base_price: 289,
    image: 'generated-products/product-50.jpg',
    desc: 'Şeffaf buzul çatlakları ve rüzgarın şekillendirdiği donmuş kar tepeleriyle nefes kesici kutup tabanı.',
    description: 'Şeffaf buzul çatlakları ve rüzgarın şekillendirdiği donmuş kar tepeleriyle nefes kesici kutup tabanı.',
    defaultScale: 'tabletop',
    default_scale: 'tabletop',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Kış Teması',
    specs: 'Çap: 16cm • Şeffaf Buz Tabakası • 2x 32mm Minyatür Yuvası'
  },

  // ==========================================================================
  // 6. BUSTS & STATUES (10 Ürün)
  // ==========================================================================
  {
    id: 51,
    name: 'Valkyrie Savaş Tanrıçası Portre Büstü',
    category: 'Busts & Statues',
    basePrice: 449,
    base_price: 449,
    image: 'generated-products/product-51.jpg',
    desc: 'Yüksek çözünürlüklü yüz anatomisi, miğfer süslemeleri ve gölgelendirmeye mükemmel zemin sunan astar.',
    description: 'Yüksek çözünürlüklü yüz anatomisi, miğfer süslemeleri ve gölgelendirmeye mükemmel zemin sunan astar.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Sanatçı Serisi',
    specs: 'Ölçek: 1/4 Büst (19cm) • Mermer Görünümlü Kaide'
  },
  {
    id: 52,
    name: 'Düşmüş Şövalye: Kararmış Zırh Büstü',
    category: 'Busts & Statues',
    basePrice: 469,
    base_price: 469,
    image: 'generated-products/product-52.jpg',
    desc: 'Yıpranmış gotik miğfer, zincir zırh dokusu ve derin savaş izleriyle boyamaya hazır 1/4 koleksiyonel büst.',
    description: 'Yıpranmış gotik miğfer, zincir zırh dokusu ve derin savaş izleriyle boyamaya hazır 1/4 koleksiyonel büst.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Sanatçı Serisi',
    specs: 'Ölçek: 1/4 Büst (18.5cm) • Akrilik Boyamaya Hazır Astar'
  },
  {
    id: 53,
    name: 'Iron Man Mark LXXXV Zırh Büstü',
    category: 'Busts & Statues',
    basePrice: 600,
    base_price: 600,
    image: 'fig_1793456941245_ironman.jpeg',
    desc: 'Yüksek çözünürlüklü detaylar, nano-teknoloji zırh panelleri ve LED ark reaktör yuvalı koleksiyonel büst.',
    description: 'Yüksek çözünürlüklü detaylar, nano-teknoloji zırh panelleri ve LED ark reaktör yuvalı koleksiyonel büst.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Grey',
    resin_type: '8K Tough Grey',
    badge: 'Popüler',
    specs: 'Mikron: 22µm • Atölye Tasarımı • Reaktör Işık Yuvalı'
  },
  {
    id: 54,
    name: 'Medusa: Yılan Saçlı Gorgon Büstü',
    category: 'Busts & Statues',
    basePrice: 480,
    base_price: 480,
    image: 'generated-products/product-54.jpg',
    desc: 'Gözlerindeki trajik ifade, yılan pullarının mikron netliği ve antik mermer kaidesiyle heykel şaheseri.',
    description: 'Gözlerindeki trajik ifade, yılan pullarının mikron netliği ve antik mermer kaidesiyle heykel şaheseri.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Sanatçı Serisi',
    specs: 'Ölçek: 1/4 Büst (21cm) • 24 Adet Bireysel Kıvrılan Yılan Başı'
  },
  {
    id: 55,
    name: 'Marcus Aurelius: Stoacı Filozof Büstü',
    category: 'Busts & Statues',
    basePrice: 420,
    base_price: 420,
    image: 'generated-products/product-55.jpg',
    desc: 'Karakteristik kıvırcık sakal bukleleri, togasının derin kıvrımları ve bilge bakışıyla klasik Roma portresi.',
    description: 'Karakteristik kıvırcık sakal bukleleri, togasının derin kıvrımları ve bilge bakışıyla klasik Roma portresi.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Matte Ceramic Resin',
    resin_type: 'Matte Ceramic Resin',
    badge: 'Tarihi Koleksiyon',
    specs: 'Ölçek: 1/4 Büst (19cm) • Antik Müze Replikası • Ağırlıklı Kaide'
  },
  {
    id: 56,
    name: 'Cyberpunk Geisha: Sayborg Maskesi',
    category: 'Busts & Statues',
    basePrice: 510,
    base_price: 510,
    image: 'generated-products/product-56.jpg',
    desc: 'Açılan yüz maskesinin altındaki altın kaplama mikro devreler ve geleneksel saç tokalarıyla siber sanat.',
    description: 'Açılan yüz maskesinin altındaki altın kaplama mikro devreler ve geleneksel saç tokalarıyla siber sanat.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Clear & Tough Reçine',
    resin_type: 'Clear & Tough Reçine',
    badge: 'Yeni Çıkan',
    specs: 'Ölçek: 1/4 Büst (20cm) • Ayrılabilir Porselen Yüz Plakası'
  },
  {
    id: 57,
    name: 'Viking Jarl: Tek Gözlü Odin Büstü',
    category: 'Busts & Statues',
    basePrice: 460,
    base_price: 460,
    image: 'generated-products/product-57.jpg',
    desc: 'Göz bandı, rün işlemeli kürk pelerini ve omzuna tünemiş kuzgunuyla İskandinav bilgelik tanrısı.',
    description: 'Göz bandı, rün işlemeli kürk pelerini ve omzuna tünemiş kuzgunuyla İskandinav bilgelik tanrısı.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Mitoloji',
    specs: 'Ölçek: 1/4 Büst (20cm) • Omzunda Kuzgun Huginn & Muninn'
  },
  {
    id: 58,
    name: 'Anubis: Yeraltı Hakimi Çakal Tanrı',
    category: 'Busts & Statues',
    basePrice: 490,
    base_price: 490,
    image: 'generated-products/product-58.jpg',
    desc: 'Sivri çakal kulakları, Nemes başlığı ve göğsündeki yaşam anahtarı (Ankh) ile görkemli Mısır tanrısı heykeli.',
    description: 'Sivri çakal kulakları, Nemes başlığı ve göğsündeki yaşam anahtarı (Ankh) ile görkemli Mısır tanrısı heykeli.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: '8K Tough Gri Reçine',
    resin_type: '8K Tough Gri Reçine',
    badge: 'Sanatçı Serisi',
    specs: 'Ölçek: 1/4 Büst (22cm) • Hiyeroglif Kaide • Altın Varak Uyumlu'
  },
  {
    id: 59,
    name: 'Karanlık Lord: Miğferli Nazgûl Heykeli',
    category: 'Busts & Statues',
    basePrice: 520,
    base_price: 520,
    image: 'generated-products/product-59.jpg',
    desc: 'Yüzü görünmeyen dipsiz siyah kukuletası ve sivri dikenli demir tacıyla tüyler ürperten fantezi büstü.',
    description: 'Yüzü görünmeyen dipsiz siyah kukuletası ve sivri dikenli demir tacıyla tüyler ürperten fantezi büstü.',
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Sculpt HD Grey Resin',
    resin_type: 'Sculpt HD Grey Resin',
    badge: 'Efsanevi',
    specs: 'Ölçek: 1/4 Büst (21cm) • Dikenli Demir Taç • Hayalet Cüppe'
  },
  {
    id: 60,
    name: 'Rönesans David: Glitch Yorumu Büstü',
    category: 'Busts & Statues',
    basePrice: 450,
    base_price: 450,
    image: 'generated-products/product-60.jpg',
    desc: "Michelangelo'nun David heykelinin bir yarısı klasik mermer, diğer yarısı dijital poligon kırılmalı çağdaş füzyon.",
    description: "Michelangelo'nun David heykelinin bir yarısı klasik mermer, diğer yarısı dijital poligon kırılmalı çağdaş füzyon.",
    defaultScale: '1/8',
    default_scale: '1/8',
    resin: 'Matte Ceramic Resin',
    resin_type: 'Matte Ceramic Resin',
    badge: 'Modern Sanat',
    specs: 'Ölçek: 1/4 Büst (19cm) • Dijital Piksel Kırılma Efekti'
  }
];


// Repair only known catalog assignments; preserve admin edits and custom products.
var VOXIUM_CATALOG_REPAIRS = [
  {
    "id": 1,
    "name": "Anime Savaşçısı & Ruh Bıçağı",
    "oldImage": "hero.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-1.jpg",
    "category": "Anime"
  },
  {
    "id": 2,
    "name": "Siber Samuray: Neon Katana (Ronin 2077)",
    "oldImage": "samurai.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-2.jpg",
    "category": "Fantasy / Sci-Fi",
    "previousImages": [
      "samurai.webp"
    ]
  },
  {
    "id": 3,
    "name": "Meka Kız Valkyrie (Aegis Wing)",
    "oldImage": "mecha-titan.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-3.jpg",
    "category": "Anime"
  },
  {
    "id": 4,
    "name": "Ninja Kunoichi: Gölge Dansı",
    "oldImage": "cat-figures.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-4.jpg",
    "category": "Anime"
  },
  {
    "id": 5,
    "name": "Büyücü Cadı & Ruhani Familiar",
    "oldImage": "cat-figures.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-5.jpg",
    "category": "Anime"
  },
  {
    "id": 6,
    "name": "Ejderha Süvarisi Anime Prensesi",
    "oldImage": "dragon.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-6.jpg",
    "category": "Anime"
  },
  {
    "id": 7,
    "name": "Ruh Avcısı Okçu: Ayışığı İğnesi",
    "oldImage": "hero.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-7.jpg",
    "category": "Anime"
  },
  {
    "id": 8,
    "name": "Demon Lord: Cehennem Muhafızı",
    "oldImage": "dark-knight.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-8.jpg",
    "category": "Anime"
  },
  {
    "id": 9,
    "name": "Sibernetik Şarkıcı: Hologram Idol",
    "oldImage": "astronaut.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-9.jpg",
    "category": "Anime"
  },
  {
    "id": 10,
    "name": "Zaman Bekçisi: Boyutsal Gezgin",
    "oldImage": "portal.webp",
    "oldCategory": "Anime",
    "image": "generated-products/product-10.jpg",
    "category": "Anime"
  },
  {
    "id": 11,
    "name": "Modüler Mecha Konsol Standı",
    "oldImage": "controller.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-11.jpg",
    "category": "Gaming",
    "previousImages": [
      "controller.webp"
    ]
  },
  {
    "id": 12,
    "name": "Zen Kedi Heykelciği (Origami Geometrik)",
    "oldImage": "cat-desk.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-12.jpg",
    "category": "Busts & Statues",
    "previousImages": [
      "cat.webp"
    ]
  },
  {
    "id": 13,
    "name": "Jett - Rüzgar Düellocusu",
    "oldImage": "fig_1793456101254_s-l1200.jpg",
    "oldCategory": "Gaming",
    "image": "generated-products/product-13.jpg",
    "category": "Gaming",
    "previousImages": [
      "fig_1793456101254_s-l1200.jpg"
    ]
  },
  {
    "id": 14,
    "name": "Siberpunk Mantis Blade Suikastçısı",
    "oldImage": "samurai.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-14.jpg",
    "category": "Gaming"
  },
  {
    "id": 15,
    "name": "Kratos: Savaş Tanrısı & Leviathan Baltası",
    "oldImage": "knight.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-15.jpg",
    "category": "Gaming"
  },
  {
    "id": 16,
    "name": "Retro Piksel Mecha Kulaklık Standı",
    "oldImage": "cat-game.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-16.jpg",
    "category": "Gaming"
  },
  {
    "id": 17,
    "name": "Ruhlar Dünyası Şövalyesi (Bonfire)",
    "oldImage": "dark-knight.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-17.jpg",
    "category": "Gaming"
  },
  {
    "id": 18,
    "name": "Apex Robotik Kaşif (Pathfinder)",
    "oldImage": "astronaut.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-18.jpg",
    "category": "Gaming"
  },
  {
    "id": 19,
    "name": "Kıyamet Sonrası Çöl Gazisi (Power Armor)",
    "oldImage": "fig_1793455802723_s-l1200.jpg",
    "oldCategory": "Gaming",
    "image": "generated-products/product-19.jpg",
    "category": "Gaming"
  },
  {
    "id": 20,
    "name": "Portal Geçidi Companion Cube Saat",
    "oldImage": "cat-desk.webp",
    "oldCategory": "Gaming",
    "image": "generated-products/product-20.jpg",
    "category": "Gaming"
  },
  {
    "id": 21,
    "name": "Kadim Gölge Ejderhası (Lord of Abyss)",
    "oldImage": "dragon.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-21.jpg",
    "category": "Fantasy / Sci-Fi",
    "previousImages": [
      "dragon.webp"
    ]
  },
  {
    "id": 22,
    "name": "Siber Kaşif Astronot Mk-IV",
    "oldImage": "astronaut.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-22.jpg",
    "category": "Fantasy / Sci-Fi",
    "previousImages": [
      "astronaut.webp"
    ]
  },
  {
    "id": 23,
    "name": "Gözcü Mecha Titan Mk-II",
    "oldImage": "mecha-titan.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-23.jpg",
    "category": "Fantasy / Sci-Fi",
    "previousImages": [
      "mecha-titan.webp"
    ]
  },
  {
    "id": 24,
    "name": "Yıldızlararası Ağır Zırhlı Dreadnought",
    "oldImage": "dark-knight.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-24.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 25,
    "name": "Kozmik Varlık: Nebulae Void Walker",
    "oldImage": "portal.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-25.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 26,
    "name": "Buz Ejderhası: Donmuş Zirve Hükümdarı",
    "oldImage": "mystery.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-26.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 27,
    "name": "Siber Kobra Mekanik Avcı",
    "oldImage": "samurai.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-27.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 28,
    "name": "Antik Orman Muhafızı: Ağaç Devi (Treant)",
    "oldImage": "cat-game.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-28.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 29,
    "name": "Buharlı Cüce Matkap Robotu",
    "oldImage": "controller.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-29.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 30,
    "name": "Zaman Gezgini Karadelik Kapsülü",
    "oldImage": "portal.webp",
    "oldCategory": "Fantasy / Sci-Fi",
    "image": "generated-products/product-30.jpg",
    "category": "Fantasy / Sci-Fi"
  },
  {
    "id": 31,
    "name": "Karakter Minyatürü: Muhafız Şövalye",
    "oldImage": "knight.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-31.jpg",
    "category": "Tabletop Miniatures",
    "previousImages": [
      "knight.webp"
    ]
  },
  {
    "id": 32,
    "name": "Kadim Gözcü: Eldritch Beholder",
    "oldImage": "beholder.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-32.jpg",
    "category": "Tabletop Miniatures",
    "previousImages": [
      "beholder.webp"
    ]
  },
  {
    "id": 33,
    "name": "Elf Orman Korucusu & Kurt Yoldaşı",
    "oldImage": "hero.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-33.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 34,
    "name": "Cüce Demirci Şampiyonu & Savaş Çekici",
    "oldImage": "fig_1793455802723_s-l1200.jpg",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-34.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 35,
    "name": "Nekromans Zombi Efendisi & Hortlak",
    "oldImage": "beholder.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-35.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 36,
    "name": "Gezgin Tiefling Ozan & Minyatür Arp",
    "oldImage": "cat-figures.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-36.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 37,
    "name": "Barbar Ork Savaş Şefi: Kanlı Balta",
    "oldImage": "orc-barbarian.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-37.jpg",
    "category": "Tabletop Miniatures",
    "previousImages": [
      "orc-barbarian.webp"
    ]
  },
  {
    "id": 38,
    "name": "Gölge Hırsızı: Gizli Hançerli Rogue",
    "oldImage": "knight.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-38.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 39,
    "name": "Gök Gürültüsü Paladini: Kutsal Kalkan",
    "oldImage": "mecha-titan.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-39.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 40,
    "name": "Zindan Sandığı Mimic: Dişli Hazine",
    "oldImage": "cat-desk.webp",
    "oldCategory": "Tabletop Miniatures",
    "image": "generated-products/product-40.jpg",
    "category": "Tabletop Miniatures"
  },
  {
    "id": 41,
    "name": "Fantastik Kale Harabesi Diorama Tabanı",
    "oldImage": "cat-decor.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-41.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 42,
    "name": "Kristal Mağarası & Rünik Portal Kaidesi",
    "oldImage": "portal.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-42.jpg",
    "category": "Diorama Accessories",
    "previousImages": [
      "portal.webp"
    ]
  },
  {
    "id": 43,
    "name": "Gotik Mezarlık & Kırık Mezar Taşları",
    "oldImage": "dark-knight.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-43.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 44,
    "name": "Karasal Lav Kanyonu & Volkanik Kaide",
    "oldImage": "lava-diorama.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-44.jpg",
    "category": "Diorama Accessories",
    "previousImages": [
      "lava-diorama.webp"
    ]
  },
  {
    "id": 45,
    "name": "Antik Tapınak Sütunları & Yıkık Kemerler",
    "oldImage": "mystery.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-45.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 46,
    "name": "Siber Şehir Sokak Köşesi & Neon Tabela",
    "oldImage": "cat-game.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-46.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 47,
    "name": "Büyülü Mantar Ormanı & Peri Halkası",
    "oldImage": "cat-figures.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-47.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 48,
    "name": "Korsan Batığı & Mercan Kayalığı Kaidesi",
    "oldImage": "beholder.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-48.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 49,
    "name": "Taktiksel Wargame Barikat Seti",
    "oldImage": "controller.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-49.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 50,
    "name": "Kuzey Buzulu Zirvesi & Kar Kaidesi",
    "oldImage": "knight.webp",
    "oldCategory": "Diorama Accessories",
    "image": "generated-products/product-50.jpg",
    "category": "Diorama Accessories"
  },
  {
    "id": 51,
    "name": "Valkyrie Savaş Tanrıçası Portre Büstü",
    "oldImage": "mystery.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-51.jpg",
    "category": "Busts & Statues"
  },
  {
    "id": 52,
    "name": "Düşmüş Şövalye: Kararmış Zırh Büstü",
    "oldImage": "dark-knight.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-52.jpg",
    "category": "Busts & Statues",
    "previousImages": [
      "dark-knight.webp"
    ]
  },
  {
    "id": 54,
    "name": "Medusa: Yılan Saçlı Gorgon Büstü",
    "oldImage": "medusa-bust.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-54.jpg",
    "category": "Busts & Statues",
    "previousImages": [
      "medusa-bust.webp"
    ]
  },
  {
    "id": 55,
    "name": "Marcus Aurelius: Stoacı Filozof Büstü",
    "oldImage": "cat-decor.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-55.jpg",
    "category": "Busts & Statues"
  },
  {
    "id": 56,
    "name": "Cyberpunk Geisha: Sayborg Maskesi",
    "oldImage": "samurai.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-56.jpg",
    "category": "Busts & Statues"
  },
  {
    "id": 57,
    "name": "Viking Jarl: Tek Gözlü Odin Büstü",
    "oldImage": "hero.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-57.jpg",
    "category": "Busts & Statues"
  },
  {
    "id": 58,
    "name": "Anubis: Yeraltı Hakimi Çakal Tanrı",
    "oldImage": "anubis-bust.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-58.jpg",
    "category": "Busts & Statues",
    "previousImages": [
      "anubis-bust.webp"
    ]
  },
  {
    "id": 59,
    "name": "Karanlık Lord: Miğferli Nazgûl Heykeli",
    "oldImage": "beholder.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-59.jpg",
    "category": "Busts & Statues"
  },
  {
    "id": 60,
    "name": "Rönesans David: Glitch Yorumu Büstü",
    "oldImage": "astronaut.webp",
    "oldCategory": "Busts & Statues",
    "image": "generated-products/product-60.jpg",
    "category": "Busts & Statues"
  }
];
function repairVoxiumProducts(items) {
  return items.map(p => {
    const fix = VOXIUM_CATALOG_REPAIRS.find(f => f.id === p.id && f.name === p.name);
    if (!fix) return p;
    return { ...p, image: ((fix.previousImages || []).includes(p.image) || p.image === fix.oldImage || p.image === `product-placeholders/${p.id}.svg` || p.image === `generated-products/product-${p.id}.png`) ? fix.image : p.image,
      category: p.category === fix.oldCategory ? fix.category : p.category };
  });
}

if (typeof window !== 'undefined') {
  window.VOXIUM_PRODUCTS = VOXIUM_PRODUCTS;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DEFAULT_PRODUCTS: VOXIUM_PRODUCTS, VOXIUM_PRODUCTS, VOXIUM_CATALOG_REPAIRS, repairVoxiumProducts };
}
