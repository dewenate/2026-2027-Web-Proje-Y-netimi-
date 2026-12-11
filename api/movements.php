<?php
/**
 * AKBABA DEPO - STOK HAREKETLERİ (GİRİŞ / ÇIKIŞ DEFTERİ)
 *   GET movements.php?limit=300
 */

require __DIR__ . '/_bootstrap.php';

$user = require_user();
$company = require_company($user);

$limit = max(1, min(1000, (int) ($_GET['limit'] ?? 300)));
$rows = db_all(
    'SELECT * FROM stock_movements WHERE company_id = ? ORDER BY created_at DESC, id DESC LIMIT ' . $limit,
    [$company['id']]
);

respond(['movements' => array_map('movement_out', $rows)]);
