<?php
/**
 * AKBABA DEPO - ENVANTER (ÜRÜNLER)
 * Her sorgu oturumdaki kullanıcının şirketiyle sınırlıdır; başka şirketin
 * ürününe id tahmin ederek ulaşılamaz.
 *   GET  products.php                     → ürün listesi
 *   POST products.php?action=create       → yeni ürün (+ "yeni" hareketi)
 *   POST products.php?action=update       → { id, ...alanlar } bilgi düzenleme
 *   POST products.php?action=adjust       → { id, delta, note? } giriş / çıkış
 *   POST products.php?action=delete       → { id }
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();
$company = require_company($user);
$companyId = (int) $company['id'];

function find_product(int $companyId, int $id, bool $lock = false): array
{
    $p = db_one(
        'SELECT * FROM products WHERE id = ? AND company_id = ?' . ($lock ? ' FOR UPDATE' : ''),
        [$id, $companyId]
    );
    if (!$p) {
        fail('Ürün bulunamadı.', 404);
    }
    return $p;
}

switch (action()) {

    case '':
        $rows = db_all('SELECT * FROM products WHERE company_id = ? ORDER BY id', [$companyId]);
        respond([
            'products' => array_map('product_out', $rows),
            'criticalLimit' => (int) $company['critical_limit'],
        ]);

    case 'create':
        require_post();
        $f = product_fields();
        $qty = max(0, min(10000000, int_in('quantity', 0)));

        if (db_one('SELECT id FROM products WHERE company_id = ? AND code = ?', [$companyId, $f['code']])) {
            fail($f['code'] . ' kodlu ürün zaten kayıtlı.', 409, ['field' => 'code']);
        }

        db()->beginTransaction();
        db_run(
            'INSERT INTO products (company_id, code, name, category, location, quantity, unit, unit_price, tax_rate)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$companyId, $f['code'], $f['name'], $f['category'], $f['location'], $qty, $f['unit'], $f['unit_price'], $f['tax_rate']]
        );
        $id = (int) db()->lastInsertId();
        log_movement($companyId, $id, $f['code'], $f['name'], 'yeni', $qty, $qty, str_in('note', 255) ?: 'İlk stok girişi', (int) $user['id']);
        db()->commit();

        respond(['product' => product_out(find_product($companyId, $id))], 201);

    case 'update':
        require_post();
        $p = find_product($companyId, int_in('id'));
        $f = product_fields();
        if ($f['code'] !== $p['code'] && db_one('SELECT id FROM products WHERE company_id = ? AND code = ?', [$companyId, $f['code']])) {
            fail($f['code'] . ' kodlu başka bir ürün var.', 409, ['field' => 'code']);
        }
        db_run(
            'UPDATE products SET code = ?, name = ?, category = ?, location = ?, unit = ?, unit_price = ?, tax_rate = ?
             WHERE id = ? AND company_id = ?',
            [$f['code'], $f['name'], $f['category'], $f['location'], $f['unit'], $f['unit_price'], $f['tax_rate'], $p['id'], $companyId]
        );
        respond(['product' => product_out(find_product($companyId, (int) $p['id']))]);

    case 'adjust':
        require_post();
        $delta = int_in('delta');
        if ($delta === 0 || abs($delta) > 10000000) {
            fail('Geçerli bir miktar girin.', 422, ['field' => 'delta']);
        }

        db()->beginTransaction();
        $p = find_product($companyId, int_in('id'), true); // satırı kilitle: eşzamanlı işlemler çakışmasın
        $old = (int) $p['quantity'];
        $new = max(0, $old + $delta);
        $change = $new - $old;
        if ($change === 0) {
            db()->rollBack();
            fail('Stok zaten sıfır; daha fazla çıkış yapılamaz.', 422);
        }
        db_run('UPDATE products SET quantity = ? WHERE id = ?', [$new, $p['id']]);
        log_movement(
            $companyId, (int) $p['id'], $p['code'], $p['name'],
            $change > 0 ? 'giris' : 'cikis', abs($change), $new, str_in('note', 255), (int) $user['id']
        );
        db()->commit();

        respond(['product' => product_out(find_product($companyId, (int) $p['id']))]);

    case 'delete':
        require_post();
        db()->beginTransaction();
        $p = find_product($companyId, int_in('id'), true);
        log_movement($companyId, (int) $p['id'], $p['code'], $p['name'], 'silme', (int) $p['quantity'], 0, 'Ürün kartı silindi', (int) $user['id']);
        db_run('DELETE FROM products WHERE id = ? AND company_id = ?', [$p['id'], $companyId]);
        db()->commit();
        respond(['deleted' => product_out($p)]);

    default:
        fail('Bilinmeyen işlem.', 404);
}
