<?php
/**
 * AKBABA DEPO - YÖNETİCİ (ADMIN) API
 *   GET  admin.php?action=overview         → genel sayılar + tüm şirketler
 *   GET  admin.php?action=company&id=N     → şirket detayı: ürünler, hareketler, kargolar
 *   POST admin.php?action=reset_password   → { userId } geçici şifre üretir (bir kez gösterilir)
 *   POST admin.php?action=toggle_active    → { userId } hesabı durdur / aç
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

        respond([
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

    default:
        fail('Bilinmeyen işlem.', 404);
}
