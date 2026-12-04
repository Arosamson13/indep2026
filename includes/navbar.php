<?php
/**
 * INDEP 2026 - Master Navigation Partial
 * Sticky at the very top of the page
 * Enlarged college logo crest
 */
$currentPage = $currentPage ?? 'home';
$isLoginPage = ($currentPage === 'login');
?>
<header class="site-sticky-header">
  <div class="site-nav-inner">
    <div class="nav-brand-box">
      <div class="nav-crest-circle">
        <img src="Img/logo-optimized.png" alt="St. Joseph's College Logo" width="36" height="50" />
      </div>
      <span class="nav-brand-title">St. Joseph's College</span>
      <div class="nav-brand-divider"></div>
      <span class="nav-brand-fest">INDEP 2026</span>
    </div>

    <?php if (!$isLoginPage): ?>
    <div class="nav-center-pill">
      <a href="#home" class="nav-pill-item active">Home</a>
      <a href="#teams" class="nav-pill-item">Teams</a>
      <a href="#events" class="nav-pill-item">Events</a>
      <a href="#gallery" class="nav-pill-item">Gallery</a>
      <a href="#contact" class="nav-pill-item">Contact</a>
    </div>

    <div>
      <a href="login.php" class="btn-nav-login">
        <span>Login</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </a>
    </div>
    <?php else: ?>
    <div>
      <a href="index.php" class="btn-nav-login">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        <span>Back to Site</span>
      </a>
    </div>
    <?php endif; ?>
  </div>
</header>
