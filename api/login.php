<?php
/**
 * INDEP 2026 - Authentication API Endpoint
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

$contentType = $_SERVER['CONTENT_TYPE'] ?? '';

if (str_contains($contentType, 'application/json')) {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true) ?? [];
    $username = $input['username'] ?? '';
    $password = $input['password'] ?? '';
    $role = $input['role'] ?? 'admin';
} else {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';
    $role = $_POST['role'] ?? 'admin';
}

$result = AuthService::authenticate((string)$username, (string)$password, (string)$role);

if (!$result['success']) {
    http_response_code(401);
} else {
    $result['redirect'] = ($role === 'admin') ? 'admin-dashboard.html' : 'dept-dashboard.html';
}

echo json_encode($result);
