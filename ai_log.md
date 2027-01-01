Bu dosyaya web projesi dersi boyunca hafta hafta yapayzeka yazdığımız promptları tarihi ile birlikte giriyoruz ve bize verdiği cevaplarıda katıyoruz 
nasıl faydalandığımızı da not ediyoruz 
16 Ekim Görevi
Aİ a sorduğum Soru:
Ai nin verdiği cevap:
bu cevabı nasıl kullandım:
----------------------------------------------------------------------------------------------------------------------------------------------------------------------
*Aİ a sorduğum Soru:Projemin Prototipini hazırlamak için gerekli bilgileri girdim.Attığım bu prototipi kurallara göre düzenleyerek yayınladım 
*Ai nin verdiği cevap:README.md kısmında girili bir şekilde
*Bu cevabı nasıl kullandım:Gerekli düzenlemeleri kontrol edip konu hakkında bilgilerin verdiğim doğrulukta olduğunu inceledim 
(GOOGLE GEMİNİ) 15.11.2026
Aİ a sorduğum Soru:Sitenin Prototipi için örnek bir HTML kodları düzenle bu html kodlarında temel kullanmanı istiyorum temel kullanılan html dosyalarını sonrasında kendim değiştireceğim kendi bilgilerime göre düzenleyeceğim (EKTE programın belirli fotoğrafları atıldıo)
Ai nin verdiği cevap:Kod kısmı atıldı 
bu cevabı nasıl kullandım:Kod kısmını kendi şeklimde tasarlayıp prototip görselleri olarak kullandım 
GOOGLE GEMİNİ
antgravity üzerinden 2AGENT ile Gemini Yardımcılarını kullandım. 
Aİ YA SORDUĞUM SORU:Şimdi senden bu sitemizin yeni yazılımını yapmanı isteyeceğim bak öncelik  ile HTML,JSS,JAVA Script kodları kullanmanı istiyorum arayüzü yapacağız sitenin sadece temel kodlar ile çalışmanı istiyorum sınırlar dışına çıkma sitenin düzenini bozmadan sabit temel kodları kullan bu yazılım dilinde
Aİ NİN VERDİĞİ CEVAP:Prototiplerimi Localden çekip gerekli arayüz oluşturmasını yaptım ve ek olarak local dosyasında  css javascript html kodları ile düzenledim 
index.html style.css main.js
nasıl yararlandım:Gerekli bilgileri kendimn kontrol ederek temele çıkarttığı kodları kendim çalışarak düzelttim 

----------------------------------------------------------------------------------------------------------------------------------------------------------------------
(CLAUDE) 11.12.2026
Aİ a sorduğum Soru: GitHub üzerinde en az dört Issue oluştur, issue'lara açıklama ve etiket ekle, en az iki branch aç; projeye arama, filtreleme/sıralama ve yeni bir kullanıcı etkileşimi ekleyip ilgili branch'ler üzerinden GitHub'a gönder.
Ai nin verdiği cevap: 4 Issue (etiketli) açıldı; feature/arama, feature/filtre-siralama ve feature/kullanici-etkilesimi branch'lerinde index.html, css/style.css ve js/app.js güncellendi.
bu cevabı nasıl kullandım:kodu VS Code'da Live Server ile açıp kontrol ettim 

----------------------------------------------------------------------------------------------------------------------------------------------------------------------
(CLAUDE) 11.12.2026 — Panel ve üyelik sistemi
Aİ a sorduğum Soru: Siteyi yayına alacağız. Kayıt (e-posta) ve giriş (kullanıcı adı veya e-posta) olsun, şifreler şifrelensin, SQL veritabanı kurulsun. İlk girişte atlanabilir bir eğitim, ardından şirket adı ve logo paneli gelsin. Site kaydırmalı sayfa yerine sayfalara bölünmüş bir panel olsun, menü sağda fareyle açılsın. Herkes yalnızca kendi kayıtlarını görsün; bizim için ayrı bir admin paneli olsun. Tasarımı verdiğim apple-design skill'i ile animasyonlu ve ambiyanslı yap.
Ai nin verdiği cevap: PHP + MySQL API (Argon2id şifre, CSRF, deneme kilidi), sql/schema.sql, api/kurulum.php ile tek seferlik admin kurulumu; tek sayfalık panel (router), sağda yay animasyonlu menü, sesli dinlenebilen tanıtım, şirket/logo kurulumu, stok-hareket-kargo-KDV-rehber-ayarlar sayfaları ve yönetici paneli. feature/panel-uyelik branch'inde.
bu cevabı nasıl kullandım: Yapmış olduğu işlemlerin işlevselliğini kontrol ettim 

----------------------------------------------------------------------------------------------------------------------------------------------------------------------
Aİ a sorduğum Soru:Mevcut web projenize, site içerisindeki içeriklerin yönetilebildiği bir yönetim paneli (Admin Panel) ekleyiniz. Yönetim paneli üzerinden veri ekleme, listeleme, güncelleme ve silme (CRUD) işlemleri gerçekleştirilebilmelidir.
1. Yönetim paneli ana sayfası (Dashboard)
- Sol tarafta dikey navigasyon menüsü bulunmalıdır.
- Projeye ilişkin istatistikler kartlar içerisinde gösterilmelidir.
- Toplam kayıt sayısı dinamik olarak gösterilmelidir.
- Son eklenen kayıtlar listelenmelidir.
- Ana siteye dönüş butonu bulunmalıdır.
2. Veri ekleme (Create)
- Yeni kayıt eklemek için bir form hazırlanmalıdır.
- Formda projeye uygun en az 5 veri alanı bulunmalıdır.
- Zorunlu alanların kontrolü yapılmalıdır.
- Eklenen kayıtlar otomatik olarak listelenmelidir.
3. Veri listeleme (Read)
- Kayıtlar tablo içerisinde gösterilmelidir.
- Her kaydın benzersiz bir ID değeri olmalıdır.
- Tablo içerisinde arama yapılabilmelidir.
- Her satırda düzenle ve sil butonları bulunmalıdır.
4. Veri güncelleme (Update)
- Düzenle butonuna basıldığında mevcut bilgiler forma aktarılmalıdır.
- Kullanıcı istediği bilgileri değiştirebilmelidir.
- Güncelleme sonrasında değişiklikler tabloya ve web sitesine yansıtılmalıdır.
5. Veri silme (Delete)
- Her kayıt için silme işlemi yapılabilmelidir.
- Silme işleminden önce kullanıcıdan onay alınmalıdır.
- Silinen kayıt hem yönetim panelinden hem de web sitesinden kaldırılmalıdır.
6. Veri kalıcılığı
- Veriler localStorage veya veri tabanı kullanılarak saklanmalıdır.
- Sayfa yenilendiğinde kayıtlar kaybolmamalıdır.
- Yönetim panelinde gerçekleştirilen işlemler web sitesinin kullanıcı tarafına yansıtılmalıdır.
bunları kontrol et sayfamıza optimize etmek için grill me yap sonrasında sitemize optimize etmemiz lazım 
Ai nin verdiği cevap:KODLAR
bu cevabı nasıl kullandım:gerekli optimize edilecek şeyleri kontrol ettim ve sonrasında kullanarak tamamladım 

----------------------------------------------------------------------------------------------------------------------------------------------------------------------
(CLAUDE) 01.01.2027 — Yapay zekâ özelliği: Depo Asistanı
Aİ a sorduğum Soru: Hocanın ödevi: mevcut web projesine en az bir yapay zekâ destekli özellik ekle (chatbot, akıllı öneri, özetleyici, akıllı arama vb.); sitenin konusuyla ilişkili ve çalışır durumda olsun. Siteye ne ekleyebiliriz, eklenen özelliği incele ve test et; API anahtarını ziyaretçiler görebilir mi?
Ai nin verdiği cevap: Kullanıcının kendi stok, hareket ve kargo kayıtlarına bakarak Türkçe cevap veren "Depo Asistanı" (js/assistant.js, api/assistant.php, Google Gemini). Toplamları PHP hesaplar, asistan yalnızca okur, soru sayısı sınırlıdır, KVKK metni güncellendi. API anahtarı yalnızca sunucudaki config.php'de durur, repoya girmez. Testte bulunan hata düzeltildi: ana model cevap vermezse yedek modele geçiyor. feature/depo-asistani branch'inde.
bu cevabı nasıl kullandım: Yapay zeka için gerekli apı anahatarlarını gömmek için ayrı çalıştım
