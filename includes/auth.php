<?php
/**
 * INDEP 2026 - Authentication & Session Service
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

class AuthService {
    public static function authenticate(string $username, string $password, string $role): array {
        global $DEMO_USERS;
        
        $username = trim($username);
        $password = trim($password);
        $role = trim($role);

        if (empty($username) || empty($password)) {
            return [
                'success' => false,
                'message' => 'Username and password are required.'
            ];
        }

        foreach ($DEMO_USERS as $user) {
            if (
                hash_equals(strtolower($user['username']), strtolower($username)) &&
                hash_equals($user['password'], $password) &&
                ($user['role'] === $role || $role === 'any')
            ) {
                // Set secure session
                $_SESSION['indep_user'] = [
                    'id' => $user['id'],
                    'username' => $user['username'],
                    'name' => $user['name'],
                    'role' => $user['role'],
                    'department' => $user['department'],
                    'logged_in_at' => time()
                ];
                
                return [
                    'success' => true,
                    'message' => 'Authentication successful! Welcome to INDEP 2026.',
                    'user' => [
                        'name' => $user['name'],
                        'role' => $user['role'],
                        'department' => $user['department']
                    ]
                ];
            }
        }

        return [
            'success' => false,
            'message' => 'Invalid credentials or role mismatch. Please verify your username, password, and selected portal.'
        ];
    }

    public static function currentUser(): ?array {
        return $_SESSION['indep_user'] ?? null;
    }

    public static function isLoggedIn(): bool {
        return isset($_SESSION['indep_user']);
    }

    public static function logout(): void {
        unset($_SESSION['indep_user']);
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }
    }
}
