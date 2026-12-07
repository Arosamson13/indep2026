<?php
/**
 * INDEP 2026 - Real-Time MySQL Sync API (Relational Tables + Collection Cache)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/seed_data.php';
require_once __DIR__ . '/backup.php';

function ensureReferenceSeeded(PDO $pdo): void {
    $chk = $pdo->prepare('SELECT 1 FROM indep_collections WHERE collection_key = :k LIMIT 1');
    $chk->execute([':k' => 'REF_SEEDED_V3']);
    if ($chk->fetchColumn()) {
        return;
    }

    $insCol = $pdo->prepare('INSERT INTO indep_collections (collection_key, payload) VALUES (:k, :p) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
    $selCol = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');

    // Merge missing reference events & update accompanist/URL defaults
    $selCol->execute([':k' => 'EVENTS']);
    $rawEv = $selCol->fetchColumn();
    $curEvs = $rawEv ? (json_decode((string)$rawEv, true) ?: []) : [];
    $evIndexByName = [];
    foreach ($curEvs as $idx => $e) {
        $evIndexByName[strtolower(trim((string)($e['name'] ?? '')))] = $idx;
    }
    $evChanged = false;
    foreach (getIndepReferenceEvents() as $refEv) {
        $nm = strtolower(trim((string)$refEv['name']));
        if (!isset($evIndexByName[$nm])) {
            $curEvs[] = $refEv;
            $evIndexByName[$nm] = count($curEvs) - 1;
            $evChanged = true;
        } else {
            $idx = $evIndexByName[$nm];
            if (($refEv['id'] ?? '') === 'evt_off_13') {
                $curEvs[$idx]['docFormatRequired'] = 'URL';
                $evChanged = true;
            }
            if (!empty($refEv['accompanistsAllowed'])) {
                $curEvs[$idx]['minParticipants'] = $refEv['minParticipants'];
                $curEvs[$idx]['maxParticipants'] = $refEv['maxParticipants'];
                $curEvs[$idx]['accompanistsAllowed'] = true;
                $curEvs[$idx]['maxAccompanists'] = $refEv['maxAccompanists'];
                $evChanged = true;
            }
        }
    }
    if ($evChanged || !$rawEv) {
        $insCol->execute([':k' => 'EVENTS', ':p' => json_encode($curEvs, JSON_UNESCAPED_UNICODE)]);
        syncRelationalTable($pdo, 'EVENTS', $curEvs);
    }

    // Merge missing reference departments (preserving any existing departments)
    $selCol->execute([':k' => 'DEPARTMENTS']);
    $rawDept = $selCol->fetchColumn();
    $curDepts = $rawDept ? (json_decode((string)$rawDept, true) ?: []) : [];
    $existingUsers = array_flip(array_map(static fn($d) => strtolower(trim((string)($d['username'] ?? ''))), $curDepts));
    $deptAdded = false;
    foreach (getIndepReferenceDepartments() as $refDept) {
        $un = strtolower(trim((string)$refDept['username']));
        if (!isset($existingUsers[$un])) {
            $curDepts[] = $refDept;
            $existingUsers[$un] = true;
            $deptAdded = true;
        }
    }
    if ($deptAdded || !$rawDept) {
        $insCol->execute([':k' => 'DEPARTMENTS', ':p' => json_encode($curDepts, JSON_UNESCAPED_UNICODE)]);
        syncRelationalTable($pdo, 'DEPARTMENTS', $curDepts);
    }

    $insCol->execute([':k' => 'REF_SEEDED_V3', ':p' => 'true']);
}

$ALLOWED_KEYS = [
    'DEPARTMENTS',
    'EVENTS',
    'REGISTRATIONS',
    'SUBMISSIONS',
    'ANNOUNCEMENTS',
    'GALLERY',
    'STAFF_USERS',
    'ATTENDANCE',
    'NOTIFICATIONS',
    'ACTIVITIES',
    'SETTINGS',
    'JUDGE_RUBRICS',
    'JUDGE_SCORES'
];

$action = $_GET['action'] ?? '';

function syncRelationalTable(PDO $pdo, string $key, mixed $value): void {
    if (!is_array($value)) {
        return;
    }

    switch ($key) {
        case 'DEPARTMENTS':
            $pdo->exec('DELETE FROM departments');
            $stmt = $pdo->prepare('INSERT INTO departments (id, name, code, username, password, status, president_name, president_contact, secretary_name, secretary_contact, email, first_login) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $d) {
                $stmt->execute([
                    mb_substr((string)($d['id'] ?? ''), 0, 100),
                    mb_substr((string)($d['name'] ?? ''), 0, 255),
                    mb_substr((string)($d['code'] ?? ''), 0, 50),
                    mb_substr((string)($d['username'] ?? ''), 0, 100),
                    mb_substr((string)($d['tempPassword'] ?? $d['password'] ?? ''), 0, 255),
                    mb_substr((string)($d['status'] ?? 'active'), 0, 30),
                    $d['presidentName'] ?? null,
                    $d['presidentContact'] ?? null,
                    $d['secretaryName'] ?? null,
                    $d['secretaryContact'] ?? null,
                    $d['email'] ?? null,
                    !empty($d['firstLogin']) ? 1 : 0,
                ]);
            }
            break;

        case 'EVENTS':
            $pdo->exec('DELETE FROM events');
            $stmt = $pdo->prepare('INSERT INTO events (id, name, category, participation_type, event_date, event_time, venue, duration, min_participants, max_participants, doc_format_required, status, description, rules_json, form_fields_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $e) {
                $stmt->execute([
                    (string)($e['id'] ?? ''),
                    (string)($e['name'] ?? ''),
                    (string)($e['category'] ?? ''),
                    (string)($e['participationType'] ?? ''),
                    (string)($e['date'] ?? ''),
                    (string)($e['time'] ?? ''),
                    (string)($e['venue'] ?? ''),
                    $e['duration'] ?? null,
                    (int)($e['minParticipants'] ?? 1),
                    (int)($e['maxParticipants'] ?? 1),
                    $e['docFormatRequired'] ?? null,
                    (string)($e['status'] ?? 'active'),
                    $e['description'] ?? null,
                    json_encode($e['rules'] ?? [], JSON_UNESCAPED_UNICODE),
                    json_encode($e['formFields'] ?? [], JSON_UNESCAPED_UNICODE),
                ]);
            }
            break;

        case 'REGISTRATIONS':
            $pdo->exec('DELETE FROM registrations');
            $stmt = $pdo->prepare('INSERT INTO registrations (id, event_id, event_name, category, reg_type, team_name, department_id, department_name, reg_date, status, participants_json, accompanists_json, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $r) {
                $parts = $r['participants'] ?? $r['members'] ?? (isset($r['participant']) ? [$r['participant']] : []);
                $stmt->execute([
                    (string)($r['id'] ?? ''),
                    (string)($r['eventId'] ?? ''),
                    (string)($r['eventName'] ?? ''),
                    $r['category'] ?? null,
                    (string)($r['type'] ?? ''),
                    $r['teamName'] ?? null,
                    (string)($r['departmentId'] ?? ''),
                    (string)($r['departmentName'] ?? ''),
                    (string)($r['date'] ?? $r['submittedAt'] ?? ''),
                    (string)($r['status'] ?? 'Pending'),
                    json_encode($parts, JSON_UNESCAPED_UNICODE),
                    json_encode($r['accompanists'] ?? [], JSON_UNESCAPED_UNICODE),
                    $r['remarks'] ?? null,
                ]);
            }
            break;

        case 'SUBMISSIONS':
            $pdo->exec('DELETE FROM submissions');
            $stmt = $pdo->prepare('INSERT INTO submissions (id, registration_id, event_id, event_name, department_id, department_name, file_name, file_type, file_size, file_category, status, version, submitted_at, remarks, versions_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $s) {
                $stmt->execute([
                    (string)($s['id'] ?? ''),
                    $s['registrationId'] ?? null,
                    $s['eventId'] ?? null,
                    (string)($s['eventName'] ?? $s['event'] ?? ''),
                    $s['departmentId'] ?? null,
                    (string)($s['departmentName'] ?? $s['department'] ?? ''),
                    (string)($s['fileName'] ?? ''),
                    $s['fileType'] ?? null,
                    $s['fileSize'] ?? null,
                    $s['fileCategory'] ?? $s['format'] ?? null,
                    (string)($s['status'] ?? 'Pending'),
                    (string)($s['version'] ?? (isset($s['versions']) ? 'v' . count($s['versions']) : 'v1')),
                    (string)($s['submittedAt'] ?? $s['date'] ?? ''),
                    $s['remarks'] ?? null,
                    json_encode($s['versions'] ?? [], JSON_UNESCAPED_UNICODE),
                ]);
            }
            break;

        case 'ANNOUNCEMENTS':
            $pdo->exec('DELETE FROM announcements');
            $stmt = $pdo->prepare('INSERT INTO announcements (id, title, content, priority, target, pinned, published, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $a) {
                $stmt->execute([
                    (string)($a['id'] ?? ''),
                    (string)($a['title'] ?? ''),
                    (string)($a['content'] ?? ''),
                    (string)($a['priority'] ?? 'normal'),
                    (string)($a['target'] ?? 'all'),
                    !empty($a['pinned']) ? 1 : 0,
                    ($a['published'] ?? true) ? 1 : 0,
                    $a['createdAt'] ?? null,
                    $a['expiresAt'] ?? null,
                ]);
            }
            break;

        case 'GALLERY':
            $pdo->exec('DELETE FROM gallery_photos');
            $pdo->exec('DELETE FROM gallery_albums');
            $stmtAlb = $pdo->prepare('INSERT INTO gallery_albums (id, event_id, event_name, description, cover_image, published, display_order, allow_download, photo_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmtPh = $pdo->prepare('INSERT INTO gallery_photos (id, album_id, caption, uploaded_at, image_src) VALUES (?, ?, ?, ?, ?)');
            foreach ($value as $alb) {
                $photos = $alb['photos'] ?? [];
                $albId = (string)($alb['id'] ?? '');
                $stmtAlb->execute([
                    $albId,
                    (string)($alb['eventId'] ?? ''),
                    (string)($alb['eventName'] ?? ''),
                    $alb['description'] ?? null,
                    $alb['coverImage'] ?? null,
                    ($alb['published'] ?? true) ? 1 : 0,
                    (int)($alb['displayOrder'] ?? 1),
                    ($alb['allowDownload'] ?? true) ? 1 : 0,
                    count($photos),
                ]);
                foreach ($photos as $p) {
                    $stmtPh->execute([
                        (string)($p['id'] ?? uniqid('p_', true)),
                        $albId,
                        $p['caption'] ?? null,
                        $p['uploadedAt'] ?? null,
                        (string)($p['src'] ?? ''),
                    ]);
                }
            }
            break;

        case 'STAFF_USERS':
            $pdo->exec('DELETE FROM staff_users');
            $stmt = $pdo->prepare('INSERT INTO staff_users (id, username, password, name, role, status, assigned_events_json, assigned_doc_types_json, allow_download, desk_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $u) {
                $stmt->execute([
                    (string)($u['id'] ?? ''),
                    (string)($u['username'] ?? ''),
                    (string)($u['password'] ?? ''),
                    (string)($u['name'] ?? ''),
                    (string)($u['role'] ?? ''),
                    (string)($u['status'] ?? 'active'),
                    json_encode($u['assignedEvents'] ?? [], JSON_UNESCAPED_UNICODE),
                    json_encode($u['assignedDocTypes'] ?? [], JSON_UNESCAPED_UNICODE),
                    ($u['allowDownload'] ?? true) ? 1 : 0,
                    $u['deskName'] ?? null,
                    $u['createdAt'] ?? null,
                ]);
            }
            break;

        case 'ATTENDANCE':
            $pdo->exec('DELETE FROM attendance');
            $stmt = $pdo->prepare('INSERT INTO attendance (id, registration_id, event_id, event_name, department_name, participant_name, roll_no, member_role, checked_in_at, operator_username, operator_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $att) {
                $stmt->execute([
                    (string)($att['id'] ?? ''),
                    (string)($att['registrationId'] ?? ''),
                    (string)($att['eventId'] ?? ''),
                    (string)($att['eventName'] ?? ''),
                    (string)($att['departmentName'] ?? ''),
                    (string)($att['participantName'] ?? ''),
                    (string)($att['rollNo'] ?? ''),
                    $att['memberRole'] ?? null,
                    (string)($att['checkedInAt'] ?? ''),
                    $att['operatorUsername'] ?? null,
                    $att['operatorName'] ?? null,
                ]);
            }
            break;

        case 'ACTIVITIES':
            $pdo->exec('DELETE FROM activities');
            $stmt = $pdo->prepare('INSERT INTO activities (id, actor, role, category, action_text, display_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
            foreach ($value as $act) {
                $stmt->execute([
                    (string)($act['id'] ?? ''),
                    $act['actor'] ?? null,
                    $act['role'] ?? null,
                    $act['type'] ?? null,
                    (string)($act['text'] ?? ''),
                    $act['time'] ?? null,
                    $act['timestamp'] ?? null,
                ]);
            }
            break;

        case 'NOTIFICATIONS':
            $pdo->exec('DELETE FROM notifications');
            $stmt = $pdo->prepare('INSERT INTO notifications (id, title, message, for_role, is_read, display_time) VALUES (?, ?, ?, ?, ?, ?)');
            foreach ($value as $n) {
                $stmt->execute([
                    (string)($n['id'] ?? ''),
                    (string)($n['title'] ?? 'Alert'),
                    (string)($n['message'] ?? $n['text'] ?? ''),
                    (string)($n['forRole'] ?? 'all'),
                    !empty($n['read']) ? 1 : 0,
                    $n['time'] ?? null,
                ]);
            }
            break;

        case 'SETTINGS':
            $pdo->exec('DELETE FROM settings');
            $stmt = $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)');
            foreach ($value as $sk => $sv) {
                $stmt->execute([
                    (string)$sk,
                    is_bool($sv) ? ($sv ? 'true' : 'false') : (string)$sv,
                ]);
            }
            break;
    }
}

function reconcileWithRelational(PDO $pdo, string $key, array $decoded): array {
    $tableMap = [
        'DEPARTMENTS' => 'departments',
        'EVENTS' => 'events',
        'REGISTRATIONS' => 'registrations',
        'SUBMISSIONS' => 'submissions',
        'ANNOUNCEMENTS' => 'announcements',
        'GALLERY' => 'gallery_albums',
        'STAFF_USERS' => 'staff_users',
        'ATTENDANCE' => 'attendance',
        'ACTIVITIES' => 'activities',
        'NOTIFICATIONS' => 'notifications'
    ];
    if (!isset($tableMap[$key]) || !array_is_list($decoded)) {
        return $decoded;
    }
    $tbl = $tableMap[$key];
    $tblIds = $pdo->query("SELECT id FROM `$tbl`")->fetchAll(PDO::FETCH_COLUMN);
    $idSet = array_flip(array_map('strval', $tblIds));

    // Filter out any items deleted directly from the relational MySQL table
    $filtered = array_values(array_filter($decoded, static function ($item) use ($idSet) {
        $id = (string)($item['id'] ?? '');
        return $id !== '' && isset($idSet[$id]);
    }));

    $changed = (count($filtered) !== count($decoded));

    // Also sync direct relational MySQL edits (e.g. password/status changed in phpMyAdmin) back into DEPARTMENTS
    if ($key === 'DEPARTMENTS') {
        $relRows = $pdo->query("SELECT id, password, status, first_login FROM departments")->fetchAll(PDO::FETCH_ASSOC);
        $relById = [];
        foreach ($relRows as $rr) {
            $relById[(string)$rr['id']] = $rr;
        }
        foreach ($filtered as &$item) {
            $id = (string)($item['id'] ?? '');
            if (isset($relById[$id])) {
                $rr = $relById[$id];
                $relPass = (string)($rr['password'] ?? '');
                if ($relPass !== '' && $relPass !== (string)($item['tempPassword'] ?? $item['password'] ?? '')) {
                    $item['tempPassword'] = $relPass;
                    $item['password'] = $relPass;
                    $changed = true;
                }
                if (!empty($rr['status']) && $rr['status'] !== ($item['status'] ?? '')) {
                    $item['status'] = $rr['status'];
                    $changed = true;
                }
                $relFirst = (bool)$rr['first_login'];
                if ($relFirst !== (bool)($item['firstLogin'] ?? false)) {
                    $item['firstLogin'] = $relFirst;
                    $changed = true;
                }
            }
        }
        unset($item);
    }

    if ($changed) {
        $upd = $pdo->prepare('UPDATE indep_collections SET payload = :p WHERE collection_key = :k');
        $upd->execute([':k' => $key, ':p' => json_encode($filtered, JSON_UNESCAPED_UNICODE)]);
    }

    return $filtered;
}

try {
    $pdo = IndepDB::connect();

    if ($action === 'health') {
        ensureReferenceSeeded($pdo);
        echo json_encode([
            'success' => true,
            'connected' => true,
            'database' => DB_NAME,
            'tables_ready' => true
        ]);
        exit;
    }

    if ($action === 'load_auth' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        ensureReferenceSeeded($pdo);
        $stmt = $pdo->query("SELECT collection_key, payload FROM indep_collections WHERE collection_key IN ('DEPARTMENTS','STAFF_USERS','SETTINGS')");
        $rows = $stmt->fetchAll();
        $data = [];
        foreach ($rows as $row) {
            $decoded = json_decode($row['payload'], true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $data[$row['collection_key']] = is_array($decoded)
                    ? reconcileWithRelational($pdo, $row['collection_key'], $decoded)
                    : $decoded;
            }
        }
        echo json_encode(['success' => true, 'data' => $data]);
        exit;
    }

    if ($action === 'load_all' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        ensureReferenceSeeded($pdo);
        $stmt = $pdo->query('SELECT collection_key, payload FROM indep_collections');
        $rows = $stmt->fetchAll();

        $data = [];
        foreach ($rows as $row) {
            $decoded = json_decode($row['payload'], true);
            if (json_last_error() === JSON_ERROR_NONE) {
                if (is_array($decoded)) {
                    $decoded = reconcileWithRelational($pdo, $row['collection_key'], $decoded);
                }
                $data[$row['collection_key']] = $decoded;
            }
        }

        echo json_encode([
            'success' => true,
            'data' => $data
        ]);
        exit;
    }

    if ($action === 'save_key' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $input = json_decode($raw ?: '', true);

        if (!is_array($input) || empty($input['key']) || !array_key_exists('value', $input)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing key or value.']);
            exit;
        }

        $key = strtoupper(trim((string)$input['key']));
        if (!in_array($key, $ALLOWED_KEYS, true)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid collection key.']);
            exit;
        }

        $payload = json_encode($input['value'], JSON_UNESCAPED_UNICODE);
        if ($payload === false) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Failed to encode payload.']);
            exit;
        }

        $stmt = $pdo->prepare('
            INSERT INTO indep_collections (collection_key, payload)
            VALUES (:k, :p)
            ON DUPLICATE KEY UPDATE payload = VALUES(payload)
        ');
        $stmt->execute([':k' => $key, ':p' => $payload]);

        $relWarning = null;
        try {
            $pdo->beginTransaction();
            syncRelationalTable($pdo, $key, $input['value']);
            if ($pdo->inTransaction()) {
                $pdo->commit();
            }
        } catch (Throwable $relErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $relWarning = $relErr->getMessage();
        }

        $resp = ['success' => true, 'key' => $key];
        if ($relWarning !== null) {
            $resp['relational_warning'] = $relWarning;
        }
        ensureDailyAutoBackup($pdo, false);
        echo json_encode($resp);
        exit;
    }

    if ($action === 'reset_all' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        foreach ([
            'indep_collections', 'departments', 'events', 'registrations',
            'submissions', 'announcements', 'gallery_photos', 'gallery_albums',
            'staff_users', 'attendance', 'activities', 'notifications', 'settings'
        ] as $tbl) {
            $pdo->exec("TRUNCATE TABLE `$tbl`");
        }
        echo json_encode(['success' => true, 'message' => 'All tables cleared.']);
        exit;
    }

    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Unsupported action or method.']);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'connected' => false,
        'message' => 'Database sync error: ' . $e->getMessage()
    ]);
}
