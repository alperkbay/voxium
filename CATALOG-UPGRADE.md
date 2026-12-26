# Koleksiyon geliştirmeleri

## Önceki sürüme dönme

Değişikliklerden önceki kodlar, görseller ve veritabanı `.backups/2026-11-02-01-39-11-before-catalog-upgrade.zip` dosyasında ve aynı adlı klasörde saklanır. Geri dönüş adımları `.backups/GERI-DONUS.md` dosyasındadır. Tarayıcıdaki oturum ve sepet kayıtları bu yedeğe dahil değildir.

## Çalıştırma

Sunucu dosyaları değiştiği için çalışan sunucuyu kapatıp proje klasöründen `npm.cmd start` ile yeniden başlatın. Ardından sayfayı Ctrl + F5 ile yenileyin. Veritabanına yeni detay alanları otomatik eklenir; ürün ve sipariş kayıtları silinmez.

## Ürünleri düzenleme

Yönetim panelinde **Ürün & Katalog Yönetimi → Ürünü Düzenle** yolunu izleyin. Ad, kategori, başlangıç fiyatı, fiyatın esas aldığı ölçek, reçine, açıklama, ölçüler ve teknik özellikler düzenlenebilir.

Ana görsel değiştirilebilir ve en fazla 12 ek galeri fotoğrafı eklenebilir. Dosya başına sınır 8 MB'dir. Fotoğrafları “Ön görünüm”, “Yan görünüm”, “Detay çekimi” gibi isimlendirin. Gerçek ürün fotoğraflarını ve temsili tasarım görsellerini doğru türle işaretleyin. Kayıt ancak sunucu onayından sonra başarılı görünür.

Ana ürün görselleri korunur. Yan açı, arka-yan açı ve boyasız reçine görünümleri ayrı görseller olarak galeriye eklenir. Bu ek görseller mevcut ürün görseli referans alınarak yapay zekâyla hazırlanır ve “Temsili” olarak işaretlenir; gerçek baskı fotoğrafı veya doğrulanmış 3D tarama değildir. Fiziksel ürünün farklı açı çekimleri hazır olduğunda bu formdan eklenebilir.

Mevcut katalogda 59 ürünün dört görselli seti tamamlandı (177 ek görsel). Iron Man büstündeki ek görünümler aracın güvenlik filtresi tarafından engellendiğinden bu ürünün mevcut fotoğrafı korunmuştur.

Ham reçine veya astarlı bitiş seçilince varsa boyasız önizleme, el boyaması seçilince boyalı önizleme açılır. Galerideki görsellerin “Boyalı / genel görünüm” ve “Boyasız reçine” türü yönetim panelinden düzenlenebilir. Galeriye elle eklenen fotoğraflar ve mevcut ürün bilgileri korunur.

Boyut grubu varsayılan olarak mevcut ölçülerden belirlenir; gerektiğinde elle seçilebilir. Her ürünün sunulan yüzey bitişleri, tahmini asgari/azami üretim süresi, el boyaması için ek süre, kargo açıklaması ve kutu içeriği düzenlenebilir.

Başlangıç üretim tahmini 3–4 iş günü, el boyaması ek tahmini 3 iş günüdür. Bunlar taahhüt değildir; atölyenin gerçek kapasitesine göre yönetim panelinden güncellenmelidir. Kargo ücreti ve taşıyıcı için doğrulanmış bilgi bulunmadığından uydurma ücret veya teslim günü eklenmemiştir; sipariş teyidinde netleşeceği belirtilir.

## Müşteri ekranı

Ürün görseline veya “İncele & Özelleştir” düğmesine tıklanınca galeri, görsel büyütme, açıklama, ölçüler, kutu içeriği ve seçimlerle güncellenen fiyat dökümü açılır. Fiyat filtresi başlangıç tutarına göre çalışır. Boyama filtresi ürünün hangi bitişlerle sipariş edilebildiğini gösterir; vitrindeki fotoğrafın boyalı görünümünü filtrelemez.

Fiyatın esas aldığı ölçek değiştirildiğinde başlangıç tutarı o ölçek için geçerlidir. Diğer ölçeklerin farkı buna göre hesaplanır. Fiyat dökümünün toplamı sepete aktarılan ürün tutarıyla aynıdır; kargo bedeli ayrıca teyit edilir.

## Kontroller

`npm.cmd test` fiyat hesaplarını, filtre kesişimlerini, galeriyi, alan doğrulamasını, çoklu görsel yüklemesini, kalıcı düzenlemeyi ve yeniden başlatmada korunmasını sınar. Testler ayrı bir geçici veritabanı kullanır; mevcut siparişleri veya ürünleri değiştirmez. Yedekler, veritabanı ve sunucu kaynakları statik dosya sunumundan çıkarılmıştır.
