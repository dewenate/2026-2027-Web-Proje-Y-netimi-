-- ==========================================================================
-- AKBABA DEPO - VERİTABANI ŞEMASI (MySQL 5.7+ / MariaDB 10.3+)
-- Kurulum: cPanel → phpMyAdmin → veritabanını seç → "İçe Aktar" → bu dosya.
--
-- Şifreler ASLA düz metin saklanmaz. PHP'nin password_hash() fonksiyonu ile
-- Argon2id (sunucu destekliyorsa) ya da bcrypt kullanılarak tek yönlü
-- "hash"lenir. Hash geri çözülemez; giriş sırasında password_verify() ile
-- karşılaştırılır. Admin bir kullanıcının şifresini göremez ama sıfırlayabilir.
-- ==========================================================================

SET NAMES utf8mb4;
SET time_zone = '+03:00';

-- --------------------------------------------------------------------------
-- 1. Kullanıcılar
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username        VARCHAR(32)  NOT NULL,
  email           VARCHAR(190) NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,              -- Argon2id / bcrypt çıktısı
  role            ENUM('user','admin') NOT NULL DEFAULT 'user',
  is_active       TINYINT(1)   NOT NULL DEFAULT 1,    -- admin hesabı dondurabilir
  tutorial_done   TINYINT(1)   NOT NULL DEFAULT 0,    -- eğitim izlendi / atlandı
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at   DATETIME     NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 2. Şirketler (her kullanıcının tek bir şirket profili vardır)
--    Logo dosya sistemine değil veritabanına yazılır: sunucuda yükleme
--    klasörü izni gerekmez ve yüklenen dosya hiçbir zaman çalıştırılamaz.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED NOT NULL,
  code            CHAR(10)     NOT NULL,              -- SRK-123456
  name            VARCHAR(120) NOT NULL,
  logo            MEDIUMBLOB   NULL,
  logo_mime       VARCHAR(32)  NULL,
  logo_updated_at DATETIME     NULL,
  critical_limit  INT UNSIGNED NOT NULL DEFAULT 10,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_companies_user (user_id),
  UNIQUE KEY uq_companies_code (code),
  CONSTRAINT fk_companies_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 3. Ürünler (envanter) — her şirket yalnızca kendi ürünlerini görür
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id      INT UNSIGNED NOT NULL,
  code            VARCHAR(32)  NOT NULL,
  name            VARCHAR(160) NOT NULL,
  category        VARCHAR(60)  NOT NULL,
  location        VARCHAR(40)  NOT NULL,
  quantity        INT          NOT NULL DEFAULT 0,
  unit            VARCHAR(16)  NOT NULL DEFAULT 'Adet',
  unit_price      DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax_rate        DECIMAL(5,2)  NOT NULL DEFAULT 20,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_company_code (company_id, code),
  KEY ix_products_company (company_id),
  CONSTRAINT fk_products_company FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 4. Stok hareketleri (girdi / çıktı defteri)
--    Ürün silinse bile hareket kaydı kod ve ad kopyasıyla kalır.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_movements (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id      INT UNSIGNED NOT NULL,
  product_id      INT UNSIGNED NULL,
  product_code    VARCHAR(32)  NOT NULL,
  product_name    VARCHAR(160) NOT NULL,
  type            ENUM('giris','cikis','yeni','silme') NOT NULL,
  quantity        INT          NOT NULL,              -- her zaman pozitif miktar
  balance_after   INT          NOT NULL,              -- hareket sonrası stok
  note            VARCHAR(255) NULL,
  created_by      INT UNSIGNED NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_movements_company_date (company_id, created_at),
  CONSTRAINT fk_movements_company FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT fk_movements_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
  CONSTRAINT fk_movements_user    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 5. Kargo kayıtları (şirketin kendi takip numaraları)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipments (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id      INT UNSIGNED NOT NULL,
  carrier         VARCHAR(40)  NOT NULL,
  tracking_no     VARCHAR(60)  NOT NULL,
  direction       ENUM('giden','gelen') NOT NULL DEFAULT 'giden',
  status          ENUM('hazirlaniyor','yolda','teslim') NOT NULL DEFAULT 'hazirlaniyor',
  note            VARCHAR(255) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_shipments_company (company_id),
  CONSTRAINT fk_shipments_company FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 6. Güvenlik günlüğü: giriş denemeleri (kaba kuvvet / brute-force koruması)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_attempts (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  identifier      VARCHAR(190) NOT NULL,              -- girilen kullanıcı adı / e-posta
  ip_address      VARCHAR(45)  NOT NULL,
  success         TINYINT(1)   NOT NULL DEFAULT 0,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_attempts_ip_date (ip_address, created_at),
  KEY ix_attempts_ident_date (identifier, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin hesabı burada OLUŞTURULMAZ (repo herkese açık, şifre buraya yazılmamalı).
-- Tabloları içe aktardıktan sonra tarayıcıdan  /api/kurulum.php  sayfasını açıp
-- admin kullanıcı adı ve şifresini belirleyin. Sayfa bir kez çalışır, sonra kilitlenir.

-- --------------------------------------------------------------------------
-- 7. Profil fotoğrafları (kullanıcı başına bir tane)
--    api/avatar.php ilk yüklemede bu tabloyu kendisi de oluşturur.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_avatars (
  user_id     INT UNSIGNED NOT NULL,
  image       MEDIUMBLOB   NOT NULL,
  mime        VARCHAR(40)  NOT NULL,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_avatars_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Depo Asistanı: soru sayısı sınırı (api/assistant.php tabloyu yoksa kendisi de oluşturur)
CREATE TABLE IF NOT EXISTS ai_requests (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_ai_user_date (user_id, created_at),
  KEY ix_ai_date (created_at),
  CONSTRAINT fk_ai_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
