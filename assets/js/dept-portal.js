/**
 * INDEP 2026 - Master Department Portal Controller
 * Theme: White + Royal Blue + Glassmorphism
 * Modules:
 * 1. Dashboard: Hero Banner, 4 Stat Cards, Available Events, Recent Activities
 * 2. Available Events: Browse events with rules, deadlines, requirements
 * 3. Individual Registration: Student validation (max 4 events per student)
 * 4. Team Registration: Team validation (min/max size, 1 team per dept, accompanists)
 * 5. My Registrations: View status (Approved, Pending, Correction), print confirmation
 * 6. File Submissions: Upload required files (Audio MP3/WAV, Video MP4, Scripts PDF), version tracking
 * 7. Profile & Password: First login check, update president/secretary contacts
 */

document.addEventListener('DOMContentLoaded', () => {
  // Enforce Department login
  const currentUser = IndepDataEngine.getCurrentUser();
  if (!currentUser || currentUser.role !== 'department') {
    window.location.href = 'login.html';
    return;
  }

  // Sidebar navigation switcher
  const navLinks = document.querySelectorAll('.sidebar-nav-link[data-target]');
  const modules = document.querySelectorAll('.portal-module-view');

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('data-target');
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      modules.forEach(m => {
        if (m.id === targetId) {
          m.classList.add('active');
        } else {
          m.classList.remove('active');
        }
      });

      renderDeptModule(targetId);
    });
  });

  // Topbar notification toggle
  const notifBtn = document.getElementById('deptNotifBtn');
  const notifDropdown = document.getElementById('deptNotifDropdown');
  if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('active');
      renderDeptNotifications();
    });
    document.addEventListener('click', () => {
      notifDropdown.classList.remove('active');
    });
  }

  // Global topbar search
  const deptSearch = document.getElementById('deptGlobalSearch');
  if (deptSearch) {
    deptSearch.addEventListener('input', () => {
      const evNav = document.querySelector('.sidebar-nav-link[data-target="mod-dept-events"]');
      if (evNav && !document.getElementById('mod-dept-events').classList.contains('active')) {
        evNav.click();
      }
      renderDeptEvents(deptSearch.value.trim());
    });
  }

  // Initial load
  initDeptData();
  if (!enforceDeptFirstLogin()) {
    renderDeptDashboard();
  }
  renderDeptNotifications();
});

function enforceDeptFirstLogin() {
  const user = IndepDataEngine.getCurrentUser();
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const dept = depts.find(d => d.id === user.departmentId || d.username === user.username);
  const mainEl = document.querySelector('.portal-main');
  const sidebarEl = document.querySelector('.portal-sidebar');

  const settings = IndepDataEngine.get('SETTINGS') || {};
  if (!settings.requireFirstLoginSetup || !dept || !dept.firstLogin) {
    if (mainEl) { mainEl.style.visibility = ''; mainEl.style.filter = ''; mainEl.style.pointerEvents = ''; }
    if (sidebarEl) { sidebarEl.style.visibility = ''; sidebarEl.style.filter = ''; sidebarEl.style.pointerEvents = ''; }
    const existing = document.getElementById('deptFirstLoginModal');
    if (existing) existing.remove();
    return false;
  }

  if (mainEl) { mainEl.style.visibility = 'hidden'; mainEl.style.pointerEvents = 'none'; }
  if (sidebarEl) { sidebarEl.style.visibility = 'hidden'; sidebarEl.style.pointerEvents = 'none'; }

  if (document.getElementById('deptFirstLoginModal')) return true;

  const modal = document.createElement('div');
  modal.id = 'deptFirstLoginModal';
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:640px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Complete Department Setup</div>
      </div>
      <div class="portal-modal-body">
      <p style="font-size:0.88rem;color:#475569;margin-bottom:16px;">
        Welcome <strong>${dept.name}</strong>! Before accessing the dashboard, please update your department office bearers' profile and set a new password.
      </p>
      <form id="deptFirstLoginForm">
        <div class="form-grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">President Name *</label>
            <input type="text" id="flPresName" class="form-input-text" required value="${dept.presidentName && dept.presidentName !== 'Not Set' ? dept.presidentName : ''}">
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">President Phone *</label>
            <input type="tel" id="flPresPhone" class="form-input-text" required maxlength="10" minlength="10" pattern="[0-9]{10}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" value="${dept.presidentContact && /^\d{10}$/.test(dept.presidentContact) ? dept.presidentContact : ''}">
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">Secretary Name *</label>
            <input type="text" id="flSecName" class="form-input-text" required value="${dept.secretaryName && dept.secretaryName !== 'Not Set' ? dept.secretaryName : ''}">
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">Secretary Phone *</label>
            <input type="tel" id="flSecPhone" class="form-input-text" required maxlength="10" minlength="10" pattern="[0-9]{10}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" value="${dept.secretaryContact && /^\d{10}$/.test(dept.secretaryContact) ? dept.secretaryContact : ''}">
          </div>
        </div>
        <div class="form-grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">New Password *</label>
            <input type="password" id="flNewPwd" class="form-input-text" required minlength="5">
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;color:#0A1C3E;margin-bottom:4px;">Confirm Password *</label>
            <input type="password" id="flConfPwd" class="form-input-text" required minlength="5">
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;">Save Profile &amp; Unlock Dashboard</button>
      </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById('deptFirstLoginForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const pres = document.getElementById('flPresName').value.trim();
    const presPh = document.getElementById('flPresPhone').value.trim();
    const sec = document.getElementById('flSecName').value.trim();
    const secPh = document.getElementById('flSecPhone').value.trim();
    const newPwd = document.getElementById('flNewPwd').value.trim();
    const confPwd = document.getElementById('flConfPwd').value.trim();

    if (!pres || !presPh || !sec || !secPh) {
      return IndepUI.toast('Please fill in all President and Secretary details.', 'warning');
    }
    if (!/^\d{10}$/.test(presPh) || !/^\d{10}$/.test(secPh)) {
      return IndepUI.toast('Contact numbers must be exactly 10 digits.', 'error');
    }
    if (newPwd.length < 5) {
      return IndepUI.toast('New password must be at least 5 characters long.', 'warning');
    }
    if (newPwd !== confPwd) {
      return IndepUI.toast('Passwords do not match.', 'error');
    }

    const latestDepts = IndepDataEngine.get('DEPARTMENTS') || [];
    const target = latestDepts.find(d => d.id === user.departmentId || d.username === user.username);
    if (target) {
      target.presidentName = pres;
      target.presidentContact = presPh;
      target.secretaryName = sec;
      target.secretaryContact = secPh;
      target.tempPassword = newPwd;
      target.password = newPwd;
      target.firstLogin = false;
      IndepDataEngine.set('DEPARTMENTS', latestDepts);
      IndepDataEngine.pushKeyToServer('DEPARTMENTS', latestDepts);
      IndepDataEngine.logActivity(`${target.name} completed initial profile & password setup`, 'department', target.name, 'department');
    }

    modal.remove();
    if (mainEl) { mainEl.style.visibility = ''; mainEl.style.filter = ''; mainEl.style.pointerEvents = ''; }
    if (sidebarEl) { sidebarEl.style.visibility = ''; sidebarEl.style.filter = ''; sidebarEl.style.pointerEvents = ''; }
    renderDeptDashboard();
    IndepUI.toast('Profile & password updated! Welcome to your dashboard.', 'success');
  });

  return true;
}

function applyDeptRegistrationViewVisibility() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const regViewEnabled = settings.deptRegistrationViewEnabled !== false;
  const targets = ['mod-dept-registrations', 'mod-dept-reg-individual', 'mod-dept-reg-team'];
  targets.forEach(t => {
    const link = document.querySelector(`.sidebar-nav-link[data-target="${t}"]`);
    const item = link ? link.closest('.sidebar-nav-item') : null;
    if (item) item.style.display = regViewEnabled ? '' : 'none';
  });
  if (!regViewEnabled) {
    const activeSection = document.querySelector('.portal-module-view.active');
    if (activeSection && targets.includes(activeSection.id)) {
      const dashLink = document.querySelector('.sidebar-nav-link[data-target="mod-dept-dashboard"]');
      if (dashLink) dashLink.click();
    }
  }
  return regViewEnabled;
}

function initDeptData() {
  const user = IndepDataEngine.getCurrentUser();
  const deptNameEl = document.getElementById('deptBannerName');
  const deptWelcomeEl = document.getElementById('deptWelcomeSubtitle');
  if (deptNameEl) deptNameEl.innerText = user.departmentName || 'Department of Computer Science';
  if (deptWelcomeEl) deptWelcomeEl.innerText = `Welcome back, ${user.departmentName || 'Department of Computer Science'}!`;
  applyDeptRegistrationViewVisibility();
}

function renderDeptModule(moduleId) {
  applyDeptRegistrationViewVisibility();
  if (['mod-dept-dashboard', 'mod-dept-submissions', 'mod-dept-registrations'].includes(moduleId) && !window._indepSyncingFromTab) {
    window._indepSyncingFromTab = true;
    IndepDataEngine.syncFromServer().finally(() => { window._indepSyncingFromTab = false; });
  }
  switch (moduleId) {
    case 'mod-dept-dashboard': renderDeptDashboard(); break;
    case 'mod-dept-events': renderDeptEvents(); break;
    case 'mod-dept-registrations': renderMyRegistrations(); break;
    case 'mod-dept-reg-individual': renderIndividualRegForm(); break;
    case 'mod-dept-reg-team': renderTeamRegForm(); break;
    case 'mod-dept-submissions': renderDeptSubmissions(); break;
    case 'mod-dept-profile': renderDeptProfile(); break;
  }
}

// -----------------------------------------------------------------------------
// 1. DEPARTMENT DASHBOARD
// -----------------------------------------------------------------------------
function isDeptAllowedForEvent(ev, user) {
  if (!ev || !user) return false;
  if (IndepDataEngine.getPresetLot && IndepDataEngine.getPresetLot(user.departmentId, ev.id) === 'NP') {
    return false;
  }
  return !Array.isArray(ev.allowedDepartments) || ev.allowedDepartments.includes(user.departmentId);
}

function applyPresetLotToInput(inputEl, deptId, eventId, clearIfUnset = false) {
  if (!inputEl) return;
  const preset = (IndepDataEngine.getPresetLot && deptId && eventId)
    ? IndepDataEngine.getPresetLot(deptId, eventId)
    : null;
  if (preset && preset !== 'NP') {
    inputEl.value = preset;
    inputEl.readOnly = true;
    inputEl.style.background = '#EFF6FF';
    inputEl.style.fontWeight = '700';
    inputEl.style.color = '#1E40AF';
    inputEl.style.cursor = 'not-allowed';
    inputEl.title = 'Official Lot Number assigned by Admin (locked)';
  } else {
    inputEl.readOnly = false;
    inputEl.style.background = '';
    inputEl.style.fontWeight = '';
    inputEl.style.color = '';
    inputEl.style.cursor = '';
    inputEl.title = '';
    if (clearIfUnset) inputEl.value = '';
  }
}

function isEventCategoryRegEnabled(ev, settings) {
  const cfg = settings || IndepDataEngine.get('SETTINGS') || {};
  const cat = String(ev?.category || '').trim().toLowerCase();
  if (cat.includes('on-stage') || cat.includes('on stage')) {
    return cfg.onStageRegistrationEnabled !== false;
  }
  if (cat.includes('off-stage') || cat.includes('off stage')) {
    return cfg.offStageRegistrationEnabled !== false;
  }
  return true;
}

function isEventRegDeadlinePassed(ev) {
  if (!ev || !ev.regDeadlineEnabled || !ev.regDeadlineAt) return false;
  return Date.now() > new Date(ev.regDeadlineAt).getTime();
}

function isDeptRegisteredForEvent(evId, user) {
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  return regs.some(r => r.eventId === evId && (r.departmentId === user.departmentId || r.departmentName === user.departmentName));
}

function renderDeptDashboard() {
  const user = IndepDataEngine.getCurrentUser();
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const events = (IndepDataEngine.get('EVENTS') || []).filter(ev => isDeptAllowedForEvent(ev, user));
  const activities = IndepDataEngine.get('ACTIVITIES');

  // Filter registrations for current department
  const myRegs = regs.filter(r => r.departmentId === user.departmentId || r.departmentName === user.departmentName);
  
  // Total participants count
  let totalParticipantsCount = 0;
  myRegs.forEach(r => {
    if (r.type === 'Individual') totalParticipantsCount += 1;
    else if (r.members) totalParticipantsCount += r.members.length;
  });

  const subs = (IndepDataEngine.get('SUBMISSIONS') || []).filter(s => s.departmentId === user.departmentId || s.departmentName === user.departmentName);

  // Unique registered events count + combined live Approved/Pending counts (registrations + submissions)
  const myEventIds = new Set(myRegs.map(r => r.eventId));
  const myApprovedCount = myRegs.filter(r => r.status === 'Approved').length + subs.filter(s => s.status === 'Approved').length;
  const myPendingCount = myRegs.filter(r => r.status === 'Pending' || r.status === 'Correction Required').length + subs.filter(s => s.status === 'Pending' || s.status === 'Correction Required').length;

  // Set Metric Cards (Real-time counts)
  const regCountEl = document.getElementById('deptStatRegs');
  const eventCountEl = document.getElementById('deptStatEvents');
  const approvedCountEl = document.getElementById('deptStatApproved');
  const pendingCountEl = document.getElementById('deptStatPending');

  if (regCountEl) regCountEl.innerText = totalParticipantsCount;
  if (eventCountEl) eventCountEl.innerText = myEventIds.size;
  if (approvedCountEl) approvedCountEl.innerText = myApprovedCount;
  if (pendingCountEl) pendingCountEl.innerText = myPendingCount;

  // Department Readiness Summary
  const readinessSummaryEl = document.getElementById('deptReadinessSummary');
  const readinessBarEl = document.getElementById('deptReadinessBar');
  const lockBadgeEl = document.getElementById('deptRegLockBadge');
  if (readinessSummaryEl && readinessBarEl && lockBadgeEl) {
    const subs = (IndepDataEngine.get('SUBMISSIONS') || []).filter(s => s.departmentId === user.departmentId || s.departmentName === user.departmentName);
    const settings = IndepDataEngine.get('SETTINGS') || {};
    const frozen = Boolean(settings.registrationLocked || settings.systemStatus === 'closed');
    const needSubEvents = myRegs.filter(r => {
      const ev = events.find(e => e.id === r.eventId || e.name === r.eventName);
      const fmt = String(ev ? ev.docFormatRequired : '').trim().toLowerCase();
      return fmt && fmt !== 'none' && fmt !== 'none required';
    });
    const uploadedNeedCount = needSubEvents.filter(r => subs.some(s => s.registrationId === r.id)).length;
    const correctionsNeeded = subs.filter(s => s.status === 'Correction Required').length;
    const totalEventsAvail = events.length || 24;
    const pct = needSubEvents.length > 0
      ? Math.round((uploadedNeedCount / needSubEvents.length) * 100)
      : (myEventIds.size > 0 ? 100 : 0);

    readinessSummaryEl.innerHTML = `<strong>${myEventIds.size}/${totalEventsAvail}</strong> Events Registered &nbsp;•&nbsp; <strong>${uploadedNeedCount}/${needSubEvents.length}</strong> Required Files Uploaded &nbsp;•&nbsp; <strong>${correctionsNeeded}</strong> Correction(s) Pending`;
    readinessBarEl.style.width = `${pct}%`;
    lockBadgeEl.textContent = frozen ? 'Registrations Frozen by Admin' : 'Registrations Open';
    lockBadgeEl.className = `status-pill ${frozen ? 'rejected' : 'approved'}`;
  }

  // Announcement Marquee (if any published announcements exist)
  const marqueeWrap = document.getElementById('deptAnnouncementMarquee');
  const marqueeText = document.getElementById('deptAnnouncementMarqueeText');
  if (marqueeWrap && marqueeText) {
    const anns = (IndepDataEngine.get('ANNOUNCEMENTS') || []).filter(a =>
      a.published !== false && (!a.target || a.target === 'all' || a.target === 'departments' || a.target === 'dept')
    );
    if (anns.length > 0) {
      marqueeText.textContent = anns.map(a => `${a.title}${a.content ? ' — ' + a.content : ''}`).join('   •   ');
      marqueeWrap.style.display = 'flex';
    } else {
      marqueeWrap.style.display = 'none';
    }
  }

  // Events & Deadlines Summary Table
  const summaryBody = document.getElementById('deptDashSummaryBody');
  if (summaryBody) {
    if (events.length === 0) {
      summaryBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#8E9BAE;padding:18px;">No events published yet by Admin.</td></tr>`;
    } else {
      summaryBody.innerHTML = events.map(ev => {
        const hasDl = Boolean(ev.submissionDeadlineEnabled && ev.submissionDeadlineAt);
        const dlPassed = hasDl && Date.now() > new Date(ev.submissionDeadlineAt).getTime();
        const dlBadge = hasDl
          ? `<span class="status-pill ${dlPassed ? 'rejected' : 'pending'}">${ev.submissionDeadlineAt.replace('T', ' ')}</span>`
          : `<span style="color:#64748B;font-size:0.84rem;">No Deadline</span>`;
        return `
          <tr>
            <td><strong>${ev.name}</strong><br><small style="color:#8E9BAE;">${ev.category} • ${ev.participationType}</small></td>
            <td>${ev.date || '—'}</td>
            <td>${dlBadge}</td>
            <td><button type="button" class="btn-icon view" onclick="openEventDetailModal('${ev.id}')" title="View Event Details">${IndepIcons.view}</button></td>
          </tr>
        `;
      }).join('');
    }
  }

  // Available Events Box
  const availContainer = document.getElementById('deptDashAvailEvents');
  if (availContainer) {
    availContainer.innerHTML = events.slice(0, 3).map(ev => `
      <div class="ref-event-item" onclick="openEventDetailModal('${ev.id}')" style="cursor: pointer;">
        <div class="ref-event-thumb" style="background: linear-gradient(135deg, #1A64F0, #60A5FA);">${IndepIcons.award}</div>
        <div class="ref-event-meta">
          <div class="ref-event-name">${ev.name}</div>
          <div class="ref-event-date">${ev.date} • ${ev.category} (${ev.participationType})</div>
        </div>
        <button type="button" class="btn-icon view" title="View Rules">${IndepIcons.view}</button>
      </div>
    `).join('') || `<div style="color:#8E9BAE;padding:18px;text-align:center;font-size:0.88rem;">No events published yet by Admin.</div>`;
  }

  // Recent Department Activity
  const deptActContainer = document.getElementById('deptDashActivities');
  if (deptActContainer) {
    const deptActs = activities.filter(a =>
      (a.type === 'registration' || a.type === 'submission') &&
      (!user.departmentName || a.actor === user.departmentName)
    ).slice(0, 4);
    deptActContainer.innerHTML = deptActs.map(a => `
      <div style="display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #EDF3FA;">
        <span style="background: #ECFDF3; color: #027A48; padding: 6px; border-radius: 50%; font-size: 0.85rem;">✔</span>
        <div style="flex: 1;">
          <div style="font-size: 0.88rem; font-weight: 600; color: #0A1C3E;">${a.text}</div>
          <div style="font-size: 0.76rem; color: #8E9BAE;">${a.time}</div>
        </div>
      </div>
    `).join('') || `<div style="color:#8E9BAE;padding:18px;text-align:center;font-size:0.88rem;">No recent activity yet.</div>`;
  }
}

// -----------------------------------------------------------------------------
// 2. AVAILABLE EVENTS MODULE (Compact Cards)
// -----------------------------------------------------------------------------
function renderDeptEvents(searchQuery = '') {
  const user = IndepDataEngine.getCurrentUser();
  const container = document.getElementById('deptEventsContainer');
  if (!container) return;

  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  if (sysSettings.deptEventsRegistrationEnabled === false) {
    container.innerHTML = `<div class="ref-panel-box" style="text-align:center;color:#991B1B;background:#FEF2F2;border:1.5px solid #FECACA;padding:34px;font-weight:700;">Event registrations are currently disabled by Admin.</div>`;
    return;
  }

  const events = (IndepDataEngine.get('EVENTS') || []).filter(ev => isDeptAllowedForEvent(ev, user) && isEventCategoryRegEnabled(ev, sysSettings));

  const q = (searchQuery || '').toLowerCase();
  const filtered = events.filter(ev => !q || ev.name.toLowerCase().includes(q) || (ev.venue || '').toLowerCase().includes(q) || (ev.category || '').toLowerCase().includes(q));

  if (filtered.length === 0) {
    container.innerHTML = `<div class="ref-panel-box" style="text-align:center;color:#8E9BAE;padding:32px;">No events available for your department yet.</div>`;
    return;
  }

  const fallbackImgs = ['Img/landing_bg.jpeg', 'Img/sec_bg.jpeg', 'Img/log_bg.jpeg'];
  container.innerHTML = `
    <div class="compact-events-grid">
      ${filtered.map((ev, idx) => {
        const alreadyReg = isDeptRegisteredForEvent(ev.id, user);
        const dlPassed = isEventRegDeadlinePassed(ev);
        const regDisabled = alreadyReg || dlPassed;
        const presetLot = IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(user.departmentId, ev.id) : null;
        const btnLabel = alreadyReg
          ? 'Registered'
          : (dlPassed ? 'Deadline Passed' : (ev.participationType === 'Team' ? 'Register Team' : 'Register Solo'));
        return `
        <div class="compact-event-card">
          <div class="compact-event-banner">
            <img src="${ev.photo || fallbackImgs[idx % fallbackImgs.length]}" alt="${ev.name}">
            <div class="compact-event-badges">
              <span class="status-pill approved">${ev.category}</span>
              <span class="status-pill ${ev.participationType === 'Team' ? 'correction' : 'pending'}">${ev.participationType}</span>
              ${presetLot && presetLot !== 'NP' ? `<span class="status-pill active" style="background:#1E40AF;color:#FFFFFF;">Lot #${presetLot}</span>` : ''}
            </div>
          </div>
          <div class="compact-event-body">
            <h3 class="compact-event-title">${ev.name}</h3>
            <div class="compact-event-meta">
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.calendar} <span>${ev.date} • ${ev.time}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.mapPin} <span>${ev.venue}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.users} <span>${ev.minParticipants}-${ev.maxParticipants} Members</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.paperclip} <span>Allowed Format: ${ev.docFormatRequired || 'None'}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.clock} <span>${ev.regDeadlineEnabled && ev.regDeadlineAt ? (dlPassed ? 'Closed: ' : 'Reg By: ') + ev.regDeadlineAt.replace('T', ' ') : 'Registration Open'}</span></div>
            </div>
            <div class="compact-event-actions">
              <button class="btn btn-sm btn-secondary" onclick="openEventDetailModal('${ev.id}')">Rules</button>
              ${ev.participationType === 'Team' 
                ? `<button class="btn btn-sm btn-primary" ${regDisabled ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''} onclick="quickRegisterTeam('${ev.id}')">${btnLabel}</button>`
                : `<button class="btn btn-sm btn-primary" ${regDisabled ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''} onclick="quickRegisterIndiv('${ev.id}')">${btnLabel}</button>`
              }
            </div>
          </div>
        </div>
      `;
      }).join('')}
    </div>
  `;
}

window.openEventDetailModal = function(eventId) {
  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;
  if (isEventRegDeadlinePassed(ev)) {
    return IndepUI.toast(`Registration deadline for ${ev.name} has passed.`, 'error');
  }
  const rulesHtml = ev.rules && ev.rules.length > 0
    ? ev.rules.map(r => `<li style="margin-bottom:6px;">${r}</li>`).join('')
    : '<li>Standard festival rules apply.</li>';

  IndepUI.infoModal({
    title: `${ev.name} — Details & Rules`,
    html: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#F8FAFD;padding:12px;border-radius:12px;font-size:0.86rem;margin-bottom:14px;">
        <div><strong>Category:</strong> ${ev.category} (${ev.participationType})</div>
        <div><strong>Schedule:</strong> ${ev.date} at ${ev.time}</div>
        <div><strong>Venue:</strong> ${ev.venue} (${ev.duration})</div>
        <div><strong>Team Limits:</strong> ${ev.minParticipants} - ${ev.maxParticipants} Members</div>
      </div>
      <div style="font-weight:700;color:#0A1C3E;margin-bottom:6px;">Rules & Guidelines:</div>
      <ul style="padding-left:20px;color:#475569;font-size:0.88rem;line-height:1.5;">${rulesHtml}</ul>
    `
  });
};

// Quick navigation shortcuts
window.quickRegisterTeam = function(eventId) {
  document.querySelector('.sidebar-nav-link[data-target="mod-dept-reg-team"]').click();
  setTimeout(() => {
    const sel = document.getElementById('teamRegEventSelect');
    if (sel) {
      sel.value = eventId;
      sel.dispatchEvent(new Event('change'));
    }
  }, 100);
};

window.quickRegisterIndiv = function(eventId) {
  document.querySelector('.sidebar-nav-link[data-target="mod-dept-reg-individual"]').click();
  setTimeout(() => {
    const sel = document.getElementById('indivRegEventSelect');
    if (sel) {
      sel.value = eventId;
      sel.dispatchEvent(new Event('change'));
    }
  }, 100);
};

// -----------------------------------------------------------------------------
// 3. INDIVIDUAL REGISTRATION MODULE (With 4-Event Validation)
// -----------------------------------------------------------------------------
function renderIndividualRegForm() {
  const user = IndepDataEngine.getCurrentUser();
  const events = IndepDataEngine.get('EVENTS');
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  const indivEvents = events.filter(e =>
    e.participationType === 'Individual' &&
    isDeptAllowedForEvent(e, user) &&
    isEventCategoryRegEnabled(e, sysSettings) &&
    !isDeptRegisteredForEvent(e.id, user) &&
    !isEventRegDeadlinePassed(e)
  );
  const selectEl = document.getElementById('indivRegEventSelect');
  if (!selectEl) return;

  selectEl.innerHTML = '<option value="">-- Choose Individual Event --</option>' + 
    indivEvents.map(e => `<option value="${e.id}">${e.name} (${e.date} • ${e.venue})</option>`).join('');

  const lotInput = document.getElementById('indivLotNumber');
  applyPresetLotToInput(lotInput, user.departmentId, selectEl.value, true);
  selectEl.onchange = function() {
    applyPresetLotToInput(lotInput, user.departmentId, this.value, true);
  };
}

window.submitIndividualRegistration = function(e) {
  e.preventDefault();
  const user = IndepDataEngine.getCurrentUser();
  const eventId = document.getElementById('indivRegEventSelect').value;
  const studentName = document.getElementById('indivStudentName').value.trim();
  const rollNumber = document.getElementById('indivRollNumber').value.trim().toUpperCase();
  const year = document.getElementById('indivYear').value;
  const phone = document.getElementById('indivPhone').value.trim();
  const presetLot = IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(user.departmentId, eventId) : null;
  if (presetLot === 'NP') {
    return IndepUI.toast('Your department is marked Not Participating (NP) for this event.', 'error', 'Not Participating');
  }
  const lotNumber = (presetLot && presetLot !== 'NP')
    ? presetLot
    : (document.getElementById('indivLotNumber')?.value.trim() || '').toUpperCase();

  if (!eventId || !studentName || !rollNumber || !lotNumber) {
    return IndepUI.toast('Please fill in all mandatory fields including Lot Number.', 'error');
  }
  if (phone && !/^\d{10}$/.test(phone)) {
    return IndepUI.toast('Contact number must be exactly 10 digits.', 'error');
  }

  // FESTIVAL RULE VALIDATION: Max 4 events per student
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const maxEventsAllowed = settings.maxEventsPerStudent || 4;
  const currentStudentEvents = IndepDataEngine.countStudentEvents(rollNumber);

  if (currentStudentEvents >= maxEventsAllowed) {
    return IndepUI.toast(`Student [${rollNumber}] has already registered for ${currentStudentEvents} events (Max: ${maxEventsAllowed}).`, 'error', 'Rule Limit Reached');
  }

  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  if (sysSettings.registrationLocked || sysSettings.systemStatus === 'closed' || sysSettings.deptEventsRegistrationEnabled === false) {
    return IndepUI.toast('Registrations are currently disabled/frozen by Admin.', 'error', 'Registration Locked');
  }
  if (!isEventCategoryRegEnabled(ev, sysSettings)) {
    return IndepUI.toast(`${ev.category} registrations are currently disabled by Admin.`, 'error', 'Registration Disabled');
  }
  if (isEventRegDeadlinePassed(ev)) {
    return IndepUI.toast(`Registration deadline for ${ev.name} has passed.`, 'error');
  }
  const regs = IndepDataEngine.get('REGISTRATIONS');

  if (isDeptRegisteredForEvent(ev.id, user)) {
    return IndepUI.toast(`Your department has already registered for ${ev.name}. Edit or delete it from My Registrations.`, 'warning');
  }

  // Check duplicate registration for same event
  const alreadyInThisEvent = regs.some(r => r.eventId === eventId && (
    (r.type === 'Individual' && r.participant && r.participant.rollNo === rollNumber) ||
    (r.type === 'Team' && r.members && r.members.some(m => m.rollNo === rollNumber))
  ));

  if (alreadyInThisEvent) {
    return IndepUI.toast(`Student [${rollNumber}] is already registered in ${ev.name}!`, 'warning', 'Duplicate Entry');
  }

  const newReg = {
    id: 'REG-2026-' + Math.floor(1000 + Math.random() * 9000),
    eventId: ev.id,
    eventName: ev.name,
    category: ev.category,
    type: 'Individual',
    lotNumber,
    departmentId: user.departmentId,
    departmentName: user.departmentName,
    date: new Date().toISOString().split('T')[0],
    status: 'Registered',
    participant: {
      name: studentName,
      rollNo: rollNumber,
      year,
      phone
    },
    submissionStatus: ev.docFormatRequired !== 'None' ? 'Pending' : 'Not Required'
  };

  regs.push(newReg);
  IndepDataEngine.upsertItem('REGISTRATIONS', newReg);
  IndepDataEngine.logActivity(`${user.departmentName} registered ${studentName} (${rollNumber}) for ${ev.name}`, 'registration', user.departmentName, 'department');
  IndepDataEngine.pushNotification('Registration Saved', `Registered ${studentName} (${rollNumber}) for ${ev.name}.`, user.departmentId);

  IndepUI.toast(`Registered ${studentName} for ${ev.name} (ID: ${newReg.id})`, 'success', 'Registration Saved');
  document.getElementById('indivRegForm').reset();
  document.querySelector('.sidebar-nav-link[data-target="mod-dept-registrations"]').click();
};

// -----------------------------------------------------------------------------
// 4. TEAM REGISTRATION MODULE (With 1 Team/Dept & Member Limit Validations)
// -----------------------------------------------------------------------------
let teamMemberList = [];

function renderTeamRegForm() {
  const user = IndepDataEngine.getCurrentUser();
  const events = IndepDataEngine.get('EVENTS');
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  const teamEvents = events.filter(e =>
    e.participationType === 'Team' &&
    isDeptAllowedForEvent(e, user) &&
    isEventCategoryRegEnabled(e, sysSettings) &&
    !isDeptRegisteredForEvent(e.id, user) &&
    !isEventRegDeadlinePassed(e)
  );
  const selectEl = document.getElementById('teamRegEventSelect');
  if (!selectEl) return;

  selectEl.innerHTML = '<option value="">-- Choose Team Event --</option>' + 
    teamEvents.map(e => `<option value="${e.id}">${e.name} (${e.minParticipants}-${e.maxParticipants} Members • ${e.venue})</option>`).join('');

  const teamLotInput = document.getElementById('teamLotNumber');
  applyPresetLotToInput(teamLotInput, user.departmentId, selectEl.value, true);

  selectEl.onchange = function() {
    const evId = this.value;
    applyPresetLotToInput(teamLotInput, user.departmentId, evId, true);
    const ev = events.find(e => e.id === evId);
    const limitsBadge = document.getElementById('teamLimitsNotice');
    if (limitsBadge && ev) {
      const limitText = ev.minParticipants === ev.maxParticipants
        ? `Exactly ${ev.maxParticipants} Participant(s) Allowed`
        : `${ev.minParticipants} to ${ev.maxParticipants} Participants Allowed`;
      limitsBadge.innerText = `Participants Allowed: ${limitText} | Accompanists: ${ev.accompanistsAllowed ? 'Allowed (Max ' + ev.maxAccompanists + ')' : 'None'}`;
    } else if (limitsBadge) {
      limitsBadge.innerText = 'Please select an event above to view participant limits.';
    }
    renderTeamMemberInputRows(ev);
  };

  renderTeamMemberInputRows(null);
}

window.handleTeamRoleChange = function(selectEl, containerSelector) {
  if (!selectEl) return;
  const container = document.querySelector(containerSelector);
  if (!container) return;
  const allRoleSelects = Array.from(container.querySelectorAll('select.tm-role, select.etm-role'));

  if (selectEl.value === 'Leader') {
    const otherLeader = allRoleSelects.find(s => s !== selectEl && s.value === 'Leader');
    if (otherLeader) {
      IndepUI.toast('Team Leader is already assigned to another participant!', 'warning', 'Already Assigned');
      selectEl.value = 'Member';
      return;
    }
    allRoleSelects.forEach(s => {
      if (s !== selectEl && s.value !== 'Accompanist') {
        s.value = 'Member';
      }
    });
  }
};

function renderTeamMemberInputRows(ev) {
  const tbody = document.getElementById('teamMembersTbody');
  const countBadge = document.getElementById('teamMemberCountBadge');
  if (!tbody) return;

  if (!ev) {
    if (countBadge) countBadge.innerText = '0 Allowed';
    tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #8E9BAE; padding: 20px;">Select a team event above to display participant entry rows.</td></tr>`;
    return;
  }

  const maxRows = Math.max(1, parseInt(ev.maxParticipants, 10) || 1);
  const minRows = Math.max(1, parseInt(ev.minParticipants, 10) || 1);
  const maxAcc = (ev.accompanistsAllowed && parseInt(ev.maxAccompanists, 10) > 0) ? parseInt(ev.maxAccompanists, 10) : 0;

  if (countBadge) {
    const partLabel = minRows === maxRows ? `${maxRows}` : `${minRows}-${maxRows}`;
    countBadge.innerText = maxAcc > 0 ? `${partLabel} + Max ${maxAcc} Acc` : `${partLabel} Allowed`;
  }

  let html = '';
  for (let i = 0; i < maxRows; i++) {
    const isReq = i < minRows;
    html += `
      <tr class="team-entry-row">
        <td><strong>${i + 1}</strong>${isReq ? '<span style="color:red;">*</span>' : ''}</td>
        <td><input type="text" class="form-input-text tm-name" ${isReq ? 'required' : ''} style="min-width:160px;"></td>
        <td><input type="text" class="form-input-text tm-roll" ${isReq ? 'required' : ''} style="min-width:130px;text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()"></td>
        <td>
          <select class="form-input-text tm-role" onchange="handleTeamRoleChange(this, '#teamMembersTbody')" style="min-width:120px;">
            <option value="Leader" ${i === 0 ? 'selected' : ''}>Team Leader</option>
            <option value="Member" ${i > 0 ? 'selected' : ''}>Member</option>
          </select>
        </td>
      </tr>
    `;
  }
  for (let a = 0; a < maxAcc; a++) {
    html += `
      <tr class="team-entry-row team-acc-row" style="background:#F8FAFD;">
        <td><span class="status-pill pending" style="font-size:0.72rem;">Acc ${a + 1}</span></td>
        <td><input type="text" class="form-input-text tm-name" style="min-width:160px;"></td>
        <td><input type="text" class="form-input-text tm-roll" style="min-width:130px;text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()"></td>
        <td>
          <select class="form-input-text tm-role" style="min-width:120px;">
            <option value="Accompanist" selected>Accompanist</option>
          </select>
        </td>
      </tr>
    `;
  }
  tbody.innerHTML = html;
}

window.submitTeamRegistration = function(e) {
  e.preventDefault();
  const user = IndepDataEngine.getCurrentUser();
  const eventId = document.getElementById('teamRegEventSelect').value;
  const teamName = document.getElementById('teamGroupName').value.trim();
  const teamLeaderContact = document.getElementById('teamLeaderContact')?.value.trim() || '';
  const presetLot = IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(user.departmentId, eventId) : null;
  if (presetLot === 'NP') {
    return IndepUI.toast('Your department is marked Not Participating (NP) for this event.', 'error', 'Not Participating');
  }
  const lotNumber = (presetLot && presetLot !== 'NP')
    ? presetLot
    : (document.getElementById('teamLotNumber')?.value.trim() || '').toUpperCase();

  if (!eventId || !teamName || !teamLeaderContact || !lotNumber) return IndepUI.toast('Event selection, Team Name, Team Leader Contact, and Lot Number are required.', 'error');
  if (!/^\d{10}$/.test(teamLeaderContact)) {
    return IndepUI.toast('Team Leader contact number must be exactly 10 digits.', 'error');
  }

  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;
  if (isEventRegDeadlinePassed(ev)) {
    return IndepUI.toast(`Registration deadline for ${ev.name} has passed.`, 'error');
  }

  // RULE CHECK: 1 team per department per event
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const existingDeptTeam = regs.some(r => r.eventId === eventId && r.departmentId === user.departmentId);
  if (existingDeptTeam) {
    return IndepUI.toast(`${user.departmentName} has already registered a team for ${ev.name} (Max 1 team/dept).`, 'error', 'Registration Blocked');
  }

  // Collect entered participant & accompanist rows
  const rowEls = document.querySelectorAll('#teamMembersTbody .team-entry-row');
  const enteredMembers = [];
  const settings = IndepDataEngine.get('SETTINGS') || {};
  if (settings.registrationLocked || settings.systemStatus === 'closed' || settings.deptEventsRegistrationEnabled === false) {
    return IndepUI.toast('Registrations are currently disabled/frozen by Admin.', 'error', 'Registration Locked');
  }
  if (!isEventCategoryRegEnabled(ev, settings)) {
    return IndepUI.toast(`${ev.category} registrations are currently disabled by Admin.`, 'error', 'Registration Disabled');
  }
  const maxEventsAllowed = settings.maxEventsPerStudent || 4;

  for (const row of rowEls) {
    const name = row.querySelector('.tm-name')?.value.trim() || '';
    const roll = (row.querySelector('.tm-roll')?.value.trim() || '').toUpperCase();
    const role = row.querySelector('.tm-role')?.value || 'Member';
    if (!name && !roll) continue;
    if (!name || !roll) {
      return IndepUI.toast('Please provide both Name and Roll Number for every entered participant row.', 'warning');
    }
    if (enteredMembers.some(m => m.rollNo === roll)) {
      return IndepUI.toast(`Duplicate Roll Number [${roll}] in this team roster.`, 'warning');
    }
    if (IndepDataEngine.countStudentEvents(roll) >= maxEventsAllowed) {
      return IndepUI.toast(`Student [${roll}] has already reached the maximum limit of ${maxEventsAllowed} events!`, 'error', 'Rule Limit Reached');
    }
    enteredMembers.push({ name, rollNo: roll, role });
  }

  const regularMembers = enteredMembers.filter(m => m.role !== 'Accompanist');
  const accMembers = enteredMembers.filter(m => m.role === 'Accompanist');
  const maxAccAllowed = ev.accompanistsAllowed ? (parseInt(ev.maxAccompanists, 10) || 0) : 0;

  if (regularMembers.length < ev.minParticipants) {
    return IndepUI.toast(`${ev.name} requires at least ${ev.minParticipants} participants (Entered: ${regularMembers.length}).`, 'warning', 'Invalid Team Size');
  }
  if (regularMembers.length > ev.maxParticipants) {
    return IndepUI.toast(`${ev.name} allows maximum ${ev.maxParticipants} participants (Entered: ${regularMembers.length}).`, 'warning', 'Invalid Team Size');
  }
  if (accMembers.length > maxAccAllowed) {
    return IndepUI.toast(`${ev.name} allows maximum ${maxAccAllowed} accompanists.`, 'warning', 'Invalid Accompanists');
  }

  teamMemberList = enteredMembers;

  // Must have a team leader
  const leaderCount = teamMemberList.filter(m => m.role === 'Leader').length;
  if (leaderCount > 1) {
    return IndepUI.toast('Only one Team Leader can be assigned per team.', 'warning');
  }
  if (ev.requireTeamLeader && leaderCount === 0) {
    return IndepUI.toast('Please designate one participant as "Team Leader" in the team roster.', 'warning');
  }

  const newReg = {
    id: 'REG-2026-' + Math.floor(1000 + Math.random() * 9000),
    eventId: ev.id,
    eventName: ev.name,
    category: ev.category,
    type: 'Team',
    teamName,
    teamLeaderContact,
    lotNumber,
    departmentId: user.departmentId,
    departmentName: user.departmentName,
    date: new Date().toISOString().split('T')[0],
    status: 'Registered',
    members: teamMemberList,
    submissionStatus: ev.docFormatRequired !== 'None' ? 'Pending' : 'Not Required'
  };

  regs.push(newReg);
  IndepDataEngine.upsertItem('REGISTRATIONS', newReg);
  IndepDataEngine.logActivity(`${user.departmentName} registered team "${teamName}" (${teamMemberList.length} members) for ${ev.name}`, 'registration', user.departmentName, 'department');
  IndepDataEngine.pushNotification('Team Registered', `Team "${teamName}" registered for ${ev.name}.`, user.departmentId);

  IndepUI.toast(`Team "${teamName}" registered for ${ev.name} (ID: ${newReg.id})`, 'success', 'Team Registered');
  document.getElementById('teamRegForm').reset();
  teamMemberList = [];
  document.querySelector('.sidebar-nav-link[data-target="mod-dept-registrations"]').click();
};

// -----------------------------------------------------------------------------
// 5. MY REGISTRATIONS MODULE
// -----------------------------------------------------------------------------
function renderMyRegistrations() {
  const tbody = document.getElementById('myRegsTableBody');
  if (!tbody) return;
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  if (sysSettings.deptRegistrationViewEnabled === false) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #991B1B; background: #FEF2F2; padding: 28px; font-weight: 700;">Department Registration view is currently disabled by Admin.</td></tr>`;
    return;
  }
  const user = IndepDataEngine.getCurrentUser();
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const myRegs = regs.filter(r => r.departmentId === user.departmentId || r.departmentName === user.departmentName);

  if (myRegs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #8E9BAE; padding: 24px;">No registrations submitted yet. Click "Events" to register.</td></tr>`;
    return;
  }

  tbody.innerHTML = myRegs.map(r => {
    const ev = events.find(e => e.id === r.eventId || e.name === r.eventName);
    const dlPassed = isEventRegDeadlinePassed(ev);
    const stageDisabled = !isEventCategoryRegEnabled(ev || { category: r.category }, sysSettings);
    const isLocked = dlPassed || stageDisabled;
    const lockTitle = stageDisabled ? `${r.category || 'Stage'} Registration Disabled by Admin` : (dlPassed ? 'Deadline Passed' : '');
    const statusLabel = stageDisabled ? 'Locked (Disabled)' : (dlPassed ? 'Locked (Deadline Passed)' : (r.status === 'Pending' ? 'Registered' : (r.status || 'Registered')));
    return `
    <tr>
      <td><span style="font-family: monospace; font-weight: 700; color: #1A64F0;">${r.id}</span></td>
      <td><strong>${r.eventName}</strong><br><small style="color: #8E9BAE;">${r.category}${r.lotNumber ? ` • Lot: ${r.lotNumber}` : ''}</small></td>
      <td>
        ${r.type === 'Individual' 
          ? `<div><strong>${r.participant.name}</strong> (${r.participant.rollNo})</div>`
          : `<div><strong>Team: ${r.teamName}</strong></div><small style="color: #8E9BAE;">${r.members ? r.members.length : 0} Members</small>`
        }
      </td>
      <td>${r.date}</td>
      <td>
        <span class="status-pill ${isLocked ? 'pending' : 'approved'}">
          ${statusLabel}
        </span>
      </td>
      <td>
        <div class="action-icons-row">
          <button type="button" class="btn-icon view" onclick="viewRegTicket('${r.id}')" title="View Official Registration Slip" aria-label="View Slip">${IndepIcons.view}</button>
          <button type="button" class="btn-icon edit" ${isLocked ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''} onclick="editDeptRegistration('${r.id}')" title="${isLocked ? lockTitle : 'Edit Registration'}" aria-label="Edit">${IndepIcons.edit}</button>
          <button type="button" class="btn-icon delete" ${isLocked ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''} onclick="deleteDeptRegistration('${r.id}')" title="${isLocked ? lockTitle : 'Delete Registration'}" aria-label="Delete">${IndepIcons.delete}</button>
        </div>
      </td>
    </tr>
  `;
  }).join('');
}

window.editDeptRegistration = function(regId) {
  const user = IndepDataEngine.getCurrentUser();
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  if (sysSettings.registrationLocked || sysSettings.systemStatus === 'closed') {
    return IndepUI.toast('Registrations are currently frozen by Admin. Editing is locked.', 'error', 'Registration Locked');
  }
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const r = regs.find(item => item.id === regId);
  if (!r) return;
  const ev = events.find(e => e.id === r.eventId || e.name === r.eventName);
  if (!isEventCategoryRegEnabled(ev || { category: r.category }, sysSettings)) {
    return IndepUI.toast(`${r.category || 'Stage'} registration is currently disabled by Admin. You can only view your registration.`, 'error', 'Editing Locked');
  }
  if (isEventRegDeadlinePassed(ev)) {
    return IndepUI.toast(`Registration deadline for ${r.eventName} has passed. Editing is locked.`, 'error');
  }

  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';

  if (r.type === 'Individual') {
    modal.innerHTML = `
      <div class="portal-modal-box" style="max-width:580px;">
        <div class="portal-modal-header">
          <div class="portal-modal-title">Edit Registration — ${r.eventName}</div>
          <button type="button" class="portal-modal-close" id="closeEditRegModal">&times;</button>
        </div>
        <div class="portal-modal-body">
          <form id="editIndivRegForm">
            <div class="form-group-block">
              <label class="form-label-bold">Student Full Name *</label>
              <input type="text" id="editIndivName" class="form-input-text" required value="${r.participant?.name || ''}">
            </div>
            <div class="form-group-block">
              <label class="form-label-bold">Roll Number / Register No *</label>
              <input type="text" id="editIndivRoll" class="form-input-text" required style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()" value="${r.participant?.rollNo || ''}">
            </div>
            <div class="form-group-block">
              <label class="form-label-bold">Contact Number</label>
              <input type="tel" id="editIndivPhone" class="form-input-text" maxlength="10" minlength="10" pattern="[0-9]{10}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" value="${r.participant?.phone || ''}">
            </div>
            <div class="form-group-block" style="margin-bottom:20px;">
              <label class="form-label-bold">Lot Number *</label>
              <input type="text" id="editIndivLot" class="form-input-text" required style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()" value="${r.lotNumber || ''}">
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" class="btn btn-secondary" id="cancelEditRegModal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    applyPresetLotToInput(document.getElementById('editIndivLot'), user.departmentId, r.eventId, false);
    const close = () => modal.remove();
    modal.querySelector('#closeEditRegModal').onclick = close;
    modal.querySelector('#cancelEditRegModal').onclick = close;
    modal.querySelector('#editIndivRegForm').onsubmit = (evObj) => {
      evObj.preventDefault();
      const newPhone = document.getElementById('editIndivPhone').value.trim();
      if (newPhone && !/^\d{10}$/.test(newPhone)) {
        return IndepUI.toast('Contact number must be exactly 10 digits.', 'error');
      }
      const latestRegs = IndepDataEngine.get('REGISTRATIONS') || [];
      const target = latestRegs.find(item => item.id === regId);
      if (target) {
        target.lotNumber = (document.getElementById('editIndivLot')?.value.trim() || '').toUpperCase();
        target.participant = {
          ...(target.participant || {}),
          name: document.getElementById('editIndivName').value.trim(),
          rollNo: document.getElementById('editIndivRoll').value.trim().toUpperCase(),
          phone: newPhone
        };
        target.status = 'Registered';
        IndepDataEngine.set('REGISTRATIONS', latestRegs);
        IndepDataEngine.logActivity(`${user.departmentName} updated registration for ${target.eventName}`, 'registration', user.departmentName, 'department');
      }
      close();
      renderMyRegistrations();
      IndepUI.toast('Registration updated!', 'success');
    };
    return;
  }

  const maxRows = Math.max(1, parseInt(ev?.maxParticipants, 10) || (r.members ? r.members.length : 1));
  const minRows = Math.max(1, parseInt(ev?.minParticipants, 10) || 1);
  const maxAcc = (ev?.accompanistsAllowed && parseInt(ev?.maxAccompanists, 10) > 0) ? parseInt(ev.maxAccompanists, 10) : 0;
  const existingRegular = (r.members || []).filter(m => m.role !== 'Accompanist');
  const existingAcc = (r.members || []).filter(m => m.role === 'Accompanist');
  let rowsHtml = '';
  for (let i = 0; i < maxRows; i++) {
    const m = existingRegular[i] || {};
    const isReq = i < minRows;
    rowsHtml += `
      <tr class="edit-team-row">
        <td><strong>${i + 1}</strong>${isReq ? '<span style="color:red;">*</span>' : ''}</td>
        <td><input type="text" class="form-input-text etm-name" value="${m.name || ''}" ${isReq ? 'required' : ''}></td>
        <td><input type="text" class="form-input-text etm-roll" value="${m.rollNo || ''}" style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()" ${isReq ? 'required' : ''}></td>
        <td>
          <select class="form-input-text etm-role" onchange="handleTeamRoleChange(this, '#editTeamRegForm')">
            <option value="Leader" ${(m.role === 'Leader' || (!m.role && i === 0)) ? 'selected' : ''}>Team Leader</option>
            <option value="Member" ${(m.role === 'Member' || (!m.role && i > 0)) ? 'selected' : ''}>Member</option>
          </select>
        </td>
      </tr>
    `;
  }
  for (let a = 0; a < maxAcc; a++) {
    const m = existingAcc[a] || {};
    rowsHtml += `
      <tr class="edit-team-row" style="background:#F8FAFD;">
        <td><span class="status-pill pending" style="font-size:0.72rem;">Acc ${a + 1}</span></td>
        <td><input type="text" class="form-input-text etm-name" value="${m.name || ''}"></td>
        <td><input type="text" class="form-input-text etm-roll" value="${m.rollNo || ''}" style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()"></td>
        <td>
          <select class="form-input-text etm-role">
            <option value="Accompanist" selected>Accompanist</option>
          </select>
        </td>
      </tr>
    `;
  }

  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:840px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Edit Team — ${r.eventName} (${minRows === maxRows ? maxRows : `${minRows}-${maxRows}`} Allowed)</div>
        <button type="button" class="portal-modal-close" id="closeEditRegModal">&times;</button>
      </div>
      <div class="portal-modal-body">
      <form id="editTeamRegForm">
        <div class="form-row-2" style="margin-bottom:12px;">
          <div>
            <label class="form-label-bold">Team Name *</label>
            <input type="text" id="editTeamNameInput" class="form-input-text" required value="${r.teamName || ''}">
          </div>
          <div>
            <label class="form-label-bold">Team Leader Contact *</label>
            <input type="tel" id="editTeamLeaderContact" class="form-input-text" required maxlength="10" minlength="10" pattern="[0-9]{10}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" value="${r.teamLeaderContact || ''}">
          </div>
        </div>
        <div class="form-group-block" style="margin-bottom:12px;">
          <label class="form-label-bold">Lot Number *</label>
          <input type="text" id="editTeamLotInput" class="form-input-text" required style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()" value="${r.lotNumber || ''}">
        </div>
        <div style="overflow-x:auto;margin-bottom:16px;">
          <table class="portal-data-table">
            <thead><tr><th>#</th><th>Name</th><th>Roll No</th><th>Role</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" id="cancelEditRegModal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Team Changes</button>
        </div>
      </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  applyPresetLotToInput(document.getElementById('editTeamLotInput'), user.departmentId, r.eventId, false);
  const close = () => modal.remove();
  modal.querySelector('#closeEditRegModal').onclick = close;
  modal.querySelector('#cancelEditRegModal').onclick = close;
  modal.querySelector('#editTeamRegForm').onsubmit = (evObj) => {
    evObj.preventDefault();
    const updatedMembers = [];
    for (const row of modal.querySelectorAll('.edit-team-row')) {
      const name = row.querySelector('.etm-name').value.trim();
      const rollNo = row.querySelector('.etm-roll').value.trim().toUpperCase();
      const role = row.querySelector('.etm-role').value;
      if (!name && !rollNo) continue;
      if (!name || !rollNo) return IndepUI.toast('Provide both Name and Roll No for entered rows.', 'warning');
      if (updatedMembers.some(x => x.rollNo === rollNo)) return IndepUI.toast(`Duplicate Roll No [${rollNo}].`, 'warning');
      updatedMembers.push({ name, rollNo, role });
    }
    const regCount = updatedMembers.filter(m => m.role !== 'Accompanist').length;
    if (regCount < minRows) {
      return IndepUI.toast(`Minimum ${minRows} participants required.`, 'warning');
    }
    const leaderContact = document.getElementById('editTeamLeaderContact')?.value.trim() || '';
    if (!/^\d{10}$/.test(leaderContact)) {
      return IndepUI.toast('Team Leader contact number must be exactly 10 digits.', 'error');
    }
    const latestRegs = IndepDataEngine.get('REGISTRATIONS') || [];
    const target = latestRegs.find(item => item.id === regId);
    if (target) {
      target.teamName = document.getElementById('editTeamNameInput').value.trim();
      target.teamLeaderContact = leaderContact;
      target.lotNumber = (document.getElementById('editTeamLotInput')?.value.trim() || '').toUpperCase();
      target.members = updatedMembers;
      target.status = 'Registered';
      IndepDataEngine.set('REGISTRATIONS', latestRegs);
      IndepDataEngine.logActivity(`${user.departmentName} updated team "${target.teamName}" for ${target.eventName}`, 'registration', user.departmentName, 'department');
    }
    close();
    renderMyRegistrations();
    IndepUI.toast('Team registration updated!', 'success');
  };
};

window.printDeptSummarySlip = function() {
  const user = IndepDataEngine.getCurrentUser();
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const dept = depts.find(d => d.id === user.departmentId || d.name === user.departmentName) || {};
  const regs = (IndepDataEngine.get('REGISTRATIONS') || []).filter(r => r.departmentId === user.departmentId || r.departmentName === user.departmentName);
  const subs = (IndepDataEngine.get('SUBMISSIONS') || []).filter(s => s.departmentId === user.departmentId || s.departmentName === user.departmentName);

  if (regs.length === 0) {
    return IndepUI.toast('No registrations found yet to print a team slip.', 'warning');
  }

  const rowsHtml = regs.map((r, i) => {
    const lot = r.lotNumber ? `Lot ${r.lotNumber}` : '—';
    let names = '';
    if (r.type === 'Individual') {
      const p = r.participant || {};
      names = `${p.name || '—'} (${p.rollNo || '—'})`;
    } else {
      names = `<strong>${r.teamName || 'Team'}</strong>: ` + (r.members || []).map(m => `${m.name} (${m.rollNo})${m.role === 'Accompanist' ? ' [Acc]' : (m.role === 'Leader' ? ' [L]' : '')}`).join(', ');
    }
    const sub = subs.find(s => s.registrationId === r.id);
    const subStatus = sub ? `${sub.format || 'File'} (${sub.status})` : '—';
    return `<tr><td>${i + 1}</td><td>${r.eventName}</td><td style="font-weight:700;">${lot}</td><td>${names}</td><td>${subStatus}</td><td>${r.status}</td></tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=980,height=720');
  if (!w) return IndepUI.toast('Please allow pop-ups to print your team slip.', 'warning');
  w.document.write(`<!DOCTYPE html><html><head><title>INDEP 2026 Team Slip — ${user.departmentName}</title>
    <style>
      body{font-family:Arial,sans-serif;color:#0F172A;padding:22px;font-size:12px;}
      h1{font-size:18px;margin:0 0 4px;} .sub{color:#475569;margin-bottom:14px;font-size:12px;}
      table{width:100%;border-collapse:collapse;} th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:top;}
      th{background:#0A1C3E;color:#fff;font-size:11px;} tr:nth-child(even) td{background:#F8FAFC;}
      @media print{body{padding:0;}}
    </style></head><body>
    <h1>INDEP 2026 — Department Registration Summary Slip</h1>
    <div class="sub"><strong>Team:</strong> ${user.departmentName} (${dept.username || user.username || ''}) &nbsp;|&nbsp; <strong>President:</strong> ${dept.president || '—'} (${dept.presidentPhone || '—'}) &nbsp;|&nbsp; <strong>Secretary:</strong> ${dept.secretary || '—'} (${dept.secretaryPhone || '—'})</div>
    <table><thead><tr><th>#</th><th>Event</th><th>Lot No</th><th>Participants</th><th>Submission</th><th>Reg Status</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <div style="margin-top:16px;padding-top:10px;border-top:1px solid #CBD5E1;text-align:center;font-size:11px;color:#475569;font-weight:600;">Developed by FrontierWox Tech Private Limited</div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`);
  w.document.close();
};

window.deleteDeptRegistration = async function(regId) {
  const user = IndepDataEngine.getCurrentUser();
  const sysSettings = IndepDataEngine.get('SETTINGS') || {};
  if (sysSettings.registrationLocked || sysSettings.systemStatus === 'closed') {
    return IndepUI.toast('Registrations are currently frozen by Admin. Deletion is locked.', 'error', 'Registration Locked');
  }
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const r = regs.find(item => item.id === regId);
  if (!r) return;
  const ev = events.find(e => e.id === r.eventId || e.name === r.eventName);
  if (!isEventCategoryRegEnabled(ev || { category: r.category }, sysSettings)) {
    return IndepUI.toast(`${r.category || 'Stage'} registration is currently disabled by Admin. Deletion is locked.`, 'error', 'Deletion Locked');
  }
  if (isEventRegDeadlinePassed(ev)) {
    return IndepUI.toast(`Registration deadline for ${r.eventName} has passed. Deletion is locked.`, 'error');
  }

  const ok = await IndepUI.confirm({
    title: 'Delete Registration',
    message: `Remove your registration for "${r.eventName}"? The event will become available again in the Events tab.`,
    confirmText: 'Delete',
    danger: true
  });
  if (!ok) return;

  const updated = regs.filter(item => item.id !== regId);
  IndepDataEngine.set('REGISTRATIONS', updated);
  IndepDataEngine.logActivity(`${user.departmentName} deleted registration for ${r.eventName}`, 'registration', user.departmentName, 'department');
  IndepUI.toast(`Registration for ${r.eventName} deleted.`, 'success');
  renderMyRegistrations();
  renderDeptEvents();
  renderDeptDashboard();
};

window.viewRegTicket = function(regId) {
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const r = regs.find(item => item.id === regId);
  if (!r) return;

  const list = r.type === 'Individual'
    ? (r.participant ? [r.participant] : (r.participants || []))
    : (r.members || r.participants || []);

  const rowsHtml = list.map((m, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${m.name}</strong></td>
      <td style="font-family:monospace;">${m.rollNo || m.roll || '—'}</td>
      <td>${m.role || 'Participant'}</td>
    </tr>
  `).join('');

  IndepUI.infoModal({
    title: `Official Registration Slip — ${r.id}`,
    html: `
      <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:14px;margin-bottom:14px;font-size:0.86rem;">
        <div style="font-weight:800;color:#092868;font-size:0.95rem;margin-bottom:6px;">St. Joseph's College (Autonomous) • INDEP 2026</div>
        <div><strong>Department:</strong> ${r.departmentName}</div>
        <div><strong>Event:</strong> ${r.eventName} (${r.category} • ${r.type})</div>
        ${r.lotNumber ? `<div><strong>Lot Number:</strong> <span style="font-family:monospace;font-weight:700;color:#1A64F0;">${r.lotNumber}</span></div>` : ''}
        ${r.teamLeaderContact ? `<div><strong>Team Leader Contact:</strong> ${r.teamLeaderContact}</div>` : ''}
        <div><strong>Status:</strong> <span class="status-pill ${r.status === 'Approved' || r.status === 'Registered' ? 'approved' : 'pending'}">${r.status}</span></div>
        <div><strong>Date:</strong> ${r.date || r.submittedAt || '2026-12-18'}</div>
      </div>
      <table class="portal-data-table">
        <thead><tr><th>#</th><th>Name</th><th>Roll No</th><th>Role</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="font-size:0.8rem;color:#64748B;margin-top:12px;">Keep this slip ready for event desk check-in & QR verification.</p>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #E2ECF8;text-align:center;font-size:0.78rem;color:#64748B;font-weight:600;">Developed by FrontierWox Tech Private Limited</div>
    `
  });
};

// -----------------------------------------------------------------------------
// 6. FILE SUBMISSION MODULE
// -----------------------------------------------------------------------------
function isSubmissionEnabledForDept(ev, slotFmt = '') {
  if (!ev) return false;
  const fmtKey = String(slotFmt || '').trim().toLowerCase();
  const fmtCfg = (fmtKey && ev.submissionDeadlinesByFormat && ev.submissionDeadlinesByFormat[fmtKey]) || null;
  if (fmtCfg && fmtCfg.submissionEnabled !== undefined) {
    return Boolean(fmtCfg.submissionEnabled);
  }
  return Boolean(ev.submissionEnabled);
}

function getSubmissionDeadlineInfo(ev, slotFmt = '') {
  if (!ev) return { enabled: false, at: '' };
  const fmtKey = String(slotFmt || '').trim().toLowerCase();
  const fmtCfg = (fmtKey && ev.submissionDeadlinesByFormat && ev.submissionDeadlinesByFormat[fmtKey]) || null;
  if (fmtCfg) {
    return { enabled: Boolean(fmtCfg.enabled), at: fmtCfg.at || '' };
  }
  return { enabled: Boolean(ev.submissionDeadlineEnabled), at: ev.submissionDeadlineAt || '' };
}

function isSubmissionDeadlinePassed(ev, slotFmt = '') {
  const { enabled, at } = getSubmissionDeadlineInfo(ev, slotFmt);
  if (!enabled || !at) return false;
  return Date.now() > new Date(at).getTime();
}

function renderDeptSubmissions() {
  const user = IndepDataEngine.getCurrentUser();
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];

  // Events eligible for this department that require submissions (controlled by Admin Enable Submission + Deadline)
  const subEvents = events.filter(ev =>
    isDeptAllowedForEvent(ev, user) &&
    ev.docFormatRequired &&
    String(ev.docFormatRequired).trim().toLowerCase() !== 'none'
  );
  const container = document.getElementById('deptSubmissionsContainer');
  if (!container) return;

  if (subEvents.length === 0) {
    container.innerHTML = `<div class="ref-panel-box" style="text-align:center;color:#8E9BAE;padding:30px;">No events currently require file submissions.</div>`;
    return;
  }

  const cardsHtml = subEvents.map(ev => {
    const reg = regs.find(r =>
      (r.departmentId === user.departmentId || r.departmentName === user.departmentName) &&
      (r.eventId === ev.id || r.eventName === ev.name)
    );
    const effectiveRegId = reg ? reg.id : `EVENT_${ev.id}_${user.departmentId}`;
    const allSlots = getRequiredSubmissionSlots(ev.docFormatRequired);
    const openSlots = allSlots.filter(slot => {
      const slotArg = allSlots.length > 1 ? slot : '';
      return isSubmissionEnabledForDept(ev, slotArg) && !isSubmissionDeadlinePassed(ev, slotArg);
    });
    if (openSlots.length === 0) return '';

    const slotsHtml = openSlots.map(slot => {
      const slotArg = allSlots.length > 1 ? slot : '';
      const dlInfo = getSubmissionDeadlineInfo(ev, slotArg);
      const hasSlotDeadline = Boolean(dlInfo.enabled && dlInfo.at);
      const existingSub = subs.find(s => {
        const sameDeptEv = (s.registrationId === effectiveRegId) ||
          ((s.departmentId === user.departmentId || s.departmentName === user.departmentName || s.department === user.departmentName) &&
           (s.eventId === ev.id || s.eventName === ev.name || s.event === ev.name));
        if (!sameDeptEv) return false;
        if (allSlots.length <= 1) return true;
        const sf = String(s.slotFormat || s.format || '').toUpperCase();
        const fExt = (s.fileName || '').split('.').pop().toUpperCase();
        return sf === slot.toUpperCase() || fExt === slot.toUpperCase();
      });
      const slotMaxMb = getMaxSizeMbForFormat(slot);
      const isUrlSlot = /\burl\b/i.test(slot);
      const isTextSlot = /\btext\b/i.test(slot);
      const slotDisplay = isTextSlot ? 'Song / Tune (Text)' : slot;
      return `
        <div style="background: #F8FAFD; border: 1px solid #EDF3FA; border-radius: 14px; padding: 14px; margin-bottom: 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="status-pill correction">Format: ${slotDisplay}${(isUrlSlot || isTextSlot) ? '' : ` (Max ${slotMaxMb} MB)`}</span>
              ${hasSlotDeadline ? `<span class="status-pill pending">Deadline: ${dlInfo.at.replace('T', ' ')}</span>` : `<span class="status-pill approved">No Deadline</span>`}
              <span class="status-pill ${existingSub ? (existingSub.status === 'Approved' ? 'approved' : 'pending') : 'rejected'}">
                ${existingSub ? existingSub.status : 'Not Submitted'}
              </span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${existingSub ? `<button type="button" class="btn btn-sm btn-secondary" onclick="viewDeptSubmission('${existingSub.id}')" style="display:inline-flex;align-items:center;gap:6px;">${IndepIcons.view} View</button>` : ''}
              <button class="btn btn-sm btn-primary" onclick="openUploadModal('${effectiveRegId}', '${ev.name}', '${ev.docFormatRequired}', '${slotArg}', '${ev.id}')">
                ${existingSub ? `Resubmit ${isTextSlot ? 'Song / Tune' : slot}` : `Submit ${isTextSlot ? 'Song / Tune' : slot}`}
              </button>
            </div>
          </div>
          ${existingSub ? `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem; flex-wrap: wrap; gap: 8px;">
              <div>
                <strong>Submitted:</strong> ${existingSub.fileName} (${existingSub.format}) • <small style="color: #8E9BAE;">v${existingSub.versions ? existingSub.versions.length : (existingSub.version || 1)} • ${existingSub.date}</small>
              </div>
              <div style="color: #1A64F0; font-weight: 700;">Remarks: ${existingSub.remarks || 'None'}</div>
            </div>
          ` : `
            <div style="font-size: 0.84rem; color: #64748B;">No ${slot} submitted yet.</div>
          `}
        </div>
      `;
    }).join('');

    return `
      <div style="background: #FFFFFF; border: 1.5px solid #E2ECF8; border-radius: 20px; padding: 22px; margin-bottom: 16px; box-shadow: 0 4px 16px rgba(11,37,98,0.04);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
          <div>
            <h3 style="font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; color: #0A1C3E;">${ev.name}</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <span class="status-pill correction">Allowed Format: ${ev.docFormatRequired}</span>
            </div>
          </div>
        </div>
        ${slotsHtml}
      </div>
    `;
  }).join('');

  container.innerHTML = cardsHtml || `<div class="ref-panel-box" style="text-align:center;color:#8E9BAE;padding:30px;">No submissions are currently open. Submissions appear here when enabled by Admin and before their deadline.</div>`;
}

window.viewDeptSubmission = async function(subId) {
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (!sub) return;

  const ext = (sub.fileName || '').split('.').pop().toLowerCase();
  const ft = (sub.fileType || '').toLowerCase();
  const isPdf = ext === 'pdf' || ft.includes('pdf');
  const isAudio = ['mp3', 'wav', 'ogg'].includes(ext) || ft.startsWith('audio/');
  const isVideo = ['mp4', 'webm', 'mov', 'm4v'].includes(ext) || ft.startsWith('video/');
  const isText = (sub.format || '').toUpperCase() === 'TEXT' || ft === 'text/plain' || Boolean(sub.submittedText);
  const isUrl = !isText && ((sub.format || '').toUpperCase() === 'URL' || ft === 'text/url' || (!isPdf && !isAudio && !isVideo && /^https?:\/\//i.test(sub.fileUrl || sub.fileName || '')));
  const resolvedUrl = (!isUrl && !isText && sub.fileUrl && window.IndepUI && IndepUI.resolveFileUrl)
    ? await IndepUI.resolveFileUrl(sub.fileUrl)
    : (sub.fileUrl || '');

  let previewHtml = '';
  if (isText) {
    const safeText = String(sub.submittedText || sub.fileName || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    previewHtml = `
      <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;margin-bottom:14px;">
        <div style="font-size:0.78rem;color:#93C5FD;font-weight:700;margin-bottom:6px;">SONG / TUNE REGISTRATION DETAILS</div>
        <div style="white-space:pre-wrap;font-size:0.95rem;line-height:1.5;color:#F8FAFC;">${safeText}</div>
      </div>
    `;
  } else if (isUrl && (sub.fileUrl || sub.fileName)) {
    const targetUrl = sub.fileUrl || sub.fileName;
    previewHtml = `
      <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;margin-bottom:14px;">
        <div style="font-size:0.78rem;color:#93C5FD;font-weight:700;margin-bottom:4px;">SUBMITTED URL</div>
        <div style="word-break:break-all;font-size:0.9rem;margin-bottom:12px;">${targetUrl}</div>
        <a href="${targetUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none;">Open Submitted Link</a>
      </div>
    `;
  } else if (resolvedUrl) {
    if (isPdf) {
      previewHtml = `<iframe src="${resolvedUrl}" title="${sub.fileName}" style="width:100%;height:440px;border:1px solid #D6E4F8;border-radius:12px;background:#F8FAFD;margin-bottom:14px;"></iframe>`;
    } else if (isAudio) {
      previewHtml = `<div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:16px;margin-bottom:14px;"><div style="font-weight:700;margin-bottom:8px;">${sub.fileName}</div><audio controls preload="metadata" src="${resolvedUrl}" style="width:100%;"></audio></div>`;
    } else if (isVideo) {
      previewHtml = `<div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:14px;margin-bottom:14px;"><div style="font-weight:700;margin-bottom:8px;">${sub.fileName}</div><video controls playsinline preload="metadata" src="${resolvedUrl}" style="width:100%;max-height:360px;border-radius:10px;background:#000;"></video></div>`;
    }
  }
  if (!previewHtml) {
    previewHtml = `<div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;text-align:center;margin-bottom:14px;"><div style="font-weight:700;">${sub.fileName}</div><div style="font-size:0.8rem;color:#93C5FD;margin-top:4px;">${sub.format || 'File'} • ${sub.fileSize || 'Ready'}</div></div>`;
  }

  const versionsHtml = (sub.versions || []).map(v => `
    <div style="padding:8px 10px;background:#F8FAFD;border-radius:8px;border:1px solid #E2ECF8;font-size:0.82rem;margin-bottom:6px;">
      <strong>v${v.version}:</strong> ${v.fileName} <span style="color:#8E9BAE;">(${v.submittedAt})</span><br>
      <span style="color:#475569;">Remarks: ${v.remarks || '—'}</span>
    </div>
  `).join('');

  IndepUI.infoModal({
    title: `Uploaded Submission — ${sub.fileName}`,
    html: `
      ${previewHtml}
      <div style="font-size:0.86rem;margin-bottom:10px;"><strong>Status:</strong> ${sub.status} &nbsp;|&nbsp; <strong>Remarks:</strong> ${sub.remarks || 'None'}</div>
      <div style="font-weight:700;font-size:0.88rem;color:#0A1C3E;margin-bottom:6px;">Version History</div>
      ${versionsHtml}
    `
  });
};

function getRequiredSubmissionSlots(formatReq) {
  const raw = String(formatReq || '').trim();
  if (!raw || raw.toLowerCase() === 'none') return [];
  if (/[,+&]/.test(raw)) {
    const parts = raw.split(/[,+&]/).map(p => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts;
  }
  return [raw];
}

function getMaxSizeMbForFormat(fmtOrExt) {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const fallbackMb = parseInt(settings.maxSubmissionFileSizeMb, 10) || 10;
  const byFmt = settings.maxSizeByFormat || {};
  const key = String(fmtOrExt || '').toLowerCase();
  const known = ['pdf', 'mp3', 'mp4', 'wav', 'ogg', 'webm', 'doc', 'docx'];
  for (const k of known) {
    if (key === k || new RegExp(`\\b${k}\\b`, 'i').test(key)) {
      const val = parseInt(byFmt[k], 10);
      if (!isNaN(val) && val >= 1) return val;
    }
  }
  return fallbackMb;
}

function getAllowedSubmissionExts(formatReq) {
  const s = String(formatReq || '').toLowerCase();
  if (!s || s === 'none' || s === 'material') return [];
  const known = ['pdf', 'mp3', 'mp4', 'wav', 'ogg', 'webm', 'doc', 'docx'];
  const matched = known.filter(ext => new RegExp(`\\b${ext}\\b`, 'i').test(s));
  return matched;
}

window.openUploadModal = function(regId, eventName, formatReq, slotFormat = '', eventId = '') {
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const regObj = regs.find(r => r.id === regId);
  const events = IndepDataEngine.get('EVENTS') || [];
  const ev = events.find(e => (eventId && e.id === eventId) || (regObj && e.id === regObj.eventId) || e.name === eventName);
  if (!isSubmissionEnabledForDept(ev, slotFormat)) {
    return IndepUI.toast(`Submissions for ${eventName}${slotFormat ? ` (${slotFormat})` : ''} are currently disabled by Admin.`, 'error');
  }
  if (isSubmissionDeadlinePassed(ev, slotFormat)) {
    return IndepUI.toast(`Submission deadline for ${eventName}${slotFormat ? ` (${slotFormat})` : ''} has passed.`, 'error');
  }
  const modal = document.getElementById('deptUploadModal');
  if (!modal) return;
  const effectiveReq = slotFormat || (ev && ev.docFormatRequired) || formatReq || 'Material';
  const isTextReq = /\btext\b/i.test(effectiveReq);
  const isUrlReq = !isTextReq && /\burl\b/i.test(effectiveReq);
  const allowedExts = (isUrlReq || isTextReq) ? [] : getAllowedSubmissionExts(effectiveReq);
  const fileGroup = document.getElementById('uploadMaterialFileGroup');
  const urlGroup = document.getElementById('uploadMaterialUrlGroup');
  const textGroup = document.getElementById('uploadMaterialTextGroup');
  const fileInput = document.getElementById('uploadMaterialFile');
  const urlInput = document.getElementById('uploadMaterialUrl');
  const textContainer = document.getElementById('uploadMaterialTextFieldsContainer');
  const submitBtn = document.getElementById('uploadModalSubmitBtn');

  if (fileInput) {
    fileInput.value = '';
    fileInput.required = !isUrlReq && !isTextReq;
    fileInput.accept = allowedExts.length > 0 ? allowedExts.map(x => '.' + x).join(',') : '';
  }
  if (urlInput) {
    urlInput.value = '';
    urlInput.required = isUrlReq;
  }
  if (fileGroup) fileGroup.style.display = (isUrlReq || isTextReq) ? 'none' : 'block';
  if (urlGroup) urlGroup.style.display = isUrlReq ? 'block' : 'none';
  if (textGroup) textGroup.style.display = isTextReq ? 'block' : 'none';
  if (textContainer) {
    textContainer.innerHTML = '';
    if (isTextReq) {
      const escHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const textFields = (ev && Array.isArray(ev.textSubmissionFields) && ev.textSubmissionFields.length > 0)
        ? ev.textSubmissionFields
        : [{
            id: 'tf_1',
            label: (ev && ev.textSubmissionLabel) ? ev.textSubmissionLabel : 'Song / Tune Registration Details',
            hint: (ev && ev.textSubmissionHint) ? ev.textSubmissionHint : 'Enter the song title, artist/composer, movie/album, or tune details for registration.'
          }];
      textContainer.innerHTML = textFields.map(f => `
        <div class="form-group-block" style="margin-bottom:12px;">
          <label class="form-label-bold">${escHtml(f.label || 'Text Submission')} <span style="color:red">*</span></label>
          <textarea class="form-input-text dept-upload-text-field" data-field-label="${escHtml(f.label || 'Text Submission')}" rows="${textFields.length > 1 ? 2 : 4}" required></textarea>
          ${f.hint ? `<small style="color:#8E9BAE;display:block;margin-top:4px;">${escHtml(f.hint)}</small>` : ''}
        </div>
      `).join('');
    }
  }
  if (submitBtn) submitBtn.innerText = isTextReq ? 'Submit Song / Tune' : (isUrlReq ? 'Submit URL' : 'Upload File');

  document.getElementById('uploadModalEventTitle').innerText = eventName;
  document.getElementById('uploadModalFormatReq').innerText = isTextReq
    ? 'Format Required: Song / Tune (Text)'
    : (isUrlReq ? 'Format Required: URL' : `Format Required: ${effectiveReq}`);
  const maxMb = getMaxSizeMbForFormat(allowedExts[0] || effectiveReq);
  const maxHint = document.getElementById('uploadModalMaxSizeHint');
  if (maxHint) maxHint.innerText = `Maximum file size: ${maxMb}MB. File name should include department and event title.`;
  document.getElementById('uploadModalRegId').value = regId;
  const evIdEl = document.getElementById('uploadModalEventId');
  if (evIdEl) evIdEl.value = ev ? ev.id : (eventId || '');
  const slotEl = document.getElementById('uploadModalSlotFormat');
  if (slotEl) slotEl.value = slotFormat || '';
  modal.classList.add('active');
};

window.submitMaterialFile = async function(e) {
  e.preventDefault();
  const user = IndepDataEngine.getCurrentUser();
  const regId = document.getElementById('uploadModalRegId').value;
  const modalEvId = (document.getElementById('uploadModalEventId')?.value || '').trim();
  const eventTitle = document.getElementById('uploadModalEventTitle').innerText;
  const regsCheck = IndepDataEngine.get('REGISTRATIONS') || [];
  const regCheck = regsCheck.find(r => r.id === regId);
  const evCheck = (IndepDataEngine.get('EVENTS') || []).find(ev => (modalEvId && ev.id === modalEvId) || (regCheck && ev.id === regCheck.eventId) || ev.name === eventTitle);
  const slotFormat = (document.getElementById('uploadModalSlotFormat')?.value || '').trim();
  if (!isSubmissionEnabledForDept(evCheck, slotFormat)) {
    return IndepUI.toast(`Submissions for ${eventTitle}${slotFormat ? ` (${slotFormat})` : ''} are currently disabled by Admin.`, 'error');
  }
  if (isSubmissionDeadlinePassed(evCheck, slotFormat)) {
    return IndepUI.toast(`Submission deadline for ${eventTitle}${slotFormat ? ` (${slotFormat})` : ''} has passed.`, 'error');
  }
  const effectiveFormatStr = slotFormat || (evCheck && evCheck.docFormatRequired) || '';
  const isTextReq = /\btext\b/i.test(effectiveFormatStr);
  const isUrlReq = !isTextReq && /\burl\b/i.test(effectiveFormatStr);
  const fileInput = document.getElementById('uploadMaterialFile');
  const urlInput = document.getElementById('uploadMaterialUrl');
  const remarks = document.getElementById('uploadMaterialRemarks').value.trim();

  let fileName = '';
  let ext = '';
  let fileType = '';
  let fileSize = '';
  let fileUrl = '';
  let submittedText = '';

  if (isTextReq) {
    const textEls = Array.from(document.querySelectorAll('#uploadMaterialTextFieldsContainer .dept-upload-text-field'));
    const entries = [];
    for (const el of textEls) {
      const val = (el.value || '').trim();
      const lbl = (el.dataset.fieldLabel || 'Text Entry').trim();
      if (!val) {
        el.focus();
        return IndepUI.toast(`Please fill in "${lbl}".`, 'error', 'Required');
      }
      entries.push({ label: lbl, value: val });
    }
    if (entries.length === 0) {
      return IndepUI.toast('Please enter the required registration details.', 'error', 'Required');
    }
    submittedText = entries.length === 1
      ? entries[0].value
      : entries.map(entry => `${entry.label}: ${entry.value}`).join('\n');
    fileName = entries[0].value.split('\n')[0].trim().slice(0, 65) || 'Song / Tune Registration';
    ext = 'text';
    fileType = 'text/plain';
    fileSize = 'Text Entry';
    fileUrl = '';
  } else if (isUrlReq) {
    const rawUrl = (urlInput?.value || '').trim();
    if (!/^https?:\/\/\S+/i.test(rawUrl)) {
      return IndepUI.toast('Please enter a valid http:// or https:// URL.', 'error', 'Invalid URL');
    }
    fileName = rawUrl;
    ext = 'url';
    fileType = 'text/url';
    fileSize = 'External Link';
    fileUrl = rawUrl;
  } else {
    if (!fileInput.files || fileInput.files.length === 0) {
      return IndepUI.toast('Please choose a file to submit.', 'warning');
    }

    const file = fileInput.files[0];
    fileName = file.name;
    ext = file.name.split('.').pop().toLowerCase();
    fileType = file.type || '';
    fileSize = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    const allowedExts = getAllowedSubmissionExts(effectiveFormatStr);
    if (allowedExts.length > 0 && !allowedExts.includes(ext)) {
      return IndepUI.toast(
        `Invalid file format (.${ext.toUpperCase()}). ${eventTitle} strictly accepts ${allowedExts.map(x => '.' + x.toUpperCase()).join(', ')} only.`,
        'error',
        'Invalid Format'
      );
    }
    const maxMb = getMaxSizeMbForFormat(ext);
    if (file.size > maxMb * 1024 * 1024) {
      return IndepUI.toast(`File exceeds the ${maxMb} MB maximum size limit for .${ext.toUpperCase()}. Please compress and retry.`, 'error', 'File Too Large');
    }

    // Try uploading to PHP endpoint first; fallback to Data URL only in static non-PHP preview
    let serverRejectedMsg = '';
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('departmentName', user.departmentName || '');
      fd.append('eventName', eventTitle || '');
      const upRes = await fetch('api/upload.php', { method: 'POST', body: fd });
      const ct = upRes.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const upJson = await upRes.json();
        if (upRes.ok && upJson.success && upJson.url) {
          fileUrl = upJson.url;
        } else if (!upJson.success && upJson.message) {
          serverRejectedMsg = upJson.message;
        }
      }
    } catch (err) {}

    if (serverRejectedMsg) {
      return IndepUI.toast(serverRejectedMsg, 'error', 'Upload Failed');
    }

    if (!fileUrl && window.IndepUI && IndepUI.saveLocalFile) {
      fileUrl = await IndepUI.saveLocalFile(file);
    }

    if (!fileUrl && file.size <= 3 * 1024 * 1024) {
      fileUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
    }
  }

  const regs = IndepDataEngine.get('REGISTRATIONS');
  const regObj = regs.find(r => r.id === regId);
  const subs = IndepDataEngine.get('SUBMISSIONS');
  const existingSub = subs.find(s => {
    const sameRegOrEvDept = s.registrationId === regId ||
      (regObj && s.eventId === regObj.eventId && (s.departmentId === user.departmentId || s.departmentName === user.departmentName));
    if (!sameRegOrEvDept) return false;
    if (!slotFormat) {
      const sFmt = String(s.slotFormat || s.format || '').toUpperCase();
      if (sFmt && sFmt !== ext.toUpperCase()) return false;
      return true;
    }
    const sf = String(s.slotFormat || s.format || '').toUpperCase();
    const fExt = (s.fileName || '').split('.').pop().toUpperCase();
    return sf === slotFormat.toUpperCase() || fExt === slotFormat.toUpperCase();
  });
  const nextVerNum = existingSub ? ((existingSub.versions ? existingSub.versions.length : 1) + 1) : 1;
  const nextVer = 'v' + nextVerNum;
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

  let savedSub;
  if (existingSub) {
    if (!existingSub.versions) {
      existingSub.versions = [{ version: 1, fileName: existingSub.fileName, submittedAt: existingSub.submittedAt || existingSub.date, remarks: existingSub.remarks, fileUrl: existingSub.fileUrl || '' }];
    }
    existingSub.versions.push({ version: nextVerNum, fileName, submittedAt: nowStr, remarks: remarks || 'Resubmitted by Department', fileUrl });
    existingSub.fileName = fileName;
    existingSub.fileUrl = fileUrl;
    existingSub.submittedText = submittedText || existingSub.submittedText || '';
    existingSub.fileType = fileType || existingSub.fileType;
    existingSub.format = ext.toUpperCase();
    existingSub.fileSize = fileSize;
    existingSub.submittedAt = nowStr;
    existingSub.date = nowStr;
    existingSub.version = nextVer;
    existingSub.status = 'Pending';
    existingSub.remarks = remarks || 'Resubmitted by Department';
    savedSub = existingSub;
  } else {
    const fileTypeMap = { text: 'text/plain', url: 'text/url', mp3: 'audio/mp3', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', doc: 'application/msword', docx: 'application/docx' };
    savedSub = {
      id: 'SUB-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000),
      registrationId: regId,
      eventId: regObj ? regObj.eventId : (modalEvId || ''),
      eventName: eventTitle,
      event: eventTitle,
      departmentId: user.departmentId,
      departmentName: user.departmentName,
      department: user.departmentName,
      fileName,
      fileUrl,
      submittedText,
      fileType: fileType || fileTypeMap[ext] || 'application/octet-stream',
      fileCategory: ext === 'text' ? 'Song / Tune (Text)' : (ext === 'url' ? 'URL Link' : (ext.toUpperCase() + ' File')),
      format: ext.toUpperCase(),
      slotFormat: slotFormat || ext.toUpperCase(),
      fileSize,
      submittedAt: nowStr,
      date: nowStr,
      status: 'Pending',
      version: nextVer,
      remarks: remarks || 'Uploaded by Department',
      versions: [{ version: 1, fileName, submittedAt: nowStr, remarks: remarks || 'Initial upload', fileUrl }]
    };
    subs.push(savedSub);
  }

  const upsertRes = await IndepDataEngine.upsertItem('SUBMISSIONS', savedSub);
  if (IndepDataEngine._dbConnected && upsertRes && !upsertRes.ok) {
    return IndepUI.toast('Could not save submission to the server database. Please check your connection and try again.', 'error', 'Sync Failed');
  }
  IndepDataEngine.logActivity(`${user.departmentName} submitted "${fileName}" (${nextVer}) for ${eventTitle}`, 'submission', user.departmentName, 'department');
  IndepDataEngine.addNotification(`Material submission recorded for ${eventTitle} (${nextVer}).`, 'info');

  IndepUI.toast(`Submission "${fileName}" (${nextVer}) recorded successfully!`, 'success', 'Submission Recorded');
  document.getElementById('deptUploadModal').classList.remove('active');
  renderDeptSubmissions();
};

// -----------------------------------------------------------------------------
// 7. PROFILE & PASSWORD MODULE
// -----------------------------------------------------------------------------
function renderDeptProfile() {
  const user = IndepDataEngine.getCurrentUser();
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const dept = depts.find(d => d.id === user.departmentId) || depts[0];

  document.getElementById('profDeptName').value = dept.name;
  document.getElementById('profDeptCode').value = dept.code;
  document.getElementById('profDeptPres').value = dept.presidentName || '';
  document.getElementById('profDeptPresPhone').value = dept.presidentContact || '';
  document.getElementById('profDeptSec').value = dept.secretaryName || '';
  document.getElementById('profDeptSecPhone').value = dept.secretaryContact || '';
}

window.saveDeptProfile = function(e) {
  e.preventDefault();
  const user = IndepDataEngine.getCurrentUser();
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const dept = depts.find(d => d.id === user.departmentId) || depts[0];

  const presPh = document.getElementById('profDeptPresPhone').value.trim();
  const secPh = document.getElementById('profDeptSecPhone').value.trim();
  if ((presPh && !/^\d{10}$/.test(presPh)) || (secPh && !/^\d{10}$/.test(secPh))) {
    return IndepUI.toast('Contact numbers must be exactly 10 digits.', 'error');
  }

  dept.presidentName = document.getElementById('profDeptPres').value.trim();
  dept.presidentContact = presPh;
  dept.secretaryName = document.getElementById('profDeptSec').value.trim();
  dept.secretaryContact = secPh;
  dept.firstLogin = false;

  IndepDataEngine.set('DEPARTMENTS', depts);
  IndepDataEngine.logActivity(`${dept.name} updated president/secretary contact profile`, 'department', dept.name, 'department');
  IndepUI.toast('Department profile updated successfully!', 'success');
};

window.changeDeptPassword = async function(e) {
  e.preventDefault();
  if (window._changingDeptPwd) return;
  const form = e.target;
  const submitBtn = form?.querySelector('button[type="submit"]');
  const user = IndepDataEngine.getCurrentUser();
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const dept = depts.find(d => d.id === user.departmentId || d.username === user.username) || depts[0];

  const curPwd = document.getElementById('deptCurrentPwd').value.trim();
  const newPwd = document.getElementById('deptNewPwd').value.trim();
  const confPwd = document.getElementById('deptConfirmPwd').value.trim();

  if (!dept) return IndepUI.toast('Department account not found.', 'error');

  if (curPwd !== String(dept.tempPassword ?? dept.password ?? '').trim()) {
    return IndepUI.toast('Current password is incorrect.', 'error', 'Verification Failed');
  }
  if (newPwd.length < 5) {
    return IndepUI.toast('New password must be at least 5 characters long.', 'warning');
  }
  if (newPwd !== confPwd) {
    return IndepUI.toast('New password and confirmation do not match.', 'error');
  }

  window._changingDeptPwd = true;
  if (submitBtn) submitBtn.disabled = true;
  try {
    dept.tempPassword = newPwd;
    dept.password = newPwd;
    dept.firstLogin = false;
    IndepDataEngine.set('DEPARTMENTS', depts);
    await IndepDataEngine.pushKeyToServer('DEPARTMENTS', depts);
    IndepDataEngine.logActivity(`${dept.name} changed their default account password`, 'security', dept.name, 'department');

    document.getElementById('deptCurrentPwd').value = '';
    document.getElementById('deptNewPwd').value = '';
    document.getElementById('deptConfirmPwd').value = '';
    IndepUI.toast('Your department password has been changed! Use the new password on your next login.', 'success', 'Password Updated');
  } finally {
    window._changingDeptPwd = false;
    if (submitBtn) submitBtn.disabled = false;
  }
};

function renderDeptNotifications() {
  const user = IndepDataEngine.getCurrentUser();
  const allNotifs = IndepDataEngine.get('NOTIFICATIONS') || [];
  const notifs = allNotifs.filter(n =>
    !n.forRole ||
    n.forRole === 'all' ||
    n.forRole === 'department' ||
    (user && (n.forRole === user.departmentId || n.forRole === user.departmentName || n.departmentId === user.departmentId))
  );
  const container = document.getElementById('deptNotifItemsContainer');
  const badge = document.getElementById('deptNotifBadgeDot');

  if (badge) badge.style.display = notifs.length > 0 ? 'block' : 'none';
  if (!container) return;

  if (notifs.length === 0) {
    container.innerHTML = '<div style="color: #8E9BAE; padding: 12px; text-align: center; font-size: 0.85rem;">No new notifications for your department.</div>';
    return;
  }

  container.innerHTML = notifs.slice(0, 6).map(n => `
    <div style="padding: 10px; background: #F8FAFD; border-radius: 10px; border: 1px solid #E2ECF8; font-size: 0.84rem;">
      <div style="font-weight: 600; color: #0A1C3E;">${n.text || n.title || 'Alert'}</div>
      ${n.message ? `<div style="color: #475569; font-size: 0.78rem; margin-top: 2px;">${n.message}</div>` : ''}
      <div style="color: #8E9BAE; font-size: 0.74rem; margin-top: 3px;">${n.time || ''}</div>
    </div>
  `).join('');
}

window.addEventListener('indep:db-synced', () => {
  if (enforceDeptFirstLogin()) return;
  if (document.querySelector('.portal-modal-backdrop.active')) return;
  const activeMod = document.querySelector('.portal-module-view.active');
  if (activeMod && !['mod-dept-reg-individual', 'mod-dept-reg-team', 'mod-dept-profile'].includes(activeMod.id)) {
    window._indepSyncingFromTab = true;
    try { renderDeptModule(activeMod.id); } finally { window._indepSyncingFromTab = false; }
  }
  renderDeptNotifications();
});

setInterval(() => {
  if (!document.hidden && !document.querySelector('.portal-modal-backdrop.active')) {
    IndepDataEngine.syncFromServer();
  }
}, 20000);
