<?php
/**
 * AKBABA DEPO - ORTAK API ALTYAPISI
 * Her API dosyası en başta bunu çağırır: veritabanı bağlantısı, oturum,
 * CSRF koruması, JSON cevap yardımcıları ve yetki kontrolleri burada.
 */

declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(404);
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Sunucu ayarı eksik: api/config.php oluşturulmamış.']);
    exit;
}
$CONFIG = require $configFile;

/* ---------------------------------------------------------------------------
 * JSON cevap yardımcıları
 * ------------------------------------------------------------------------- */
function respond(array $data = [], int $status = 200): void
{
    http_response_code($status);
    echo json_encode(['ok' => true] + $data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $status = 400, array $extra = []): void
{
    http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $message] + $extra, JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------------------------------------------------------------------------
 * Veritabanı (PDO + hazırlanmış sorgular → SQL enjeksiyonuna kapalı)
 * ------------------------------------------------------------------------- */
function db(): PDO
{
    static $pdo = null;
    global $CONFIG;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $CONFIG['db_host'], $CONFIG['db_name']),
                $CONFIG['db_user'],
                $CONFIG['db_pass'],
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]
            );
            $pdo->exec("SET time_zone = '+03:00'");
        } catch (PDOException $e) {
            error_log('Akbaba DB: ' . $e->getMessage());
            fail('Veritabanına bağlanılamadı.', 500);
        }
    }
    return $pdo;
}

/** Tek satır getir */
function db_one(string $sql, array $params = []): ?array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    $row = $st->fetch();
    return $row === false ? null : $row;
}

/** Çok satır getir */
function db_all(string $sql, array $params = []): array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st->fetchAll();
}

/** INSERT/UPDATE/DELETE çalıştır */
function db_run(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

/* ---------------------------------------------------------------------------
 * Oturum (session) — HttpOnly + SameSite çerezi, sıkı mod
 * ------------------------------------------------------------------------- */
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('akbaba_sid');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps, // HTTPS'te çerez yalnızca şifreli bağlantıda gönderilir
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

// 8 saat işlem yapılmazsa oturum düşer
if (isset($_SESSION['last_seen']) && time() - $_SESSION['last_seen'] > 8 * 3600) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['last_seen'] = time();

if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

/* ---------------------------------------------------------------------------
 * İstek yardımcıları
 * ------------------------------------------------------------------------- */
function method(): string
{
    return $_SERVER['REQUEST_METHOD'] ?? 'GET';
}

/** POST isteklerinde CSRF başlığını doğrula (başka sitelerin form göndermesini engeller) */
function require_post(): void
{
    if (method() !== 'POST') {
        fail('Bu işlem için POST gerekli.', 405);
    }
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($sent) || !hash_equals($_SESSION['csrf'], $sent)) {
        fail('Oturum doğrulaması başarısız. Sayfayı yenileyip tekrar deneyin.', 419);
    }
}

/** JSON gövdeyi oku */
function input(): array
{
    static $data = null;
    if ($data === null) {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw ?: '[]', true);
        if (!is_array($data)) {
            $data = [];
        }
    }
    return $data;
}

function str_in(string $key, int $max = 255): string
{
    $v = input()[$key] ?? '';
    if (!is_scalar($v)) {
        return '';
    }
    $v = trim((string) $v);
    return mb_substr($v, 0, $max);
}

function int_in(string $key, int $default = 0): int
{
    $v = input()[$key] ?? $default;
    return is_numeric($v) ? (int) $v : $default;
}

function float_in(string $key, float $default = 0.0): float
{
    $v = input()[$key] ?? $default;
    return is_numeric($v) ? (float) $v : $default;
}

function action(): string
{
    return (string) ($_GET['action'] ?? '');
}

function client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}

/* ---------------------------------------------------------------------------
 * Şifreleme: Argon2id varsa onu, yoksa bcrypt (cost 12) kullan
 * ------------------------------------------------------------------------- */
function hash_algo()
{
    return defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
}

function hash_options(): array
{
    return defined('PASSWORD_ARGON2ID') ? [] : ['cost' => 12];
}

function make_hash(string $password): string
{
    return password_hash($password, hash_algo(), hash_options());
}

function password_problem(string $password): ?string
{
    if (mb_strlen($password) < 8) {
        return 'Şifre en az 8 karakter olmalı.';
    }
    if (mb_strlen($password) > 128) {
        return 'Şifre en fazla 128 karakter olabilir.';
    }
    if (!preg_match('/[A-Za-zÇĞİÖŞÜçğıöşü]/u', $password) || !preg_match('/\d/', $password)) {
        return 'Şifre en az bir harf ve bir rakam içermeli.';
    }
    return null;
}

/* ---------------------------------------------------------------------------
 * Yetki kontrolleri
 * ------------------------------------------------------------------------- */
function current_user(): ?array
{
    if (empty($_SESSION['uid'])) {
        return null;
    }
    $user = db_one(
        'SELECT id, username, email, role, is_active, tutorial_done, created_at, last_login_at, password_hash
         FROM users WHERE id = ?',
        [$_SESSION['uid']]
    );
    if (!$user || !(int) $user['is_active']) {
        unset($_SESSION['uid']);
        return null;
    }
    // Şifre değiştiyse (kullanıcı değiştirdi ya da yönetici sıfırladı) diğer cihazlardaki
    // açık oturumlar geçersiz olur: çalınan bir oturum şifre değişince işe yaramaz.
    $fp = password_fingerprint($user['password_hash']);
    if (!isset($_SESSION['pwfp'])) {
        $_SESSION['pwfp'] = $fp;                // bu sürümden önce açılmış oturumlar
    } elseif (!hash_equals($_SESSION['pwfp'], $fp)) {
        unset($_SESSION['uid'], $_SESSION['pwfp']);
        return null;
    }
    unset($user['password_hash']);
    return $user;
}

/** Şifre özetinin özeti: oturumda saklanır, şifrenin kendisi ya da hash'i saklanmaz */
function password_fingerprint(string $hash): string
{
    return hash('sha256', 'akbaba-oturum|' . $hash);
}

/**
 * Oturum açıkken şifre isteyen işlemler (şifre değiştirme, hesap silme) için
 * deneme sınırı: 15 dakikada 5 hatalı denemeden sonra geçici olarak durur.
 */
function guard_password_attempts(int $userId): void
{
    $row = db_one(
        'SELECT COUNT(*) AS n FROM login_attempts WHERE identifier = ? AND success = 0 AND created_at > NOW() - INTERVAL 15 MINUTE',
        ['sifre:' . $userId]
    );
    if ((int) $row['n'] >= 5) {
        fail('Çok fazla hatalı şifre denemesi. 15 dakika sonra tekrar deneyin.', 429);
    }
}

function record_password_attempt(int $userId, bool $ok): void
{
    db_run(
        'INSERT INTO login_attempts (identifier, ip_address, success) VALUES (?, ?, ?)',
        ['sifre:' . $userId, client_ip(), $ok ? 1 : 0]
    );
}

function require_user(): array
{
    $user = current_user();
    if (!$user) {
        fail('Oturum açmanız gerekiyor.', 401);
    }
    return $user;
}

function require_admin(): array
{
    $user = require_user();
    if ($user['role'] !== 'admin') {
        fail('Bu alan yalnızca yöneticiler içindir.', 403);
    }
    return $user;
}

/** Oturumdaki kullanıcının şirketi; yoksa 409 döner (önce şirket kurulumu) */
function require_company(array $user): array
{
    $company = db_one('SELECT id, code, name, critical_limit FROM companies WHERE user_id = ?', [$user['id']]);
    if (!$company) {
        fail('Önce şirket bilgilerinizi tamamlayın.', 409, ['needs' => 'company']);
    }
    return $company;
}

/* ---------------------------------------------------------------------------
 * Ortak satır biçimlendiricileri (tipleri düzelt)
 * ------------------------------------------------------------------------- */
function product_out(array $p): array
{
    return [
        'id' => (int) $p['id'],
        'code' => $p['code'],
        'name' => $p['name'],
        'category' => $p['category'],
        'location' => $p['location'],
        'quantity' => (int) $p['quantity'],
        'unit' => $p['unit'],
        'unitPrice' => (float) $p['unit_price'],
        'taxRate' => (float) $p['tax_rate'],
        'createdAt' => $p['created_at'],
        'updatedAt' => $p['updated_at'],
    ];
}

function movement_out(array $m): array
{
    return [
        'id' => (int) $m['id'],
        'productId' => $m['product_id'] === null ? null : (int) $m['product_id'],
        'code' => $m['product_code'],
        'name' => $m['product_name'],
        'type' => $m['type'],
        'quantity' => (int) $m['quantity'],
        'balance' => (int) $m['balance_after'],
        'note' => $m['note'],
        'createdAt' => $m['created_at'],
    ];
}

function shipment_out(array $s): array
{
    return [
        'id' => (int) $s['id'],
        'carrier' => $s['carrier'],
        'trackingNo' => $s['tracking_no'],
        'direction' => $s['direction'],
        'status' => $s['status'],
        'note' => $s['note'],
        'createdAt' => $s['created_at'],
    ];
}

function company_out(array $c): array
{
    $hasLogo = !empty($c['logo_mime']);
    return [
        'id' => (int) $c['id'],
        'code' => $c['code'],
        'name' => $c['name'],
        'criticalLimit' => (int) $c['critical_limit'],
        'logoUrl' => $hasLogo
            ? 'api/logo.php?c=' . (int) $c['id'] . '&v=' . strtotime((string) $c['logo_updated_at'])
            : null,
        'createdAt' => $c['created_at'],
    ];
}

/* ---------------------------------------------------------------------------
 * Profil fotoğrafı (api/avatar.php)
 * ------------------------------------------------------------------------- */
const AVATAR_TABLE_SQL = 'CREATE TABLE IF NOT EXISTS user_avatars (
  user_id     INT UNSIGNED NOT NULL,
  image       MEDIUMBLOB   NOT NULL,
  mime        VARCHAR(40)  NOT NULL,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_avatars_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

/** Tablo yoksa oluştur (canlı sunucuda elle SQL çalıştırmak gerekmesin) */
function ensure_avatar_table(): void
{
    db()->exec(AVATAR_TABLE_SQL);
}

/** Fotoğraf adresi (sürümlü) ya da fotoğraf yoksa null */
function avatar_url(int $userId): ?string
{
    try {
        $row = db_one('SELECT updated_at FROM user_avatars WHERE user_id = ?', [$userId]);
    } catch (PDOException $e) {
        return null;                            // tablo henüz oluşmadı
    }
    return $row ? 'api/avatar.php?u=' . $userId . '&v=' . strtotime((string) $row['updated_at']) : null;
}

/** Hareket defterine kayıt düş */
function log_movement(int $companyId, ?int $productId, string $code, string $name, string $type, int $qty, int $balance, ?string $note, int $userId): void
{
    db_run(
        'INSERT INTO stock_movements (company_id, product_id, product_code, product_name, type, quantity, balance_after, note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [$companyId, $productId, $code, $name, $type, $qty, $balance, $note ?: null, $userId]
    );
}

/** Formdan gelen ürün alanlarını doğrula (products.php ve admin.php ortak kullanır) */
function product_fields(): array
{
    $f = [
        'code' => mb_strtoupper(str_in('code', 32)),
        'name' => str_in('name', 160),
        'category' => str_in('category', 60),
        'location' => mb_strtoupper(str_in('location', 40)),
        'unit' => str_in('unit', 16),
        'unit_price' => round(float_in('unitPrice'), 2),
        'tax_rate' => float_in('taxRate', 20),
    ];
    if (!preg_match('/^[A-Z0-9ÇĞİÖŞÜ._\-\/]{2,32}$/u', $f['code'])) {
        fail('Ürün kodu 2-32 karakter olmalı (harf, rakam, - . _ /).', 422, ['field' => 'code']);
    }
    if (mb_strlen($f['name']) < 2) {
        fail('Ürün adı gerekli.', 422, ['field' => 'name']);
    }
    if (!in_array($f['category'], CATEGORIES, true)) {
        fail('Geçersiz kategori.', 422, ['field' => 'category']);
    }
    if ($f['location'] === '') {
        fail('Raf / konum gerekli.', 422, ['field' => 'location']);
    }
    if (!in_array($f['unit'], UNITS, true)) {
        fail('Geçersiz birim.', 422, ['field' => 'unit']);
    }
    if ($f['unit_price'] < 0 || $f['unit_price'] > 9999999999) {
        fail('Fiyat geçersiz.', 422, ['field' => 'unitPrice']);
    }
    if (!in_array((int) $f['tax_rate'], TAX_RATES, true)) {
        fail('KDV oranı 0, 1, 10 veya 20 olmalı.', 422, ['field' => 'taxRate']);
    }
    return $f;
}

const CATEGORIES = ['Kablo & Tel', 'Aydınlatma', 'Şalt Malzeme', 'Hırdavat', 'Genel Depo'];
const UNITS = ['Adet', 'Metre', 'Koli', 'Paket', 'Kg', 'Litre'];
const TAX_RATES = [0, 1, 10, 20];
const CARRIERS = ['Aras Kargo', 'Yurtiçi Kargo', 'MNG Kargo', 'PTT Kargo', 'Sürat Kargo', 'Trendyol Express', 'Hepsijet', 'Sendeo', 'Kolay Gelsin'];
