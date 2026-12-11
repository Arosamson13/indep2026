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
    // One-time safe cleanup: remove stray s2_maths if it has no registrations/submissions so total Departments = 29
    $chk29 = $pdo->prepare('SELECT 1 FROM indep_collections WHERE collection_key = :k LIMIT 1');
    $chk29->execute([':k' => 'DEPT29_CLEANUP_V1']);
    if (!$chk29->fetchColumn()) {
        $selCol = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
        $selCol->execute([':k' => 'REGISTRATIONS']);
        $regs = json_decode((string)($selCol->fetchColumn() ?: '[]'), true) ?: [];
        $selCol->execute([':k' => 'SUBMISSIONS']);
        $subs = json_decode((string)($selCol->fetchColumn() ?: '[]'), true) ?: [];
        $used = false;
        foreach ($regs as $r) { if (($r['departmentId'] ?? '') === 'dept_s2_maths') { $used = true; break; } }
        if (!$used) { foreach ($subs as $s) { if (($s['departmentId'] ?? '') === 'dept_s2_maths') { $used = true; break; } } }
        if (!$used) {
            $selCol->execute([':k' => 'DEPARTMENTS']);
            $depts = json_decode((string)($selCol->fetchColumn() ?: '[]'), true) ?: [];
            $cleaned = array_values(array_filter($depts, static fn($d) => ($d['id'] ?? '') !== 'dept_s2_maths' && ($d['username'] ?? '') !== 's2_maths'));
            if (count($cleaned) !== count($depts)) {
                $insCol = $pdo->prepare('INSERT INTO indep_collections (collection_key, payload) VALUES (:k, :p) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
                $insCol->execute([':k' => 'DEPARTMENTS', ':p' => json_encode($cleaned, JSON_UNESCAPED_UNICODE)]);
                syncRelationalTable($pdo, 'DEPARTMENTS', $cleaned);
            }
        }
        $insFlag = $pdo->prepare('INSERT INTO indep_collections (collection_key, payload) VALUES (:k, :p) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
        $insFlag->execute([':k' => 'DEPT29_CLEANUP_V1', ':p' => 'true']);
    }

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
                    mb_substr((string)($s['id'] ?? ''), 0, 100),
                    isset($s['registrationId']) ? mb_substr((string)$s['registrationId'], 0, 100) : null,
                    isset($s['eventId']) ? mb_substr((string)$s['eventId'], 0, 100) : null,
                    mb_substr((string)($s['eventName'] ?? $s['event'] ?? ''), 0, 255),
                    isset($s['departmentId']) ? mb_substr((string)$s['departmentId'], 0, 100) : null,
                    mb_substr((string)($s['departmentName'] ?? $s['department'] ?? ''), 0, 255),
                    mb_substr((string)($s['fileName'] ?? ''), 0, 255),
                    isset($s['fileType']) ? mb_substr((string)$s['fileType'], 0, 100) : null,
                    isset($s['fileSize']) ? mb_substr((string)$s['fileSize'], 0, 40) : null,
                    isset($s['fileCategory']) ? mb_substr((string)$s['fileCategory'], 0, 100) : (isset($s['format']) ? mb_substr((string)$s['format'], 0, 100) : null),
                    mb_substr((string)($s['status'] ?? 'Pending'), 0, 40),
                    mb_substr((string)($s['version'] ?? (isset($s['versions']) ? 'v' . count($s['versions']) : 'v1')), 0, 20),
                    mb_substr((string)($s['submittedAt'] ?? $s['date'] ?? ''), 0, 60),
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
            $stmt = $pdo->prepare('INSERT INTO activities (id, actor, role, category, action_text, display_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE actor = VALUES(actor), role = VALUES(role), category = VALUES(category), action_text = VALUES(action_text), display_time = VALUES(display_time)');
            foreach ($value as $act) {
                $id = mb_substr((string)($act['id'] ?? ''), 0, 100);
                if ($id === '') continue;
                $stmt->execute([
                    $id,
                    isset($act['actor']) ? mb_substr((string)$act['actor'], 0, 150) : null,
                    isset($act['role']) ? mb_substr((string)$act['role'], 0, 40) : null,
                    isset($act['type']) ? mb_substr((string)$act['type'], 0, 40) : null,
                    (string)($act['text'] ?? ''),
                    isset($act['time']) ? mb_substr((string)$act['time'], 0, 80) : null,
                    isset($act['timestamp']) ? mb_substr((string)$act['timestamp'], 0, 60) : null,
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
    if (!array_is_list($decoded)) {
        return $decoded;
    }

    $filtered = $decoded;
    $changed = false;

    // Sync direct relational MySQL edits (e.g. password/status changed in phpMyAdmin) back into DEPARTMENTS
    // Note: Never delete rows from indep_collections just because a relational sync row was missing,
    // so concurrent or large submissions/activities are never lost.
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
        $counts = [];
        $cntStmt = $pdo->query('SELECT collection_key, payload FROM indep_collections');
        foreach ($cntStmt->fetchAll() as $r) {
            $dec = json_decode((string)$r['payload'], true);
            $counts[$r['collection_key']] = is_array($dec) ? (array_is_list($dec) ? count($dec) : count(array_keys($dec))) : 0;
        }
        echo json_encode([
            'success' => true,
            'connected' => true,
            'database' => DB_NAME,
            'tables_ready' => true,
            'counts' => $counts
        ]);
        exit;
    }

    if ($action === 'recover_data' && ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'GET')) {
        ensureReferenceSeeded($pdo);
        $sel = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
        $saveCol = $pdo->prepare('INSERT INTO indep_collections (collection_key, payload) VALUES (:k, :p) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');

        // Load current collections
        $loadCol = static function (string $k) use ($sel): array {
            $sel->execute([':k' => $k]);
            $raw = $sel->fetchColumn();
            $dec = $raw ? json_decode((string)$raw, true) : [];
            return is_array($dec) ? $dec : [];
        };

        $curSubs = $loadCol('SUBMISSIONS');
        $curActs = $loadCol('ACTIVITIES');
        $subById = [];
        foreach ($curSubs as $s) {
            $id = (string)($s['id'] ?? '');
            if ($id !== '') $subById[$id] = $s;
        }
        $actById = [];
        foreach ($curActs as $a) {
            $id = (string)($a['id'] ?? '');
            if ($id !== '') $actById[$id] = $a;
        }

        $initialSubCount = count($subById);
        $initialActCount = count($actById);

        // 1. Recover from daily auto_backup_*.json files (oldest to newest)
        $backupDir = getBackupDir();
        $backupFiles = glob($backupDir . DIRECTORY_SEPARATOR . 'auto_backup_*.json') ?: [];
        sort($backupFiles);
        foreach ($backupFiles as $bf) {
            $rawBk = @file_get_contents($bf);
            if (!$rawBk) continue;
            $bk = json_decode($rawBk, true);
            $cols = $bk['collections'] ?? [];
            if (is_array($cols['SUBMISSIONS'] ?? null)) {
                foreach ($cols['SUBMISSIONS'] as $bs) {
                    $id = (string)($bs['id'] ?? '');
                    if ($id !== '' && !isset($subById[$id])) {
                        $subById[$id] = $bs;
                    }
                }
            }
            if (is_array($cols['ACTIVITIES'] ?? null)) {
                foreach ($cols['ACTIVITIES'] as $ba) {
                    $id = (string)($ba['id'] ?? '');
                    if ($id !== '' && !isset($actById[$id])) {
                        $actById[$id] = $ba;
                    }
                }
            }
        }

        // 2. Recover any rows present in relational `submissions` table but missing from indep_collections
        $relSubs = $pdo->query('SELECT * FROM submissions')->fetchAll();
        foreach ($relSubs as $rs) {
            $id = (string)($rs['id'] ?? '');
            if ($id !== '' && !isset($subById[$id])) {
                $vers = json_decode((string)($rs['versions_json'] ?? '[]'), true);
                if (!is_array($vers)) $vers = [];
                $firstUrl = '';
                if (!empty($vers)) {
                    $lastV = end($vers);
                    $firstUrl = (string)($lastV['fileUrl'] ?? '');
                }
                $subById[$id] = [
                    'id' => $id,
                    'registrationId' => $rs['registration_id'] ?? '',
                    'eventId' => $rs['event_id'] ?? '',
                    'eventName' => $rs['event_name'] ?? '',
                    'event' => $rs['event_name'] ?? '',
                    'departmentId' => $rs['department_id'] ?? '',
                    'departmentName' => $rs['department_name'] ?? '',
                    'department' => $rs['department_name'] ?? '',
                    'fileName' => $rs['file_name'] ?? 'Recovered Submission',
                    'fileUrl' => $firstUrl,
                    'fileType' => $rs['file_type'] ?? '',
                    'fileSize' => $rs['file_size'] ?? '',
                    'fileCategory' => $rs['file_category'] ?? '',
                    'status' => $rs['status'] ?? 'Pending',
                    'version' => $rs['version'] ?? 'v1',
                    'submittedAt' => $rs['submitted_at'] ?? '',
                    'date' => $rs['submitted_at'] ?? '',
                    'remarks' => $rs['remarks'] ?? 'Recovered from relational table',
                    'versions' => $vers
                ];
            }
        }

        // 3. Recover any rows present in relational `activities` table
        $relActs = $pdo->query('SELECT * FROM activities')->fetchAll();
        foreach ($relActs as $ra) {
            $id = (string)($ra['id'] ?? '');
            if ($id !== '' && !isset($actById[$id])) {
                $actById[$id] = [
                    'id' => $id,
                    'actor' => $ra['actor'] ?? 'System',
                    'role' => $ra['role'] ?? 'system',
                    'type' => $ra['category'] ?? 'general',
                    'text' => $ra['action_text'] ?? '',
                    'time' => $ra['display_time'] ?? '',
                    'timestamp' => $ra['created_at'] ?? ''
                ];
            }
        }

        // 4. Scan uploads/submissions/ on disk for any unreferenced uploaded files
        // Build activity lookup to match orphan files back to Department & Event when possible
        $allDepts = $loadCol('DEPARTMENTS');
        $deptByName = [];
        foreach ($allDepts as $dp) {
            if (!empty($dp['name'])) $deptByName[strtolower(trim((string)$dp['name']))] = $dp;
        }
        $allEvents = $loadCol('EVENTS');
        $evByName = [];
        foreach ($allEvents as $evItem) {
            if (!empty($evItem['name'])) $evByName[strtolower(trim((string)$evItem['name']))] = $evItem;
        }
        $actSubLookup = [];
        foreach ($actById as $actItem) {
            $txt = (string)($actItem['text'] ?? '');
            if (preg_match('/^(.+?)\s+submitted\s+"([^"]+)"\s+\(v\d+\)\s+for\s+(.+)$/i', $txt, $m)) {
                $normFn = preg_replace('/[^a-z0-9]/', '', strtolower(pathinfo($m[2], PATHINFO_FILENAME)));
                if ($normFn !== '') {
                    $actSubLookup[$normFn][] = [
                        'deptName' => trim($m[1]),
                        'fileName' => trim($m[2]),
                        'eventName' => trim($m[3]),
                        'time' => (string)($actItem['timestamp'] ?? $actItem['time'] ?? '')
                    ];
                }
            }
        }

        $knownUrls = [];
        foreach ($subById as $s) {
            if (!empty($s['fileUrl'])) $knownUrls[(string)$s['fileUrl']] = true;
            if (is_array($s['versions'] ?? null)) {
                foreach ($s['versions'] as $v) {
                    if (!empty($v['fileUrl'])) $knownUrls[(string)$v['fileUrl']] = true;
                }
            }
        }
        $uploadSubDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'submissions';
        $orphanFilesRecovered = 0;
        if (is_dir($uploadSubDir)) {
            $diskFiles = glob($uploadSubDir . DIRECTORY_SEPARATOR . '*') ?: [];
            foreach ($diskFiles as $df) {
                if (!is_file($df)) continue;
                $bn = basename($df);
                if ($bn === '.htaccess' || $bn === 'index.html') continue;
                $relUrl = 'uploads/submissions/' . $bn;
                if (!isset($knownUrls[$relUrl])) {
                    $ext = strtolower(pathinfo($bn, PATHINFO_EXTENSION));
                    $mtime = date('Y-m-d H:i', (int)@filemtime($df));
                    $sizeMb = round(((int)@filesize($df)) / (1024 * 1024), 2) . ' MB';
                    $recId = 'SUB-REC-' . substr(md5($bn), 0, 6);
                    if (!isset($subById[$recId])) {
                        $baseNoTs = preg_replace('/^\d{8}_\d{6}_/', '', pathinfo($bn, PATHINFO_FILENAME));
                        $baseClean = preg_replace('/_[0-9a-f]{6}$/i', '', (string)$baseNoTs);
                        $normDisk = preg_replace('/[^a-z0-9]/', '', strtolower((string)$baseClean));
                        $matchedAct = ($normDisk !== '' && !empty($actSubLookup[$normDisk])) ? $actSubLookup[$normDisk][0] : null;

                        $evName = $matchedAct ? $matchedAct['eventName'] : 'Recovered Upload (Verify Event)';
                        $deptName = $matchedAct ? $matchedAct['deptName'] : 'Uploaded File on Server';
                        $origName = $matchedAct ? $matchedAct['fileName'] : $bn;
                        $evObj = $evByName[strtolower($evName)] ?? null;
                        $deptObj = $deptByName[strtolower($deptName)] ?? null;

                        $subById[$recId] = [
                            'id' => $recId,
                            'registrationId' => '',
                            'eventId' => $evObj ? (string)($evObj['id'] ?? '') : '',
                            'eventName' => $evName,
                            'event' => $evName,
                            'departmentId' => $deptObj ? (string)($deptObj['id'] ?? '') : '',
                            'departmentName' => $deptName,
                            'department' => $deptName,
                            'fileName' => $origName,
                            'fileUrl' => $relUrl,
                            'fileType' => $ext === 'mp3' ? 'audio/mp3' : ($ext === 'pdf' ? 'application/pdf' : ''),
                            'fileCategory' => strtoupper($ext) . ' File',
                            'format' => strtoupper($ext),
                            'slotFormat' => strtoupper($ext),
                            'fileSize' => $sizeMb,
                            'submittedAt' => $mtime,
                            'date' => $mtime,
                            'status' => 'Pending',
                            'version' => 'v1',
                            'remarks' => $matchedAct ? 'Recovered from server disk & matched via activity log' : 'Recovered unlinked upload file from server disk',
                            'versions' => [['version' => 1, 'fileName' => $origName, 'submittedAt' => $mtime, 'remarks' => 'Recovered from disk', 'fileUrl' => $relUrl]]
                        ];
                        $orphanFilesRecovered++;
                    }
                }
            }
        }

        $finalSubs = array_values($subById);
        $finalActs = array_values($actById);
        usort($finalActs, static fn($a, $b) => strcmp((string)($b['timestamp'] ?? ''), (string)($a['timestamp'] ?? '')));
        $finalActs = array_slice($finalActs, 0, 300);

        $saveCol->execute([':k' => 'SUBMISSIONS', ':p' => json_encode($finalSubs, JSON_UNESCAPED_UNICODE)]);
        $saveCol->execute([':k' => 'ACTIVITIES', ':p' => json_encode($finalActs, JSON_UNESCAPED_UNICODE)]);
        try {
            $pdo->beginTransaction();
            syncRelationalTable($pdo, 'SUBMISSIONS', $finalSubs);
            syncRelationalTable($pdo, 'ACTIVITIES', $finalActs);
            if ($pdo->inTransaction()) $pdo->commit();
        } catch (Throwable $relErr) {
            if ($pdo->inTransaction()) $pdo->rollBack();
        }

        echo json_encode([
            'success' => true,
            'recovered_submissions' => count($finalSubs) - $initialSubCount,
            'recovered_activities' => count($finalActs) - $initialActCount,
            'orphan_files_recovered' => $orphanFilesRecovered,
            'total_submissions' => count($finalSubs),
            'total_activities' => count($finalActs),
            'backups_scanned' => count($backupFiles)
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

function mergeCollectionItems(PDO $pdo, string $key, mixed $incoming): mixed {
    if (!is_array($incoming) || !in_array($key, ['SUBMISSIONS', 'ACTIVITIES', 'ATTENDANCE', 'JUDGE_SCORES', 'NOTIFICATIONS'], true)) {
        return $incoming;
    }
    $sel = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
    $sel->execute([':k' => $key]);
    $raw = $sel->fetchColumn();
    $existing = $raw ? (json_decode((string)$raw, true) ?: []) : [];
    if (!is_array($existing)) {
        $existing = [];
    }

    if (in_array($key, ['SUBMISSIONS', 'ATTENDANCE', 'JUDGE_SCORES'], true)) {
        $byId = [];
        $order = [];
        foreach ($existing as $item) {
            $id = (string)($item['id'] ?? '');
            if ($id === '') continue;
            $byId[$id] = $item;
            $order[] = $id;
        }
        foreach ($incoming as $item) {
            $id = (string)($item['id'] ?? '');
            if ($id === '') continue;
            if (!isset($byId[$id])) {
                $byId[$id] = $item;
                $order[] = $id;
            } else {
                if ($key === 'SUBMISSIONS') {
                    $prev = $byId[$id];
                    $prevVers = is_array($prev['versions'] ?? null) ? count($prev['versions']) : 1;
                    $newVers = is_array($item['versions'] ?? null) ? count($item['versions']) : 1;
                    $prevAt = (string)($prev['submittedAt'] ?? $prev['date'] ?? '');
                    $newAt = (string)($item['submittedAt'] ?? $item['date'] ?? '');
                    if ($newVers >= $prevVers || strcmp($newAt, $prevAt) >= 0 || ($item['status'] ?? '') !== ($prev['status'] ?? '')) {
                        $byId[$id] = $item;
                    }
                } else {
                    $byId[$id] = $item;
                }
            }
        }
        $merged = [];
        foreach ($order as $id) {
            $merged[] = $byId[$id];
        }
        return $merged;
    }

    if ($key === 'NOTIFICATIONS') {
        $byId = [];
        foreach ($existing as $item) {
            $id = (string)($item['id'] ?? '');
            if ($id !== '') $byId[$id] = $item;
        }
        foreach ($incoming as $item) {
            $id = (string)($item['id'] ?? '');
            if ($id !== '') $byId[$id] = $item;
        }
        return array_slice(array_values($byId), 0, 100);
    }

    // ACTIVITIES: merge by id, newest first, keep up to 300
    $byId = [];
    foreach ($existing as $item) {
        $id = (string)($item['id'] ?? '');
        if ($id !== '') $byId[$id] = $item;
    }
    foreach ($incoming as $item) {
        $id = (string)($item['id'] ?? '');
        if ($id !== '') $byId[$id] = $item;
    }
    $merged = array_values($byId);
    usort($merged, static function ($a, $b) {
        return strcmp((string)($b['timestamp'] ?? ''), (string)($a['timestamp'] ?? ''));
    });
    return array_slice($merged, 0, 300);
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

        $finalValue = mergeCollectionItems($pdo, $key, $input['value']);

        $payload = json_encode($finalValue, JSON_UNESCAPED_UNICODE);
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
            syncRelationalTable($pdo, $key, $finalValue);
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
        $countDesc = is_array($finalValue) ? (count($finalValue) . ' items') : 'object';
        indepWriteDbAuditLog($pdo, 'save_key', $key, "Saved $key ($countDesc)", $relWarning === null ? 'success' : 'warning');
        echo json_encode($resp);
        exit;
    }

    if ($action === 'upsert_item' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $input = json_decode($raw ?: '', true);
        $key = strtoupper(trim((string)($input['key'] ?? '')));
        $item = $input['item'] ?? null;
        if (!in_array($key, $ALLOWED_KEYS, true) || !is_array($item) || empty($item['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid key or item.']);
            exit;
        }

        $sel = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
        $sel->execute([':k' => $key]);
        $rawList = $sel->fetchColumn();
        $list = $rawList ? (json_decode((string)$rawList, true) ?: []) : [];
        if (!is_array($list)) $list = [];

        $itemId = (string)$item['id'];
        $found = false;
        foreach ($list as $idx => $existingItem) {
            if ((string)($existingItem['id'] ?? '') === $itemId) {
                $list[$idx] = $item;
                $found = true;
                break;
            }
        }
        if (!$found) {
            $list[] = $item;
        }

        $payload = json_encode($list, JSON_UNESCAPED_UNICODE);
        $stmt = $pdo->prepare('
            INSERT INTO indep_collections (collection_key, payload)
            VALUES (:k, :p)
            ON DUPLICATE KEY UPDATE payload = VALUES(payload)
        ');
        $stmt->execute([':k' => $key, ':p' => $payload]);

        try {
            $pdo->beginTransaction();
            syncRelationalTable($pdo, $key, $list);
            if ($pdo->inTransaction()) $pdo->commit();
        } catch (Throwable $relErr) {
            if ($pdo->inTransaction()) $pdo->rollBack();
        }

        ensureDailyAutoBackup($pdo, false);
        $itemLabel = (string)($item['id'] ?? '');
        $actor = (string)($item['departmentName'] ?? $item['department'] ?? $item['actor'] ?? '');
        indepWriteDbAuditLog($pdo, 'upsert_item', $key, "Upserted item $itemLabel into $key", 'success', $actor ?: null);
        echo json_encode(['success' => true, 'key' => $key, 'data' => $list]);
        exit;
    }

    if ($action === 'append_activity' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $input = json_decode($raw ?: '', true);
        $item = $input['item'] ?? null;
        if (!is_array($item) || empty($item['id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid activity item.']);
            exit;
        }

        $sel = $pdo->prepare('SELECT payload FROM indep_collections WHERE collection_key = :k LIMIT 1');
        $sel->execute([':k' => 'ACTIVITIES']);
        $rawList = $sel->fetchColumn();
        $list = $rawList ? (json_decode((string)$rawList, true) ?: []) : [];
        if (!is_array($list)) $list = [];

        $itemId = (string)$item['id'];
        $list = array_values(array_filter($list, static fn($x) => (string)($x['id'] ?? '') !== $itemId));
        array_unshift($list, $item);
        if (count($list) > 300) {
            $list = array_slice($list, 0, 300);
        }

        $payload = json_encode($list, JSON_UNESCAPED_UNICODE);
        $stmt = $pdo->prepare('
            INSERT INTO indep_collections (collection_key, payload)
            VALUES (:k, :p)
            ON DUPLICATE KEY UPDATE payload = VALUES(payload)
        ');
        $stmt->execute([':k' => 'ACTIVITIES', ':p' => $payload]);

        try {
            $pdo->beginTransaction();
            syncRelationalTable($pdo, 'ACTIVITIES', $list);
            if ($pdo->inTransaction()) $pdo->commit();
        } catch (Throwable $relErr) {
            if ($pdo->inTransaction()) $pdo->rollBack();
        }

        echo json_encode(['success' => true, 'key' => 'ACTIVITIES', 'data' => $list]);
        exit;
    }

    if ($action === 'db_logs' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $pdo->query('SELECT id, action_type, collection_key, actor, ip_address, details, status, created_at FROM db_audit_logs ORDER BY id DESC LIMIT 150');
        echo json_encode(['success' => true, 'logs' => $stmt->fetchAll()]);
        exit;
    }

    if ($action === 'reset_all' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $input = json_decode($raw ?: '', true);
        if (!is_array($input) || ($input['confirm'] ?? '') !== 'INDEP_RESET_CONFIRMED') {
            indepWriteDbAuditLog($pdo, 'reset_all_blocked', null, 'Blocked unconfirmed reset_all request', 'blocked');
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Confirmation token required for database reset.']);
            exit;
        }
        foreach ([
            'indep_collections', 'departments', 'events', 'registrations',
            'submissions', 'announcements', 'gallery_photos', 'gallery_albums',
            'staff_users', 'attendance', 'activities', 'notifications', 'settings'
        ] as $tbl) {
            $pdo->exec("TRUNCATE TABLE `$tbl`");
        }
        indepWriteDbAuditLog($pdo, 'reset_all', null, 'All portal tables truncated by confirmed reset', 'success', 'Administrator');
        echo json_encode(['success' => true, 'message' => 'All tables cleared.']);
        exit;
    }

    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Unsupported action or method.']);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    @error_log('[INDEP sync.php] ' . $e->getMessage());
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'connected' => false,
        'message' => 'Database sync temporarily unavailable.'
    ]);
}
