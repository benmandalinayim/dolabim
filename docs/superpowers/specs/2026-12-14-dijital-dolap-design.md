# Dijital Dolap ve Kombin Uygulaması — Tasarım

## Amaç ve neden
Kullanıcı kendi dolabını dijitalleştirmek ve kombin yapmayı kolaylaştırmak istiyor.
Kıyafetler iki yoldan eklenir: (1) aynadan çekilmiş kendi fotoğrafları, (2) alışveriş
sitelerindeki ürün fotoğrafları. Uygulama parçaları tespit edip arka planı silinmiş PNG
olarak dolaba ekler. Kullanıcı parçaları bir araya getirip kombin yapar ve gün gün ne
giydiğini takvimde görür.

## Kimin için
İlk aşamada yalnızca kullanıcının kendisi için. Üyelik, sunucu, mağaza yayını yok.

## Cihaz
Kullanıcının telefonu iPhone (Safari). Sonuçları:
- Uygulama ana ekrana eklenerek kullanılır. İlk açılışta bunun nasıl yapılacağını gösteren
  yönlendirme olur. Ana ekrana eklenmemiş Safari sitelerinin verileri iOS tarafından
  silinebilir.
- `navigator.storage.persist()` istenir. Ayrıca dönemsel "yedeğini al" hatırlatması
  gösterilir (zip dışa aktarma).
- Tespit modeli iPhone belleğine sığacak şekilde seçilir (quantize/küçük sürüm, WASM;
  WebGPU varsa kullanılır). Gerçek bir iPhone'da erken denenir. Yavaş veya kalitesiz
  çıkarsa bulut seçeneği (Yaklaşım 2) yeniden konuşulur.

## Hedefler
- Fotoğraftan parçaları otomatik bulma ve PNG olarak kesme
- Kategori + alt kategoriye göre düzenlenmiş dolap
- Parçaları serbestçe yerleştirerek kombin oluşturma ve kaydetme
- Takvimde her güne kombin veya parça atama; bir parçanın en son ne zaman giyildiğini görme

## Hedef olmayanlar
- Çoklu kullanıcı, hesap, bulut senkronu
- Alışveriş önerisi, sosyal paylaşım, yapay zekâ ile kombin önerisi
- Site linkinden otomatik ürün çekme (kullanıcı ürün fotoğrafını kendisi yükler)

## Anti-hedefler (çalışsa bile başarısızlık sayılır)
- Parça eklemek zahmetliyse (her parça için çok adım) kullanıcı dolabı doldurmaz
- Fotoğrafların kullanıcının izni olmadan bir sunucuya gitmesi

## Ekranlar
Alt menü: `Dolabım | + Ekle | Kombin | Takvim`

**Dolabım** — iki seviyeli kategori. Üstte ana kategoriler, altında alt başlıklar;
her alt başlık kendi ızgarası. Renge göre filtre. Varsayılan liste (kullanıcı ekleyip
silebilir, yeniden adlandırabilir):
- Üst: Tişört, Uzun kollu tişört, Gömlek, Bluz, Kazak, Sweatshirt, Hırka
- Alt: Pantolon, Jean, Etek, Şort
- Elbise / Tulum
- Dış giyim: Ceket, Mont, Kaban, Yelek
- Ayakkabı: Spor ayakkabı, Bot, Topuklu, Sandalet, Babet
- Çanta
- Aksesuar: Şapka, Kemer, Takı, Gözlük, Atkı

**+ Ekle** — iki mod:
- *Ayna fotoğrafı:* uygulama fotoğraftaki her parçayı ayrı ayrı keser, kartlar halinde
  gösterir. Kullanıcı saklayacaklarını işaretler, ana/alt kategoriyi seçer veya
  düzeltir (otomatik tahmin edilen ana kategori önceden seçili gelir), kaydeder.
- *Ürün fotoğrafı:* tek ürün varsayılır, yalnızca arka plan silinir.
- *Ürün mankenin üzerindeyse:* ayna modu ile aynı akış kullanılır (Claude'un kararı).
- *Elle ayırma:* model katmanlı parçaları (ör. tişört üstüne ceket) tek parça görebilir.
  Kullanıcı fotoğraf üzerinde parmağıyla bir alanı çevirerek ya da boyayarak ayrı bir
  parça çıkarır, mevcut maskeden de alan silebilir (Claude'un kararı, kullanıcıya önerildi).
- Her iki modda kesim beğenilmezse orijinal kırpılmış haliyle de kaydedilebilir.

**Kombin** — boş tuval. Yan panelden (kategori/alt kategoriye göre) parça seçilir,
tuvale sürüklenir, taşınır, büyütülür/küçültülür, öne/arkaya alınır. İsim verip kaydedilir.
Kayıtlı kombinler listesi.

**Takvim** — ay görünümü, her günde o günün kombininin küçük resmi. Bir güne dokununca
kayıtlı kombin seçilir veya parçalar tek tek seçilir. Parça detayında
"en son giyildiği gün" ve "kaç kez giyildi" görünür.
- İleriye dönük planlama yapılabilir (kullanıcının isteği). Gelecek günler "planlandı"
  olarak farklı görünür. O gün gelince otomatik olarak "giyildi" sayılır, kullanıcı
  değiştirebilir veya silebilir. "Kaç kez giyildi" ve "en son" yalnızca bugün ve
  geçmiş günleri sayar (Claude'un kararı).
- Bir güne birden fazla giriş eklenebilir, ör. gündüz/akşam (Claude'un kararı).
- Takvim kaydı, o gün giyilen parçaların listesini kopya olarak tutar. Kombin sonradan
  düzenlenirse geçmiş günler değişmez. Silinen parça geçmişte "dolapta yok" etiketiyle
  görünür, istatistiklerde kalır. Parçalar silinince "arşiv" durumuna geçer (Claude'un kararı).
- Önce telefon için tasarlanır, masaüstünde de kullanılabilir (Claude'un kararı).

## Yaklaşımlar (nasıl yapılır)
1. **Telefonda çalışan web uygulaması, tespit cihazın içinde (seçilen).** Kıyafet
   segmentasyonu tarayıcıda çalışan açık bir modelle yapılır (ör. transformers.js +
   segformer_b2_clothes: üst, alt, elbise, ayakkabı, çanta, şapka vb. maskeleri verir).
   Ürün fotoğrafları için tarayıcıda arka plan silme modeli. Ücretsiz, fotoğraflar
   telefondan çıkmaz. Bedeli: ilk açılışta model indirmesi (~100 MB), eski telefonlarda
   birkaç saniyelik işlem süresi, kesim kalitesi bulut çözümlerden biraz düşük olabilir.
2. **Web uygulaması + bulut yapay zekâ API'si.** Daha iyi tespit ve alt kategori
   tahmini, ama API anahtarı, fotoğraf başına ücret ve fotoğrafların dışarı gitmesi.
3. **Yerel mobil uygulama (React Native / Swift).** Mağaza ve geliştirici hesabı gerekir;
   "sadece benim için" hedefine göre gereksiz yük.

Seçim 1, çünkü kullanım kişisel, maliyet sıfır ve gizlilik korunuyor. Tespit katmanı
değiştirilebilir tutulur, ileride 2'ye geçmek mümkün olsun.

## Teknik kararlar (Claude'un kararı, kullanıcı itiraz edebilir)
- React + TypeScript + Vite, PWA olarak ana ekrana eklenebilir
- Veriler cihazda: IndexedDB (görseller Blob olarak)
- Dolap verisini dışa/içe aktarma (zip) — telefon değişirse veri kaybolmasın
- Tespit modelleri Web Worker içinde, arayüz donmasın

## Kurucuya bırakılanlar
- Kombin tuvali kütüphanesi, renk çıkarma yöntemi, ikon ve görsel stil
- Segmentasyon etiketlerini ana kategorilere eşleme tablosu
- Uygulama yayınlama yeri (statik barındırma)
