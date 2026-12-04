<?php
/**
 * INDEP 2026 - Events API Endpoint
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$events = get_json_data('events.json');

$typeFilter = isset($_GET['type']) ? strtolower(trim((string)$_GET['type'])) : 'all';
$dateFilter = isset($_GET['date']) ? trim((string)$_GET['date']) : 'all';

if ($typeFilter !== 'all' || $dateFilter !== 'all') {
    $events = array_values(array_filter($events, function($item) use ($typeFilter, $dateFilter) {
        $matchesType = ($typeFilter === 'all') || (strtolower($item['type']) === $typeFilter);
        $matchesDate = ($dateFilter === 'all') || ($item['date'] === $dateFilter);
        return $matchesType && $matchesDate;
    }));
}

echo json_encode([
    'status' => 'success',
    'total' => count($events),
    'data' => $events
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
