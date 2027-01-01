# AI Log

Bu dosyaya web projesi dersi boyunca hafta hafta yapayzeka yazdığımız promptları tarihi ile birlikte giriyoruz ve bize verdiği cevaplarıda katıyoruz
nasıl faydalandığımızı da not ediyoruz

---

## 1. 16 Ekim görevi

### Sorduğum soru

### Verdiği cevap

### Bu cevabı nasıl kullandım

---

## 2. Prototip hazırlığı

### Sorduğum soru

Projemin Prototipini hazırlamak için gerekli bilgileri girdim.Attığım bu prototipi kurallara göre düzenleyerek yayınladım

### Verdiği cevap

README.md kısmında girili bir şekilde

### Bu cevabı nasıl kullandım

Gerekli düzenlemeleri kontrol edip konu hakkında bilgilerin verdiğim doğrulukta olduğunu inceledim

---

## 3. Prototip için HTML kodları (15.11.2026)

**Yapay zekâ:** Google Gemini

### Sorduğum soru

Sitenin Prototipi için örnek bir HTML kodları düzenle bu html kodlarında temel kullanmanı istiyorum temel kullanılan html dosyalarını sonrasında kendim değiştireceğim kendi bilgilerime göre düzenleyeceğim (EKTE programın belirli fotoğrafları atıldıo)

### Verdiği cevap

Kod kısmı atıldı

### Bu cevabı nasıl kullandım

Kod kısmını kendi şeklimde tasarlayıp prototip görselleri olarak kullandım

---

## 4. Arayüzün yazılması

**Yapay zekâ:** Google Gemini

antgravity üzerinden 2AGENT ile Gemini Yardımcılarını kullandım.

### Sorduğum soru

Şimdi senden bu sitemizin yeni yazılımını yapmanı isteyeceğim bak öncelik  ile HTML,JSS,JAVA Script kodları kullanmanı istiyorum arayüzü yapacağız sitenin sadece temel kodlar ile çalışmanı istiyorum sınırlar dışına çıkma sitenin düzenini bozmadan sabit temel kodları kullan bu yazılım dilinde

### Verdiği cevap

Prototiplerimi Localden çekip gerekli arayüz oluşturmasını yaptım ve ek olarak local dosyasında  css javascript html kodları ile düzenledim

index.html style.css main.js

### Bu cevabı nasıl kullandım

Gerekli bilgileri kendimn kontrol ederek temele çıkarttığı kodları kendim çalışarak düzelttim

---

## 5. Issue, branch ve yeni özellikler (11.12.2026)

**Yapay zekâ:** Claude

### Sorduğum soru

GitHub üzerinde en az dört Issue oluştur, issue'lara açıklama ve etiket ekle, en az iki branch aç; projeye arama, filtreleme/sıralama ve yeni bir kullanıcı etkileşimi ekleyip ilgili branch'ler üzerinden GitHub'a gönder.

### Verdiği cevap

4 Issue (etiketli) açıldı; feature/arama, feature/filtre-siralama ve feature/kullanici-etkilesimi branch'lerinde index.html, css/style.css ve js/app.js güncellendi.

### Bu cevabı nasıl kullandım

kodu VS Code'da Live Server ile açıp kontrol ettim

---

## 6. Panel ve üyelik sistemi (11.12.2026)

**Yapay zekâ:** Claude

### Sorduğum soru

Siteyi yayına alacağız. Kayıt (e-posta) ve giriş (kullanıcı adı veya e-posta) olsun, şifreler şifrelensin, SQL veritabanı kurulsun. İlk girişte atlanabilir bir eğitim, ardından şirket adı ve logo paneli gelsin. Site kaydırmalı sayfa yerine sayfalara bölünmüş bir panel olsun, menü sağda fareyle açılsın. Herkes yalnızca kendi kayıtlarını görsün; bizim için ayrı bir admin paneli olsun. Tasarımı verdiğim apple-design skill'i ile animasyonlu ve ambiyanslı yap.

### Verdiği cevap

PHP + MySQL API (Argon2id şifre, CSRF, deneme kilidi), sql/schema.sql, api/kurulum.php ile tek seferlik admin kurulumu; tek sayfalık panel (router), sağda yay animasyonlu menü, sesli dinlenebilen tanıtım, şirket/logo kurulumu, stok-hareket-kargo-KDV-rehber-ayarlar sayfaları ve yönetici paneli. feature/panel-uyelik branch'inde.

### Bu cevabı nasıl kullandım

Yapmış olduğu işlemlerin işlevselliğini kontrol ettim

---

## 7. Yönetim paneli (CRUD)

**Yapay zekâ:** Claude

### Sorduğum soru

Mevcut web projenize, site içerisindeki içeriklerin yönetilebildiği bir yönetim paneli (Admin Panel) ekleyiniz. Yönetim paneli üzerinden veri ekleme, listeleme, güncelleme ve silme (CRUD) işlemleri gerçekleştirilebilmelidir.

**1. Yönetim paneli ana sayfası (Dashboard)**

- Sol tarafta dikey navigasyon menüsü bulunmalıdır.
- Projeye ilişkin istatistikler kartlar içerisinde gösterilmelidir.
- Toplam kayıt sayısı dinamik olarak gösterilmelidir.
- Son eklenen kayıtlar listelenmelidir.
- Ana siteye dönüş butonu bulunmalıdır.

**2. Veri ekleme (Create)**

- Yeni kayıt eklemek için bir form hazırlanmalıdır.
- Formda projeye uygun en az 5 veri alanı bulunmalıdır.
- Zorunlu alanların kontrolü yapılmalıdır.
- Eklenen kayıtlar otomatik olarak listelenmelidir.

**3. Veri listeleme (Read)**

- Kayıtlar tablo içerisinde gösterilmelidir.
- Her kaydın benzersiz bir ID değeri olmalıdır.
- Tablo içerisinde arama yapılabilmelidir.
- Her satırda düzenle ve sil butonları bulunmalıdır.

**4. Veri güncelleme (Update)**

- Düzenle butonuna basıldığında mevcut bilgiler forma aktarılmalıdır.
- Kullanıcı istediği bilgileri değiştirebilmelidir.
- Güncelleme sonrasında değişiklikler tabloya ve web sitesine yansıtılmalıdır.

**5. Veri silme (Delete)**

- Her kayıt için silme işlemi yapılabilmelidir.
- Silme işleminden önce kullanıcıdan onay alınmalıdır.
- Silinen kayıt hem yönetim panelinden hem de web sitesinden kaldırılmalıdır.

**6. Veri kalıcılığı**

- Veriler localStorage veya veri tabanı kullanılarak saklanmalıdır.
- Sayfa yenilendiğinde kayıtlar kaybolmamalıdır.
- Yönetim panelinde gerçekleştirilen işlemler web sitesinin kullanıcı tarafına yansıtılmalıdır.

bunları kontrol et sayfamıza optimize etmek için grill me yap sonrasında sitemize optimize etmemiz lazım

### Verdiği cevap

KODLAR

### Bu cevabı nasıl kullandım

gerekli optimize edilecek şeyleri kontrol ettim ve sonrasında kullanarak tamamladım

---

## 8. Yapay zekâ özelliği: Depo Asistanı (01.01.2027)

**Yapay zekâ:** Claude

### Sorduğum soru

Hocanın ödevi: mevcut web projesine en az bir yapay zekâ destekli özellik ekle (chatbot, akıllı öneri, özetleyici, akıllı arama vb.); sitenin konusuyla ilişkili ve çalışır durumda olsun. Siteye ne ekleyebiliriz, eklenen özelliği incele ve test et; API anahtarını ziyaretçiler görebilir mi?

### Verdiği cevap

Kullanıcının kendi stok, hareket ve kargo kayıtlarına bakarak Türkçe cevap veren "Depo Asistanı" (js/assistant.js, api/assistant.php, Google Gemini). Toplamları PHP hesaplar, asistan yalnızca okur, soru sayısı sınırlıdır, KVKK metni güncellendi. API anahtarı yalnızca sunucudaki config.php'de durur, repoya girmez. Testte bulunan hata düzeltildi: ana model cevap vermezse yedek modele geçiyor. feature/depo-asistani branch'inde.

### Bu cevabı nasıl kullandım

Yapay zeka için gerekli API anahtarlarını gömmek için ayrı çalıştım.

- **Fikir:** Siteye hangi yapay zekâ özelliğinin uyacağını Claude ile değerlendirdim. Sitenin konusu stok takibi olduğu için Depo Asistanı seçildi.
- **Kod ve test:** Kodun yazılmasında ve test edilmesinde Claude'dan yararlandım. Testte, ana model cevap vermediğinde yedek modele geçilmediği görüldü ve bu hata düzeltildi.
- **API anahtarı:** Google AI Studio'dan ücretsiz Gemini anahtarı aldım ve yalnızca sunucudaki config.php dosyasına ekledim. Anahtarı ziyaretçilerin görüp göremeyeceğini sordum; tarayıcıya gönderilmediği ve GitHub'a eklenmediği kontrol edildi.
- **Yayınlama:** Dosyaları aaPanel ile sunucuya yükledim. İlk yüklemede dosyalar yanlış klasöre gittiği için site eski hâliyle kaldı. Paketi sunucuda yeniden çıkarttım, fazla dosyalar silindi ve asistan sitede açıldı.
- **Canlı deneme:** Canlı sitede asistana "Son 30 günde en çok hangi ürün çıktı?" ve "Mat hangi rafta?" sorularını sordum. Kendi kayıtlarıma bakarak çıkış olmadığını ve ürünün 3B RAF 77 rafında olduğunu söyledi.
- **GitHub:** Issue açma, branch, commit ve pull request adımlarında Claude'dan yararlandım.
