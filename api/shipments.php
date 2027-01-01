<?php
/**
 * AKBABA DEPO - KARGO KAYITLARI
 *   GET  shipments.php
 *   POST shipments.php?action=create  → { carrier, trackingNo, direction, note? }
 *   POST shipments.php?action=status  → { id, status }
 *   POST shipments.php?action=delete  → { id }
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();
$company = require_company($user);
$companyId = (int) $company['id'];

function find_shipment(int $companyId, int $id): array
{
    $s = db_one('SELECT * FROM shipments WHERE id = ? AND company_id = ?', [$id, $companyId]);
    if (!$s) {
        fail('Kargo kaydı bulunamadı.', 404);
    }
    return $s;
}

switch (action()) {

    case '':
        $rows = db_all('SELECT * FROM shipments WHERE company_id = ? ORDER BY created_at DESC, id DESC', [$companyId]);
        respond(['shipments' => array_map('shipment_out', $rows), 'carriers' => CARRIERS]);

    case 'create':
        require_post();
        $carrier = str_in('carrier', 40);
        $tracking = mb_strtoupper(preg_replace('/\s+/', '', str_in('trackingNo', 60)));
        $direction = str_in('direction', 10);
        if (!in_array($carrier, CARRIERS, true)) {
            fail('Kargo firması seçin.', 422, ['field' => 'carrier']);
        }
        if (!preg_match('/^[A-Z0-9\-]{5,60}$/', $tracking)) {
            fail('Takip numarası 5-60 karakter, yalnızca harf ve rakam olmalı.', 422, ['field' => 'trackingNo']);
        }
        if (!in_array($direction, ['giden', 'gelen'], true)) {
            $direction = 'giden';
        }
        db_run(
            'INSERT INTO shipments (company_id, carrier, tracking_no, direction, note) VALUES (?, ?, ?, ?, ?)',
            [$companyId, $carrier, $tracking, $direction, str_in('note', 255) ?: null]
        );
        respond(['shipment' => shipment_out(find_shipment($companyId, (int) db()->lastInsertId()))], 201);

    case 'status':
        require_post();
        $s = find_shipment($companyId, int_in('id'));
        $status = str_in('status', 20);
        if (!in_array($status, ['hazirlaniyor', 'yolda', 'teslim'], true)) {
            fail('Geçersiz durum.', 422);
        }
        db_run('UPDATE shipments SET status = ? WHERE id = ?', [$status, $s['id']]);
        respond(['shipment' => shipment_out(find_shipment($companyId, (int) $s['id']))]);

    case 'delete':
        require_post();
        $s = find_shipment($companyId, int_in('id'));
        db_run('DELETE FROM shipments WHERE id = ?', [$s['id']]);
        respond(['deleted' => (int) $s['id']]);

    default:
        fail('Bilinmeyen işlem.', 404);
}
