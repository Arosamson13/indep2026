<?php
/**
 * INDEP 2026 - Master Public Landing Page
 * Theme: WHITE + ROYAL BLUE + GLASSMORPHISM
 * - Sticky Menu Bar at Top
 * - Enlarged College Logo
 * - Removed About Section
 * - Light Blue Gradients in sections and cards
 * - Matching media_1796022427633_a7ec6ef5.jpg
 */

declare(strict_types=1);

require_once __DIR__ . '/includes/config.php';

$currentPage = 'home';
$events = get_json_data('events.json');
$gallery = get_json_data('gallery.json');
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>INDEP 2026 | St. Joseph's College Cultural Festival</title>
  <meta name="description" content="INDEP 2026 - Where Talent Meets Celebration. St. Joseph's College.">
  
  <link rel="icon" type="image/png" href="Img/logo-optimized.png">
  <link rel="preload" as="image" href="Img/landing_bg.jpeg" fetchpriority="high">
  <link rel="stylesheet" href="assets/css/main.css?v=20261202g">
</head>
<body>

  <!-- Sticky Glass Navigation Bar at the top -->
  <?php include __DIR__ . '/includes/navbar.php'; ?>

  <!-- ====================================================================
       MAIN GLASS FRAME CONTAINER (Reference Window)
       ==================================================================== -->
  <div class="main-glass-frame" id="home">
    <!-- Hero Stage Area -->
    <div class="hero-stage">
      <div class="hero-left-content">
        <span class="hero-tag-badge">FINE ARTS ASSOCIATION • CELEBRATE • CONNECT • CREATE</span>
        <h1 class="hero-fest-title">INDEP 2026</h1>
        <h2 class="hero-script-heading">Welcome, Artists, Dreamers & Performers!</h2>
        
        <p class="hero-desc-text">
          The annual inter-departmental fine arts festival of St. Joseph's College (Autonomous), Tiruchirappalli — celebrating creativity beyond the classroom.
        </p>

        <!-- Two Action Buttons -->
        <div class="hero-actions-row">
          <a href="#events" class="btn-primary-explore">
            <span>Explore Events</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </a>
          <button class="btn-glass-rules btn-open-rules">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span>View Rules</span>
          </button>
        </div>

        <!-- Live Countdown Timer till Dec 18, 2026 -->
        <div class="hero-countdown-bar" id="indepCountdownBar">
          <div class="countdown-label" id="countdownStatusLabel">Countdown to INDEP 2026 • December 18</div>
          <div class="countdown-boxes" id="countdownBoxes">
            <div class="countdown-unit"><span class="countdown-num" id="cdDays">00</span><span class="countdown-txt">Days</span></div>
            <div class="countdown-unit"><span class="countdown-num" id="cdHours">00</span><span class="countdown-txt">Hours</span></div>
            <div class="countdown-unit"><span class="countdown-num" id="cdMins">00</span><span class="countdown-txt">Mins</span></div>
            <div class="countdown-unit"><span class="countdown-num" id="cdSecs">00</span><span class="countdown-txt">Secs</span></div>
          </div>
        </div>
      </div>

      <!-- Floating Stat Pill Bar (12+ Total Events | 15+ Total Departments | 1 Grand Celebration) -->
      <div class="hero-stat-pill-bar">
        <div class="stat-unit-item">
          <div class="stat-icon-wrapper">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
          <div class="stat-text-block">
            <span class="stat-header-label">Total Events</span>
            <span class="stat-value-big" id="heroStatEvents">0</span>
          </div>
        </div>

        <div class="stat-divider-line"></div>

        <div class="stat-unit-item">
          <div class="stat-icon-wrapper">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div class="stat-text-block">
            <span class="stat-header-label">Total Teams</span>
            <span class="stat-value-big" id="heroStatDepts">0</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Full-Width Light Blue Announcement Strip -->
    <div class="announcement-full-strip">
      <div class="announcement-left" style="flex:1;min-width:0;">
        <span class="announcement-loudspeaker">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 11v2h4l5 5V4L7 11H3z"></path>
            <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"></path>
            <path d="M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"></path>
          </svg>
        </span>
        <span class="announcement-bold-tag" style="flex-shrink:0;">Latest Announcement:</span>
        <marquee class="announcement-body-text" id="landingAnnouncementText" behavior="scroll" direction="left" scrollamount="5" style="flex:1;">Welcome to INDEP 2026 — St. Joseph's College Cultural Festival.</marquee>
      </div>
      <button type="button" id="landingViewAnnouncementsBtn" onclick="if(window.openLandingAnnouncementsModal)window.openLandingAnnouncementsModal();" class="announcement-view-all" style="border:none;background:transparent;cursor:pointer;flex-shrink:0;">
        <span>View Announcements</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    </div>

    <!-- Explore the Events Section inside Frame (Light blue gradient) -->
    <div class="explore-events-block" id="events">
      <div class="explore-header-center">
        <h2 class="explore-h2-title">Explore the <span>Events</span></h2>
        <p class="explore-sub-text">Discover competitions, performances and opportunities to showcase your talent.</p>
      </div>

      <div class="events-pills-controls">
        <button class="filter-chip-btn active" data-filter="all">All Events</button>
        <button class="filter-chip-btn" data-filter="on-stage">On-stage</button>
        <button class="filter-chip-btn" data-filter="off-stage">Off-stage</button>
        
        <select id="eventDateFilter" class="filter-chip-btn" aria-label="Filter by Date">
          <option value="all">All Dates</option>
          <option value="2026-12-14">14 Dec 2026</option>
          <option value="2026-12-15">15 Dec 2026</option>
          <option value="2026-12-16">16 Dec 2026</option>
          <option value="2026-12-17">17 Dec 2026</option>
          <option value="2026-12-18">18 Dec 2026</option>
        </select>

        <select id="eventSortSelect" class="filter-chip-btn" aria-label="Sort Events">
          <option value="upcoming">Sort by: Upcoming</option>
          <option value="name">Sort by: Name (A–Z)</option>
        </select>

        <div class="filter-search-box">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input type="text" id="eventSearchInput">
        </div>
      </div>

      <!-- 3 Event Cards with Blue Gradient Glass Effect -->
      <div class="events-cards-grid">
        <div class="event-banner-card">
          <div class="event-banner-thumb">
            <img src="Img/landing_bg.jpeg" alt="Western Music stage" style="filter: brightness(0.8) hue-rotate(220deg);">
            <span class="badge-stage-tag">On-stage</span>
          </div>
          <div class="event-card-body">
            <h3 class="event-card-title">Western Music</h3>
            <div class="event-meta-line">
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                </svg>
                <span>24 Jan 2026</span>
              </div>
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>10:00 AM</span>
              </div>
            </div>
            <div class="event-venue-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>Main Auditorium</span>
            </div>
            <div class="event-card-footer">
              <button class="btn-view-details btn-open-rules">
                <span>View Details</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="event-banner-card">
          <div class="event-banner-thumb">
            <img src="Img/sec_bg.jpeg" alt="Group Dance celebration" style="filter: brightness(0.85) saturate(1.2);">
            <span class="badge-stage-tag team">Team</span>
          </div>
          <div class="event-card-body">
            <h3 class="event-card-title">Group Dance</h3>
            <div class="event-meta-line">
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                </svg>
                <span>25 Jan 2026</span>
              </div>
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>02:00 PM</span>
              </div>
            </div>
            <div class="event-venue-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>Open Air Theatre</span>
            </div>
            <div class="event-card-footer">
              <button class="btn-view-details btn-open-rules">
                <span>View Details</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="event-banner-card">
          <div class="event-banner-thumb">
            <img src="Img/log_bg.jpeg" alt="Painting brushes art" style="filter: brightness(0.85) contrast(1.1);">
            <span class="badge-stage-tag">Off-stage</span>
          </div>
          <div class="event-card-body">
            <h3 class="event-card-title">Painting</h3>
            <div class="event-meta-line">
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                </svg>
                <span>26 Jan 2026</span>
              </div>
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>09:00 AM</span>
              </div>
            </div>
            <div class="event-venue-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>Fine Arts Block</span>
            </div>
            <div class="event-card-footer">
              <button class="btn-view-details btn-open-rules">
                <span>View Details</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <main class="container">
    <!-- Participating Teams Section (Shift I & Shift II) -->
    <section class="organisers-section-wrap" id="teams" style="margin-top: 24px;">
      <div style="text-align: center; margin-bottom: 18px;">
        <h3 style="font-family: var(--font-display); font-size: 2rem; font-weight: 800; color: #0A1C3E;">Participating Teams</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-top: 4px;">Departments competing across Shift I &amp; Shift II at INDEP 2026.</p>
        <div style="display: inline-flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 14px;" id="teamsShiftTabs">
          <button type="button" class="filter-chip-btn active" data-shift="all">All Teams (30)</button>
          <button type="button" class="filter-chip-btn" data-shift="shift1">Shift I (12)</button>
          <button type="button" class="filter-chip-btn" data-shift="shift2">Shift II (18)</button>
        </div>
      </div>
      <div id="landingTeamsGrid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;">
        <!-- Populated via landing.js -->
      </div>
    </section>

    <!-- Gallery Section (Event-wise Albums) -->
    <section class="gallery-section-wrap" id="gallery">
      <div style="text-align: center; margin-bottom: 24px;">
        <h3 style="font-family: var(--font-display); font-size: 2rem; font-weight: 800; color: #0A1C3E;">Event-Wise Festival Gallery</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-top: 4px;">Hover over an event album to preview highlights, or click to explore all photographs.</p>
      </div>
      <div class="gallery-grid-row" id="galleryAlbumsGrid">
        <!-- Dynamically populated from published event albums -->
      </div>
    </section>

    <!-- Patrons & Fine Arts Organisers Section -->
    <section class="organisers-section-wrap">
      <div style="text-align: center; margin-bottom: 10px;">
        <h3 style="font-family: var(--font-display); font-size: 1.9rem; font-weight: 800; color: #0A1C3E;">Patrons & Fine Arts Organisers</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-top: 4px;">Fine Arts Association • St. Joseph's College (Autonomous), Tiruchirappalli</p>
      </div>
      <div class="organisers-grid">
        <div class="organiser-card accent-violet">
          <span class="organiser-role">Rector</span>
          <div class="organiser-name">Rev. Dr. Pavulraj Michael SJ</div>
        </div>
        <div class="organiser-card accent-pink">
          <span class="organiser-role">Secretary</span>
          <div class="organiser-name">Rev. Dr. M. Arockiasamy Xavier SJ</div>
        </div>
        <div class="organiser-card">
          <span class="organiser-role">Principal</span>
          <div class="organiser-name">Rev. Dr. K. Arockiam SJ</div>
        </div>
        <div class="organiser-card accent-teal">
          <span class="organiser-role">Deputy Principal</span>
          <div class="organiser-name">Dr. D. Kumar</div>
          <div class="organiser-sub">St. Joseph's College</div>
        </div>
        <div class="organiser-card accent-amber">
          <span class="organiser-role">Vice Principal & Organiser</span>
          <div class="organiser-name">Rev. Dr. S. Arul Oli SJ</div>
          <div class="organiser-sub">INDEP Organiser</div>
        </div>
        <div class="organiser-card">
          <span class="organiser-role">Coordinator, Fine Arts</span>
          <div class="organiser-name">Dr. A. Vimal Jerald</div>
          <div class="organiser-sub" style="display:inline-flex;align-items:center;gap:5px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg> +91 96981 11008</div>
        </div>
        <div class="organiser-card accent-teal">
          <span class="organiser-role">INDEP Organiser</span>
          <div class="organiser-name">Dr. John Kennedy</div>
          <div class="organiser-sub">Fine Arts Association</div>
        </div>
      </div>
    </section>

    <!-- Slim Footer -->
    <footer class="site-footer-dark" id="contact">
      <div class="footer-copyright-bar">
        <span>© 2026 INDEP – FrontierWox Tech Pvt Ltd. All Rights Reserved.</span>
        <div class="footer-powered-by">
          <span>Powered by</span>
          <a href="https://www.frontierwox.in" target="_blank" rel="noopener noreferrer" class="footer-powered-logo-wrap" title="FrontierWox Tech Private Limited">
            <img src="logo.jpeg" alt="FrontierWox Tech Private Limited">
          </a>
        </div>
      </div>
    </footer>
  </main>

  <div class="modal-backdrop" id="rulesModal" role="dialog" aria-modal="true" aria-labelledby="modalRulesTitle">
    <div class="modal-card">
      <div class="modal-header">
        <h3 class="modal-title" id="modalRulesTitle">INDEP 2026 - Festival Rules & Guidelines</h3>
        <button class="modal-close-btn btn-close-rules" aria-label="Close dialog">&times;</button>
      </div>
      <div class="modal-body">
        <p>Official guidelines established by the Cultural Affairs Committee of St. Joseph's College:</p>
        <ul class="rules-list">
          <li><strong>Eligibility:</strong> Bonafide undergraduate and postgraduate students with college ID.</li>
          <li><strong>Registration:</strong> Contingents must register through Department Portals.</li>
          <li><strong>Reporting:</strong> Report at venue 45 minutes prior to event commencement.</li>
          <li><strong>Safety:</strong> No hazardous fire, liquid, or colored chemical powders permitted on stage.</li>
          <li><strong>Decisions:</strong> Jury verdicts are final and conclusive.</li>
        </ul>
        <div style="margin-top: 20px; text-align: right;">
          <button class="btn-primary-explore btn-close-rules" style="padding: 10px 22px;">Close & Accept</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Dedicated Event Album Lightbox Modal (Download disabled, right-click blocked) -->
  <div class="album-lightbox-backdrop" id="albumLightboxModal" role="dialog" aria-modal="true" oncontextmenu="return false;" ondragstart="return false;" style="user-select:none;-webkit-user-select:none;">
    <div class="album-lightbox-box" id="albumLightboxBox">
      <div class="album-lightbox-header">
        <div>
          <h3 id="lightboxAlbumTitle" style="font-family:var(--font-display);font-size:1.2rem;font-weight:800;color:#0A1C3E;margin:0;">Event Album</h3>
          <small id="lightboxPhotoCaption" style="color:#5E718D;font-weight:600;"></small>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" id="lightboxFullscreenBtn" class="btn-view-details" style="padding:7px 14px;font-size:0.82rem;" title="Toggle Fullscreen">Fullscreen</button>
          <button type="button" id="lightboxCloseBtn" class="modal-close-btn" aria-label="Close album">&times;</button>
        </div>
      </div>
      <div class="album-lightbox-stage">
        <button type="button" class="album-nav-btn prev" id="lightboxPrevBtn" aria-label="Previous photo">‹</button>
        <img id="lightboxMainImg" src="" alt="Album Photo" oncontextmenu="return false;" ondragstart="return false;" style="-webkit-user-drag:none;user-select:none;">
        <button type="button" class="album-nav-btn next" id="lightboxNextBtn" aria-label="Next photo">›</button>
      </div>
      <div class="album-thumbs-strip" id="lightboxThumbsStrip" oncontextmenu="return false;"></div>
    </div>
  </div>

  <script src="assets/js/data-store.js?v=20261202i"></script>
  <script src="assets/js/landing.js?v=20261202i"></script>
</body>
</html>
