<?php
/**
 * AKBABA DEPO - ŞİRKET PROFİLİ
 *   GET  company.php                      → kendi şirketin
 *   POST company.php?action=save          → { name, criticalLimit? }  (yoksa oluşturur)
 *   POST company.php?action=logo          → multipart/form-data, alan adı: logo
 *   POST company.php?action=remove_logo
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();
if ($user['role'] === 'admin') {
    fail('Yönetici hesabının şirket profili yoktur.', 403);
}

function load_company(int $userId): ?array
{
    return db_one('SELECT * FROM companies WHERE user_id = ?', [$userId]);
}

/** Benzersiz şirket kodu üret: SRK-123456 */
function new_company_code(): string
{
    do {
        $code = 'SRK-' . random_int(100000, 999999);
    } while (db_one('SELECT id FROM companies WHERE code = ?', [$code]));
    return $code;
}

switch (action()) {

    case '':
        $c = load_company((int) $user['id']);
        respond(['company' => $c ? company_out($c) : null]);

    case 'save':
        require_post();
        $name = preg_replace('/\s+/u', ' ', str_in('name', 120));
        if (mb_strlen($name) < 2) {
            fail('Şirket adı en az 2 karakter olmalı.', 422, ['field' => 'name']);
        }
        $limit = max(0, min(100000, int_in('criticalLimit', 10)));

        $c = load_company((int) $user['id']);
        if ($c) {
            db_run('UPDATE companies SET name = ?, critical_limit = ? WHERE id = ?', [$name, $limit, $c['id']]);
        } else {
            db_run(
                'INSERT INTO companies (user_id, code, name, critical_limit) VALUES (?, ?, ?, ?)',
                [$user['id'], new_company_code(), $name, $limit]
            );
        }
        respond(['company' => company_out(load_company((int) $user['id']))]);

    case 'logo':
        require_post();
        $c = load_company((int) $user['id']);
        if (!$c) {
            fail('Önce şirket adını kaydedin.', 409);
        }
        $file = $_FILES['logo'] ?? null;
        if (!$file || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            fail('Logo dosyası alınamadı.', 422);
        }
        if ($file['size'] > 1024 * 1024) {
            fail('Logo en fazla 1 MB olabilir.', 413);
        }

        // Dosya uzantısına değil, içeriğin gerçek türüne bak. SVG kabul edilmez
        // (içine betik gömülebildiği için).
        $allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
        $info = @getimagesize($file['tmp_name']);
        // fileinfo eklentisi varsa onunla, yoksa (aaPanel'de çoğu zaman kurulu gelmez)
        // görselin kendi başlığından tür okunur
        $mime = class_exists('finfo')
            ? (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name'])
            : ($info['mime'] ?? '');
        if ($info === false || !in_array($mime, $allowed, true) || ($info['mime'] ?? '') !== $mime) {
            fail('Yalnızca PNG, JPG, WEBP veya GIF görsel yükleyebilirsiniz.', 415);
        }

        $st = db()->prepare('UPDATE companies SET logo = ?, logo_mime = ?, logo_updated_at = NOW() WHERE id = ?');
        $st->bindValue(1, file_get_contents($file['tmp_name']), PDO::PARAM_LOB);
        $st->bindValue(2, $mime);
        $st->bindValue(3, (int) $c['id'], PDO::PARAM_INT);
        $st->execute();

        respond(['company' => company_out(load_company((int) $user['id']))]);

    case 'remove_logo':
        require_post();
        db_run('UPDATE companies SET logo = NULL, logo_mime = NULL, logo_updated_at = NULL WHERE user_id = ?', [$user['id']]);
        $c = load_company((int) $user['id']);
        respond(['company' => $c ? company_out($c) : null]);

    default:
        fail('Bilinmeyen işlem.', 404);
}
