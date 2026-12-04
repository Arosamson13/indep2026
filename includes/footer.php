<?php
/**
 * INDEP 2026 - Master Footer Partial
 */
?>
<footer class="contact-section" id="contact">
  <div class="container">
    <div class="contact-grid">
      <!-- Col 1: Brand & Festival Vision -->
      <div class="contact-brand-col">
        <div class="nav-brand" style="margin-bottom: 6px;">
          <img src="Img/logo-optimized.png" alt="St. Joseph's College Logo" class="nav-logo-img" width="48" height="68" />
          <div class="nav-brand-text">
            <span class="contact-brand-title">INDEP <span>2026</span></span>
            <span style="color: rgba(255,255,255,0.7); font-size: 0.8rem;"><?= e(COLLEGE_NAME) ?></span>
          </div>
        </div>
        <p class="contact-brand-desc">
          The premier inter-departmental cultural festival cultivating leadership, artistic flair, and collegiate solidarity across all academic disciplines.
        </p>
        <div style="display: flex; gap: 10px; margin-top: 6px;">
          <span class="section-badge" style="background: rgba(255,255,255,0.12); color: #93C5FD; border-color: rgba(255,255,255,0.2);">December 18-19, 2026</span>
        </div>
      </div>

      <!-- Col 2: Quick Links -->
      <div>
        <h4 class="contact-col-title">Festival Navigation</h4>
        <ul class="contact-links">
          <li class="contact-link-item"><a href="#home">Home Overview</a></li>
          <li class="contact-link-item"><a href="#about">About & Legacy</a></li>
          <li class="contact-link-item"><a href="#events">Event Schedules & Categories</a></li>
          <li class="contact-link-item"><a href="#gallery">Festival Glimpses</a></li>
          <li class="contact-link-item"><a href="javascript:void(0)" class="btn-open-rules">Rules & Code of Conduct</a></li>
          <li class="contact-link-item"><a href="login.php">Administrator & Department Login</a></li>
        </ul>
      </div>

      <!-- Col 3: Contact Details of Organizers -->
      <div>
        <h4 class="contact-col-title">Organizers & Secretariat</h4>
        <ul class="contact-list">
          <li class="contact-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span><?= e(CONTACT_ADDRESS) ?></span>
          </li>
          <li class="contact-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
            <div>
              <div><?= e(CONTACT_PHONE_1) ?></div>
              <div><?= e(CONTACT_PHONE_2) ?> (Helpline)</div>
            </div>
          </li>
          <li class="contact-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <span><?= e(CONTACT_EMAIL) ?></span>
          </li>
        </ul>
      </div>
    </div>

    <!-- Bottom Bar -->
    <div class="contact-bottom-bar">
      <div>
        © 2026 <?= e(COLLEGE_NAME) ?>. All rights reserved.
      </div>
      <div>
        Designed for INDEP 2026 Cultural Festival • Royal Blue & Glassmorphism Edition
      </div>
    </div>
  </div>
</footer>
