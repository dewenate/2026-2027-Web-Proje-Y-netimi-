<?php
/**
 * AKBABA DEPO - YÖNETİCİ (ADMIN) API
 *   GET  admin.php?action=overview         → genel sayılar + tüm şirketler
 *   GET  admin.php?action=company&id=N     → şirket detayı: ürünler, hareketler, kargolar
 *   POST admin.php?action=reset_password   → { userId } geçici şifre üretir (bir kez gösterilir)
 *   POST admin.php?action=toggle_active    → { userId } hesabı durdur / aç
 *
 *   Kayıt yönetimi (CRUD) — tüm şirketlerin ürünleri:
 *   GET  admin.php?action=products         → tüm ürünler + şirket listesi
 *   POST admin.php?action=product_create   → { companyId, code, name, category, location, unit, quantity, unitPrice, taxRate }
 *   POST admin.php?action=product_update   → { id, ...aynı alanlar } (miktar değişirse hareket defterine yazılır)
 *   POST admin.php?action=product_delete   → { id }
 *   Değişiklikler aynı tabloya yazıldığı için kullanıcının panelinde anında görünür.
 */

require __DIR__ . '/_bootstrap.php';

$admin = require_admin();

/** Okunması kolay geçici şifre (karışan 0/O, 1/l gibi karakterler yok) */
function temp_password(int $length = 12): string
{
    $chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $out = '';
    for ($i = 0; $i < $length; $i++) {
        $out .= $chars[random_int(0, strlen($chars) - 1)];
    }
    // En az bir rakam garantisi (şifre kuralı)
    return $out . random_int(2, 9);
}

/** Ürün + şirket adı (yönetici tablosu için) */
function admin_product_out(array $p): array
{
    return product_out($p) + [
        'companyId' => (int) $p['company_id'],
        'companyName' => $p['company_name'],
        'companyCode' => $p['company_code'],
    ];
}

function admin_find_product(int $id, bool $lock = false): array
{
    $p = db_one(
        'SELECT p.*, c.name AS company_name, c.code AS company_code
         FROM products p JOIN companies c ON c.id = p.company_id
         WHERE p.id = ?' . ($lock ? ' FOR UPDATE' : ''),
        [$id]
    );
    if (!$p) {
        fail('Kayıt bulunamadı.', 404);
    }
    return $p;
}

/** Miktar alanı: zorunlu, 0 veya pozitif tam sayı */
function admin_quantity(): int
{
    $raw = input()['quantity'] ?? null;
    if ($raw === null || $raw === '' || !is_numeric($raw) || (int) $raw != $raw) {
        fail('Stok miktarı tam sayı olmalı.', 422, ['field' => 'quantity']);
    }
    $q = (int) $raw;
    if ($q < 0 || $q > 10000000) {
        fail('Stok miktarı 0 ile 10.000.000 arasında olmalı.', 422, ['field' => 'quantity']);
    }
    return $q;
}

switch (action()) {

    case 'overview':
        $totals = db_one(
            "SELECT
               (SELECT COUNT(*) FROM users WHERE role = 'user') AS users,
               (SELECT COUNT(*) FROM companies) AS companies,
               (SELECT COUNT(*) FROM products) AS products,
               (SELECT COALESCE(SUM(quantity * unit_price * (1 + tax_rate / 100)), 0) FROM products) AS stock_value,
               (SELECT COUNT(*) FROM stock_movements WHERE created_at > NOW() - INTERVAL 7 DAY) AS movements_7d,
               (SELECT COUNT(*) FROM shipments WHERE status <> 'teslim') AS open_shipments"
        );

        $rows = db_all(
            "SELECT u.id AS user_id, u.username, u.email, u.is_active, u.created_at AS registered_at, u.last_login_at,
                    c.id AS company_id, c.code, c.name, c.logo_mime, c.logo_updated_at, c.critical_limit,
                    (SELECT COUNT(*) FROM products p WHERE p.company_id = c.id) AS product_count,
                    (SELECT COALESCE(SUM(p.quantity * p.unit_price * (1 + p.tax_rate / 100)), 0) FROM products p WHERE p.company_id = c.id) AS stock_value,
                    (SELECT COUNT(*) FROM products p WHERE p.company_id = c.id AND p.quantity < c.critical_limit) AS critical_count,
                    (SELECT COALESCE(SUM(m.quantity), 0) FROM stock_movements m WHERE m.company_id = c.id AND m.type IN ('giris','yeni')) AS total_in,
                    (SELECT COALESCE(SUM(m.quantity), 0) FROM stock_movements m WHERE m.company_id = c.id AND m.type = 'cikis') AS total_out,
                    (SELECT MAX(m.created_at) FROM stock_movements m WHERE m.company_id = c.id) AS last_activity
             FROM users u
             LEFT JOIN companies c ON c.user_id = u.id
             WHERE u.role = 'user'
             ORDER BY u.created_at DESC"
        );

        $accounts = array_map(function (array $r) {
            return [
                'userId' => (int) $r['user_id'],
                'username' => $r['username'],
                'email' => $r['email'],
                'isActive' => (bool) (int) $r['is_active'],
                'registeredAt' => $r['registered_at'],
                'lastLoginAt' => $r['last_login_at'],
                'company' => $r['company_id'] === null ? null : [
                    'id' => (int) $r['company_id'],
                    'code' => $r['code'],
                    'name' => $r['name'],
                    'logoUrl' => $r['logo_mime'] ? 'api/logo.php?c=' . (int) $r['company_id'] . '&v=' . strtotime((string) $r['logo_updated_at']) : null,
                    'productCount' => (int) $r['product_count'],
                    'stockValue' => (float) $r['stock_value'],
                    'criticalCount' => (int) $r['critical_count'],
                    'totalIn' => (int) $r['total_in'],
                    'totalOut' => (int) $r['total_out'],
                    'lastActivity' => $r['last_activity'],
                ],
            ];
        }, $rows);

        // Son eklenen kayıtlar (tüm şirketler)
        $recent = db_all(
            'SELECT p.*, c.name AS company_name, c.code AS company_code
             FROM products p JOIN companies c ON c.id = p.company_id
             ORDER BY p.created_at DESC, p.id DESC LIMIT 6'
        );

        respond([
            'recent' => array_map('admin_product_out', $recent),
            'totals' => [
                'users' => (int) $totals['users'],
                'companies' => (int) $totals['companies'],
                'products' => (int) $totals['products'],
                'stockValue' => (float) $totals['stock_value'],
                'movements7d' => (int) $totals['movements_7d'],
                'openShipments' => (int) $totals['open_shipments'],
            ],
            'accounts' => $accounts,
        ]);

    case 'company':
        $id = (int) ($_GET['id'] ?? 0);
        $c = db_one(
            'SELECT c.*, u.username, u.email, u.is_active, u.last_login_at, u.created_at AS registered_at, u.id AS owner_id
             FROM companies c JOIN users u ON u.id = c.user_id WHERE c.id = ?',
            [$id]
        );
        if (!$c) {
            fail('Şirket bulunamadı.', 404);
        }
        respond([
            'company' => company_out($c) + [
                'owner' => [
                    'id' => (int) $c['owner_id'],
                    'username' => $c['username'],
                    'email' => $c['email'],
                    'isActive' => (bool) (int) $c['is_active'],
                    'lastLoginAt' => $c['last_login_at'],
                    'registeredAt' => $c['registered_at'],
                ],
            ],
            'products' => array_map('product_out', db_all('SELECT * FROM products WHERE company_id = ? ORDER BY code', [$id])),
            'movements' => array_map('movement_out', db_all('SELECT * FROM stock_movements WHERE company_id = ? ORDER BY created_at DESC, id DESC LIMIT 500', [$id])),
            'shipments' => array_map('shipment_out', db_all('SELECT * FROM shipments WHERE company_id = ? ORDER BY created_at DESC', [$id])),
        ]);

    case 'reset_password':
        require_post();
        $target = db_one("SELECT id, username FROM users WHERE id = ? AND role = 'user'", [int_in('userId')]);
        if (!$target) {
            fail('Kullanıcı bulunamadı.', 404);
        }
        $temp = temp_password();
        db_run('UPDATE users SET password_hash = ? WHERE id = ?', [make_hash($temp), $target['id']]);
        // Bu kullanıcının hatalı deneme kilidini de kaldır
        db_run('DELETE FROM login_attempts WHERE identifier = ? AND success = 0', [mb_strtolower($target['username'])]);
        respond(['username' => $target['username'], 'tempPassword' => $temp]);

    case 'toggle_active':
        require_post();
        $target = db_one("SELECT id, is_active FROM users WHERE id = ? AND role = 'user'", [int_in('userId')]);
        if (!$target) {
            fail('Kullanıcı bulunamadı.', 404);
        }
        $next = (int) $target['is_active'] ? 0 : 1;
        db_run('UPDATE users SET is_active = ? WHERE id = ?', [$next, $target['id']]);
        respond(['userId' => (int) $target['id'], 'isActive' => (bool) $next]);

    /* ---------------- Kayıt yönetimi (CRUD) ---------------- */

    case 'products':
        respond([
            'products' => array_map('admin_product_out', db_all(
                'SELECT p.*, c.name AS company_name, c.code AS company_code
                 FROM products p JOIN companies c ON c.id = p.company_id
                 ORDER BY p.id DESC'
            )),
            'companies' => array_map(fn ($c) => ['id' => (int) $c['id'], 'name' => $c['name'], 'code' => $c['code']],
                db_all('SELECT id, name, code FROM companies ORDER BY name')),
        ]);

    case 'product_create':
        require_post();
        $companyId = int_in('companyId');
        if (!db_one('SELECT id FROM companies WHERE id = ?', [$companyId])) {
            fail('Şirket seçin.', 422, ['field' => 'companyId']);
        }
        $f = product_fields();
        $qty = admin_quantity();
        if (db_one('SELECT id FROM products WHERE company_id = ? AND code = ?', [$companyId, $f['code']])) {
            fail($f['code'] . ' kodlu ürün bu şirkette zaten kayıtlı.', 409, ['field' => 'code']);
        }

        db()->beginTransaction();
        db_run(
            'INSERT INTO products (company_id, code, name, category, location, quantity, unit, unit_price, tax_rate)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$companyId, $f['code'], $f['name'], $f['category'], $f['location'], $qty, $f['unit'], $f['unit_price'], $f['tax_rate']]
        );
        $id = (int) db()->lastInsertId();
        log_movement($companyId, $id, $f['code'], $f['name'], 'yeni', $qty, $qty, 'Yönetici ekledi', (int) $admin['id']);
        db()->commit();
        respond(['product' => admin_product_out(admin_find_product($id))], 201);

    case 'product_update':
        require_post();
        $f = product_fields();
        $qty = admin_quantity();

        db()->beginTransaction();
        $p = admin_find_product(int_in('id'), true);
        $companyId = (int) $p['company_id'];
        if ($f['code'] !== $p['code'] && db_one('SELECT id FROM products WHERE company_id = ? AND code = ?', [$companyId, $f['code']])) {
            db()->rollBack();
            fail($f['code'] . ' kodlu başka bir ürün var.', 409, ['field' => 'code']);
        }
        db_run(
            'UPDATE products SET code = ?, name = ?, category = ?, location = ?, quantity = ?, unit = ?, unit_price = ?, tax_rate = ?
             WHERE id = ?',
            [$f['code'], $f['name'], $f['category'], $f['location'], $qty, $f['unit'], $f['unit_price'], $f['tax_rate'], $p['id']]
        );
        // Miktar değiştiyse kullanıcının hareket defterinde de görünsün
        $change = $qty - (int) $p['quantity'];
        if ($change !== 0) {
            log_movement($companyId, (int) $p['id'], $f['code'], $f['name'], $change > 0 ? 'giris' : 'cikis', abs($change), $qty, 'Yönetici düzeltmesi', (int) $admin['id']);
        }
        db()->commit();
        respond(['product' => admin_product_out(admin_find_product((int) $p['id']))]);

    case 'product_delete':
        require_post();
        db()->beginTransaction();
        $p = admin_find_product(int_in('id'), true);
        log_movement((int) $p['company_id'], (int) $p['id'], $p['code'], $p['name'], 'silme', (int) $p['quantity'], 0, 'Yönetici sildi', (int) $admin['id']);
        db_run('DELETE FROM products WHERE id = ?', [$p['id']]);
        db()->commit();
        respond(['deleted' => (int) $p['id']]);

    default:
        fail('Bilinmeyen işlem.', 404);
}
