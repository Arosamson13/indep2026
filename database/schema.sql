-- ============================================================================
-- INDEP 2026 - Full Relational MySQL Database Schema
-- St. Joseph's College (Autonomous), Tiruchirappalli
-- ============================================================================

CREATE TABLE IF NOT EXISTS `indep_collections` (
  `collection_key` VARCHAR(64) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`collection_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'active',
  `president_name` VARCHAR(150) DEFAULT NULL,
  `president_contact` VARCHAR(50) DEFAULT NULL,
  `secretary_name` VARCHAR(150) DEFAULT NULL,
  `secretary_contact` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `first_login` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `events` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `participation_type` VARCHAR(40) NOT NULL,
  `event_date` VARCHAR(40) NOT NULL,
  `event_time` VARCHAR(40) NOT NULL,
  `venue` VARCHAR(255) NOT NULL,
  `duration` VARCHAR(60) DEFAULT NULL,
  `min_participants` INT NOT NULL DEFAULT 1,
  `max_participants` INT NOT NULL DEFAULT 1,
  `doc_format_required` VARCHAR(120) DEFAULT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'active',
  `description` TEXT,
  `rules_json` LONGTEXT,
  `form_fields_json` LONGTEXT,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `registrations` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `event_id` VARCHAR(100) NOT NULL,
  `event_name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(60) DEFAULT NULL,
  `reg_type` VARCHAR(40) NOT NULL,
  `team_name` VARCHAR(255) DEFAULT NULL,
  `department_id` VARCHAR(100) NOT NULL,
  `department_name` VARCHAR(255) NOT NULL,
  `reg_date` VARCHAR(60) DEFAULT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'Pending',
  `participants_json` LONGTEXT,
  `accompanists_json` LONGTEXT,
  `remarks` TEXT,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `submissions` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `registration_id` VARCHAR(100) DEFAULT NULL,
  `event_id` VARCHAR(100) DEFAULT NULL,
  `event_name` VARCHAR(255) NOT NULL,
  `department_id` VARCHAR(100) DEFAULT NULL,
  `department_name` VARCHAR(255) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_type` VARCHAR(100) DEFAULT NULL,
  `file_size` VARCHAR(40) DEFAULT NULL,
  `file_category` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'Pending',
  `version` VARCHAR(20) DEFAULT 'v1',
  `submitted_at` VARCHAR(60) DEFAULT NULL,
  `remarks` TEXT,
  `versions_json` LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `announcements` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT NOT NULL,
  `priority` VARCHAR(30) DEFAULT 'normal',
  `target` VARCHAR(40) DEFAULT 'all',
  `pinned` TINYINT(1) NOT NULL DEFAULT 0,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(40) DEFAULT NULL,
  `expires_at` VARCHAR(40) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery_albums` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `event_id` VARCHAR(100) NOT NULL,
  `event_name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `cover_image` LONGTEXT,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 1,
  `allow_download` TINYINT(1) NOT NULL DEFAULT 1,
  `photo_count` INT NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery_photos` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `album_id` VARCHAR(100) NOT NULL,
  `caption` VARCHAR(255) DEFAULT NULL,
  `uploaded_at` VARCHAR(40) DEFAULT NULL,
  `image_src` LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `staff_users` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `username` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `role` VARCHAR(40) NOT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'active',
  `assigned_events_json` LONGTEXT,
  `assigned_doc_types_json` LONGTEXT,
  `allow_download` TINYINT(1) NOT NULL DEFAULT 1,
  `desk_name` VARCHAR(150) DEFAULT NULL,
  `created_at` VARCHAR(40) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `attendance` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `registration_id` VARCHAR(100) NOT NULL,
  `event_id` VARCHAR(100) NOT NULL,
  `event_name` VARCHAR(255) NOT NULL,
  `department_name` VARCHAR(255) NOT NULL,
  `participant_name` VARCHAR(150) NOT NULL,
  `roll_no` VARCHAR(60) NOT NULL,
  `member_role` VARCHAR(80) DEFAULT NULL,
  `checked_in_at` VARCHAR(60) NOT NULL,
  `operator_username` VARCHAR(100) DEFAULT NULL,
  `operator_name` VARCHAR(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activities` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `actor` VARCHAR(150) DEFAULT NULL,
  `role` VARCHAR(40) DEFAULT NULL,
  `category` VARCHAR(40) DEFAULT NULL,
  `action_text` TEXT NOT NULL,
  `display_time` VARCHAR(80) DEFAULT NULL,
  `created_at` VARCHAR(60) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(100) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `for_role` VARCHAR(60) DEFAULT 'all',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `display_time` VARCHAR(60) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` VARCHAR(100) NOT NULL PRIMARY KEY,
  `setting_value` TEXT,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `db_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `action_type` VARCHAR(60) NOT NULL,
  `collection_key` VARCHAR(64) DEFAULT NULL,
  `actor` VARCHAR(150) DEFAULT NULL,
  `ip_address` VARCHAR(64) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `details` TEXT,
  `status` VARCHAR(30) NOT NULL DEFAULT 'success',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
