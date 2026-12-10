# 2026-2027-Web-Proje-Yonetimi-

2026-2027 Web Proje Yönetimi dersi için açılmıştır 
Akbaba Software - Detaylı Perakende Sistemi Kullanım Rehberi
📌 Projenin Amacı
Bu projenin temel amacı, Akbaba Software tarafından geliştirilmiş olan Detaylı Perakende ve Depo Yönetim Sistemi'nin kullanımına dair kullanıcılara rehberlik eden, anlaşılır ve erişilebilir bir web sitesi sunmaktır.

Yazılımı kullanacak personellerin ve yöneticilerin sistemi en verimli şekilde öğrenebilmelerini sağlamak adına hazırlanan bu rehber web sitesi; stok yönetimi, barkodlu satış, depo hareketleri ve raporlama gibi modüllerin nasıl çalıştırılacağına dair adım adım açıklamalar sunar.

🚀 Proje Özellikleri
Adım Adım Kullanım Kılavuzu: Perakende ve depo sistemindeki işlemlerin (ürün ekleme, stok güncelleme, satış yapma vb.) detaylı açıklamaları.

Kullanıcı Dostu Modüler Yapı: Aranan bilgiye hızlıca ulaşmayı sağlayan sade ve açık sayfa düzeni.

HTML Tabanlı Mimari: Standart web teknolojileri kullanılarak oluşturulmuş hafif ve hızlı web yapısı.

🛠️ Kullanılan Teknolojiler
HTML5: Web sitesinin metinsel içeriği, başlık hiyerarşisi ve sayfa yapısı.

(Geliştirme aşamasına göre CSS3 ve JavaScript eklenebilir)

📂 Proje Sayfa Yapısı
Plaintext
├── index.html          # Ana sayfa ve genel tanıtım
├── depo-rehberi.html   # Depo modülü kullanım adımları
├── perakende.html      # Perakende satış modülü kullanım adımları
├── css/                # Stil dosyaları (Varsa)
└── img/                # Ekran görüntüleri ve görseller
🆕 Hafta Güncellemesi: Arama, Filtreleme/Sıralama ve Yeni Etkileşimler
Arama: "Sistem Modülleri" bölümünde "Rehberde ara" çubuğu (eşleşen kelimeleri vurgular, sonuç sayısını gösterir, "/" kısayolu ve Esc ile temizleme). Stok konsolunda Türkçe karakter uyumlu ürün araması.
Filtreleme & Sıralama: Kategori filtresi, "Kritik stok (< 10)" filtresi; ad, fiyat, miktar ve toplam tutara göre sıralama. Tablo başlıklarına tıklayarak artan/azalan sıralama.
Yeni Kullanıcı Etkileşimi: Tabloda +/− butonlarıyla anlık stok güncelleme, kritik stok uyarısı, silinen ürünü "Geri Al" ile geri getirme, işlem bildirimleri (toast).

🌿 Branch Yapısı
feature/arama → Arama özelliği
feature/filtre-siralama → Filtreleme ve sıralama (feature/arama üzerine)
feature/kullanici-etkilesimi → Yeni kullanıcı etkileşimi (feature/filtre-siralama üzerine)

👨‍💻 Geliştirici
Geliştirici: Akbaba Software Proje Ekibi
