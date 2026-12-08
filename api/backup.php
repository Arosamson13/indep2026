<?php
/**
 * INDEP 2026 - Automated Daily Backup & Server Storage Monitor
 */

declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';

function getBackupDir(): string {
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'backups';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    $htaccess = $dir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($htaccess)) {
        @file_put_contents($htaccess, "Options -Indexes\n<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n");
    }
    return $dir;
}

function buildFullBackupPayload(PDO $pdo): array {
    $collections = [];
    $stmt = $pdo->query('SELECT collection_key, payload, updated_at FROM indep_collections');
    foreach ($stmt->fetchAll() as $row) {
        $decoded = json_decode((string)$row['payload'], true);
        $collections[$row['collection_key']] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : $row['payload'];
    }
    return [
        'generated_at' => date('c'),
        'database' => DB_NAME,
        'collections' => $collections
    ];
}

function ensureDailyAutoBackup(PDO $pdo, bool $force = false): ?string {
    $dir = getBackupDir();
    $file = $dir . DIRECTORY_SEPARATOR . 'auto_backup_' . date('Y-m-d') . '.json';
    if ($force || !file_exists($file)) {
        $payload = buildFullBackupPayload($pdo);
        @file_put_contents($file, json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        // Keep last 14 daily backups
        $files = glob($dir . DIRECTORY_SEPARATOR . 'auto_backup_*.json') ?: [];
        rsort($files);
        foreach (array_slice($files, 14) as $old) {
            @unlink($old);
        }
    }
    return file_exists($file) ? basename($file) : null;
}

function dirSizeBytes(string $path): int {
    if (!is_dir($path)) return 0;
    $size = 0;
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($path, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $file) {
        if ($file->isFile()) $size += $file->getSize();
    }
    return $size;
}

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'backup.php') {
    $action = $_GET['action'] ?? 'status';
    try {
        $pdo = IndepDB::connect();
        if ($action === 'download') {
            $payload = buildFullBackupPayload($pdo);
            indepWriteDbAuditLog($pdo, 'backup_download', null, 'Downloaded full JSON backup', 'success', 'Administrator');
            $fname = 'indep2026-backup-' . date('Y-m-d_H-i') . '.json';
            header('Content-Type: application/json; charset=utf-8');
            header('Content-Disposition: attachment; filename="' . $fname . '"');
            echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($action === 'run') {
            $latest = ensureDailyAutoBackup($pdo, true);
            indepWriteDbAuditLog($pdo, 'backup_run', null, "Manual auto-backup: " . ($latest ?? 'none'), 'success', 'Administrator');
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => true, 'backup_file' => $latest]);
            exit;
        }

        header('Content-Type: application/json; charset=utf-8');
        $rootDir = dirname(__DIR__);
        $free = @disk_free_space($rootDir);
        $total = @disk_total_space($rootDir);
        $uploadsBytes = dirSizeBytes($rootDir . DIRECTORY_SEPARATOR . 'uploads');
        $backupDir = getBackupDir();
        $backups = glob($backupDir . DIRECTORY_SEPARATOR . 'auto_backup_*.json') ?: [];
        rsort($backups);

        echo json_encode([
            'success' => true,
            'disk_free_mb' => $free !== false ? round($free / (1024 * 1024), 1) : null,
            'disk_total_mb' => $total !== false ? round($total / (1024 * 1024), 1) : null,
            'uploads_mb' => round($uploadsBytes / (1024 * 1024), 2),
            'backup_count' => count($backups),
            'latest_backup' => isset($backups[0]) ? basename($backups[0]) : null
        ]);
    } catch (Throwable $e) {
        http_response_code(503);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}
