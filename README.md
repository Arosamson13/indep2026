# INDEP 2026 - Production Web Platform
## St. Joseph's College (Autonomous), Tiruchirappalli
### Annual College Cultural Festival

---

### 🎨 Theme & Palette
- **Design System:** White + Royal Blue + Glassmorphism
- **Primary Blue:** `#155EEF`
- **Deep Navy:** `#082B70`
- **Secondary Blue:** `#2563EB`
- **Light Blue:** `#EAF2FF`
- **Background:** `#F7FAFF`
- **White:** `#FFFFFF`
- **Primary Text:** `#101828`
- **Secondary Text:** `#667085`
- **Border:** `#E4EAF4`

---

### 🏛️ Architecture & File Structure

```
INDEP 2026/
├── Img/                                  # College photographs & branding
│   ├── landing_bg.jpeg                   # Main landing page hero background
│   ├── log_bg.jpeg                       # Login page background (Chapel architecture)
│   ├── sec_bg.jpeg                       # About section background
│   ├── logo.png                          # Original college crest
│   └── logo-optimized.png                # High-res web-optimized logo derivative (46 KB)
├── assets/
│   ├── css/
│   │   ├── main.css                      # Master design system & glassmorphism components
│   │   └── login.css                     # Login page and role-switcher styles
│   └── js/
│       ├── landing.js                    # Sticky nav, filter system, modals, counter animations
│       └── login.js                      # Role switcher, password toggle, async auth & demo autofill
├── includes/
│   ├── config.php                        # Global festival constants, paths, and demo credentials
│   ├── auth.php                          # AuthService class for Admin & Department authentication
│   ├── navbar.php                        # Glassmorphic responsive navigation bar partial
│   ├── footer.php                        # Festival contact & organizers footer partial
│   └── rules_modal.php                   # Accessible modal dialog for festival rules
├── api/
│   ├── login.php                         # POST endpoint for Admin & Department login
│   ├── events.php                        # GET endpoint for filtered festival events
│   └── gallery.php                       # GET endpoint for gallery media
├── data/
│   ├── events.json                       # Central events repository (music, dance, arts, theatre, etc.)
│   └── gallery.json                      # Festival moments and photo captions
├── index.php                             # Production PHP Landing Page
├── login.php                             # Production PHP Login Portal
├── index.html                            # Standalone static preview of Landing Page
├── login.html                            # Standalone static preview of Login Portal
├── .htaccess                             # Apache / LiteSpeed server rewrite & security headers
└── README.md                             # Documentation & handover manual
```

---

### 🚀 Modules Implemented

#### 1. Public Landing Page (`index.php` / `index.html`)
- **Navigation Bar:**
  - Sticky positioning with dynamic opacity increase on scroll.
  - Backdrop blur glassmorphism effect (`rgba(255, 255, 255, 0.72)` to `0.92`).
  - Active section indicator using `IntersectionObserver`.
  - Responsive mobile hamburger menu with smooth drop-down drawer.
  - Direct links to **Home**, **About**, **Events**, **Gallery**, **Contact**, and **Portal Login**.
- **Home (Hero):**
  - Uses `landing_bg.jpeg` with a dark navy royal blue gradient overlay.
  - Features tagline badge: *"Celebrate • Connect • Create"*.
  - Large bold heading: **INDEP 2026**.
  - Subline: *"The ultimate inter-departmental celebration of artistic expression, musical synergy, and cultural brilliance."*
  - Interactive CTA buttons: **Explore Events** and **Festival Rules** (opens glass modal).
  - 3 dynamic glass stat cards: **24+ Total Events**, **18 Total Departments**, and **1 Grand Celebration** with smooth animated counting.
- **About Section:**
  - Uses `sec_bg.jpeg` with an elegant vignette overlay highlighting St. Joseph's College legacy.
  - Clear 2-line summary of the festival.
  - Quick action buttons: **View Event Rules** and **Login to Portal**.
- **Events Section:**
  - Dynamic filtering system by **Date** (Day 1 / Day 2 / All Days) and **Participation Type** (Individual Solo / Department Teams).
  - Clean table layout with mobile-responsive card fallback displaying Event Name, Category, Team Size, Date, Time, and Campus Venue.
  - Automatically loads from `data/events.json` and `api/events.php`.
- **Gallery Section:**
  - Continuous animated marquee track that glides smoothly across the screen.
  - Pauses automatically on user hover for interactive viewing.
  - Shows photographs, badges, titles, and descriptive captions.
- **Contact & Footer:**
  - Official organizer information: Cultural Affairs Committee, St. Joseph's College.
  - Phone helpline numbers, email address, campus address, and quick links.

#### 2. Authentication Portal (`login.php` / `login.html`)
- Full-screen `log_bg.jpeg` background with a subtle blue-white glassmorphic overlay preserving the historic college chapel architecture.
- **Role Switcher:** Instant toggle between **Central Admin** and **Department User** portals.
- Password show/hide toggle.
- Asynchronous form submission connected to `api/login.php` with session creation (`AuthService`).
- **Autofill testing chips** for rapid inspection:
  - Admin: `admin` / `indep@2026`
  - Department: `cs_dept` / `cs#2026`
- Production architecture ready for adding full dashboards in Phase 2.
