<?php
/**
 * AKBABA DEPO - SUNUCU AYARLARI (ÖRNEK)
 *
 * 1. Bu dosyayı aynı klasörde  config.php  adıyla kopyalayın.
 * 2. cPanel → "MySQL Veritabanları" bölümünde oluşturduğunuz bilgileri girin.
 * 3. config.php GitHub'a GÖNDERİLMEZ (.gitignore içinde). Şifreler repoda durmaz.
 */
return [
    'db_host' => 'localhost',
    'db_name' => 'cpanelkullanici_akbaba',
    'db_user' => 'cpanelkullanici_akbaba',
    'db_pass' => 'BURAYA-VERITABANI-SIFRESI',

    // Depo Asistanı (yapay zekâ): https://aistudio.google.com/apikey adresinden ücretsiz alınır.
    // Boş bırakılırsa asistan sayfası "henüz etkin değil" der, site normal çalışır.
    'gemini_api_key' => '',
];
