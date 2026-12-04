<?php
/**
 * INDEP 2026 - Global System Configuration
 * St. Joseph's College Annual Cultural Festival
 */

declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('APP_NAME', 'INDEP 2026');
define('COLLEGE_NAME', "St. Joseph's College (Autonomous)");
define('COLLEGE_LOCATION', 'Tiruchirappalli, Tamil Nadu, India');
define('APP_TAGLINE', 'Celebrate • Connect • Create');
define('APP_VERSION', '1.0.0-prod');

// Paths
define('BASE_PATH', dirname(__DIR__));
define('DATA_PATH', BASE_PATH . DIRECTORY_SEPARATOR . 'data');
define('ASSETS_PATH', BASE_PATH . DIRECTORY_SEPARATOR . 'assets');
define('IMG_PATH', BASE_PATH . DIRECTORY_SEPARATOR . 'Img');

// Contact details for festival organizers
define('CONTACT_EMAIL', 'indep2026@mail.sjctni.edu');
define('CONTACT_PHONE_1', '+91 431 4226436');
define('CONTACT_PHONE_2', '+91 94431 82901');
define('CONTACT_ADDRESS', 'Cultural Affairs Committee, St. Joseph\'s College, Tiruchirappalli - 620 002');

// Root Admin account (Department, Validator & Operator accounts are stored in MySQL)
$DEMO_USERS = [
    [
        'id' => 1,
        'username' => 'admin',
        'password' => 'indep@2026',
        'name' => 'Administrator',
        'role' => 'admin',
        'department' => 'Festival Central Administration'
    ]
];

// Helper to sanitize output
function e(string $string): string {
    return htmlspecialchars($string, ENT_QUOTES, 'UTF-8');
}

// Helper to read JSON data safely
function get_json_data(string $filename): array {
    $filePath = DATA_PATH . DIRECTORY_SEPARATOR . $filename;
    if (file_exists($filePath)) {
        $content = file_get_contents($filePath);
        $decoded = json_decode($content, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            return $decoded;
        }
    }
    return [];
}
