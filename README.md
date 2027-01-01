# Akbaba Depo — Perakende Depo Bilgi Sistemi Paneli

2026-2027 Web Proje Yönetimi dersi projesi. Akbaba Software'in perakende ve depo
sistemi için **üyelikli, çok şirketli bir yönetim paneli**: her kullanıcı kayıt
olur, kısa bir tanıtım izler, şirket adını ve logosunu girer, ardından kendi
stoğunu, giriş/çıkış defterini ve kargolarını yönetir. Yönetici tüm şirketleri görür.

## Özellikler
- **Kayıt / giriş:** e-posta ile kayıt; girişte kullanıcı adı **veya** e-posta.
- **İlk giriş tanıtımı:** 7 adımlı, kaydırılabilir; "Sesli dinle" (Türkçe seslendirme) veya "Atla".
- **Şirket profili:** şirket adı + logo (PNG/JPG/WEBP/GIF, en fazla 1 MB).
- **Sayfalar (kaydırmalı tek sayfa yerine):** Genel bakış · Stok · Giriş/Çıkış defteri · Kargo takibi · KDV hesabı · Kullanım rehberi · Şirket ayarları.
- **Sağ menü paneli:** fareyle üzerine gelince açılır; telefonda sağ kenardan parmakla çekilir.
- **Stok:** arama, kategori/kritik filtresi, sıralama, satır içi +/−, toplu giriş/çıkış, düzenleme, silme + geri al, CSV dışa aktarma.
- **Depo Asistanı (yapay zekâ):** stok, hareket ve kargo kayıtlarına bakarak soruları Türkçe cevaplar (Google Gemini). Yalnızca okur; toplamları PHP hesaplar; kullanıcı ve şirket adı, e-posta, notlar gönderilmez.
- **Yönetici paneli:** tüm şirketler, stok değeri, giriş/çıkış toplamları, kritik ürünler, şirket detayı; şifre sıfırlama ve hesap durdurma.
- **Hareket dili:** kesintiye uğratılabilir yay (spring) animasyonları, saf JavaScript (`js/motion.js`). "Azaltılmış hareket" ayarına uyar.

## Teknoloji
HTML5 + CSS3 + Vanilla JavaScript (harici kütüphane yok) · PHP 7.4+ (PDO) · MySQL / MariaDB.

## Güvenlik
- Şifreler **Argon2id** (sunucu desteklemiyorsa bcrypt, cost 12) ile tek yönlü hashlenir; kimse — yönetici dahil — şifreyi göremez. Yönetici gerekirse **geçici şifre** üretir.
- Tüm sorgular hazırlanmış ifadeler (SQL enjeksiyonuna kapalı); her kayıt oturumdaki şirkete bağlı.
- CSRF anahtarı, HttpOnly + SameSite oturum çerezi, girişte oturum yenileme.
- 15 dakikada 5 hatalı denemeden sonra geçici kilit; saatte en fazla 5 kayıt / IP.
- Logo içeriği gerçek görsel mi diye kontrol edilir, SVG kabul edilmez; veritabanında saklanır.
- `.htaccess` (Apache) / `nginx-aapanel.conf` (Nginx): `sql/`, `.md` ve `.git` web'den erişilemez; güvenlik başlıkları.

## Dosya yapısı
```
index.html            Uygulama kabuğu
css/style.css         Tüm stiller (numaralı bölümler)
js/motion.js          Yay animasyon motoru (momentum, lastik bant)
js/core.js            API istemcisi, router, toast, sheet, ikonlar
js/layout.js          Üst çubuk + sağ menü paneli
js/auth.js            Giriş / kayıt ekranları
js/onboarding.js      Tanıtım + şirket kurulumu
js/pages.js           Kullanıcı sayfaları
js/assistant.js       Depo Asistanı sohbet ekranı
js/admin.js           Yönetici sayfaları
js/app.js             Rota tanımları ve başlatma
api/*.php             JSON API (auth, company, products, movements, shipments, admin, logo)
api/assistant.php     Depo Asistanı: depo özeti + Gemini isteği + soru sınırları
api/kurulum.php       Tek seferlik kurulum (tablolar + yönetici hesabı)
api/config.sample.php Veritabanı ve Gemini anahtarı ayar örneği
sql/schema.sql        Veritabanı şeması
```

## Sunucuya yükleme (aaPanel)
1. **Website → Add site:** ek alan adını yazın, PHP sürümü olarak **8.1 veya üstü** seçin. Aynı pencerede *Database: MySQL* seçip karakter setini **utf8mb4** yapın (veritabanı adı / kullanıcı / şifreyi not edin).
2. **App Store → PHP 8.x → Setting → Install extensions:** `fileinfo` kurulu değilse kurun (zorunlu değil, önerilir). `pdo_mysql` ve `mbstring` varsayılan olarak gelir.
3. **Files:** dosyaları sitenin klasörüne (`/www/wwwroot/alanadiniz`) yükleyin. `1-hafta/` ve eski kopya klasörü gerekmez.
4. `api/config.sample.php` dosyasını `api/config.php` adıyla kopyalayıp 1. adımdaki veritabanı bilgilerini yazın (`db_host` = `localhost`). Depo Asistanı için aynı dosyadaki `gemini_api_key` alanına [Google AI Studio](https://aistudio.google.com/apikey) anahtarınızı girin; boş kalırsa asistan kapalı olur, site çalışmaya devam eder. **`config.php` ve anahtar repoya eklenmez.**
5. **Nginx kullanılıyorsa** (aaPanel'in varsayılanı): Website → site → **Conf → URL rewrite** kutusuna `nginx-aapanel.conf` dosyasının içeriğini yapıştırıp kaydedin. Apache seçildiyse bu adım gerekmez, `.htaccess` çalışır.
6. **Conf → SSL → Let's Encrypt:** sertifika alın, ardından **Force HTTPS**'i açın.
7. Tarayıcıda `https://alanadiniz/api/kurulum.php` açın: tablolar oluşur, yönetici kullanıcı adı / e-posta / şifresini belirlersiniz. Sayfa sonra kilitlenir.
8. Ana sayfadan yönetici bilgileriyle giriş yapın → doğrudan yönetici paneli açılır.

> Live Server veya dosyayı çift tıklayarak açmak yeterli değildir; PHP çalıştıran bir sunucu gerekir.

Dosyaları güncelleyip tekrar yüklediğinizde `index.html` içindeki `?v=1` değerlerini artırın; tarayıcılar eski kopyayı kullanmasın.

## Branch yapısı
`main → feature/arama → feature/filtre-siralama → feature/kullanici-etkilesimi → feature/panel-uyelik → feature/depo-asistani`

## Geliştirici
Akbaba Software Proje Ekibi
