<?php
/**
 * AKBABA DEPO - PROFİL FOTOĞRAFI
 *   GET  avatar.php?u=KULLANICI_ID       → görseli döndürür (kendisi veya yönetici)
 *   POST avatar.php?action=upload        → multipart/form-data, alan adı: avatar
 *   POST avatar.php?action=remove
 *
 * Fotoğraf tarayıcıda 512×512 kareye kırpılıp küçültülerek gönderilir;
 * sunucu yine de içeriğin gerçekten görsel olduğunu kontrol eder.
 * Tablo (user_avatars) ilk yüklemede kendiliğinden oluşturulur; canlı
 * veritabanında elle değişiklik gerekmez.
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();

switch (action()) {

    case '':
        $targetId = (int) ($_GET['u'] ?? 0);
        if ($user['role'] !== 'admin' && $targetId !== (int) $user['id']) {
            fail('Bu fotoğrafa erişim yetkiniz yok.', 403);
        }
        $row = null;
        try {
            $row = db_one('SELECT image, mime FROM user_avatars WHERE user_id = ?', [$targetId]);
        } catch (PDOException $e) {
            $row = null;                        // tablo henüz yok
        }
        if (!$row) {
            fail('Fotoğraf bulunamadı.', 404);
        }
        header_remove('Cache-Control');
        header('Content-Type: ' . $row['mime']);
        header('Content-Security-Policy: default-src \'none\'; sandbox');
        header('Cache-Control: private, max-age=31536000, immutable'); // URL'de sürüm (v=) var
        header('Content-Length: ' . strlen($row['image']));
        echo $row['image'];
        exit;

    case 'upload':
        require_post();
        $file = $_FILES['avatar'] ?? null;
        if (!$file || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            fail('Fotoğraf alınamadı.', 422);
        }
        if ($file['size'] > 1024 * 1024) {
            fail('Fotoğraf en fazla 1 MB olabilir.', 413);
        }

        // Uzantıya değil içeriğe bak; SVG kabul edilmez (içine betik gömülebilir)
        $allowed = ['image/png', 'image/jpeg', 'image/webp'];
        $info = @getimagesize($file['tmp_name']);
        $mime = class_exists('finfo')
            ? (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name'])
            : ($info['mime'] ?? '');
        if ($info === false || !in_array($mime, $allowed, true) || ($info['mime'] ?? '') !== $mime) {
            fail('Yalnızca PNG, JPG veya WEBP fotoğraf yükleyebilirsiniz.', 415);
        }
        if ($info[0] > 2048 || $info[1] > 2048) {
            fail('Fotoğraf boyutu çok büyük.', 413);
        }

        ensure_avatar_table();
        $st = db()->prepare(
            'INSERT INTO user_avatars (user_id, image, mime, updated_at) VALUES (?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE image = VALUES(image), mime = VALUES(mime), updated_at = NOW()'
        );
        $st->bindValue(1, (int) $user['id'], PDO::PARAM_INT);
        $st->bindValue(2, file_get_contents($file['tmp_name']), PDO::PARAM_LOB);
        $st->bindValue(3, $mime);
        $st->execute();

        respond(['avatarUrl' => avatar_url((int) $user['id'])]);

    case 'remove':
        require_post();
        try {
            db_run('DELETE FROM user_avatars WHERE user_id = ?', [$user['id']]);
        } catch (PDOException $e) {
            // tablo yoksa silinecek fotoğraf da yok
        }
        respond(['avatarUrl' => null]);

    default:
        fail('Bilinmeyen işlem.', 404);
}
