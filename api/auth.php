<?php
/**
 * AKBABA DEPO - KİMLİK DOĞRULAMA
 *   GET  auth.php?action=me        → oturum durumu + CSRF anahtarı
 *   POST auth.php?action=register  → { username, email, password }
 *   POST auth.php?action=login     → { identifier (kullanıcı adı veya e-posta), password }
 *   POST auth.php?action=logout
 *   POST auth.php?action=tutorial  → eğitimi tamamlandı/atlandı olarak işaretle
 *   POST auth.php?action=password  → { current, next } şifre değiştir
 */

require __DIR__ . '/_bootstrap.php';

/** Oturum bilgisini (kullanıcı + şirket) istemciye uygun biçimde hazırla */
function session_payload(?array $user): array
{
    $out = ['csrf' => $_SESSION['csrf'], 'user' => null, 'company' => null];
    if (!$user) {
        return $out;
    }
    $out['user'] = [
        'id' => (int) $user['id'],
        'username' => $user['username'],
        'email' => $user['email'],
        'role' => $user['role'],
        'tutorialDone' => (bool) (int) $user['tutorial_done'],
        'avatarUrl' => avatar_url((int) $user['id']),
        'createdAt' => $user['created_at'],
        'lastLoginAt' => $user['last_login_at'],
    ];
    if ($user['role'] !== 'admin') {
        $company = db_one('SELECT * FROM companies WHERE user_id = ?', [$user['id']]);
        $out['company'] = $company ? company_out($company) : null;
    }
    return $out;
}

function start_session_for(int $userId): void
{
    session_regenerate_id(true);            // oturum sabitleme (fixation) saldırısına karşı
    $_SESSION['uid'] = $userId;
    $row = db_one('SELECT password_hash FROM users WHERE id = ?', [$userId]);
    $_SESSION['pwfp'] = password_fingerprint((string) ($row['password_hash'] ?? ''));
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

switch (action()) {

    case 'me':
        respond(session_payload(current_user()));

    case 'register':
        require_post();

        // Aynı IP'den saatte en fazla 5 kayıt
        $recent = db_one(
            "SELECT COUNT(*) AS n FROM login_attempts
             WHERE ip_address = ? AND identifier LIKE 'kayit:%' AND created_at > NOW() - INTERVAL 1 HOUR",
            [client_ip()]
        );
        if ((int) $recent['n'] >= 5) {
            fail('Çok fazla kayıt denemesi. Lütfen bir saat sonra tekrar deneyin.', 429);
        }

        $username = str_in('username', 40);
        $email = mb_strtolower(str_in('email', 190));
        $password = (string) (input()['password'] ?? '');

        if (!preg_match('/^[A-Za-z0-9_.]{3,32}$/', $username)) {
            fail('Kullanıcı adı 3-32 karakter olmalı; yalnızca harf, rakam, nokta ve alt çizgi.', 422, ['field' => 'username']);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            fail('Geçerli bir e-posta adresi girin.', 422, ['field' => 'email']);
        }
        if ($problem = password_problem($password)) {
            fail($problem, 422, ['field' => 'password']);
        }
        if (empty(input()['terms'])) {
            fail('Devam etmek için Kullanım Koşulları\'nı kabul edin.', 422, ['field' => 'terms']);
        }
        if (db_one('SELECT id FROM users WHERE username = ?', [$username])) {
            fail('Bu kullanıcı adı alınmış.', 409, ['field' => 'username']);
        }
        if (db_one('SELECT id FROM users WHERE email = ?', [$email])) {
            fail('Bu e-posta ile zaten bir hesap var.', 409, ['field' => 'email']);
        }

        db_run(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [$username, $email, make_hash($password)]
        );
        $userId = (int) db()->lastInsertId();
        db_run('INSERT INTO login_attempts (identifier, ip_address, success) VALUES (?, ?, 1)', ['kayit:' . $username, client_ip()]);
        db_run('UPDATE users SET last_login_at = NOW() WHERE id = ?', [$userId]);

        start_session_for($userId);
        respond(session_payload(current_user()), 201);

    case 'login':
        require_post();

        $identifier = mb_strtolower(str_in('identifier', 190));
        $password = (string) (input()['password'] ?? '');

        if ($identifier === '' || $password === '') {
            fail('Kullanıcı adı / e-posta ve şifre gerekli.', 422);
        }

        // KVKK saklama süresi: 90 günden eski giriş/kayıt denemeleri (IP adresi dahil) silinir
        db_run('DELETE FROM login_attempts WHERE created_at < NOW() - INTERVAL 90 DAY');

        // Kaba kuvvet koruması: 15 dakikada aynı hesaba 5, aynı IP'den 20 hatalı deneme
        $byIdent = db_one(
            'SELECT COUNT(*) AS n FROM login_attempts WHERE identifier = ? AND success = 0 AND created_at > NOW() - INTERVAL 15 MINUTE',
            [$identifier]
        );
        $byIp = db_one(
            'SELECT COUNT(*) AS n FROM login_attempts WHERE ip_address = ? AND success = 0 AND created_at > NOW() - INTERVAL 15 MINUTE',
            [client_ip()]
        );
        if ((int) $byIdent['n'] >= 5 || (int) $byIp['n'] >= 20) {
            fail('Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.', 429);
        }

        $user = db_one(
            'SELECT id, password_hash, is_active FROM users WHERE username = ? OR email = ? LIMIT 1',
            [$identifier, $identifier]
        );

        // Kullanıcı yoksa da sahte doğrulama yap: cevap süresinden hesap varlığı anlaşılmasın
        $hash = $user['password_hash'] ?? make_hash(bin2hex(random_bytes(8)));
        $valid = password_verify($password, $hash) && $user !== null;

        db_run(
            'INSERT INTO login_attempts (identifier, ip_address, success) VALUES (?, ?, ?)',
            [$identifier, client_ip(), $valid ? 1 : 0]
        );

        if (!$valid) {
            fail('Kullanıcı adı / e-posta veya şifre hatalı.', 401);
        }
        if (!(int) $user['is_active']) {
            fail('Hesabınız yönetici tarafından durdurulmuş.', 403);
        }

        // Algoritma güçlendiyse (ör. bcrypt → Argon2id) şifreyi sessizce yeniden hashle
        if (password_needs_rehash($user['password_hash'], hash_algo(), hash_options())) {
            db_run('UPDATE users SET password_hash = ? WHERE id = ?', [make_hash($password), $user['id']]);
        }
        db_run('UPDATE users SET last_login_at = NOW() WHERE id = ?', [$user['id']]);

        start_session_for((int) $user['id']);
        respond(session_payload(current_user()));

    case 'logout':
        require_post();
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(session_payload(null));

    case 'tutorial':
        require_post();
        $user = require_user();
        db_run('UPDATE users SET tutorial_done = ? WHERE id = ?', [int_in('done', 1) ? 1 : 0, $user['id']]);
        respond(session_payload(current_user()));

    case 'password':
        require_post();
        $user = require_user();
        $current = (string) (input()['current'] ?? '');
        $next = (string) (input()['next'] ?? '');
        guard_password_attempts((int) $user['id']);
        $row = db_one('SELECT password_hash FROM users WHERE id = ?', [$user['id']]);
        $valid = password_verify($current, $row['password_hash']);
        record_password_attempt((int) $user['id'], $valid);
        if (!$valid) {
            fail('Mevcut şifre hatalı.', 422, ['field' => 'current']);
        }
        if ($problem = password_problem($next)) {
            fail($problem, 422, ['field' => 'next']);
        }
        $newHash = make_hash($next);
        db_run('UPDATE users SET password_hash = ? WHERE id = ?', [$newHash, $user['id']]);
        // Bu oturum açık kalır, diğer cihazlardaki oturumlar kapanır
        session_regenerate_id(true);
        $_SESSION['pwfp'] = password_fingerprint($newHash);
        respond(['message' => 'Şifreniz güncellendi. Diğer cihazlardaki oturumlar kapatıldı.']);

    case 'delete_account':
        // KVKK m.7 / m.11: kullanıcı hesabını ve tüm verilerini kendisi silebilir.
        // users satırı silinince şirket, ürünler, hareketler, kargolar ve profil fotoğrafı
        // veritabanındaki ON DELETE CASCADE kuralıyla birlikte silinir.
        require_post();
        $user = require_user();
        if ($user['role'] === 'admin') {
            fail('Yönetici hesabı buradan silinemez.', 403);
        }
        guard_password_attempts((int) $user['id']);
        $row = db_one('SELECT password_hash FROM users WHERE id = ?', [$user['id']]);
        $valid = password_verify((string) (input()['password'] ?? ''), $row['password_hash']);
        record_password_attempt((int) $user['id'], $valid);
        if (!$valid) {
            fail('Şifre hatalı.', 422, ['field' => 'password']);
        }
        db_run('DELETE FROM users WHERE id = ?', [$user['id']]);
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(session_payload(null));

    default:
        fail('Bilinmeyen işlem.', 404);
}
