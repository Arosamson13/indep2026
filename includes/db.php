<?php
/**
 * INDEP 2026 - PDO Database Connection & Auto-Schema Helper
 */

declare(strict_types=1);

@ini_set('display_errors', '0');
require_once __DIR__ . '/db_config.php';

function indepGetClientIp(): string {
    $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (str_contains((string)$ip, ',')) {
        $ip = trim(explode(',', (string)$ip)[0]);
    }
    return mb_substr((string)$ip, 0, 64);
}

function indepWriteDbAuditLog(PDO $pdo, string $actionType, ?string $collectionKey = null, ?string $details = null, string $status = 'success', ?string $actor = null): void {
    try {
        $stmt = $pdo->prepare('INSERT INTO db_audit_logs (action_type, collection_key, actor, ip_address, user_agent, details, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            mb_substr($actionType, 0, 60),
            $collectionKey !== null ? mb_substr($collectionKey, 0, 64) : null,
            $actor !== null ? mb_substr($actor, 0, 150) : null,
            indepGetClientIp(),
            mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
            $details,
            mb_substr($status, 0, 30)
        ]);
    } catch (Throwable $e) {
        // Never break primary operation if audit insert fails
    }
}

class IndepDB {
    private static ?PDO $pdo = null;

    public static function connect(): PDO {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=%s',
            DB_HOST,
            DB_NAME,
            DB_CHARSET
        );

        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];

        self::$pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        self::ensureSchema(self::$pdo);
        return self::$pdo;
    }

    private static function ensureSchema(PDO $pdo): void {
        $schemaFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'schema.sql';
        if (file_exists($schemaFile)) {
            $sql = file_get_contents($schemaFile);
            if ($sql !== false) {
                $statements = array_filter(array_map('trim', explode(';', $sql)));
                foreach ($statements as $stmt) {
                    if ($stmt !== '' && !str_starts_with($stmt, '--')) {
                        $pdo->exec($stmt);
                    }
                }
                return;
            }
        }

        $pdo->exec("
            CREATE TABLE IF NOT EXISTS indep_collections (
                collection_key VARCHAR(64) NOT NULL PRIMARY KEY,
                payload LONGTEXT NOT NULL,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }
}
