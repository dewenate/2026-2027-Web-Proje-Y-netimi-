<?php
/**
 * AKBABA DEPO - ŞİRKET LOGOSU
 *   GET logo.php?c=ŞİRKET_ID
 * Yalnızca şirketin sahibi veya yönetici görebilir.
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();
$companyId = (int) ($_GET['c'] ?? 0);

$row = db_one('SELECT user_id, logo, logo_mime FROM companies WHERE id = ?', [$companyId]);
if (!$row || empty($row['logo_mime'])) {
    fail('Logo bulunamadı.', 404);
}
if ($user['role'] !== 'admin' && (int) $row['user_id'] !== (int) $user['id']) {
    fail('Bu logoya erişim yetkiniz yok.', 403);
}

header_remove('Cache-Control');
header('Content-Type: ' . $row['logo_mime']);
header('Content-Security-Policy: default-src \'none\'; sandbox');
header('Cache-Control: private, max-age=31536000, immutable'); // URL'de sürüm (v=) olduğu için güvenli
header('Content-Length: ' . strlen($row['logo']));
echo $row['logo'];
