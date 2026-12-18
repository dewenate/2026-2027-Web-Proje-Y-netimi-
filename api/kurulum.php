<?php
/**
 * AKBABA DEPO - TEK SEFERLİK KURULUM
 * 1. Tablolar yoksa sql/schema.sql dosyasını çalıştırır.
 * 2. Henüz yönetici yoksa admin kullanıcı adı / e-posta / şifre belirlemenizi ister.
 * Bir admin oluşturulduktan sonra bu sayfa kendini kilitler.
 */

require __DIR__ . '/_bootstrap.php';
header('Content-Type: text/html; charset=utf-8');

$messages = [];
$errors = [];

// 1) Tablolar
$hasTables = (bool) db_one("SHOW TABLES LIKE 'users'");
if (!$hasTables) {
    $sql = file_get_contents(__DIR__ . '/../sql/schema.sql');
    $sql = preg_replace('/^\s*--.*$/m', '', $sql);           // yorum satırlarını at
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
        db()->exec($statement);
    }
    $messages[] = 'Veritabanı tabloları oluşturuldu.';
}

$adminExists = (bool) db_one("SELECT id FROM users WHERE role = 'admin' LIMIT 1");

// 2) Admin oluşturma
if (!$adminExists && method() === 'POST') {
    if (!hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''))) {
        $errors[] = 'Oturum doğrulaması başarısız, sayfayı yenileyin.';
    } else {
        $username = trim((string) ($_POST['username'] ?? ''));
        $email = mb_strtolower(trim((string) ($_POST['email'] ?? '')));
        $password = (string) ($_POST['password'] ?? '');

        if (!preg_match('/^[A-Za-z0-9_.]{3,32}$/', $username)) {
            $errors[] = 'Kullanıcı adı 3-32 karakter; harf, rakam, nokta, alt çizgi.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Geçerli bir e-posta girin.';
        }
        if (mb_strlen($password) < 10 || !preg_match('/\d/', $password) || !preg_match('/[A-Za-z]/', $password)) {
            $errors[] = 'Yönetici şifresi en az 10 karakter olmalı, harf ve rakam içermeli.';
        }
        if (!$errors && db_one('SELECT id FROM users WHERE username = ? OR email = ?', [$username, $email])) {
            $errors[] = 'Bu kullanıcı adı veya e-posta zaten kayıtlı.';
        }
        if (!$errors) {
            db_run(
                "INSERT INTO users (username, email, password_hash, role, tutorial_done) VALUES (?, ?, ?, 'admin', 1)",
                [$username, $email, make_hash($password)]
            );
            $adminExists = true;
            $messages[] = 'Yönetici hesabı oluşturuldu. Artık ana sayfadan bu bilgilerle giriş yapabilirsiniz.';
        }
    }
}

$e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
?>
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Akbaba Depo · Kurulum</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #15120f; color: #f3eee8;
           font: 100%/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
    main { width: min(420px, 92vw); background: #221d19; border: 1px solid #3a322c; border-radius: 18px; padding: 32px; }
    h1 { font-size: 1.35rem; letter-spacing: -0.01em; margin: 0 0 4px; }
    p { color: #b9ada2; margin: 0 0 20px; font-size: .92rem; }
    label { display: block; font-size: .8rem; color: #b9ada2; margin: 14px 0 6px; }
    input { width: 100%; box-sizing: border-box; padding: 11px 12px; border-radius: 10px; border: 1px solid #3a322c;
            background: #15120f; color: inherit; font: inherit; }
    input:focus { outline: 2px solid #e0503f; outline-offset: 1px; }
    button { margin-top: 22px; width: 100%; padding: 12px; border: 0; border-radius: 10px; background: #e0503f; color: #fff;
             font: inherit; font-weight: 600; cursor: pointer; }
    .msg { background: #1f3326; color: #a7e3b6; padding: 10px 12px; border-radius: 10px; margin-bottom: 10px; font-size: .9rem; }
    .err { background: #3a1f1c; color: #f3b1a8; padding: 10px 12px; border-radius: 10px; margin-bottom: 10px; font-size: .9rem; }
    a { color: #f08a7c; }
  </style>
</head>
<body>
  <main>
    <h1>Akbaba Depo kurulumu</h1>
    <?php foreach ($messages as $m): ?><div class="msg"><?= $e($m) ?></div><?php endforeach; ?>
    <?php foreach ($errors as $m): ?><div class="err"><?= $e($m) ?></div><?php endforeach; ?>

    <?php if ($adminExists): ?>
      <p>Kurulum tamamlanmış. Bu sayfa kilitli; yeni yönetici buradan eklenemez.</p>
      <a href="../">Panele git →</a>
    <?php else: ?>
      <p>Yönetici hesabını belirleyin. Bu hesapla giriş yapınca doğrudan admin paneli açılır.</p>
      <form method="post" autocomplete="off">
        <input type="hidden" name="csrf" value="<?= $e($_SESSION['csrf']) ?>">
        <label for="u">Yönetici kullanıcı adı</label>
        <input id="u" name="username" required minlength="3" maxlength="32" value="<?= $e($_POST['username'] ?? '') ?>">
        <label for="m">E-posta</label>
        <input id="m" name="email" type="email" required value="<?= $e($_POST['email'] ?? '') ?>">
        <label for="p">Şifre (en az 10 karakter)</label>
        <input id="p" name="password" type="password" required minlength="10" autocomplete="new-password">
        <button type="submit">Yöneticiyi oluştur</button>
      </form>
    <?php endif; ?>
  </main>
</body>
</html>
