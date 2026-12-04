/**
 * INDEP 2026 - Interactive Frontend Engine
 * St. Joseph's College Annual Cultural Festival
 */

document.addEventListener('DOMContentLoaded', () => {
  // 0. Live Countdown Timer to Dec 18, 2026 (09:00 AM IST)
  const targetDate = new Date('2026-12-18T09:00:00+05:30').getTime();
  function updateCountdown() {
    const cdDays = document.getElementById('cdDays');
    const cdHours = document.getElementById('cdHours');
    const cdMins = document.getElementById('cdMins');
    const cdSecs = document.getElementById('cdSecs');
    const labelEl = document.getElementById('countdownStatusLabel');
    const boxesEl = document.getElementById('countdownBoxes');
    if (!cdDays || !cdHours || !cdMins || !cdSecs) return;

    const now = Date.now();
    const diff = targetDate - now;

    if (diff <= 0) {
      if (labelEl) labelEl.innerText = '🎉 INDEP 2026 IS LIVE • ST. JOSEPH\'S COLLEGE';
      if (boxesEl) boxesEl.style.display = 'none';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);

    cdDays.innerText = String(days).padStart(2, '0');
    cdHours.innerText = String(hours).padStart(2, '0');
    cdMins.innerText = String(mins).padStart(2, '0');
    cdSecs.innerText = String(secs).padStart(2, '0');
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 1. Sticky Navigation Blur & Opacity on Scroll
  const siteHeader = document.getElementById('siteHeader');
  const handleScroll = () => {
    if (window.scrollY > 40) {
      siteHeader?.classList.add('scrolled');
    } else {
      siteHeader?.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // 2. Mobile Menu Toggle
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.classList.toggle('open');
      mobileMenu.classList.toggle('open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('open');
        mobileMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 3. Active Navigation Highlight + Smooth Sliding Glider (Home, Event, Team, Gallery, Contact)
  const navCenterPill = document.querySelector('.nav-center-pill');
  const navPillLinks = Array.from(document.querySelectorAll('.nav-center-pill .nav-pill-item'));
  const navSectionIds = ['home', 'events', 'teams', 'gallery', 'contact'];
  let navGlider = null;

  if (navCenterPill && navPillLinks.length > 0) {
    navGlider = document.createElement('span');
    navGlider.className = 'nav-pill-glider';
    navCenterPill.prepend(navGlider);
    navCenterPill.classList.add('has-glider');
  }

  function moveNavGlider(targetEl) {
    if (!navGlider || !targetEl) return;
    navGlider.style.width = `${targetEl.offsetWidth}px`;
    navGlider.style.transform = `translate3d(${targetEl.offsetLeft}px, 0, 0)`;
  }

  function setActiveNavById(activeId) {
    let activeEl = null;
    navPillLinks.forEach(link => {
      const isMatch = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('active', isMatch);
      if (isMatch) activeEl = link;
    });
    if (activeEl) moveNavGlider(activeEl);
    mobileLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
    });
  }

  let manualNavLockUntil = 0;

  function updateActiveNavOnScroll() {
    if (navPillLinks.length === 0 || Date.now() < manualNavLockUntil) return;
    const scrollPos = window.scrollY + 140;
    const atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 24);
    if (atBottom) {
      setActiveNavById('contact');
      return;
    }

    let currentId = 'home';
    for (const id of navSectionIds) {
      if (id === 'home') continue;
      const el = document.getElementById(id);
      if (!el) continue;
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (scrollPos >= top) {
        currentId = id;
      }
    }
    setActiveNavById(currentId);
  }

  navPillLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = (link.getAttribute('href') || '').replace('#', '');
      if (targetId) {
        manualNavLockUntil = Date.now() + 750;
        setActiveNavById(targetId);
      }
    });
  });

  window.addEventListener('resize', () => {
    const activeEl = navCenterPill?.querySelector('.nav-pill-item.active');
    if (activeEl) moveNavGlider(activeEl);
  });

  window.addEventListener('scroll', updateActiveNavOnScroll, { passive: true });
  updateActiveNavOnScroll();

  // 4. Events Filter by Date and Participation Type (Individual vs Team)
  const filterTypeBtns = document.querySelectorAll('[data-filter-type]');
  const filterDateBtns = document.querySelectorAll('[data-filter-date]');
  const eventRows = document.querySelectorAll('.event-table-row');
  const noEventsAlert = document.getElementById('noEventsAlert');

  let currentType = 'all';
  let currentDate = 'all';

  function applyEventFilters() {
    let visibleCount = 0;
    eventRows.forEach(row => {
      const rowType = row.getAttribute('data-type');
      const rowDate = row.getAttribute('data-date');

      const matchType = (currentType === 'all') || (rowType === currentType);
      const matchDate = (currentDate === 'all') || (rowDate === currentDate);

      if (matchType && matchDate) {
        row.style.display = '';
        visibleCount++;
      } else {
        row.style.display = 'none';
      }
    });

    if (noEventsAlert) {
      noEventsAlert.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  filterTypeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterTypeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentType = btn.getAttribute('data-filter-type') || 'all';
      applyEventFilters();
    });
  });

  filterDateBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterDateBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDate = btn.getAttribute('data-filter-date') || 'all';
      applyEventFilters();
    });
  });

  // 5. Rules Modal Open/Close System
  const rulesModal = document.getElementById('rulesModal');
  const openRulesBtns = document.querySelectorAll('.btn-open-rules');
  const closeRulesBtns = document.querySelectorAll('.btn-close-rules');

  const openRules = (specificRuleTitle = null) => {
    if (rulesModal) {
      if (specificRuleTitle) {
        const titleEl = document.getElementById('modalRulesTitle');
        if (titleEl) titleEl.innerText = specificRuleTitle;
      }
      rulesModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  const closeRules = () => {
    if (rulesModal) {
      rulesModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  };

  openRulesBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openRules();
    });
  });

  closeRulesBtns.forEach(btn => {
    btn.addEventListener('click', closeRules);
  });

  if (rulesModal) {
    rulesModal.addEventListener('click', (e) => {
      if (e.target === rulesModal) {
        closeRules();
      }
    });
  }

  // Allow ESC key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeRules();
    }
  });

  // 6. Smooth counter animations for Hero Stats
  const statNumbers = document.querySelectorAll('.stat-number');
  let hasAnimatedStats = false;

  const animateStats = () => {
    if (hasAnimatedStats) return;
    hasAnimatedStats = true;

    statNumbers.forEach(stat => {
      const target = parseInt(stat.getAttribute('data-target') || '0', 10);
      const suffix = stat.getAttribute('data-suffix') || '';
      let current = 0;
      const step = Math.ceil(target / 40);
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          stat.innerText = target + suffix;
          clearInterval(timer);
        } else {
          stat.innerText = current + suffix;
        }
      }, 35);
    });
  };

  const heroSection = document.getElementById('home');
  if (heroSection) {
    const heroObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        animateStats();
      }
    }, { threshold: 0.3 });
    heroObserver.observe(heroSection);
  }

  // 7. Dynamic Hero Stats, Announcements & Events Grid
  if (typeof IndepDataEngine !== 'undefined') {
    const evs = IndepDataEngine.get('EVENTS') || [];
    const depts = IndepDataEngine.get('DEPARTMENTS') || [];
    const anns = (IndepDataEngine.get('ANNOUNCEMENTS') || []).filter(a => a.published !== false && (a.target === 'all' || a.target === 'landing'));
    const statEv = document.getElementById('heroStatEvents');
    const statDept = document.getElementById('heroStatDepts');
    const annEl = document.getElementById('landingAnnouncementText');
    if (statEv) statEv.innerText = evs.length;
    if (statDept) statDept.innerText = depts.length;
    if (annEl && anns.length > 0) annEl.innerText = anns[0].title;
  }

  const eventsGrid = document.querySelector('.events-cards-grid');
  const filterChips = document.querySelectorAll('.filter-chip-btn[data-filter]');
  const eventSearchInput = document.getElementById('eventSearchInput');
  const eventDateFilter = document.getElementById('eventDateFilter');
  const eventSortSelect = document.getElementById('eventSortSelect');
  let activeChipFilter = 'all';

  function renderLandingEvents() {
    if (!eventsGrid || typeof IndepDataEngine === 'undefined') return;
    const allEvents = IndepDataEngine.get('EVENTS') || [];
    const q = (eventSearchInput?.value || '').toLowerCase();
    const dateVal = eventDateFilter?.value || 'all';
    const sortVal = eventSortSelect?.value || 'upcoming';

    const filtered = allEvents.filter(ev => {
      const matchSearch = !q || ev.name.toLowerCase().includes(q) || (ev.venue || '').toLowerCase().includes(q);
      const matchDate = dateVal === 'all' || ev.date === dateVal;
      let matchChip = true;
      if (activeChipFilter === 'individual') matchChip = ev.participationType === 'Individual';
      else if (activeChipFilter === 'team') matchChip = ev.participationType === 'Team';
      else if (activeChipFilter === 'on-stage') matchChip = ev.category === 'On-stage';
      else if (activeChipFilter === 'off-stage') matchChip = ev.category === 'Off-stage';
      return matchSearch && matchChip && matchDate;
    });

    if (sortVal === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      filtered.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    }

    const fallbackImgs = ['Img/landing_bg.jpeg', 'Img/sec_bg.jpeg', 'Img/log_bg.jpeg'];
    eventsGrid.innerHTML = filtered.slice(0, 6).map((ev, i) => {
      const thumbSrc = ev.photo || fallbackImgs[i % fallbackImgs.length];
      const tagClass = ev.participationType === 'Team' ? 'team' : '';
      return `
        <div class="event-banner-card">
          <div class="event-banner-thumb">
            <img src="${thumbSrc}" alt="${ev.name}">
            <span class="badge-stage-tag ${tagClass}">${ev.category} • ${ev.participationType}</span>
          </div>
          <div class="event-card-body">
            <h3 class="event-card-title">${ev.name}</h3>
            <div class="event-meta-line">
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                <span>${ev.date}</span>
              </div>
              <div class="event-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span>${ev.time}</span>
              </div>
            </div>
            <div class="event-venue-line">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              <span>${ev.venue}</span>
            </div>
            <div class="event-card-footer">
              <button class="btn-view-details" onclick="openEventRulesPreview('${ev.id}')">
                <span>View Details</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('') || '<div style="grid-column:1/-1;text-align:center;color:#64748B;padding:24px;">No events match your current filter.</div>';
  }

  window.openEventRulesPreview = function(evId) {
    const events = IndepDataEngine.get('EVENTS') || [];
    const ev = events.find(e => e.id === evId);
    if (!ev) return;
    const titleEl = document.getElementById('modalRulesTitle');
    const bodyEl = rulesModal?.querySelector('.modal-body');
    if (titleEl) titleEl.innerText = `${ev.name} — Rules & Details`;
    if (bodyEl) {
      const rulesHtml = (ev.rules || []).map(r => `<li>${r}</li>`).join('') || '<li>Standard INDEP 2026 festival rules apply.</li>';
      bodyEl.innerHTML = `
        <p style="margin-bottom:10px;"><strong>Category:</strong> ${ev.category} (${ev.participationType}) • <strong>Venue:</strong> ${ev.venue}</p>
        <p style="margin-bottom:12px;"><strong>Schedule:</strong> ${ev.date} at ${ev.time} • <strong>Team Limit:</strong> ${ev.minParticipants}–${ev.maxParticipants} Members</p>
        <ul class="rules-list">${rulesHtml}</ul>
        <div style="margin-top:20px;text-align:right;">
          <button class="btn-primary-explore btn-close-rules" style="padding:10px 22px;" onclick="document.getElementById('rulesModal').classList.remove('active');document.body.style.overflow='';">Close</button>
        </div>
      `;
    }
    rulesModal?.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
      filterChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeChipFilter = chip.getAttribute('data-filter') || 'all';
      renderLandingEvents();
    });
  });

  if (eventSearchInput) {
    eventSearchInput.addEventListener('input', renderLandingEvents);
  }
  if (eventDateFilter) {
    eventDateFilter.addEventListener('change', renderLandingEvents);
  }
  if (eventSortSelect) {
    eventSortSelect.addEventListener('change', renderLandingEvents);
  }
  renderLandingEvents();

  // 8. Event-Wise Gallery Albums with Hover Animation & Dedicated Lightbox
  const albumsGrid = document.getElementById('galleryAlbumsGrid');
  const lightboxModal = document.getElementById('albumLightboxModal');
  const lightboxBox = document.getElementById('albumLightboxBox');
  const lightboxTitle = document.getElementById('lightboxAlbumTitle');
  const lightboxCaption = document.getElementById('lightboxPhotoCaption');
  const lightboxMainImg = document.getElementById('lightboxMainImg');
  const lightboxThumbs = document.getElementById('lightboxThumbsStrip');
  const lightboxDownloadBtn = document.getElementById('lightboxDownloadBtn');
  const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
  const lightboxNextBtn = document.getElementById('lightboxNextBtn');
  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  const lightboxFullscreenBtn = document.getElementById('lightboxFullscreenBtn');

  let currentAlbum = null;
  let currentPhotoIdx = 0;

  function renderGalleryAlbums() {
    if (!albumsGrid || typeof IndepDataEngine === 'undefined') return;
    const albums = (IndepDataEngine.get('GALLERY') || [])
      .filter(a => a.published !== false)
      .sort((a, b) => (a.displayOrder || 99) - (b.displayOrder || 99));

    if (albums.length === 0) {
      albumsGrid.innerHTML = '<div style="text-align:center;color:#64748B;padding:24px;">No published event albums yet.</div>';
      return;
    }

    const renderCard = (alb) => {
      const photos = alb.photos || [];
      const count = photos.length;
      const cover = alb.coverImage || (photos[0] ? photos[0].src : 'Img/landing_bg.jpeg');
      return `
        <div class="gallery-photo-card gallery-album-card" data-album-id="${alb.id}" oncontextmenu="return false;" ondragstart="return false;" style="user-select:none;-webkit-user-select:none;">
          <div class="gallery-album-thumb-wrap">
            <img src="${cover}" alt="${alb.eventName}" loading="lazy" oncontextmenu="return false;" ondragstart="return false;" style="-webkit-user-drag:none;">
            <span class="gallery-album-hover-indicator">Previewing</span>
            <span class="gallery-album-count-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg> ${count} Photo${count === 1 ? '' : 's'}</span>
          </div>
          <div class="gallery-photo-content">
            <h4 class="gallery-photo-title">${alb.eventName}</h4>
            <p class="gallery-photo-desc">${alb.description || 'Event highlights & photographs.'}</p>
          </div>
        </div>
      `;
    };

    const trackItems = [...albums, ...albums];
    albumsGrid.setAttribute('oncontextmenu', 'return false;');
    albumsGrid.innerHTML = `<div class="gallery-marquee-track">${trackItems.map(renderCard).join('')}</div>`;

    const oldMoreBtn = document.getElementById('galleryMoreAlbumsWrap');
    if (oldMoreBtn) oldMoreBtn.remove();

    // Attach hover running animation & click lightbox handlers
    document.querySelectorAll('.gallery-album-card').forEach(card => {
      const albId = card.getAttribute('data-album-id');
      const alb = albums.find(a => a.id === albId);
      if (!alb) return;
      const imgEl = card.querySelector('.gallery-album-thumb-wrap img');
      const photos = alb.photos || [];
      const cover = alb.coverImage || (photos[0] ? photos[0].src : 'Img/landing_bg.jpeg');
      let hoverTimer = null;
      let slideIdx = 0;

      card.addEventListener('mouseenter', () => {
        if (photos.length <= 1) return;
        hoverTimer = setInterval(() => {
          slideIdx = (slideIdx + 1) % photos.length;
          imgEl.style.opacity = '0.65';
          setTimeout(() => {
            imgEl.src = photos[slideIdx].src;
            imgEl.style.opacity = '1';
          }, 180);
        }, 1000);
      });

      card.addEventListener('mouseleave', () => {
        if (hoverTimer) {
          clearInterval(hoverTimer);
          hoverTimer = null;
        }
        imgEl.src = cover;
        imgEl.style.opacity = '1';
      });

      card.addEventListener('click', () => openAlbumLightbox(alb));
    });
  }

  function openAlbumLightbox(album) {
    if (!lightboxModal || !album) return;
    currentAlbum = album;
    currentPhotoIdx = 0;
    updateLightboxSlide();
    lightboxModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function updateLightboxSlide() {
    if (!currentAlbum) return;
    const photos = currentAlbum.photos || [];
    if (photos.length === 0) return;
    const photo = photos[currentPhotoIdx];

    lightboxTitle.innerText = `${currentAlbum.eventName} (${currentPhotoIdx + 1}/${photos.length})`;
    lightboxCaption.innerText = photo.caption || currentAlbum.description || '';
    lightboxMainImg.src = photo.src;

    if (lightboxThumbs) {
      lightboxThumbs.innerHTML = photos.map((p, idx) => `
        <img src="${p.src}" class="album-thumb-item ${idx === currentPhotoIdx ? 'active' : ''}" data-idx="${idx}" alt="${p.caption || 'Photo'}" oncontextmenu="return false;" ondragstart="return false;" style="-webkit-user-drag:none;user-select:none;">
      `).join('');
      lightboxThumbs.querySelectorAll('.album-thumb-item').forEach(thumb => {
        thumb.addEventListener('click', () => {
          currentPhotoIdx = parseInt(thumb.getAttribute('data-idx'), 10);
          updateLightboxSlide();
        });
      });
    }
  }

  function closeLightbox() {
    lightboxModal?.classList.remove('active');
    lightboxBox?.classList.remove('fullscreen');
    document.body.style.overflow = '';
  }

  lightboxPrevBtn?.addEventListener('click', () => {
    if (!currentAlbum || !currentAlbum.photos?.length) return;
    currentPhotoIdx = (currentPhotoIdx - 1 + currentAlbum.photos.length) % currentAlbum.photos.length;
    updateLightboxSlide();
  });

  lightboxNextBtn?.addEventListener('click', () => {
    if (!currentAlbum || !currentAlbum.photos?.length) return;
    currentPhotoIdx = (currentPhotoIdx + 1) % currentAlbum.photos.length;
    updateLightboxSlide();
  });

  lightboxCloseBtn?.addEventListener('click', closeLightbox);
  lightboxFullscreenBtn?.addEventListener('click', () => {
    lightboxBox?.classList.toggle('fullscreen');
  });
  lightboxModal?.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightboxModal?.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxPrevBtn?.click();
    if (e.key === 'ArrowRight') lightboxNextBtn?.click();
  });

  renderGalleryAlbums();

  // Announcement Marquee + View Announcements Modal
  function updateLandingAnnouncementMarquee() {
    const annEl = document.getElementById('landingAnnouncementText');
    if (!annEl || typeof IndepDataEngine === 'undefined') return;
    const anns = (IndepDataEngine.get('ANNOUNCEMENTS') || []).filter(a => a.published !== false && (a.target === 'all' || a.target === 'landing'));
    if (anns.length > 0) {
      annEl.textContent = anns.map(a => `${a.title}${a.content ? ' — ' + a.content : ''}`).join('   •   ');
    } else {
      annEl.textContent = "Welcome to INDEP 2026 — St. Joseph's College Cultural Festival.";
    }
  }
  updateLandingAnnouncementMarquee();

  function openLandingAnnouncementsModal() {
    const anns = (typeof IndepDataEngine !== 'undefined' ? (IndepDataEngine.get('ANNOUNCEMENTS') || []) : [])
      .filter(a => a.published !== false && (a.target === 'all' || a.target === 'landing'));
    let modal = document.getElementById('landingAnnouncementsModal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'landingAnnouncementsModal';
    modal.className = 'modal-backdrop active';
    modal.innerHTML = `
      <div class="modal-card" style="max-width:620px;width:92%;">
        <div class="modal-header">
          <h3 class="modal-title">Festival Announcements</h3>
          <button type="button" class="modal-close-btn" id="closeLandingAnnModal">&times;</button>
        </div>
        <div class="modal-body" style="max-height:70vh;overflow-y:auto;">
          ${anns.length === 0 ? '<p style="color:#64748B;text-align:center;padding:18px 0;">No announcements posted yet.</p>' : anns.map(a => `
            <div style="padding:14px 16px;border:1px solid #E2ECF8;border-radius:14px;background:#F8FAFD;margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                <strong style="color:#0A1C3E;font-size:1rem;">${a.title}</strong>
                <span style="font-size:0.74rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#EFF6FF;color:#1A64F0;">${(a.priority || 'normal').toUpperCase()}</span>
              </div>
              <p style="color:#475569;font-size:0.88rem;line-height:1.5;margin:0;">${a.content || ''}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('#closeLandingAnnModal').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };
  }

  window.openLandingAnnouncementsModal = openLandingAnnouncementsModal;
  document.getElementById('landingViewAnnouncementsBtn')?.addEventListener('click', openLandingAnnouncementsModal);

  function openAllAlbumsModal(albums) {
    let modal = document.getElementById('allAlbumsModal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'allAlbumsModal';
    modal.className = 'modal-backdrop active';
    modal.setAttribute('oncontextmenu', 'return false;');
    modal.innerHTML = `
      <div class="modal-card" style="max-width:860px;width:94%;user-select:none;-webkit-user-select:none;">
        <div class="modal-header">
          <h3 class="modal-title">All Event Albums (${albums.length})</h3>
          <button type="button" class="modal-close-btn" id="closeAllAlbumsModal">&times;</button>
        </div>
        <div class="modal-body" style="max-height:74vh;overflow-y:auto;">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;">
            ${albums.map(alb => {
              const photos = alb.photos || [];
              const cover = alb.coverImage || (photos[0] ? photos[0].src : 'Img/landing_bg.jpeg');
              return `
                <div class="gallery-photo-card modal-album-item" data-album-id="${alb.id}" style="cursor:pointer;" oncontextmenu="return false;" ondragstart="return false;">
                  <div class="gallery-album-thumb-wrap">
                    <img src="${cover}" alt="${alb.eventName}" style="-webkit-user-drag:none;">
                    <span class="gallery-album-count-badge">${photos.length} Photo${photos.length === 1 ? '' : 's'}</span>
                  </div>
                  <div class="gallery-photo-content">
                    <h4 class="gallery-photo-title">${alb.eventName}</h4>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('#closeAllAlbumsModal').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };
    modal.querySelectorAll('.modal-album-item').forEach(item => {
      item.addEventListener('click', () => {
        const alb = albums.find(a => a.id === item.getAttribute('data-album-id'));
        close();
        if (alb) openAlbumLightbox(alb);
      });
    });
  }

  // Participating Teams (Shift I & Shift II from INDEP 2026 reference)
  const SHIFT_1_TEAMS = [
    'Botany', 'Chemistry', 'Commerce', 'Computer Science', 'Economics', 'English',
    'HRM', 'History', 'Mathematics', 'Physics', 'Statistics', 'Tamil'
  ];
  const SHIFT_2_TEAMS = [
    'Artificial Intelligence', 'B.Voc SD & SA', 'B.Voc Visom & Vis.com Tech & Phy. Edn',
    'Bio-Chemistry & Bio-Technology', 'Business Administration (BBA)', 'Business Analytics',
    'Commerce', 'Commerce CA', 'Commerce Honours', 'Computer Science', 'Data Science',
    'Electronics', 'English', 'Information Technology', 'Mathematics', 'Physics',
    'Psychology', 'Strategic Finance'
  ];

  function renderLandingTeams(shiftFilter = 'all') {
    const grid = document.getElementById('landingTeamsGrid');
    if (!grid) return;

    const list = [];
    if (shiftFilter === 'all' || shiftFilter === 'shift1') {
      SHIFT_1_TEAMS.forEach((name, idx) => list.push({ name, shift: 'Shift I', num: idx + 1, color: '#1A64F0', bg: '#EFF6FF' }));
    }
    if (shiftFilter === 'all' || shiftFilter === 'shift2') {
      SHIFT_2_TEAMS.forEach((name, idx) => list.push({ name, shift: 'Shift II', num: idx + 1, color: '#7C3AED', bg: '#F5F3FF' }));
    }

    grid.innerHTML = list.map(t => `
      <div style="background:#FFFFFF;border:1.5px solid #E2ECF8;border-left:4px solid ${t.color};border-radius:14px;padding:14px 16px;box-shadow:0 4px 12px rgba(11,37,98,0.04);display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div style="min-width:0;">
          <div style="font-weight:700;color:#0A1C3E;font-size:0.92rem;line-height:1.3;">${t.num}. ${t.name}</div>
          <span style="display:inline-block;margin-top:4px;font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:${t.bg};color:${t.color};">${t.shift}</span>
        </div>
      </div>
    `).join('');
  }

  const teamTabs = document.querySelectorAll('#teamsShiftTabs .filter-chip-btn');
  teamTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      teamTabs.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderLandingTeams(btn.getAttribute('data-shift') || 'all');
    });
  });
  renderLandingTeams('all');

  window.addEventListener('indep:db-synced', () => {
    const evs = IndepDataEngine.get('EVENTS') || [];
    const depts = IndepDataEngine.get('DEPARTMENTS') || [];
    const statEv = document.getElementById('heroStatEvents');
    const statDept = document.getElementById('heroStatDepts');
    if (statEv) statEv.innerText = evs.length;
    if (statDept) statDept.innerText = depts.length;
    updateLandingAnnouncementMarquee();
    renderLandingEvents();
    renderGalleryAlbums();
  });
});
