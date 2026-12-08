<?php
/**
 * INDEP 2026 - Submission File Upload Endpoint (PDF, MP3/WAV, MP4/WEBM)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'No valid file uploaded.']);
    exit;
}

$file = $_FILES['file'];
$originalName = basename((string)$file['name']);
$ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
$folder = ($_POST['folder'] ?? $_GET['folder'] ?? 'submissions') === 'gallery' ? 'gallery' : 'submissions';
$allowed = $folder === 'gallery'
    ? ['jpg', 'jpeg', 'png', 'webp', 'gif']
    : ['pdf', 'mp3', 'wav', 'ogg', 'mp4', 'webm', 'doc', 'docx'];

if (!in_array($ext, $allowed, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Unsupported file format.']);
    exit;
}

$subMaxMb = 10;
if ($folder !== 'gallery') {
    try {
        require_once __DIR__ . '/../includes/db.php';
        $pdo = IndepDB::connect();
        $stmt = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
        $stmt->execute([':k' => 'SETTINGS']);
        $rawSettings = $stmt->fetchColumn();
        if ($rawSettings) {
            $parsed = json_decode((string)$rawSettings, true);
            $fallbackMb = isset($parsed['maxSubmissionFileSizeMb']) ? (int)$parsed['maxSubmissionFileSizeMb'] : 10;
            $byFmt = (isset($parsed['maxSizeByFormat']) && is_array($parsed['maxSizeByFormat'])) ? $parsed['maxSizeByFormat'] : [];
            $cfgMb = isset($byFmt[$ext]) ? (int)$byFmt[$ext] : $fallbackMb;
            if ($cfgMb >= 1 && $cfgMb <= 100) {
                $subMaxMb = $cfgMb;
            }
        }
    } catch (Throwable $e) {
        $subMaxMb = 10;
    }
}

$maxBytes = ($folder === 'gallery') ? (5 * 1024 * 1024) : ($subMaxMb * 1024 * 1024);
if ($file['size'] > $maxBytes) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'File exceeds ' . ($folder === 'gallery' ? '5 MB' : ($subMaxMb . ' MB')) . ' limit.']);
    exit;
}

$uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $folder;
if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to create upload directory.']);
    exit;
}

$safeBase = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($originalName, PATHINFO_FILENAME));
$targetName = date('Ymd_His') . '_' . substr($safeBase, 0, 40) . '_' . bin2hex(random_bytes(3)) . '.' . $ext;
$targetPath = $uploadDir . DIRECTORY_SEPARATOR . $targetName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to save uploaded file.']);
    exit;
}

try {
    require_once __DIR__ . '/../includes/db.php';
    $pdoLog = IndepDB::connect();
    indepWriteDbAuditLog($pdoLog, 'file_upload', 'SUBMISSIONS', "Uploaded $originalName -> uploads/$folder/$targetName ($ext)", 'success');
} catch (Throwable $e) {}

echo json_encode([
    'success' => true,
    'url' => 'uploads/' . $folder . '/' . $targetName,
    'fileName' => $originalName,
    'ext' => $ext
]);
