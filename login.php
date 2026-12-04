<?php
/**
 * INDEP 2026 - Master Authentication Portal
 * Exactly matching media_1796021234852_0bcd3f45.jpg right panel
 */

declare(strict_types=1);

require_once __DIR__ . '/includes/config.php';
require_once __DIR__ . '/includes/auth.php';

$currentPage = 'login';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Portal Login | INDEP 2026 - St. Joseph's College</title>
  
  <link rel="icon" type="image/png" href="Img/logo-optimized.png">
  <link rel="preload" as="image" href="Img/log_bg.jpeg">
  <link rel="stylesheet" href="assets/css/login.css?v=20261202c">
</head>
<body>

  <div class="login-page-outer">
    <!-- Floating Glass Login Card -->
    <div class="login-ref-floating-card">
      <div class="login-card-blue-sash"></div>

      <div class="login-inner-content">
        <a href="index.php" class="login-back-btn" aria-label="Back to Landing Page">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back
        </a>
        <div class="login-header-group">
          <a href="index.php" class="login-crest-box">
            <img src="Img/logo-optimized.png" alt="St. Joseph's College Logo" width="32" height="44">
          </a>
          <span class="login-college-name">St. Joseph's College</span>
          <span class="login-fest-name">INDEP 2026</span>

          <h1 class="login-welcome-title">Welcome Back!</h1>
        </div>

        <div id="devModeLoginBanner" style="display:none;background:#FEF2F2;border:1.5px solid #FCA5A5;color:#991B1B;border-radius:12px;padding:10px 14px;font-size:0.82rem;font-weight:700;margin-bottom:14px;text-align:center;">
          🛠️ Developer Mode is Active — Only Admin login is currently enabled.
        </div>

        <div id="loginAlert" class="login-alert" role="alert">
          <span id="alertText"></span>
        </div>

        <!-- Unified Auth Form -->
        <form id="loginForm" method="POST" action="api/login.php">
          <!-- Username / User ID -->
          <div class="login-field-wrap">
            <span class="login-field-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </span>
            <input 
              type="text" 
              id="username" 
              name="username" 
              class="login-input" 
              required 
              autocomplete="username"
            >
          </div>

          <!-- Password -->
          <div class="login-field-wrap">
            <span class="login-field-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            <input 
              type="password" 
              id="password" 
              name="password" 
              class="login-input" 
              required 
              autocomplete="current-password"
            >
            <button type="button" class="login-eye-btn" id="togglePasswordBtn" aria-label="Toggle password visibility">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
          </div>

          <!-- Remember me -->
          <div class="remember-forgot-row">
            <label class="remember-label">
              <input type="checkbox" name="remember" id="rememberMe">
              <span>Remember me</span>
            </label>
          </div>

          <!-- Submit Button -->
          <button type="submit" class="btn-login-submit" id="submitLoginBtn">
            <span>Login</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </form>
      </div>
    </div>
  </div>

  <script src="assets/js/data-store.js?v=20261203d"></script>
  <script src="assets/js/portal-ui.js?v=20261203d"></script>
  <script src="assets/js/login.js?v=20261203d"></script>
</body>
</html>
