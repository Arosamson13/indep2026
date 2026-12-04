<?php
/**
 * INDEP 2026 - Gallery API Endpoint
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$gallery = get_json_data('gallery.json');

echo json_encode([
    'status' => 'success',
    'total' => count($gallery),
    'data' => $gallery
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
