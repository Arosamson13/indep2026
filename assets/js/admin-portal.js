/**
 * INDEP 2026 - Master Admin Portal Controller
 * Implements:
 * 1. Dashboard: 6 metric cards, visual analytics, charts, recent activities
 * 2. Department Management: Create account, username/pwd generation, activate/deactivate, details
 * 3. Event Management: A-G (Creation, Department Allocation, Participant Config, Form Builder, Deadlines, Rules, Doc Formats)
 * 4. Registration Management: View all, search, filter, approve/reject, correction requests, export
 * 5. Submission Management: File tracking, preview, approve/reject/corrections with version history
 * 6. Announcement Management: Dynamic create, pin, priority, targeting (public/dept)
 * 7. Gallery Management: Image upload, category, featured, display order
 * 8. Reports & Analytics: Export Excel, CSV, PDF formatted reports
 * 9. Website & System Settings: Banner, titles, limits, user passwords, logs
 */

document.addEventListener('DOMContentLoaded', () => {
  // Auth guard: enforce Admin login
  const currentUser = IndepDataEngine.getCurrentUser();
  if (!currentUser || currentUser.role !== 'admin') {
    window.location.href = 'login.html';
    return;
  }

  // Navigation switcher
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

      // Refresh module data when switched
      renderActiveModule(targetId);
    });
  });

  // Topbar notification toggle
  const notifBtn = document.getElementById('notifBellBtn');
  const notifDropdown = document.getElementById('notifDropdown');
  if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('active');
      renderNotifications();
    });
    document.addEventListener('click', () => {
      notifDropdown.classList.remove('active');
    });
  }

  // Global topbar search
  const globalSearch = document.getElementById('portalGlobalSearch');
  if (globalSearch) {
    globalSearch.addEventListener('input', () => {
      const q = globalSearch.value.trim();
      const regNav = document.querySelector('.sidebar-nav-link[data-target="mod-registrations"]');
      if (q && regNav && !document.getElementById('mod-registrations').classList.contains('active')) {
        regNav.click();
      }
      const regSearch = document.getElementById('regSearchInput');
      if (regSearch) {
        regSearch.value = q;
        filterRegistrations();
      }
    });
  }

  // Initial load
  renderDashboard();
  renderNotifications();
  renderDeveloperModeState();
});

function renderActiveModule(moduleId) {
  if (['mod-dashboard', 'mod-submissions', 'mod-submission-summary', 'mod-attendance-summary', 'mod-reports', 'mod-logs', 'mod-registrations'].includes(moduleId) && !window._indepSyncingFromTab) {
    window._indepSyncingFromTab = true;
    IndepDataEngine.syncFromServer().finally(() => { window._indepSyncingFromTab = false; });
  }
  switch (moduleId) {
    case 'mod-dashboard': renderDashboard(); break;
    case 'mod-departments': renderDepartmentModule(); break;
    case 'mod-events': renderEventModule(); break;
    case 'mod-registrations': renderRegistrationModule(); break;
    case 'mod-submissions': renderSubmissionModule(); break;
    case 'mod-submission-summary': renderSubmissionSummaryModule(); break;
    case 'mod-attendance-summary': renderAttendanceSummaryModule(); break;
    case 'mod-announcements': renderAnnouncementModule(); break;
    case 'mod-staff': renderStaffModule(); break;
    case 'mod-judges': renderJudgesModule(); break;
    case 'mod-gallery': renderGalleryModule(); break;
    case 'mod-reports': renderReportsModule(); break;
    case 'mod-logs': IndepUI.renderLogView('adminLogsTableBody', { searchId: 'adminLogSearch' }); break;
    case 'mod-settings': renderSettingsModule(); break;
  }
}

// -----------------------------------------------------------------------------
// 1. DASHBOARD & ANALYTICS
// -----------------------------------------------------------------------------
window.renderRegistrationOverviewChart = function() {
  const svg = document.getElementById('regOverviewSvg');
  const yAxis = document.getElementById('regOverviewYAxis');
  const xAxis = document.getElementById('regOverviewXAxis');
  if (!svg || !yAxis || !xAxis) return;

  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const range = document.getElementById('regOverviewRangeSelect')?.value || 'week';
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const counts = [0, 0, 0, 0, 0, 0, 0];

  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // 0 = Mon
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
  const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);

  regs.forEach(r => {
    const rawDate = r.date || r.submittedAt;
    if (!rawDate) return;
    const dt = new Date(rawDate);
    if (isNaN(dt.getTime())) return;
    if (range === 'week' && (dt < weekStart || dt >= weekEnd)) return;
    const idx = (dt.getDay() + 6) % 7;
    counts[idx] += 1;
  });

  const maxData = Math.max(...counts, 1);
  const yTop = Math.max(4, Math.ceil(maxData / 4) * 4);
  const step = yTop / 4;
  yAxis.innerHTML = [yTop, step * 3, step * 2, step, 0].map(v => `<span>${v}</span>`).join('');
  xAxis.innerHTML = dayNames.map((d, i) => `<span>${d} (${counts[i]})</span>`).join('');

  const xs = [20, 98, 176, 254, 332, 410, 495];
  const pts = counts.map((c, i) => ({
    x: xs[i],
    y: Math.round(160 - (c / yTop) * 140),
    c,
    day: dayNames[i]
  }));

  let lineD = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const midX = Math.round((pts[i].x + pts[i + 1].x) / 2);
    lineD += ` C ${midX} ${pts[i].y}, ${midX} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  const areaD = `${lineD} L ${pts[pts.length - 1].x} 160 L ${pts[0].x} 160 Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="waveBlueGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1A64F0" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#1A64F0" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    <line x1="0" y1="20" x2="520" y2="20" stroke="#EEF4FC" stroke-width="1" />
    <line x1="0" y1="55" x2="520" y2="55" stroke="#EEF4FC" stroke-width="1" />
    <line x1="0" y1="90" x2="520" y2="90" stroke="#EEF4FC" stroke-width="1" />
    <line x1="0" y1="125" x2="520" y2="125" stroke="#EEF4FC" stroke-width="1" />
    <line x1="0" y1="160" x2="520" y2="160" stroke="#EEF4FC" stroke-width="1" />
    <path d="${areaD}" fill="url(#waveBlueGrad)"></path>
    <path d="${lineD}" fill="none" stroke="#1A64F0" stroke-width="3" stroke-linecap="round"></path>
    ${pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#1A64F0" stroke="#FFFFFF" stroke-width="2"><title>${p.day}: ${p.c} registration(s)</title></circle>`).join('')}
  `;
};

function renderDashboard() {
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const events = IndepDataEngine.get('EVENTS');
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const subs = IndepDataEngine.get('SUBMISSIONS');
  const activities = IndepDataEngine.get('ACTIVITIES');

  const totalDepts = depts.length;
  const totalEvents = events.length;
  const totalRegs = regs.length;
  const individualRegs = regs.filter(r => r.type === 'Individual').length;
  const teamRegs = regs.filter(r => r.type === 'Team').length;
  const pendingApprovals = regs.filter(r => r.status === 'Pending').length + subs.filter(s => s.status === 'Pending').length;

  const elDepts = document.getElementById('dashMetricDepts');
  const elEvents = document.getElementById('dashMetricEvents');
  const elRegs = document.getElementById('dashMetricRegs');
  const elIndiv = document.getElementById('dashMetricIndiv');
  const elTeam = document.getElementById('dashMetricTeam');
  const elPending = document.getElementById('dashMetricPending');

  if (elDepts) elDepts.innerText = totalDepts;
  if (elEvents) elEvents.innerText = totalEvents;
  if (elRegs) elRegs.innerText = totalRegs;
  if (elIndiv) elIndiv.innerText = individualRegs;
  if (elTeam) elTeam.innerText = teamRegs;
  if (elPending) elPending.innerText = pendingApprovals;

  renderRegistrationOverviewChart();

  // Dynamic Recent Registrations list
  const recentRegsBox = document.getElementById('dashRecentRegsList');
  if (recentRegsBox) {
    if (regs.length === 0) {
      recentRegsBox.innerHTML = `<div style="color:#8E9BAE;padding:18px;text-align:center;font-size:0.88rem;">No registrations recorded yet.</div>`;
    } else {
      recentRegsBox.innerHTML = regs.slice(0, 4).map(r => {
        const pList = r.participants || r.members || (r.participant ? [r.participant] : []);
        return `
          <div class="ref-event-item">
            <div class="ref-event-thumb">${r.type === 'Team' ? IndepIcons.users : IndepIcons.award}</div>
            <div class="ref-event-meta">
              <div class="ref-event-name">${r.eventName}</div>
              <div class="ref-event-date">${r.departmentName} • ${pList.length} Member(s)</div>
            </div>
            <span class="status-pill ${r.status === 'Approved' ? 'approved' : (r.status === 'Rejected' ? 'rejected' : 'pending')}">${r.status}</span>
          </div>
        `;
      }).join('');
    }
  }

  // Chart 1: Department-wise registrations
  const deptCounts = {};
  regs.forEach(r => {
    const dName = r.departmentName ? r.departmentName.replace('Department of ', '') : 'Other';
    deptCounts[dName] = (deptCounts[dName] || 0) + 1;
  });

  const chart1 = document.getElementById('chartDeptRegs');
  if (chart1) {
    chart1.innerHTML = Object.keys(deptCounts).map(d => {
      const count = deptCounts[d];
      const pct = Math.min(100, Math.round((count / (totalRegs || 1)) * 100));
      return `
        <div class="bar-row-item">
          <div class="bar-label-group">
            <span>${d}</span>
            <span style="color: var(--royal-blue); font-weight:700;">${count} regs (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
      `;
    }).join('') || '<div style="color: #8E9BAE;">No department registrations recorded yet.</div>';
  }

  // Chart 2: On-stage vs Off-stage & Participation
  const onStageCount = events.filter(e => e.category === 'On-stage').length;
  const offStageCount = events.filter(e => e.category === 'Off-stage').length;
  const chart2 = document.getElementById('chartStageCompare');
  if (chart2) {
    const totalEv = onStageCount + offStageCount || 1;
    const onPct = Math.round((onStageCount / totalEv) * 100);
    const offPct = Math.round((offStageCount / totalEv) * 100);
    chart2.innerHTML = `
      <div class="bar-row-item" style="margin-bottom: 12px;">
        <div class="bar-label-group">
          <span style="display:inline-flex;align-items:center;gap:6px;">${IndepIcons.award} On-stage Events</span>
          <span style="font-weight:700;">${onStageCount} (${onPct}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width: ${onPct}%; background: #1A64F0;"></div></div>
      </div>
      <div class="bar-row-item">
        <div class="bar-label-group">
          <span style="display:inline-flex;align-items:center;gap:6px;">${IndepIcons.fileText} Off-stage Events</span>
          <span style="font-weight:700;">${offStageCount} (${offPct}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width: ${offPct}%; background: #10B981;"></div></div>
      </div>
    `;
  }

  // Recent activities list
  const actList = document.getElementById('dashRecentActivities');
  if (actList) {
    actList.innerHTML = activities.slice(0, 6).map(a => `
      <div style="display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #EDF3FA;">
        <span style="background: #EEF4FD; color: #1A64F0; padding: 6px; border-radius: 8px; display:inline-flex; align-items:center; justify-content:center;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg></span>
        <div style="flex: 1;">
          <div style="font-size: 0.9rem; font-weight: 600; color: #0A1C3E;">${a.text}</div>
          <div style="font-size: 0.78rem; color: #8E9BAE;">${a.time}</div>
        </div>
      </div>
    `).join('');
  }
}

// -----------------------------------------------------------------------------
// 2. DEPARTMENT MANAGEMENT
// -----------------------------------------------------------------------------
function renderDepartmentModule() {
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const tbody = document.getElementById('deptTableBody');
  if (!tbody) return;

  if (depts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:28px;color:#8E9BAE;">No departments registered yet. Click <strong>+ Register Department</strong> to create an account.</td></tr>`;
    return;
  }

  tbody.innerHTML = depts.map(d => `
    <tr>
      <td>
        <div style="font-weight: 700; color: #0A1C3E;">${d.name}</div>
        <small style="color: #8E9BAE;">Code: ${d.code} • ID: ${d.id}</small>
      </td>
      <td>
        <div style="font-family: monospace; font-weight: 700; color: #1A64F0;">${d.username}</div>
        <small style="color: #64748B;">Pass: ${d.tempPassword}</small>
      </td>
      <td>
        <div>${d.presidentName || 'Not Set'}</div>
        <small style="color: #8E9BAE;">${d.presidentContact || '—'}</small>
      </td>
      <td>
        <div>${d.secretaryName || 'Not Set'}</div>
        <small style="color: #8E9BAE;">${d.secretaryContact || '—'}</small>
      </td>
      <td>
        <span class="status-pill ${d.status === 'active' ? 'active' : 'inactive'}">
          ${d.status === 'active' ? '● Active' : '○ Inactive'}
        </span>
      </td>
      <td>
        <div class="action-icons-row">
          <button class="btn-icon ${d.status === 'active' ? 'warn' : 'approve'}" onclick="toggleDeptStatus('${d.id}')" title="${d.status === 'active' ? 'Deactivate Account' : 'Activate Account'}" aria-label="Toggle Status">${IndepIcons.power}</button>
          <button class="btn-icon edit" onclick="resetDeptPassword('${d.id}')" title="Reset Default Password" aria-label="Reset Password">${IndepIcons.key}</button>
          <button class="btn-icon delete" onclick="deleteDept('${d.id}')" title="Delete Department" aria-label="Delete Department">${IndepIcons.delete}</button>
        </div>
      </td>
    </tr>
  `).join('');
}

window.deleteDept = async function(deptId) {
  const ok = await IndepUI.confirm({ title: 'Delete Department', message: 'Remove this department account permanently?', confirmText: 'Delete', danger: true });
  if (!ok) return;
  let depts = IndepDataEngine.get('DEPARTMENTS');
  depts = depts.filter(d => d.id !== deptId);
  IndepDataEngine.set('DEPARTMENTS', depts);
  IndepDataEngine.logActivity(`Deleted department (${deptId})`, 'department', 'Administrator', 'admin');
  renderDepartmentModule();
  IndepUI.toast('Department account deleted.', 'info');
};

window.toggleDeptStatus = function(deptId) {
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const dept = depts.find(d => d.id === deptId);
  if (dept) {
    dept.status = (dept.status === 'active' ? 'inactive' : 'active');
    IndepDataEngine.set('DEPARTMENTS', depts);
    IndepDataEngine.logActivity(`Department ${dept.name} status updated to ${dept.status}`, 'department');
    renderDepartmentModule();
  }
};

window.resetDeptPassword = async function(deptId) {
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const dept = depts.find(d => d.id === deptId);
  if (dept) {
    const res = await IndepUI.formModal({
      title: `Reset Password — ${dept.name}`,
      message: 'Set a new default/temporary password for this department account.',
      fields: [{ name: 'pwd', label: 'New Default Password', value: dept.code.toLowerCase() + '#' + Math.floor(1000 + Math.random() * 9000), required: true }],
      submitText: 'Update Password'
    });
    if (!res || !res.pwd) return;
    dept.tempPassword = res.pwd;
    dept.password = res.pwd;
    IndepDataEngine.set('DEPARTMENTS', depts);
    await IndepDataEngine.pushKeyToServer('DEPARTMENTS', depts);
    IndepDataEngine.logActivity(`Reset password for ${dept.name}`, 'department', 'Administrator', 'admin');
    IndepUI.toast(`Password updated for ${dept.name}: ${res.pwd}`, 'success', 'Password Reset');
    renderDepartmentModule();
  }
};

let combinedDeptList = [];

window.openCreateDeptModal = function() {
  combinedDeptList = [];
  renderCombinedDeptChips();
  const modal = document.getElementById('createDeptModal');
  if (modal) modal.classList.add('active');
};

window.closeCreateDeptModal = function() {
  const modal = document.getElementById('createDeptModal');
  if (modal) modal.classList.remove('active');
};

window.addCombinedDeptChip = function() {
  const input = document.getElementById('newDeptName');
  const val = input ? input.value.trim() : '';
  if (!val) {
    return IndepUI.toast('Enter a department name before clicking Combine.', 'warning');
  }
  if (!combinedDeptList.includes(val)) {
    combinedDeptList.push(val);
  }
  input.value = '';
  renderCombinedDeptChips();
  autoGenerateDeptId();
};

window.removeCombinedDeptChip = function(idx) {
  combinedDeptList.splice(idx, 1);
  renderCombinedDeptChips();
  autoGenerateDeptId();
};

function renderCombinedDeptChips() {
  const box = document.getElementById('combinedDeptChips');
  if (!box) return;
  box.innerHTML = combinedDeptList.map((name, idx) => `
    <span class="status-pill correction" style="gap:6px;">
      ${name}
      <button type="button" style="border:none;background:transparent;color:#175CD3;font-weight:800;cursor:pointer;padding:0;" onclick="removeCombinedDeptChip(${idx})">✕</button>
    </span>
  `).join('');
}

window.autoGenerateDeptId = function() {
  const input = document.getElementById('newDeptName');
  const idInput = document.getElementById('newDeptUsername');
  if (!idInput) return;

  const currentTyped = input ? input.value.trim() : '';
  const allNames = [...combinedDeptList];
  if (currentTyped && !allNames.includes(currentTyped)) {
    allNames.push(currentTyped);
  }

  if (allNames.length === 0) {
    idInput.value = '';
    return;
  }

  const slug = allNames
    .map(n => n.replace(/^Department of\s+/i, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 8))
    .filter(Boolean)
    .join('_');

  idInput.value = slug + (allNames.length === 1 ? '_dept' : '');
};

window.submitCreateDept = function(e) {
  e.preventDefault();
  const typedName = document.getElementById('newDeptName').value.trim();
  const username = document.getElementById('newDeptUsername').value.trim().toLowerCase();
  const tempPassword = document.getElementById('newDeptPassword').value.trim();

  const allNames = [...combinedDeptList];
  if (typedName && !allNames.includes(typedName)) {
    allNames.push(typedName);
  }

  if (allNames.length === 0 || !username || !tempPassword) {
    return IndepUI.toast('Please enter department name(s), ID, and default password.', 'error');
  }

  const depts = IndepDataEngine.get('DEPARTMENTS');
  if (depts.some(d => d.username.toLowerCase() === username)) {
    return IndepUI.toast(`Login ID "${username}" already exists. Choose a different ID.`, 'error');
  }

  const combinedTitle = allNames.length > 1
    ? `${allNames.join(' + ')} (Combined)`
    : (allNames[0].toLowerCase().startsWith('department') ? allNames[0] : `Department of ${allNames[0]}`);
  const code = allNames.map(n => n.replace(/^Department of\s+/i, '').trim().slice(0, 3).toUpperCase()).join('+');

  depts.push({
    id: 'dept_' + username,
    name: combinedTitle,
    code,
    combinedDepts: allNames,
    username,
    tempPassword,
    status: 'active',
    presidentName: 'Not Set',
    presidentContact: '—',
    secretaryName: 'Not Set',
    secretaryContact: '—',
    email: username + '@mail.sjctni.edu',
    firstLogin: true
  });

  IndepDataEngine.set('DEPARTMENTS', depts);
  IndepDataEngine.logActivity(`Created department account: ${combinedTitle} (ID: ${username})`, 'department', 'Administrator', 'admin');
  document.getElementById('newDeptName').value = '';
  document.getElementById('newDeptUsername').value = '';
  combinedDeptList = [];
  closeCreateDeptModal();
  renderDepartmentModule();
  IndepUI.toast(`Account created! ID: ${username} | Default Password: ${tempPassword}`, 'success', 'Department Registered');
};

// -----------------------------------------------------------------------------
// 3. EVENT MANAGEMENT (Compact Cards + Photo Upload)
// -----------------------------------------------------------------------------
function renderEventModule() {
  const events = IndepDataEngine.get('EVENTS');
  const container = document.getElementById('eventsListContainer');
  if (!container) return;

  if (events.length === 0) {
    container.innerHTML = `<div class="ref-panel-box" style="text-align:center;color:#8E9BAE;padding:32px;">No events created yet. Click <strong>+ Create New Event</strong> to publish your first event.</div>`;
    return;
  }

  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const fallbackImgs = ['Img/landing_bg.jpeg', 'Img/sec_bg.jpeg', 'Img/log_bg.jpeg'];
  container.innerHTML = `
    <div class="compact-events-grid">
      ${events.map((ev, idx) => {
        const regDlActive = Boolean(ev.regDeadlineEnabled && ev.regDeadlineAt);
        const regDlPassed = regDlActive && Date.now() > new Date(ev.regDeadlineAt).getTime();
        const deptScopeText = Array.isArray(ev.allowedDepartments)
          ? `${ev.allowedDepartments.length}/${depts.length} Depts`
          : 'All Depts';
        return `
        <div class="compact-event-card">
          <div class="compact-event-banner">
            <img src="${ev.photo || fallbackImgs[idx % fallbackImgs.length]}" alt="${ev.name}">
            <div class="compact-event-badges">
              <span class="status-pill approved">${ev.category}</span>
              <span class="status-pill ${ev.participationType === 'Team' ? 'correction' : 'pending'}">${ev.participationType}</span>
            </div>
          </div>
          <div class="compact-event-body">
            <h3 class="compact-event-title">${ev.name}</h3>
            <div class="compact-event-meta">
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.calendar} <span>${ev.date} • ${ev.time}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.mapPin} <span>${ev.venue}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.users} <span>${ev.minParticipants}-${ev.maxParticipants} Members • ${deptScopeText}</span></div>
              <div style="display:flex;align-items:center;gap:6px;">${IndepIcons.clock} <span>Reg: ${regDlActive ? (regDlPassed ? 'Closed' : ev.regDeadlineAt.replace('T', ' ')) : 'Open'}</span></div>
            </div>
            <div class="compact-event-actions">
              <button class="btn-icon view" onclick="triggerEventPhotoUpload('${ev.id}')" title="Upload / Change Event Photo" aria-label="Upload Event Photo">${IndepIcons.camera}</button>
              <button class="btn-icon edit" onclick="editEventDetails('${ev.id}')" title="Edit Event" aria-label="Edit Event">${IndepIcons.edit}</button>
              <button class="btn-icon warn" onclick="openEventRegDeadlineModal('${ev.id}')" title="Set Event Registration Deadline (Enable/Disable)" aria-label="Event Deadline">${IndepIcons.clock}</button>
              <button class="btn btn-sm btn-glass" onclick="openEventDeptAccessModal('${ev.id}')" title="Select Participating Departments (Lot System)" style="display:inline-flex;align-items:center;gap:5px;">${IndepIcons.users} Depts</button>
              <button class="btn-icon delete" onclick="deleteEvent('${ev.id}')" title="Delete Event" aria-label="Delete Event">${IndepIcons.delete}</button>
            </div>
          </div>
        </div>
      `;
      }).join('')}
    </div>
  `;
}

window.openEventRegDeadlineModal = function(eventId) {
  const events = IndepDataEngine.get('EVENTS') || [];
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;

  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:540px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Event Registration Deadline — ${ev.name}</div>
        <button type="button" class="portal-modal-close" id="closeEvRegDlModal">&times;</button>
      </div>
      <div class="portal-modal-body">
        <p style="font-size:0.88rem;color:#475569;margin-bottom:16px;">
          Departments can register, edit, or delete entries for this event until this deadline passes.
        </p>
        <div style="margin-bottom:16px;">
          <label style="display:inline-flex;align-items:center;gap:8px;font-weight:700;color:#0A1C3E;cursor:pointer;">
            <input type="checkbox" id="modalEvRegDlEnabled" ${ev.regDeadlineEnabled ? 'checked' : ''} style="width:18px;height:18px;accent-color:#1A64F0;">
            Enable Registration Deadline
          </label>
        </div>
        <div class="form-group-block" style="margin-bottom:20px;">
          <label class="form-label-bold">Deadline Date &amp; Time</label>
          <input type="datetime-local" id="modalEvRegDlAt" class="form-input-text" value="${ev.regDeadlineAt || ''}">
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" id="cancelEvRegDlModal">Cancel</button>
          <button type="button" class="btn btn-primary" id="saveEvRegDlBtn">Save Deadline</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('#closeEvRegDlModal').onclick = close;
  modal.querySelector('#cancelEvRegDlModal').onclick = close;
  modal.querySelector('#saveEvRegDlBtn').onclick = () => {
    const enabled = Boolean(document.getElementById('modalEvRegDlEnabled').checked);
    const dt = document.getElementById('modalEvRegDlAt').value;
    if (enabled && !dt) {
      return IndepUI.toast('Please select a deadline date and time.', 'warning');
    }
    const latest = IndepDataEngine.get('EVENTS') || [];
    const target = latest.find(e => e.id === eventId);
    if (target) {
      target.regDeadlineEnabled = enabled;
      target.regDeadlineAt = dt;
      IndepDataEngine.set('EVENTS', latest);
      IndepDataEngine.logActivity(
        enabled ? `Registration deadline set for ${target.name}: ${dt.replace('T', ' ')}` : `Registration deadline disabled for ${target.name}`,
        'event',
        'Administrator',
        'admin'
      );
    }
    close();
    renderEventModule();
    IndepUI.toast(enabled ? 'Event registration deadline saved!' : 'Event registration deadline disabled.', 'success');
  };
};

window.openEventDeptAccessModal = function(eventId) {
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;

  const allowedSet = Array.isArray(ev.allowedDepartments) ? new Set(ev.allowedDepartments) : null;
  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:600px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Department Access (Lot Control) — ${ev.name}</div>
        <button type="button" class="portal-modal-close" id="closeDeptAccessModal">&times;</button>
      </div>
      <div class="portal-modal-body">
        <p style="font-size:0.88rem;color:#475569;margin-bottom:14px;">
          Tick the departments permitted to view and register for <strong>${ev.name}</strong>. Unticked departments will not see this event.
        </p>
        <div style="display:flex;gap:10px;margin-bottom:12px;">
          <button type="button" class="btn btn-sm btn-glass" id="tickAllDeptsBtn">Tick All</button>
          <button type="button" class="btn btn-sm btn-glass" id="untickAllDeptsBtn">Untick All</button>
        </div>
        <div style="max-height:280px;overflow-y:auto;border:1px solid #E2ECF8;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;margin-bottom:18px;">
          ${depts.length === 0 ? '<div style="color:#8E9BAE;padding:12px;text-align:center;">No departments registered yet.</div>' : depts.map(d => {
            const isChecked = allowedSet ? allowedSet.has(d.id) : true;
            return `
              <label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:#F8FAFD;cursor:pointer;font-size:0.9rem;font-weight:600;color:#0A1C3E;">
                <input type="checkbox" class="ev-dept-access-cb" value="${d.id}" ${isChecked ? 'checked' : ''} style="width:16px;height:16px;accent-color:#1A64F0;">
                <span>${d.name}</span>
                <small style="color:#64748B;margin-left:auto;">${d.code || ''}</small>
              </label>
            `;
          }).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-secondary" id="cancelDeptAccessModal">Cancel</button>
          <button type="button" class="btn btn-primary" id="saveDeptAccessBtn">Save Department Access</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('#closeDeptAccessModal').onclick = close;
  modal.querySelector('#cancelDeptAccessModal').onclick = close;
  modal.querySelector('#tickAllDeptsBtn').onclick = () => modal.querySelectorAll('.ev-dept-access-cb').forEach(cb => cb.checked = true);
  modal.querySelector('#untickAllDeptsBtn').onclick = () => modal.querySelectorAll('.ev-dept-access-cb').forEach(cb => cb.checked = false);
  modal.querySelector('#saveDeptAccessBtn').onclick = () => {
    const selectedIds = Array.from(modal.querySelectorAll('.ev-dept-access-cb:checked')).map(cb => cb.value);
    const latest = IndepDataEngine.get('EVENTS') || [];
    const target = latest.find(e => e.id === eventId);
    if (target) {
      target.allowedDepartments = selectedIds;
      IndepDataEngine.set('EVENTS', latest);
      IndepDataEngine.logActivity(`Updated department access for ${target.name} (${selectedIds.length} departments enabled)`, 'event', 'Administrator', 'admin');
    }
    close();
    renderEventModule();
    IndepUI.toast(`Department access updated for ${ev.name} (${selectedIds.length} enabled).`, 'success');
  };
};

window.deleteEvent = async function(eventId) {
  const ok = await IndepUI.confirm({ title: 'Delete Event', message: 'Delete this event permanently?', confirmText: 'Delete', danger: true });
  if (!ok) return;
  let events = IndepDataEngine.get('EVENTS');
  events = events.filter(e => e.id !== eventId);
  IndepDataEngine.set('EVENTS', events);
  IndepDataEngine.logActivity(`Deleted event (${eventId})`, 'event', 'Administrator', 'admin');
  renderEventModule();
  IndepUI.toast('Event deleted.', 'info');
};

window.triggerEventPhotoUpload = function(eventId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async () => {
    if (!input.files || !input.files[0]) return;
    try {
      const dataUrl = await IndepUI.readImageAsDataURL(input.files[0], 800);
      const events = IndepDataEngine.get('EVENTS');
      const ev = events.find(e => e.id === eventId);
      if (ev) {
        ev.photo = dataUrl;
        IndepDataEngine.set('EVENTS', events);
        IndepDataEngine.logActivity(`Updated event photo for ${ev.name}`, 'event', 'Administrator', 'admin');
        renderEventModule();
        IndepUI.toast(`Photo updated for ${ev.name}.`, 'success');
      }
    } catch (err) {
      IndepUI.toast('Could not process image file.', 'error');
    }
  };
  input.click();
};

window.renumberAdminTextSubFieldRows = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const rows = container.querySelectorAll('.admin-text-sub-field-row');
  rows.forEach((row, idx) => {
    const titleEl = row.querySelector('.admin-text-field-num');
    if (titleEl) titleEl.textContent = `Field #${idx + 1}`;
  });
};

window.addAdminTextSubFieldRow = function(containerId, label, hint, fieldId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const isFirst = container.querySelectorAll('.admin-text-sub-field-row').length === 0;
  const finalLabel = label !== undefined ? label : (isFirst ? 'Song / Tune Registration Details' : '');
  const finalHint = hint !== undefined ? hint : (isFirst ? 'Enter the song title, artist/composer, movie/album, or tune details for registration.' : '');
  const safeId = fieldId || ('tf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
  const row = document.createElement('div');
  row.className = 'admin-text-sub-field-row';
  row.dataset.fieldId = safeId;
  row.style.cssText = 'background:#FFFFFF;border:1px solid #DBEAFE;border-radius:10px;padding:10px;margin-bottom:8px;';
  row.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
      <span class="admin-text-field-num" style="font-size:0.78rem;font-weight:700;color:#1D4ED8;">Field #${container.querySelectorAll('.admin-text-sub-field-row').length + 1}</span>
      <button type="button" class="btn-outline" style="padding:3px 8px;font-size:0.74rem;color:#DC2626;border-color:#FECACA;" onclick="removeAdminTextSubFieldRow(this, '${containerId}')">✕ Remove</button>
    </div>
    <div class="form-group-block" style="margin-bottom:8px;">
      <label class="form-label-bold" style="font-size:0.82rem;">Text Submission Field Label</label>
      <input type="text" class="form-input-text admin-text-field-label" value="">
    </div>
    <div class="form-group-block" style="margin-bottom:0;">
      <label class="form-label-bold" style="font-size:0.82rem;">Text Submission Helper Instructions</label>
      <input type="text" class="form-input-text admin-text-field-hint" value="">
    </div>
  `;
  row.querySelector('.admin-text-field-label').value = finalLabel;
  row.querySelector('.admin-text-field-hint').value = finalHint;
  container.appendChild(row);
  renumberAdminTextSubFieldRows(containerId);
};

window.removeAdminTextSubFieldRow = function(btn, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const rows = container.querySelectorAll('.admin-text-sub-field-row');
  if (rows.length <= 1) {
    if (window.IndepUI && IndepUI.toast) IndepUI.toast('At least 1 text field is required when TEXT format is enabled.', 'warning');
    return;
  }
  const row = btn.closest('.admin-text-sub-field-row');
  if (row) row.remove();
  renumberAdminTextSubFieldRows(containerId);
};

window.collectAdminTextSubFields = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return [{ id: 'tf_1', label: 'Song / Tune Registration Details', hint: '' }];
  const rows = Array.from(container.querySelectorAll('.admin-text-sub-field-row'));
  const fields = [];
  rows.forEach((row, idx) => {
    const label = (row.querySelector('.admin-text-field-label')?.value || '').trim();
    const hint = (row.querySelector('.admin-text-field-hint')?.value || '').trim();
    if (label || hint) {
      fields.push({
        id: row.dataset.fieldId || ('tf_' + (idx + 1)),
        label: label || `Text Field ${idx + 1}`,
        hint
      });
    }
  });
  if (fields.length === 0) {
    fields.push({ id: 'tf_1', label: 'Song / Tune Registration Details', hint: '' });
  }
  return fields;
};

window.openCreateEventModal = function() {
  const modal = document.getElementById('createEventModal');
  const list = document.getElementById('newEvTextFieldsList');
  if (list) {
    list.innerHTML = '';
    addAdminTextSubFieldRow('newEvTextFieldsList', 'Song / Tune Registration Details', 'Enter the song title, artist/composer, movie/album, or tune details for registration.', 'tf_1');
  }
  const textCb = document.querySelector('.new-ev-doc-cb[value="TEXT"]');
  const wrap = document.getElementById('newEvTextConfigWrap');
  if (wrap) wrap.style.display = (textCb && textCb.checked) ? 'block' : 'none';
  if (modal) modal.classList.add('active');
};

window.closeCreateEventModal = function() {
  const modal = document.getElementById('createEventModal');
  if (modal) modal.classList.remove('active');
};

window.submitCreateEvent = async function(e) {
  e.preventDefault();
  const name = document.getElementById('newEvName').value.trim();
  const category = document.getElementById('newEvCategory').value;
  const participationType = document.getElementById('newEvType').value;
  const date = document.getElementById('newEvDate').value;
  const time = document.getElementById('newEvTime').value;
  const venue = document.getElementById('newEvVenue').value.trim();
  const duration = document.getElementById('newEvDuration').value.trim();
  const minPart = parseInt(document.getElementById('newEvMinPart').value, 10) || 1;
  const maxPart = parseInt(document.getElementById('newEvMaxPart').value, 10) || 1;
  const checkedFmts = Array.from(document.querySelectorAll('.new-ev-doc-cb:checked')).map(cb => cb.value);
  const docFormat = checkedFmts.length > 0 ? checkedFmts.join(', ') : 'None';
  const desc = document.getElementById('newEvDesc').value.trim();
  const photoInput = document.getElementById('newEvPhoto');

  if (!name || !date || !time || !venue) {
    return IndepUI.toast('Please fill in required event fields.', 'error');
  }

  let photoDataUrl = 'Img/landing_bg.jpeg';
  if (photoInput && photoInput.files && photoInput.files[0]) {
    try {
      photoDataUrl = await IndepUI.readImageAsDataURL(photoInput.files[0], 800);
    } catch (err) {
      // keep fallback
    }
  }

  const events = IndepDataEngine.get('EVENTS');
  const newEv = {
    id: 'evt_' + Date.now(),
    name,
    category,
    participationType,
    date,
    time,
    venue,
    duration: duration || '10 Mins',
    photo: photoDataUrl,
    status: 'active',
    description: desc || 'Annual INDEP 2026 collegiate competition.',
    eligibilityType: 'all',
    allowedDepts: [],
    minParticipants: minPart,
    maxParticipants: maxPart,
    accompanistsAllowed: (document.getElementById('newEvAccAllowed')?.value === 'true'),
    maxAccompanists: (document.getElementById('newEvAccAllowed')?.value === 'true') ? (parseInt(document.getElementById('newEvMaxAcc')?.value, 10) || 0) : 0,
    requireTeamLeader: participationType === 'Team',
    docFormatRequired: docFormat,
    textSubmissionFields: checkedFmts.includes('TEXT') ? collectAdminTextSubFields('newEvTextFieldsList') : [],
    textSubmissionLabel: checkedFmts.includes('TEXT') ? (collectAdminTextSubFields('newEvTextFieldsList')[0]?.label || 'Song / Tune Registration Details') : '',
    textSubmissionHint: checkedFmts.includes('TEXT') ? (collectAdminTextSubFields('newEvTextFieldsList')[0]?.hint || '') : '',
    deadlines: { registration: date, submission: date, correction: date },
    rules: ['Report 30 minutes prior to event schedule.', 'College identity cards mandatory.'],
    formFields: [{ id: 'f_notes', label: 'Performance Notes / Special Requests', type: 'text', required: false }]
  };

  events.push(newEv);
  IndepDataEngine.set('EVENTS', events);
  IndepDataEngine.logActivity(`Admin created event: ${name} (${category})`, 'event', 'Administrator', 'admin');
  closeCreateEventModal();
  renderEventModule();
  IndepUI.toast(`Event "${name}" published successfully!`, 'success');
};

// Form Builder Modal
let currentBuilderEventId = null;
window.openFormBuilder = function(eventId) {
  currentBuilderEventId = eventId;
  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;

  document.getElementById('formBuilderEventTitle').innerText = ev.name;
  renderFormBuilderFields(ev.formFields || []);
  document.getElementById('formBuilderModal').classList.add('active');
};

function renderFormBuilderFields(fields) {
  const container = document.getElementById('builderFieldsList');
  if (!container) return;

  container.innerHTML = fields.map((f, idx) => `
    <div class="field-draggable-item">
      <div>
        <strong>${idx + 1}. ${f.label}</strong>
        <div style="font-size: 0.8rem; color: #8E9BAE;">Type: ${f.type.toUpperCase()} • ${f.required ? 'Mandatory' : 'Optional'}</div>
      </div>
      <div>
        <button class="btn btn-sm btn-glass" style="color: #DC2626;" onclick="deleteFormField(${idx})">Delete</button>
      </div>
    </div>
  `).join('') || '<div style="color: #8E9BAE; padding: 12px;">No custom registration fields configured yet.</div>';
}

window.addFormField = async function() {
  const res = await IndepUI.formModal({
    title: 'Add Form Field',
    fields: [
      { name: 'label', label: 'Field Label / Prompt', required: true },
      { name: 'type', label: 'Field Type', type: 'select', options: ['text', 'textarea', 'number', 'radio', 'dropdown', 'file', 'url'], value: 'text' }
    ],
    submitText: 'Add Field'
  });
  if (!res || !res.label) return;

  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === currentBuilderEventId);
  if (ev) {
    if (!ev.formFields) ev.formFields = [];
    ev.formFields.push({
      id: 'f_' + Date.now(),
      label: res.label,
      type: res.type || 'text',
      required: true,
      options: res.type === 'radio' || res.type === 'dropdown' ? ['Option A', 'Option B'] : []
    });
    IndepDataEngine.set('EVENTS', events);
    renderFormBuilderFields(ev.formFields);
    IndepUI.toast(`Field "${res.label}" added!`, 'success');
  }
};

window.deleteFormField = function(idx) {
  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === currentBuilderEventId);
  if (ev && ev.formFields) {
    ev.formFields.splice(idx, 1);
    IndepDataEngine.set('EVENTS', events);
    renderFormBuilderFields(ev.formFields);
    IndepUI.toast('Form field removed.', 'info');
  }
};

window.closeFormBuilder = function() {
  document.getElementById('formBuilderModal').classList.remove('active');
  renderEventModule();
};

window.editEventDetails = function(eventId) {
  const events = IndepDataEngine.get('EVENTS') || [];
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;

  const fmtOptions = ['PDF', 'MP3', 'MP4', 'WAV', 'URL', 'TEXT', 'DOCX'];
  const curDoc = String(ev.docFormatRequired || 'None');
  const activeFmts = fmtOptions.filter(fmt => new RegExp(`\\b${fmt}\\b`, 'i').test(curDoc));

  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:740px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Edit Event — ${ev.name}</div>
        <button type="button" class="portal-modal-close" id="closeEditEvModal">&times;</button>
      </div>
      <div class="portal-modal-body">
        <form id="editFullEventForm">
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Event Name *</label>
            <input type="text" id="edEvName" class="form-input-text" required value="${(ev.name || '').replace(/"/g, '&quot;')}">
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Category *</label>
            <select id="edEvCategory" class="form-input-text">
              <option value="On-stage" ${ev.category === 'On-stage' ? 'selected' : ''}>On-stage</option>
              <option value="Off-stage" ${ev.category === 'Off-stage' ? 'selected' : ''}>Off-stage</option>
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Participation Type *</label>
            <select id="edEvType" class="form-input-text">
              <option value="Individual" ${ev.participationType === 'Individual' ? 'selected' : ''}>Individual</option>
              <option value="Team" ${ev.participationType === 'Team' ? 'selected' : ''}>Team</option>
            </select>
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Status</label>
            <select id="edEvStatus" class="form-input-text">
              <option value="active" ${ev.status !== 'inactive' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${ev.status === 'inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Event Date *</label>
            <input type="date" id="edEvDate" class="form-input-text" required value="${ev.date || ''}">
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Time *</label>
            <input type="text" id="edEvTime" class="form-input-text" required value="${(ev.time || '').replace(/"/g, '&quot;')}">
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Venue *</label>
            <input type="text" id="edEvVenue" class="form-input-text" required value="${(ev.venue || '').replace(/"/g, '&quot;')}">
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Duration</label>
            <input type="text" id="edEvDuration" class="form-input-text" value="${(ev.duration || '').replace(/"/g, '&quot;')}">
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Min Participants *</label>
            <input type="number" id="edEvMin" class="form-input-text" min="1" required value="${ev.minParticipants || 1}">
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Max Participants *</label>
            <input type="number" id="edEvMax" class="form-input-text" min="1" required value="${ev.maxParticipants || 1}">
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group-block">
            <label class="form-label-bold">Accompanists Allowed</label>
            <select id="edEvAccAllowed" class="form-input-text">
              <option value="false" ${!ev.accompanistsAllowed ? 'selected' : ''}>No</option>
              <option value="true" ${ev.accompanistsAllowed ? 'selected' : ''}>Yes</option>
            </select>
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Max Accompanists</label>
            <input type="number" id="edEvMaxAcc" class="form-input-text" min="0" value="${ev.maxAccompanists || 0}">
          </div>
        </div>
        <div class="form-group-block">
          <label class="form-label-bold">Required Submission Formats (select one or more, or leave unchecked for None)</label>
          <div style="display:flex;gap:12px;flex-wrap:wrap;padding:10px 12px;background:#F8FAFD;border:1px solid #E2ECF8;border-radius:10px;">
            ${fmtOptions.map(fmt => `
              <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:0.88rem;cursor:pointer;">
                <input type="checkbox" class="ed-ev-doc-cb" value="${fmt}" ${activeFmts.includes(fmt) ? 'checked' : ''} ${fmt === 'TEXT' ? 'onchange="const w=document.getElementById(\'edEvTextConfigWrap\'); if(w) w.style.display=this.checked?\'block\':\'none\';"' : ''}> ${fmt === 'TEXT' ? 'Song / Tune (TEXT)' : fmt}
              </label>
            `).join('')}
          </div>
        </div>
        <div id="edEvTextConfigWrap" style="display:${activeFmts.includes('TEXT') ? 'block' : 'none'};background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:12px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <label class="form-label-bold" style="margin:0;">Text Submission Fields</label>
            <button type="button" class="btn-outline" style="padding:5px 10px;font-size:0.78rem;font-weight:700;" onclick="addAdminTextSubFieldRow('edEvTextFieldsList')">+ Add Text Field</button>
          </div>
          <div id="edEvTextFieldsList"></div>
        </div>
        <div class="form-group-block">
          <label class="form-label-bold">Description</label>
          <textarea id="edEvDesc" class="form-input-text" rows="2">${ev.description || ''}</textarea>
        </div>
        <div class="form-group-block">
          <label class="form-label-bold">Rules (one per line)</label>
          <textarea id="edEvRules" class="form-input-text" rows="3">${(ev.rules || []).join('\n')}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
          <button type="button" class="btn btn-secondary" id="cancelEditEvModal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Event Changes</button>
        </div>
      </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const existingTextFields = (Array.isArray(ev.textSubmissionFields) && ev.textSubmissionFields.length > 0)
    ? ev.textSubmissionFields
    : [{
        id: 'tf_1',
        label: ev.textSubmissionLabel || 'Song / Tune Registration Details',
        hint: ev.textSubmissionHint || 'Enter the song title, artist/composer, movie/album, or tune details for registration.'
      }];
  existingTextFields.forEach((f, idx) => {
    addAdminTextSubFieldRow('edEvTextFieldsList', f.label || '', f.hint || '', f.id || ('tf_' + (idx + 1)));
  });

  const close = () => modal.remove();
  modal.querySelector('#closeEditEvModal').onclick = close;
  modal.querySelector('#cancelEditEvModal').onclick = close;
  modal.querySelector('#editFullEventForm').onsubmit = (evObj) => {
    evObj.preventDefault();
    const minP = Math.max(1, parseInt(document.getElementById('edEvMin').value, 10) || 1);
    const maxP = Math.max(minP, parseInt(document.getElementById('edEvMax').value, 10) || minP);
    const latest = IndepDataEngine.get('EVENTS') || [];
    const target = latest.find(e => e.id === eventId);
    if (target) {
      target.name = document.getElementById('edEvName').value.trim();
      target.category = document.getElementById('edEvCategory').value;
      target.participationType = document.getElementById('edEvType').value;
      target.status = document.getElementById('edEvStatus').value;
      target.date = document.getElementById('edEvDate').value;
      target.time = document.getElementById('edEvTime').value.trim();
      target.venue = document.getElementById('edEvVenue').value.trim();
      target.duration = document.getElementById('edEvDuration').value.trim();
      target.minParticipants = minP;
      target.maxParticipants = maxP;
      target.accompanistsAllowed = (document.getElementById('edEvAccAllowed')?.value === 'true');
      target.maxAccompanists = target.accompanistsAllowed ? (parseInt(document.getElementById('edEvMaxAcc')?.value, 10) || 0) : 0;
      const checkedEdFmts = Array.from(modal.querySelectorAll('.ed-ev-doc-cb:checked')).map(cb => cb.value);
      target.docFormatRequired = checkedEdFmts.length > 0 ? checkedEdFmts.join(', ') : 'None';
      if (checkedEdFmts.includes('TEXT')) {
        const textFields = collectAdminTextSubFields('edEvTextFieldsList');
        target.textSubmissionFields = textFields;
        target.textSubmissionLabel = textFields[0]?.label || 'Song / Tune Registration Details';
        target.textSubmissionHint = textFields[0]?.hint || '';
      }
      target.description = document.getElementById('edEvDesc').value.trim();
      target.rules = document.getElementById('edEvRules').value.split('\n').map(s => s.trim()).filter(Boolean);
      IndepDataEngine.set('EVENTS', latest);
      IndepDataEngine.logActivity(`Edited event details for ${target.name}`, 'event', 'Administrator', 'admin');
    }
    close();
    renderEventModule();
    IndepUI.toast('Event updated successfully!', 'success');
  };
};

window.editEventRules = window.editEventDetails;

// -----------------------------------------------------------------------------
// 4. REGISTRATION MANAGEMENT
// -----------------------------------------------------------------------------
function renderGlobalRegistrationState() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const enabled = settings.deptEventsRegistrationEnabled !== false;
  const badge = document.getElementById('globalRegStatusBadge');
  const btn = document.getElementById('btnToggleGlobalReg');
  if (badge) {
    badge.innerText = enabled ? 'Dept Events: Enabled' : 'Dept Events: Disabled';
    badge.className = `status-pill ${enabled ? 'approved' : 'rejected'}`;
  }
  if (btn) {
    btn.className = 'btn btn-primary';
    btn.innerText = enabled ? 'Disable Dept Events' : 'Enable Dept Events';
    btn.style.background = enabled ? '' : 'linear-gradient(135deg,#EF4444,#DC2626)';
    btn.style.color = '';
  }

  const regViewEnabled = settings.deptRegistrationViewEnabled !== false;
  const regBadge = document.getElementById('deptRegViewStatusBadge');
  const regBtn = document.getElementById('btnToggleDeptRegView');
  if (regBadge) {
    regBadge.innerText = regViewEnabled ? 'Dept Registration: Enabled' : 'Dept Registration: Disabled';
    regBadge.className = `status-pill ${regViewEnabled ? 'approved' : 'rejected'}`;
  }
  if (regBtn) {
    regBtn.className = 'btn btn-primary';
    regBtn.innerText = regViewEnabled ? 'Disable Dept Registration' : 'Enable Dept Registration';
    regBtn.style.background = regViewEnabled ? '' : 'linear-gradient(135deg,#EF4444,#DC2626)';
    regBtn.style.color = '';
  }

  const onEnabled = settings.onStageRegistrationEnabled !== false;
  const onBadge = document.getElementById('onStageRegStatusBadge');
  const onBtn = document.getElementById('btnToggleOnStageReg');
  if (onBadge) {
    onBadge.innerText = onEnabled ? 'On-Stage: Enabled' : 'On-Stage: Disabled';
    onBadge.className = `status-pill ${onEnabled ? 'approved' : 'rejected'}`;
  }
  if (onBtn) {
    onBtn.className = 'btn btn-primary';
    onBtn.innerText = onEnabled ? 'Disable On-Stage' : 'Enable On-Stage';
    onBtn.style.background = onEnabled ? '' : 'linear-gradient(135deg,#EF4444,#DC2626)';
    onBtn.style.color = '';
  }

  const offEnabled = settings.offStageRegistrationEnabled !== false;
  const offBadge = document.getElementById('offStageRegStatusBadge');
  const offBtn = document.getElementById('btnToggleOffStageReg');
  if (offBadge) {
    offBadge.innerText = offEnabled ? 'Off-Stage: Enabled' : 'Off-Stage: Disabled';
    offBadge.className = `status-pill ${offEnabled ? 'approved' : 'rejected'}`;
  }
  if (offBtn) {
    offBtn.className = 'btn btn-primary';
    offBtn.innerText = offEnabled ? 'Disable Off-Stage' : 'Enable Off-Stage';
    offBtn.style.background = offEnabled ? '' : 'linear-gradient(135deg,#EF4444,#DC2626)';
    offBtn.style.color = '';
  }
}

window.toggleStageRegistration = function(stage) {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const isOn = stage === 'on';
  const key = isOn ? 'onStageRegistrationEnabled' : 'offStageRegistrationEnabled';
  const label = isOn ? 'On-Stage' : 'Off-Stage';
  const currentlyEnabled = settings[key] !== false;
  settings[key] = !currentlyEnabled;
  IndepDataEngine.set('SETTINGS', settings);
  renderGlobalRegistrationState();
  IndepDataEngine.logActivity(
    `Admin ${settings[key] ? 'ENABLED' : 'DISABLED'} ${label} Department Registration`,
    'settings',
    'Administrator',
    'admin'
  );
  IndepUI.toast(
    settings[key]
      ? `${label} event registrations are now ENABLED for Departments.`
      : `${label} event registrations are now DISABLED for Departments.`,
    settings[key] ? 'success' : 'warning'
  );
};

window.toggleDeptRegistrationView = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const currentlyEnabled = settings.deptRegistrationViewEnabled !== false;
  settings.deptRegistrationViewEnabled = !currentlyEnabled;
  IndepDataEngine.set('SETTINGS', settings);
  renderGlobalRegistrationState();
  IndepDataEngine.logActivity(
    `Admin ${settings.deptRegistrationViewEnabled ? 'ENABLED' : 'DISABLED'} Department Registration page view`,
    'settings',
    'Administrator',
    'admin'
  );
  IndepUI.toast(
    settings.deptRegistrationViewEnabled
      ? 'Department Registration pages are now VISIBLE and ENABLED.'
      : 'Department Registration pages are now HIDDEN from Department view.',
    settings.deptRegistrationViewEnabled ? 'success' : 'warning'
  );
};

window.toggleGlobalEventRegistration = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const currentlyEnabled = settings.deptEventsRegistrationEnabled !== false;
  settings.deptEventsRegistrationEnabled = !currentlyEnabled;
  IndepDataEngine.set('SETTINGS', settings);
  renderGlobalRegistrationState();
  IndepDataEngine.logActivity(
    `Admin ${settings.deptEventsRegistrationEnabled ? 'ENABLED' : 'DISABLED'} Department Events Registration view`,
    'settings',
    'Administrator',
    'admin'
  );
  IndepUI.toast(
    settings.deptEventsRegistrationEnabled
      ? 'Department Events & Registration are now VISIBLE and ENABLED.'
      : 'Department Events & Registration are now HIDDEN from Department view.',
    settings.deptEventsRegistrationEnabled ? 'success' : 'warning'
  );
};

function renderRegistrationModule(filterList = null) {
  renderGlobalRegistrationState();
  const eventSelect = document.getElementById('regEventFilter');
  if (eventSelect) {
    const prevEv = eventSelect.value || 'all';
    const events = IndepDataEngine.get('EVENTS') || [];
    eventSelect.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prevEv === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }

  const deptSelect = document.getElementById('regDeptFilter');
  if (deptSelect) {
    const prevDept = deptSelect.value || 'all';
    const depts = IndepDataEngine.get('DEPARTMENTS') || [];
    deptSelect.innerHTML = '<option value="all">All Departments</option>' +
      depts.map(d => `<option value="${d.id}" ${prevDept === d.id ? 'selected' : ''}>${d.name}</option>`).join('');
  }

  const regs = filterList || IndepDataEngine.get('REGISTRATIONS');
  const tbody = document.getElementById('registrationsTableBody');
  if (!tbody) return;

  if (regs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 24px; color: #8E9BAE;">No registrations match the selected criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = regs.map(r => {
    const pList = r.participants || (r.members ? r.members : (r.participant ? [r.participant] : []));
    const primaryName = r.teamName || (pList[0] ? pList[0].name : 'Individual');
    const rollList = pList.map(p => (p.rollNo || p.roll || '').trim()).filter(Boolean);
    const rollHtml = rollList.length > 0
      ? `<div style="font-family:monospace;font-size:0.78rem;font-weight:700;color:#1A64F0;margin-top:2px;">${rollList.join(', ')}</div>`
      : '';
    const statusClass = (r.status === 'Approved' || r.status === 'Registered' ? 'approved' : (r.status === 'Correction Required' ? 'correction' : (r.status === 'Rejected' ? 'rejected' : 'pending')));

    return `
      <tr>
        <td>
          <div style="font-weight: 700; color: #0A1C3E;">${r.id}</div>
          <small style="color: #8E9BAE;">${r.submittedAt || r.date || '2026-12-18'}</small>
        </td>
        <td>
          <div style="font-weight: 700; color: #1A64F0;">${r.eventName}</div>
          <span class="status-pill ${r.type === 'Team' ? 'correction' : 'pending'}">${r.type}</span>
          ${r.lotNumber ? `<span class="status-pill approved" style="margin-left:4px;">Lot: ${r.lotNumber}</span>` : ''}
        </td>
        <td>${r.departmentName}</td>
        <td>
          <div><strong>${primaryName}</strong></div>
          <small style="color: #8E9BAE;">${pList.length} Participant(s)</small>
          ${rollHtml}
        </td>
        <td>
          <span class="status-pill ${statusClass}">${r.status}</span>
        </td>
        <td>
          <div class="action-icons-row">
            <button class="btn-icon view" onclick="viewRegDetails('${r.id}')" title="View Details" aria-label="View Details">${IndepIcons.view}</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.filterRegistrations = function() {
  const allRegs = IndepDataEngine.get('REGISTRATIONS');
  const query = (document.getElementById('regSearchInput')?.value || '').toLowerCase();
  const eventFilter = document.getElementById('regEventFilter')?.value || 'all';
  const deptFilter = document.getElementById('regDeptFilter')?.value || 'all';
  const typeFilter = document.getElementById('regTypeFilter')?.value || 'all';
  const statusFilter = document.getElementById('regStatusFilter')?.value || 'all';

  const filtered = allRegs.filter(r => {
    const pList = r.participants || (r.members ? r.members : (r.participant ? [r.participant] : []));
    const pNames = pList.map(p => (p.name || '') + ' ' + (p.roll || p.rollNo || '')).join(' ').toLowerCase();
    const matchQuery = !query || r.id.toLowerCase().includes(query) || r.departmentName.toLowerCase().includes(query) || (r.teamName || '').toLowerCase().includes(query) || (r.lotNumber || '').toLowerCase().includes(query) || pNames.includes(query);
    const matchEvent = eventFilter === 'all' || r.eventId === eventFilter || r.eventName === eventFilter;
    const matchDept = deptFilter === 'all' || r.departmentId === deptFilter || r.departmentName === deptFilter;
    const matchType = typeFilter === 'all' || r.type === typeFilter;
    const matchStatus = statusFilter === 'all' || (r.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchQuery && matchEvent && matchDept && matchType && matchStatus;
  });

  renderRegistrationModule(filtered);
};

window.filterDeptTable = function(query) {
  const depts = IndepDataEngine.get('DEPARTMENTS');
  const q = (query || '').toLowerCase();
  const filtered = depts.filter(d => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q) || d.username.toLowerCase().includes(q));
  const tbody = document.getElementById('deptTableBody');
  if (!tbody) return;

  tbody.innerHTML = filtered.map(d => `
    <tr>
      <td>
        <div style="font-weight: 700; color: #0A1C3E;">${d.name}</div>
        <small style="color: #8E9BAE;">Code: ${d.code} • ID: ${d.id}</small>
      </td>
      <td>
        <div style="font-family: monospace; font-weight: 700; color: #1A64F0;">${d.username}</div>
        <small style="color: #64748B;">Pass: ${d.tempPassword}</small>
      </td>
      <td>
        <div>${d.presidentName || 'Not Set'}</div>
        <small style="color: #8E9BAE;">${d.presidentContact || '—'}</small>
      </td>
      <td>
        <div>${d.secretaryName || 'Not Set'}</div>
        <small style="color: #8E9BAE;">${d.secretaryContact || '—'}</small>
      </td>
      <td>
        <span class="status-pill ${d.status === 'active' ? 'active' : 'inactive'}">
          ${d.status === 'active' ? '● Active' : '○ Inactive'}
        </span>
      </td>
      <td>
        <div style="display: flex; gap: 6px;">
          <button class="btn btn-sm btn-secondary" onclick="toggleDeptStatus('${d.id}')">
            ${d.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button class="btn btn-sm btn-glass" onclick="resetDeptPassword('${d.id}')">
            Reset Pwd
          </button>
        </div>
      </td>
    </tr>
  `).join('');
};

window.exportRegistrationsCSV = function() {
  window.exportFestivalReport('csv', 'registrations');
};

window.exportReport = function(type, format) {
  window.exportFestivalReport(format, type);
};

window.addFormFieldFromBuilder = function() {
  const labelInput = document.getElementById('builderNewFieldLabel');
  const typeSelect = document.getElementById('builderNewFieldType');
  const label = labelInput ? labelInput.value.trim() : '';
  const type = typeSelect ? typeSelect.value : 'text';

  if (!label) return IndepUI.toast('Please enter a field label.', 'warning');

  const events = IndepDataEngine.get('EVENTS');
  const ev = events.find(e => e.id === currentBuilderEventId);
  if (ev) {
    if (!ev.formFields) ev.formFields = [];
    ev.formFields.push({
      id: 'f_' + Date.now(),
      label,
      type,
      required: true
    });
    IndepDataEngine.set('EVENTS', events);
    renderFormBuilderFields(ev.formFields);
    labelInput.value = '';
    IndepUI.toast(`Field "${label}" added to event registration form!`, 'success');
  }
};

window.setRegStatus = function(regId, status) {
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const reg = regs.find(r => r.id === regId);
  if (reg) {
    reg.status = status;
    IndepDataEngine.set('REGISTRATIONS', regs);
    IndepDataEngine.logActivity(`Registration ${regId} marked as ${status}`, 'registration', 'Administrator', 'admin');
    IndepDataEngine.pushNotification(`Registration ${status}`, `Your registration for ${reg.eventName} is now ${status}.`, reg.departmentId);
    renderRegistrationModule();
    IndepUI.toast(`Registration ${regId} marked as ${status}.`, status === 'Approved' ? 'success' : 'warning');
  }
};

window.viewRegDetails = function(regId) {
  const regs = IndepDataEngine.get('REGISTRATIONS');
  const reg = regs.find(r => r.id === regId);
  if (!reg) return;

  const pList = reg.participants || (reg.members ? reg.members : (reg.participant ? [reg.participant] : []));
  const partRows = pList.map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${p.name}</strong></td>
      <td style="font-family:monospace;">${p.roll || p.rollNo || '—'}</td>
      <td>${p.role || 'Participant'}</td>
    </tr>
  `).join('');

  IndepUI.infoModal({
    title: `Registration Details — ${reg.id}`,
    html: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#F8FAFD;padding:12px;border-radius:12px;font-size:0.86rem;margin-bottom:14px;">
        <div><strong>Event:</strong> ${reg.eventName}</div>
        <div><strong>Department:</strong> ${reg.departmentName}</div>
        <div><strong>Type:</strong> ${reg.type} ${reg.teamName ? `(${reg.teamName})` : ''}</div>
        <div><strong>Lot Number:</strong> ${reg.lotNumber || '—'}</div>
        ${reg.teamLeaderContact ? `<div><strong>Leader Contact:</strong> ${reg.teamLeaderContact}</div>` : ''}
        <div><strong>Status:</strong> <span class="status-pill ${reg.status === 'Approved' || reg.status === 'Registered' ? 'approved' : 'pending'}">${reg.status}</span></div>
      </div>
      <table class="portal-data-table">
        <thead><tr><th>#</th><th>Name</th><th>Roll No</th><th>Role</th></tr></thead>
        <tbody>${partRows}</tbody>
      </table>
    `
  });
};

// -----------------------------------------------------------------------------
// 5. SUBMISSION MANAGEMENT
// -----------------------------------------------------------------------------
window.toggleSubSettingsDrawer = function() {
  const drawer = document.getElementById('subSettingsDrawer');
  const btn = document.getElementById('btnToggleSubSettings');
  if (!drawer) return;
  const open = drawer.style.display === 'none' || !drawer.style.display;
  drawer.style.display = open ? 'block' : 'none';
  if (btn) btn.innerText = open ? 'Hide Deadlines & Size Limits' : 'Deadlines & Size Limits';
};

window.setSubStatusQuickFilter = function(status) {
  const el = document.getElementById('subStatusFilter');
  if (el) {
    el.value = status;
    renderSubmissionModule();
  }
};

function getFilteredSubmissionsForAdmin() {
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');
  const selectedEvId = document.getElementById('subEventFilter')?.value || 'all';
  const selectedDeptId = document.getElementById('subDeptFilter')?.value || 'all';
  const selectedStatus = document.getElementById('subStatusFilter')?.value || 'all';
  const searchQ = (document.getElementById('subSearchInput')?.value || '').trim().toLowerCase();

  return subs.filter(s => {
    const matchEv = !selectedEvId || selectedEvId === 'all' || s.eventId === selectedEvId || (events.find(e => e.id === selectedEvId)?.name === (s.eventName || s.event));
    const matchDept = !selectedDeptId || selectedDeptId === 'all' || s.departmentId === selectedDeptId || (depts.find(d => d.id === selectedDeptId)?.name === (s.departmentName || s.department));
    const matchStatus = selectedStatus === 'all' || (s.status || 'Pending') === selectedStatus;
    const matchQ = !searchQ || `${s.fileName || ''} ${s.submittedText || ''} ${s.eventName || s.event || ''} ${s.departmentName || s.department || ''}`.toLowerCase().includes(searchQ);
    return matchEv && matchDept && matchStatus && matchQ;
  });
}

window.exportSubmissionsCSV = function() {
  const subs = getFilteredSubmissionsForAdmin();
  if (subs.length === 0) return IndepUI.toast('No submissions match the current filters.', 'warning');
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['ID', 'File / Entry', 'Format', 'Size', 'Event', 'Department', 'Lot No', 'Version', 'Submitted At', 'Status', 'Remarks'].join(',')];
  subs.forEach(s => {
    const reg = regs.find(r => r.id === s.registrationId || (r.eventId === s.eventId && r.departmentId === s.departmentId));
    const lot = (reg && reg.lotNumber) || (IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(s.departmentId, s.eventId) : '') || '';
    lines.push([
      csvEsc(s.id), csvEsc(s.fileName), csvEsc(s.format || s.fileCategory || ''), csvEsc(s.fileSize || ''),
      csvEsc(s.eventName || s.event), csvEsc(s.departmentName || s.department), csvEsc(lot === 'NP' ? '' : lot),
      csvEsc('v' + (s.versions ? s.versions.length : (s.version || 1))),
      csvEsc(s.submittedAt || s.date || ''), csvEsc(s.status || 'Pending'), csvEsc(s.remarks || '')
    ].join(','));
  });
  const evEl = document.getElementById('subEventFilter');
  const evLabel = evEl && evEl.value !== 'all'
    ? (evEl.options[evEl.selectedIndex]?.text || 'event').replace(/[^a-zA-Z0-9_-]+/g, '_')
    : 'all_events';
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `indep2026-submissions-${evLabel}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  IndepUI.toast(`Exported ${subs.length} filtered submission(s) to CSV!`, 'success');
};

async function triggerDeptNamedFileDownload(items) {
  const downloadable = items.filter(it => it && it.sub && it.sub.fileUrl && !/^https?:\/\/\S+$/i.test(it.sub.fileUrl) === false ? false : Boolean(it.sub && it.sub.fileUrl));
  const filesOnly = items.filter(it => {
    const s = it && it.sub;
    if (!s || !s.fileUrl) return false;
    const fmt = String(s.format || '').toUpperCase();
    const ft = String(s.fileType || '').toLowerCase();
    return fmt !== 'TEXT' && fmt !== 'URL' && ft !== 'text/plain' && ft !== 'text/url';
  });

  if (filesOnly.length === 0) {
    return IndepUI.toast('No downloadable uploaded files (MP3/PDF/MP4/WAV) found for the current filters.', 'warning');
  }

  const sanitize = s => String(s || '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'File';
  const uniqueEvents = new Set(filesOnly.map(it => (it.eventName || it.sub.eventName || it.sub.event || '').trim()));
  const singleEvent = uniqueEvents.size === 1;
  const usedNames = new Map();

  let started = 0;
  for (let i = 0; i < filesOnly.length; i++) {
    const it = filesOnly[i];
    const s = it.sub;
    const resolvedUrl = (window.IndepUI && IndepUI.resolveFileUrl) ? await IndepUI.resolveFileUrl(s.fileUrl) : s.fileUrl;
    if (!resolvedUrl) continue;

    const ext = ((s.fileName || s.fileUrl || 'file').split('.').pop() || 'bin').split('?')[0].toLowerCase();
    const deptClean = sanitize(it.deptName || s.departmentName || s.department || 'Department');
    const evClean = sanitize(it.eventName || s.eventName || s.event || 'Event');
    let baseName = singleEvent ? deptClean : `${deptClean}_${evClean}`;
    const count = (usedNames.get(baseName) || 0) + 1;
    usedNames.set(baseName, count);
    if (count > 1) baseName = `${baseName}_${count}`;

    setTimeout(() => {
      const a = document.createElement('a');
      a.href = resolvedUrl;
      a.download = `${baseName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }, started * 250);
    started++;
  }

  if (started === 0) {
    return IndepUI.toast('Could not resolve file URLs for download.', 'warning');
  }
  IndepUI.toast(`Downloading ${started} file(s) named by Department...`, 'success');
}

window.downloadFilteredSubmissionFiles = function() {
  const subs = getFilteredSubmissionsForAdmin();
  const items = subs.map(s => ({
    deptName: s.departmentName || s.department || 'Department',
    eventName: s.eventName || s.event || 'Event',
    slot: s.slotFormat || s.format || '',
    sub: s
  }));
  triggerDeptNamedFileDownload(items);
};

window.downloadFilteredSummaryFiles = function() {
  const { rows } = getSubSummaryData();
  const items = rows.filter(r => r.isSubmitted && r.sub).map(r => ({
    deptName: r.deptName,
    eventName: r.eventName,
    slot: r.slot,
    sub: r.sub
  }));
  triggerDeptNamedFileDownload(items);
};

function renderSubmissionModule() {
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');

  // Update 4 live summary cards
  const cTotal = document.getElementById('subCardTotal');
  const cPending = document.getElementById('subCardPending');
  const cApproved = document.getElementById('subCardApproved');
  const cIssues = document.getElementById('subCardIssues');
  if (cTotal) cTotal.innerText = subs.length;
  if (cPending) cPending.innerText = subs.filter(s => (s.status || 'Pending') === 'Pending').length;
  if (cApproved) cApproved.innerText = subs.filter(s => s.status === 'Approved').length;
  if (cIssues) cIssues.innerText = subs.filter(s => s.status === 'Correction Required' || s.status === 'Rejected').length;

  const deptFilterEl = document.getElementById('subDeptFilter');
  const selectedDeptId = deptFilterEl ? deptFilterEl.value : 'all';
  if (deptFilterEl) {
    deptFilterEl.innerHTML = '<option value="all">All Departments</option>' +
      depts.map(d => `<option value="${d.id}" ${selectedDeptId === d.id ? 'selected' : ''}>${d.name}</option>`).join('');
  }
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const fallbackMb = parseInt(settings.maxSubmissionFileSizeMb, 10) || 10;
  const byFmt = settings.maxSizeByFormat || {};
  const pdfEl = document.getElementById('subMaxSizePdf');
  const mp3El = document.getElementById('subMaxSizeMp3');
  const mp4El = document.getElementById('subMaxSizeMp4');
  const wavEl = document.getElementById('subMaxSizeWav');
  if (pdfEl) pdfEl.value = parseInt(byFmt.pdf, 10) || fallbackMb;
  if (mp3El) mp3El.value = parseInt(byFmt.mp3, 10) || fallbackMb;
  if (mp4El) mp4El.value = parseInt(byFmt.mp4, 10) || fallbackMb;
  if (wavEl) wavEl.value = parseInt(byFmt.wav, 10) || fallbackMb;
  const subEvents = events.filter(ev => ev.docFormatRequired && String(ev.docFormatRequired).trim().toLowerCase() !== 'none');

  // Populate event filter dropdown (only events requiring submission)
  const filterEl = document.getElementById('subEventFilter');
  const selectedEvId = filterEl ? filterEl.value : 'all';
  if (filterEl) {
    filterEl.innerHTML = '<option value="all">All Events</option>' +
      subEvents.map(ev => `<option value="${ev.id}" ${selectedEvId === ev.id ? 'selected' : ''}>${ev.name}</option>`).join('');
  }

  // Render per-event submission deadline controls (only events requiring submission)
  const dlList = document.getElementById('eventDeadlinesConfigList');
  if (dlList) {
    if (subEvents.length === 0) {
      dlList.innerHTML = `<div style="color:#8E9BAE;font-size:0.86rem;">No events currently require file submissions (Required Submission Format = None).</div>`;
    } else {
      const getEventSlots = (fmtStr) => {
        const raw = String(fmtStr || '').trim();
        if (/[,+&]/.test(raw)) {
          const parts = raw.split(/[,+&]/).map(p => p.trim()).filter(Boolean);
          if (parts.length > 1) return parts;
        }
        return [''];
      };

      dlList.innerHTML = subEvents.flatMap(ev => {
        const slots = getEventSlots(ev.docFormatRequired);
        return slots.map(slot => {
          const fmtKey = slot ? slot.toLowerCase() : '';
          const fmtCfg = (fmtKey && ev.submissionDeadlinesByFormat && ev.submissionDeadlinesByFormat[fmtKey]) || null;
          const subEnabled = fmtCfg
            ? (fmtCfg.submissionEnabled !== undefined ? Boolean(fmtCfg.submissionEnabled) : Boolean(ev.submissionEnabled))
            : Boolean(ev.submissionEnabled);
          const enabled = fmtCfg ? Boolean(fmtCfg.enabled) : Boolean(ev.submissionDeadlineEnabled);
          const dt = fmtCfg ? (fmtCfg.at || '') : (ev.submissionDeadlineAt || '');
          const passed = enabled && dt && Date.now() > new Date(dt).getTime();
          const suffix = fmtKey ? `_${fmtKey}` : '';
          const label = slot ? `${ev.name} — <span style="color:#1A64F0;">${slot}</span>` : ev.name;
          const pillClass = !subEnabled ? 'rejected' : (enabled ? (passed ? 'rejected' : 'pending') : 'approved');
          const pillText = !subEnabled ? 'Upload Disabled' : (enabled ? (passed ? 'Closed' : 'Open (Deadline)') : 'Open');
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 12px;background:#F8FAFD;border:1px solid #E2ECF8;border-radius:12px;">
              <div style="min-width:210px;">
                <strong style="color:#0A1C3E;font-size:0.9rem;">${label}</strong>
                <span class="status-pill ${pillClass}" style="margin-left:8px;">
                  ${pillText}
                </span>
              </div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:700;color:#1A64F0;cursor:pointer;">
                  <input type="checkbox" id="evDlAllow_${ev.id}${suffix}" ${subEnabled ? 'checked' : ''} style="width:16px;height:16px;accent-color:#1A64F0;">
                  Enable Submission
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:600;color:#0A1C3E;cursor:pointer;">
                  <input type="checkbox" id="evDlEnabled_${ev.id}${suffix}" ${enabled ? 'checked' : ''} style="width:16px;height:16px;accent-color:#1A64F0;">
                  Deadline
                </label>
                <input type="datetime-local" id="evDlAt_${ev.id}${suffix}" value="${dt}" class="form-input-text" style="width:auto;padding:6px 10px;font-size:0.82rem;">
                <button type="button" class="btn btn-sm btn-primary" onclick="saveEventSubmissionDeadline('${ev.id}', '${fmtKey}')">Save</button>
              </div>
            </div>
          `;
        });
      }).join('');
    }
  }

  const selectedStatus = document.getElementById('subStatusFilter')?.value || 'all';
  const searchQ = (document.getElementById('subSearchInput')?.value || '').trim().toLowerCase();

  const filteredSubs = subs.filter(s => {
    const matchEv = !selectedEvId || selectedEvId === 'all' || s.eventId === selectedEvId || (events.find(e => e.id === selectedEvId)?.name === (s.eventName || s.event));
    const matchDept = !selectedDeptId || selectedDeptId === 'all' || s.departmentId === selectedDeptId || (depts.find(d => d.id === selectedDeptId)?.name === (s.departmentName || s.department));
    const matchStatus = selectedStatus === 'all' || (s.status || 'Pending') === selectedStatus;
    const matchQ = !searchQ || `${s.fileName || ''} ${s.submittedText || ''} ${s.eventName || s.event || ''} ${s.departmentName || s.department || ''}`.toLowerCase().includes(searchQ);
    return matchEv && matchDept && matchStatus && matchQ;
  });

  const tbody = document.getElementById('submissionsTableBody');
  if (!tbody) return;

  if (filteredSubs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No submissions uploaded yet${selectedEvId !== 'all' ? ' for this event' : ''}.</td></tr>`;
    return;
  }

  const playIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`;

  tbody.innerHTML = filteredSubs.map(s => {
    const ext = (s.fileName || '').split('.').pop().toLowerCase();
    const isMedia = ['mp3', 'wav', 'ogg', 'mp4', 'webm'].includes(ext) || (s.fileType || '').startsWith('audio/') || (s.fileType || '').startsWith('video/');
    const isPdf = ext === 'pdf' || (s.fileType || '').includes('pdf');
    return `
    <tr>
      <td>
        <div style="font-weight: 700; color: #0A1C3E;">${s.fileName}</div>
        <small style="color: #8E9BAE;">Size: ${s.fileSize || '—'} • Cat: ${s.fileCategory || s.format || 'Document'}</small>
      </td>
      <td>${s.eventName || s.event}</td>
      <td>${s.departmentName || s.department}</td>
      <td>v${s.versions ? s.versions.length : (s.version || 1)} (${s.submittedAt || s.date})</td>
      <td>
        <span class="status-pill ${s.status === 'Approved' ? 'approved' : (s.status === 'Correction Required' ? 'correction' : (s.status === 'Rejected' ? 'rejected' : 'pending'))}">${s.status}</span>
      </td>
      <td>
        <div class="action-icons-row">
          <button class="btn-icon view" onclick="previewSubmissionFile('${s.id}')" title="${isMedia ? 'Play Media' : (isPdf ? 'View Embedded PDF' : 'Preview File')}" aria-label="${isMedia ? 'Play' : 'View'}">${isMedia ? playIcon : IndepIcons.view}</button>
          <button class="btn-icon approve" onclick="setSubmissionStatus('${s.id}', 'Approved')" title="Approve Submission" aria-label="Approve">${IndepIcons.approve}</button>
          <button class="btn-icon warn" onclick="requestSubmissionCorrection('${s.id}')" title="Request Correction" aria-label="Request Correction">${IndepIcons.warn}</button>
          <button class="btn-icon reject" onclick="setSubmissionStatus('${s.id}', 'Rejected')" title="Reject Submission" aria-label="Reject">${IndepIcons.reject}</button>
        </div>
      </td>
    </tr>
  `;
  }).join('');
}

window.saveEventSubmissionDeadline = function(eventId, fmtKey = '') {
  const suffix = fmtKey ? `_${fmtKey}` : '';
  const subEnabled = Boolean(document.getElementById(`evDlAllow_${eventId}${suffix}`)?.checked);
  const enabled = Boolean(document.getElementById(`evDlEnabled_${eventId}${suffix}`)?.checked);
  const dt = document.getElementById(`evDlAt_${eventId}${suffix}`)?.value || '';
  if (enabled && !dt) {
    return IndepUI.toast('Please select a deadline date and time for this event.', 'warning');
  }
  const events = IndepDataEngine.get('EVENTS') || [];
  const ev = events.find(e => e.id === eventId);
  if (!ev) return;

  if (fmtKey) {
    ev.submissionDeadlinesByFormat = ev.submissionDeadlinesByFormat || {};
    ev.submissionDeadlinesByFormat[fmtKey] = { enabled, at: dt, submissionEnabled: subEnabled };
  } else {
    ev.submissionEnabled = subEnabled;
    ev.submissionDeadlineEnabled = enabled;
    ev.submissionDeadlineAt = dt;
  }
  const label = fmtKey ? `${ev.name} (${fmtKey.toUpperCase()})` : ev.name;
  IndepDataEngine.set('EVENTS', events);
  IndepDataEngine.logActivity(
    `Updated submission settings for ${label}: ${subEnabled ? 'Enabled for Dept' : 'Disabled'}${enabled ? `, Deadline ${dt.replace('T', ' ')}` : ''}`,
    'settings',
    'Administrator',
    'admin'
  );
  renderSubmissionModule();
  IndepUI.toast(`Submission settings saved for ${label}!`, 'success');
};

window.saveSubmissionSizeLimit = function() {
  const readMb = (id) => parseInt(document.getElementById(id)?.value || '', 10);
  const pdf = readMb('subMaxSizePdf');
  const mp3 = readMb('subMaxSizeMp3');
  const mp4 = readMb('subMaxSizeMp4');
  const wav = readMb('subMaxSizeWav');
  if ([pdf, mp3, mp4, wav].some(v => isNaN(v) || v < 1 || v > 100)) {
    return IndepUI.toast('Please enter valid file size limits between 1 and 100 MB for all formats.', 'warning');
  }
  const settings = IndepDataEngine.get('SETTINGS') || {};
  settings.maxSizeByFormat = { ...(settings.maxSizeByFormat || {}), pdf, mp3, mp4, wav, doc: pdf, docx: pdf };
  IndepDataEngine.set('SETTINGS', settings);
  IndepDataEngine.logActivity(`Admin updated submission size limits (PDF: ${pdf}MB, MP3: ${mp3}MB, MP4: ${mp4}MB, WAV: ${wav}MB)`, 'settings', 'Administrator', 'admin');
  IndepUI.toast(`Size limits saved (PDF: ${pdf}MB, MP3: ${mp3}MB, MP4: ${mp4}MB, WAV: ${wav}MB)!`, 'success');
};

window.previewSubmissionFile = async function(subId) {
  const subs = IndepDataEngine.get('SUBMISSIONS');
  const sub = subs.find(s => s.id === subId);
  if (!sub) return;

  const ext = (sub.fileName || '').split('.').pop().toLowerCase();
  const ft = (sub.fileType || '').toLowerCase();
  const isPdf = ext === 'pdf' || ft.includes('pdf');
  const isAudio = ['mp3', 'wav', 'ogg'].includes(ext) || ft.startsWith('audio/');
  const isVideo = ['mp4', 'webm', 'mov', 'm4v'].includes(ext) || ft.startsWith('video/');
  const isUrl = !isPdf && !isAudio && !isVideo && ((sub.format || '').toUpperCase() === 'URL' || ft === 'text/url' || /^https?:\/\//i.test(sub.fileUrl || sub.fileName || ''));
  const hasTextDetails = Boolean(sub.submittedText) || (sub.format || '').toUpperCase() === 'TEXT' || ft === 'text/plain';
  const resolvedUrl = (!isUrl && sub.fileUrl && window.IndepUI && IndepUI.resolveFileUrl)
    ? await IndepUI.resolveFileUrl(sub.fileUrl)
    : (sub.fileUrl || '');

  let mediaPreviewHtml = '';
  if (isUrl && (sub.fileUrl || sub.fileName)) {
    const targetUrl = sub.fileUrl || sub.fileName;
    mediaPreviewHtml = `
      <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;margin-bottom:14px;">
        <div style="font-size:0.78rem;color:#93C5FD;font-weight:700;margin-bottom:4px;">SUBMITTED URL</div>
        <div style="word-break:break-all;font-size:0.9rem;margin-bottom:12px;">${targetUrl}</div>
        <a href="${targetUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none;">Open Submitted Link</a>
      </div>
    `;
  } else if (resolvedUrl && (isPdf || isAudio || isVideo)) {
    if (isPdf) {
      mediaPreviewHtml = `
        <div id="subPdfWrap" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:8px;">
            <a href="${resolvedUrl}" download="${sub.fileName}" class="btn btn-sm btn-outline" style="text-decoration:none;">Download PDF</a>
            <button type="button" class="btn btn-sm btn-primary" onclick="toggleSubmissionPdfFullscreen()" id="subPdfFsBtn" style="display:inline-flex;align-items:center;gap:6px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
              Full Screen
            </button>
          </div>
          <iframe id="subPdfFrame" src="${resolvedUrl}" title="${sub.fileName}" style="width:100%;height:460px;border:1px solid #D6E4F8;border-radius:12px;background:#F8FAFD;"></iframe>
        </div>
      `;
    } else if (isAudio) {
      mediaPreviewHtml = `
        <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
            <div>
              <div style="font-weight:700;">${sub.fileName}</div>
              <div style="font-size:0.8rem;color:#93C5FD;">${sub.fileCategory || sub.format || 'Audio'} • ${sub.fileSize || 'Ready'}</div>
            </div>
            <a href="${resolvedUrl}" download="${sub.fileName}" class="btn btn-sm btn-primary" style="text-decoration:none;">Download Audio</a>
          </div>
          <audio controls preload="metadata" src="${resolvedUrl}" style="width:100%;">Your browser does not support audio playback.</audio>
        </div>
      `;
    } else if (isVideo) {
      mediaPreviewHtml = `
        <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:14px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
            <div>
              <div style="font-weight:700;">${sub.fileName}</div>
              <div style="font-size:0.8rem;color:#93C5FD;">${sub.fileCategory || sub.format || 'Video'} • ${sub.fileSize || 'Ready'}</div>
            </div>
            <a href="${resolvedUrl}" download="${sub.fileName}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none;">Download / Open Video</a>
          </div>
          <video controls playsinline preload="metadata" src="${resolvedUrl}" style="width:100%;max-height:420px;border-radius:10px;background:#000;" onerror="this.nextElementSibling.style.display='block'">Your browser does not support inline video playback.</video>
          <div style="display:none;margin-top:8px;font-size:0.82rem;color:#FDE68A;">Unable to decode this MP4 video codec inline in the browser (e.g., H.265/HEVC). Use "Download / Open Video" above to play it locally.</div>
        </div>
      `;
    }
  }

  if (hasTextDetails) {
    const safeText = String(sub.submittedText || sub.fileName || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    mediaPreviewHtml += `
      <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;margin-bottom:14px;">
        <div style="font-size:0.78rem;color:#93C5FD;font-weight:700;margin-bottom:6px;">SONG / TUNE REGISTRATION DETAILS</div>
        <div style="white-space:pre-wrap;font-size:0.95rem;line-height:1.5;color:#F8FAFC;">${safeText}</div>
      </div>
    `;
  }

  if (!mediaPreviewHtml) {
    mediaPreviewHtml = `
      <div style="background:#0A1C3E;color:#FFFFFF;border-radius:14px;padding:18px;text-align:center;margin-bottom:14px;">
        <div style="font-weight:700;">${sub.fileName}</div>
        <div style="font-size:0.8rem;color:#93C5FD;margin-top:4px;">${sub.fileCategory || sub.format || 'File'} • ${sub.fileSize || 'Ready'}</div>
        <div style="font-size:0.78rem;color:#CBD5E1;margin-top:8px;">Inline preview unavailable for this file (re-upload PDF/MP3/MP4 to preview inline).</div>
      </div>
    `;
  }

  const versionsHtml = (sub.versions || []).map(v => `
    <div style="padding:8px 10px;background:#F8FAFD;border-radius:8px;border:1px solid #E2ECF8;font-size:0.82rem;margin-bottom:6px;">
      <strong>v${v.version}:</strong> ${v.fileName} <span style="color:#8E9BAE;">(${v.submittedAt})</span><br>
      <span style="color:#475569;">Remarks: ${v.remarks || '—'}</span>
    </div>
  `).join('') || `<div style="font-size:0.84rem;color:#64748B;">Version ${sub.version || 1} on file.</div>`;

  IndepUI.infoModal({
    title: `Submission Preview — ${sub.fileName}`,
    html: `
      ${mediaPreviewHtml}
      <div style="font-size:0.86rem;margin-bottom:12px;"><strong>Current Remarks:</strong> ${sub.remarks || 'None'}</div>
      <div style="font-weight:700;font-size:0.88rem;color:#0A1C3E;margin-bottom:6px;">Version History</div>
      ${versionsHtml}
    `
  });
};

window.toggleSubmissionPdfFullscreen = function() {
  const wrap = document.getElementById('subPdfWrap');
  const frame = document.getElementById('subPdfFrame');
  const btn = document.getElementById('subPdfFsBtn');
  if (!wrap || !frame || !btn) return;

  const isFs = wrap.dataset.fs === '1';
  if (!isFs) {
    wrap.dataset.fs = '1';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(6,20,52,0.96);padding:16px;display:flex;flex-direction:column;margin:0;';
    frame.style.cssText = 'width:100%;flex:1;height:calc(100vh - 70px);border:none;border-radius:10px;background:#FFFFFF;';
    btn.innerHTML = 'Exit Full Screen';
    if (wrap.requestFullscreen) {
      wrap.requestFullscreen().catch(() => {});
    }
  } else {
    wrap.dataset.fs = '0';
    wrap.style.cssText = 'margin-bottom:14px;';
    frame.style.cssText = 'width:100%;height:460px;border:1px solid #D6E4F8;border-radius:12px;background:#F8FAFD;';
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg> Full Screen`;
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }
};

window.setSubmissionStatus = async function(subId, status) {
  const subs = IndepDataEngine.get('SUBMISSIONS');
  const sub = subs.find(s => s.id === subId);
  if (sub) {
    sub.status = status;
    await IndepDataEngine.upsertItem('SUBMISSIONS', sub);
    IndepDataEngine.logActivity(`Submission for ${sub.eventName || sub.event} marked as ${status}`, 'submission', 'Administrator', 'admin');
    IndepDataEngine.pushNotification(`Submission ${status}`, `Your file ${sub.fileName} was reviewed and marked as ${status}.`, sub.departmentId);
    renderSubmissionModule();
    IndepUI.toast(`Submission marked as ${status}.`, 'success');
  }
};

window.requestSubmissionCorrection = async function(subId) {
  const res = await IndepUI.formModal({
    title: 'Request Submission Correction',
    fields: [{ name: 'remark', label: 'Correction Remarks', type: 'textarea', required: true }],
    submitText: 'Send Correction Request'
  });
  if (!res || !res.remark) return;

  const subs = IndepDataEngine.get('SUBMISSIONS');
  const sub = subs.find(s => s.id === subId);
  if (sub) {
    sub.status = 'Correction Required';
    sub.remarks = res.remark;
    await IndepDataEngine.upsertItem('SUBMISSIONS', sub);
    IndepDataEngine.logActivity(`Correction requested for ${sub.fileName}: ${res.remark}`, 'submission', 'Administrator', 'admin');
    IndepDataEngine.pushNotification('Correction Required', `Remark on ${sub.fileName}: ${res.remark}`, sub.departmentId);
    renderSubmissionModule();
    IndepUI.toast('Correction request delivered to Department portal!', 'warning');
  }
};

// -----------------------------------------------------------------------------
// 5B. SUBMISSION SUMMARY (DEPARTMENT & EVENT WISE)
// -----------------------------------------------------------------------------
function getSubSummaryData() {
  const depts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');
  const events = IndepDataEngine.get('EVENTS') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];

  const subEvents = events.filter(ev => ev.docFormatRequired && !['none', 'none required'].includes(String(ev.docFormatRequired).trim().toLowerCase()));
  const getSlots = (fmtStr) => {
    const raw = String(fmtStr || '').trim();
    if (/[,+&]/.test(raw)) {
      const parts = raw.split(/[,+&]/).map(p => p.trim()).filter(Boolean);
      if (parts.length > 1) return parts;
    }
    return [raw || 'File'];
  };

  const scope = document.getElementById('subSumScopeFilter')?.value || 'registered';
  const evFilter = document.getElementById('subSumEventFilter')?.value || 'all';
  const deptFilter = document.getElementById('subSumDeptFilter')?.value || 'all';
  const statusFilter = document.getElementById('subSumStatusFilter')?.value || 'all';
  const q = (document.getElementById('subSumSearch')?.value || '').trim().toLowerCase();

  const rows = [];
  subEvents.forEach(ev => {
    if (evFilter !== 'all' && ev.id !== evFilter) return;
    const slots = getSlots(ev.docFormatRequired);

    depts.forEach(dept => {
      if (deptFilter !== 'all' && dept.id !== deptFilter) return;
      if (Array.isArray(ev.allowedDepartments) && !ev.allowedDepartments.includes(dept.id)) return;

      const reg = regs.find(r =>
        (r.eventId === ev.id || r.eventName === ev.name) &&
        (r.departmentId === dept.id || r.departmentName === dept.name)
      );
      if (scope === 'registered' && !reg) return;

      slots.forEach(slot => {
        const slotUpper = slot.toUpperCase();
        const matchedSub = subs.find(s => {
          const sameEv = s.eventId === ev.id || (s.eventName || s.event) === ev.name;
          const sameDept = s.departmentId === dept.id || (s.departmentName || s.department) === dept.name;
          if (!sameEv || !sameDept) return false;
          if (slots.length === 1) return true;
          const sf = String(s.slotFormat || s.format || '').toUpperCase();
          const ext = (s.fileName || '').split('.').pop().toUpperCase();
          return sf === slotUpper || ext === slotUpper;
        });

        const isSubmitted = Boolean(matchedSub);
        if (statusFilter === 'submitted' && !isSubmitted) return;
        if (statusFilter === 'not_submitted' && isSubmitted) return;

        if (q) {
          const hay = `${dept.name} ${dept.code || ''} ${dept.shift || ''} ${ev.name} ${slot} ${matchedSub ? matchedSub.fileName : ''}`.toLowerCase();
          if (!hay.includes(q)) return;
        }

        rows.push({
          deptId: dept.id,
          deptName: dept.name,
          deptCode: dept.code || '',
          deptShift: dept.shift || '',
          eventId: ev.id,
          eventName: ev.name,
          slot,
          regStatus: reg ? (reg.status || 'Registered') : 'Not Registered',
          isSubmitted,
          sub: matchedSub || null
        });
      });
    });
  });

  return { rows, subEvents, depts };
}

window.renderSubmissionSummaryModule = function() {
  const evSelect = document.getElementById('subSumEventFilter');
  const deptSelect = document.getElementById('subSumDeptFilter');
  const allEvents = (IndepDataEngine.get('EVENTS') || []).filter(ev => ev.docFormatRequired && !['none', 'none required'].includes(String(ev.docFormatRequired).trim().toLowerCase()));
  const allDepts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');

  if (evSelect) {
    const prev = evSelect.value || 'all';
    evSelect.innerHTML = '<option value="all">All Required Events</option>' +
      allEvents.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name} (${e.docFormatRequired})</option>`).join('');
  }
  if (deptSelect) {
    const prevD = deptSelect.value || 'all';
    deptSelect.innerHTML = '<option value="all">All Departments</option>' +
      allDepts.map(d => `<option value="${d.id}" ${prevD === d.id ? 'selected' : ''}>${d.name}</option>`).join('');
  }

  const { rows } = getSubSummaryData();
  const totalSlots = rows.length;
  const submittedCount = rows.filter(r => r.isSubmitted).length;
  const notSubmittedCount = totalSlots - submittedCount;
  const rate = totalSlots > 0 ? Math.round((submittedCount / totalSlots) * 100) : 0;

  const elTotal = document.getElementById('subSumTotalSlots');
  const elSub = document.getElementById('subSumSubmittedCount');
  const elMiss = document.getElementById('subSumPendingCount');
  const elRate = document.getElementById('subSumRate');
  if (elTotal) elTotal.innerText = totalSlots;
  if (elSub) elSub.innerText = submittedCount;
  if (elMiss) elMiss.innerText = notSubmittedCount;
  if (elRate) elRate.innerText = `${rate}%`;

  const viewMode = document.getElementById('subSumViewMode')?.value || 'detail';
  const thead = document.getElementById('subSumTableHead');
  const tbody = document.getElementById('subSumTableBody');
  if (!thead || !tbody) return;

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (viewMode === 'dept') {
    thead.innerHTML = `<tr><th>Department</th><th>Expected Slots</th><th>Submitted</th><th>Not Submitted</th><th>Missing Event Slots</th><th>Status</th></tr>`;
    const byDept = new Map();
    rows.forEach(r => {
      if (!byDept.has(r.deptId)) {
        byDept.set(r.deptId, { deptName: r.deptName, deptCode: r.deptCode, deptShift: r.deptShift, total: 0, submitted: 0, missing: [] });
      }
      const d = byDept.get(r.deptId);
      d.total += 1;
      if (r.isSubmitted) d.submitted += 1;
      else d.missing.push(`${r.eventName} (${r.slot})`);
    });
    const list = Array.from(byDept.values());
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No matching department records found.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map(d => {
      const missCount = d.total - d.submitted;
      const allDone = missCount === 0;
      return `
        <tr>
          <td><strong>${esc(d.deptName)}</strong><br><small style="color:#8E9BAE;">${esc(d.deptCode)} ${d.deptShift ? '• ' + esc(d.deptShift) : ''}</small></td>
          <td><strong>${d.total}</strong></td>
          <td><span class="status-pill approved">${d.submitted}</span></td>
          <td><span class="status-pill ${missCount > 0 ? 'rejected' : 'approved'}">${missCount}</span></td>
          <td style="font-size:0.82rem;color:#475569;max-width:300px;">${d.missing.length ? d.missing.map(esc).join(', ') : '<span style="color:#15803D;">All Completed</span>'}</td>
          <td><span class="status-pill ${allDone ? 'approved' : 'pending'}">${allDone ? 'All Submitted' : 'Pending'}</span></td>
        </tr>`;
    }).join('');
    return;
  }

  if (viewMode === 'event') {
    thead.innerHTML = `<tr><th>Event &amp; Slot</th><th>Expected Depts</th><th>Submitted</th><th>Not Submitted</th><th>Missing Departments</th><th>Completion</th></tr>`;
    const byEv = new Map();
    rows.forEach(r => {
      const key = `${r.eventId}__${r.slot}`;
      if (!byEv.has(key)) {
        byEv.set(key, { eventName: r.eventName, slot: r.slot, total: 0, submitted: 0, missingDepts: [] });
      }
      const evObj = byEv.get(key);
      evObj.total += 1;
      if (r.isSubmitted) evObj.submitted += 1;
      else evObj.missingDepts.push(r.deptName.replace(/^Department of\s+/i, ''));
    });
    const list = Array.from(byEv.values());
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No matching event records found.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map(evObj => {
      const missCount = evObj.total - evObj.submitted;
      const pct = evObj.total > 0 ? Math.round((evObj.submitted / evObj.total) * 100) : 0;
      return `
        <tr>
          <td><strong>${esc(evObj.eventName)}</strong><br><small style="color:#1A64F0;font-weight:700;">Format: ${esc(evObj.slot)}</small></td>
          <td><strong>${evObj.total}</strong></td>
          <td><span class="status-pill approved">${evObj.submitted}</span></td>
          <td><span class="status-pill ${missCount > 0 ? 'rejected' : 'approved'}">${missCount}</span></td>
          <td style="font-size:0.82rem;color:#475569;max-width:320px;">${evObj.missingDepts.length ? evObj.missingDepts.map(esc).join(', ') : '<span style="color:#15803D;">All Submitted</span>'}</td>
          <td><span class="status-pill ${pct === 100 ? 'approved' : 'pending'}">${pct}%</span></td>
        </tr>`;
    }).join('');
    return;
  }

  // Default: Event × Department Detail
  thead.innerHTML = `<tr><th>Department</th><th>Event &amp; Format</th><th>Registration</th><th>Submission Status</th><th>Submitted File / Details</th></tr>`;
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:#8E9BAE;">No matching records found. Try switching "Registered Depts Only" to "All Active Depts" or changing filters.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${esc(r.deptName)}</strong><br><small style="color:#8E9BAE;">${esc(r.deptCode)} ${r.deptShift ? '• ' + esc(r.deptShift) : ''}</small></td>
      <td><strong>${esc(r.eventName)}</strong><br><small style="color:#1A64F0;font-weight:700;">${esc(r.slot)}</small></td>
      <td><span class="status-pill ${r.regStatus === 'Not Registered' ? 'pending' : 'approved'}">${esc(r.regStatus)}</span></td>
      <td><span class="status-pill ${r.isSubmitted ? 'approved' : 'rejected'}">${r.isSubmitted ? 'Submitted' : 'Not Submitted'}</span></td>
      <td style="font-size:0.84rem;">
        ${r.sub
          ? `<div style="font-weight:700;color:#0A1C3E;">${esc(r.sub.fileName)}</div><small style="color:#64748B;">${esc(r.sub.status || 'Pending')} • ${esc(r.sub.submittedAt || r.sub.date || '')}</small>`
          : '<span style="color:#94A3B8;">Awaiting submission</span>'}
      </td>
    </tr>
  `).join('');
};

window.exportSubmissionSummaryCSV = function() {
  const { rows } = getSubSummaryData();
  if (rows.length === 0) {
    return IndepUI.toast('No rows to export for the current filters.', 'warning');
  }
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['Department', 'Code', 'Shift', 'Event', 'Lot No', 'Format Slot', 'Registration Status', 'Submission Status', 'File / Entry', 'Review Status', 'Submitted At'];
  const lines = [headers.join(',')];
  rows.forEach(r => {
    const reg = regs.find(rg => (rg.eventId === r.eventId || rg.eventName === r.eventName) && (rg.departmentId === r.deptId || rg.departmentName === r.deptName));
    const lot = (reg && reg.lotNumber) || (IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(r.deptId, r.eventId) : '') || '';
    lines.push([
      csvEsc(r.deptName),
      csvEsc(r.deptCode),
      csvEsc(r.deptShift),
      csvEsc(r.eventName),
      csvEsc(lot === 'NP' ? '' : lot),
      csvEsc(r.slot),
      csvEsc(r.regStatus),
      csvEsc(r.isSubmitted ? 'Submitted' : 'Not Submitted'),
      csvEsc(r.sub ? r.sub.fileName : ''),
      csvEsc(r.sub ? (r.sub.status || 'Pending') : ''),
      csvEsc(r.sub ? (r.sub.submittedAt || r.sub.date || '') : '')
    ].join(','));
  });
  const evEl = document.getElementById('subSumEventFilter');
  const evLabel = evEl && evEl.value !== 'all'
    ? (evEl.options[evEl.selectedIndex]?.text || 'event').replace(/[^a-zA-Z0-9_-]+/g, '_')
    : 'all_events';
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `indep2026-submission-summary-${evLabel}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  IndepUI.toast(`Exported ${rows.length} filtered summary row(s) to CSV!`, 'success');
};

// -----------------------------------------------------------------------------
// 5C. EVENT ATTENDANCE STATUS & NAME LIST
// -----------------------------------------------------------------------------
function getAttendanceSummaryRows() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];

  const evFilter = document.getElementById('attSumEventFilter')?.value || 'all';
  const deptFilter = document.getElementById('attSumDeptFilter')?.value || 'all';
  const statusFilter = document.getElementById('attSumStatusFilter')?.value || 'all';
  const q = (document.getElementById('attSumSearch')?.value || '').trim().toLowerCase();

  const rows = [];
  regs.forEach(r => {
    const ev = events.find(e => e.id === r.eventId || e.name === r.eventName);
    const evId = ev ? ev.id : (r.eventId || '');
    const evName = ev ? ev.name : (r.eventName || 'Event');
    if (evFilter !== 'all' && evId !== evFilter && evName !== evFilter) return;
    if (deptFilter !== 'all' && r.departmentId !== deptFilter && r.departmentName !== deptFilter) return;

    const members = [];
    if (r.type === 'Individual' && r.participant) {
      members.push({
        name: r.participant.name || 'Participant',
        rollNo: (r.participant.rollNo || r.participant.roll || 'N/A').toUpperCase(),
        role: 'Solo Participant'
      });
    } else {
      const list = r.members || r.participants || [];
      list.forEach(m => {
        members.push({
          name: m.name || 'Member',
          rollNo: (m.rollNo || m.roll || 'N/A').toUpperCase(),
          role: m.role || 'Team Member'
        });
      });
    }
    if (Array.isArray(r.accompanists)) {
      r.accompanists.forEach(acc => {
        members.push({
          name: acc.name || 'Accompanist',
          rollNo: (acc.rollNo || acc.roll || 'ACCOMP').toUpperCase(),
          role: `Accompanist (${acc.instrument || 'Crew'})`
        });
      });
    }

    members.forEach(m => {
      const attRec = attendance.find(a =>
        (!a.registrationId || a.registrationId === r.id) &&
        (!a.eventId || a.eventId === evId) &&
        String(a.rollNo || '').toUpperCase() === m.rollNo &&
        (!a.status || String(a.status).toLowerCase() === 'present')
      );
      const isPresent = Boolean(attRec);
      if (statusFilter === 'present' && !isPresent) return;
      if (statusFilter === 'absent' && isPresent) return;

      if (q) {
        const hay = `${m.name} ${m.rollNo} ${m.role} ${evName} ${r.departmentName || ''} ${r.lotNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }

      rows.push({
        regId: r.id,
        eventId: evId,
        eventName: evName,
        departmentId: r.departmentId || '',
        departmentName: r.departmentName || '',
        lotNumber: r.lotNumber || '',
        participantName: m.name,
        rollNo: m.rollNo,
        memberRole: m.role,
        isPresent,
        checkedInAt: attRec ? (attRec.checkedInAt || '') : '',
        operatorName: attRec ? (attRec.operatorName || attRec.operatorUsername || 'Desk') : ''
      });
    });
  });

  return rows;
}

window.renderAttendanceSummaryModule = function() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');

  const evSel = document.getElementById('attSumEventFilter');
  const deptSel = document.getElementById('attSumDeptFilter');
  if (evSel) {
    const prev = evSel.value || 'all';
    evSel.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  if (deptSel) {
    const prevD = deptSel.value || 'all';
    deptSel.innerHTML = '<option value="all">All Departments</option>' +
      depts.map(d => `<option value="${d.id}" ${prevD === d.id ? 'selected' : ''}>${d.name}</option>`).join('');
  }

  const rows = getAttendanceSummaryRows();
  const total = rows.length;
  const present = rows.filter(r => r.isPresent).length;
  const absent = total - present;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;

  const elTotal = document.getElementById('attSumTotal');
  const elPres = document.getElementById('attSumPresent');
  const elAbs = document.getElementById('attSumAbsent');
  const elRate = document.getElementById('attSumRate');
  if (elTotal) elTotal.innerText = total;
  if (elPres) elPres.innerText = present;
  if (elAbs) elAbs.innerText = absent;
  if (elRate) elRate.innerText = `${rate}%`;

  const viewMode = document.getElementById('attSumViewMode')?.value || 'list';
  const thead = document.getElementById('attSumTableHead');
  const tbody = document.getElementById('attSumTableBody');
  if (!thead || !tbody) return;
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (viewMode === 'event') {
    thead.innerHTML = `<tr><th>Event</th><th>Expected</th><th>Present</th><th>Not Checked In</th><th>Participant Name List</th><th>Rate</th></tr>`;
    const byEv = new Map();
    rows.forEach(r => {
      const k = r.eventId || r.eventName;
      if (!byEv.has(k)) byEv.set(k, { eventName: r.eventName, total: 0, present: 0, names: [] });
      const obj = byEv.get(k);
      obj.total += 1;
      if (r.isPresent) obj.present += 1;
      obj.names.push(`${r.participantName} (${r.rollNo}) [${r.isPresent ? 'Present' : 'Pending'}]`);
    });
    const list = Array.from(byEv.values());
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No matching event attendance records found.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map(evObj => {
      const abs = evObj.total - evObj.present;
      const pct = evObj.total > 0 ? Math.round((evObj.present / evObj.total) * 100) : 0;
      return `
        <tr>
          <td><strong>${esc(evObj.eventName)}</strong></td>
          <td><strong>${evObj.total}</strong></td>
          <td><span class="status-pill approved">${evObj.present}</span></td>
          <td><span class="status-pill ${abs > 0 ? 'rejected' : 'approved'}">${abs}</span></td>
          <td style="font-size:0.8rem;color:#334155;max-width:360px;">${evObj.names.map(esc).join(', ')}</td>
          <td><span class="status-pill ${pct === 100 ? 'approved' : 'pending'}">${pct}%</span></td>
        </tr>`;
    }).join('');
    return;
  }

  thead.innerHTML = `<tr><th>Participant Name</th><th>Roll No</th><th>Event</th><th>Department &amp; Lot</th><th>Attendance Status</th><th>Check-In Details</th></tr>`;
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No matching participants found for the selected filters.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${esc(r.participantName)}</strong><br><small style="color:#64748B;">${esc(r.memberRole)}</small></td>
      <td style="font-family:monospace;font-weight:700;color:#1A64F0;">${esc(r.rollNo)}</td>
      <td><strong>${esc(r.eventName)}</strong></td>
      <td>${esc(r.departmentName)}${r.lotNumber ? `<br><span class="status-pill correction" style="font-size:0.7rem;">Lot: ${esc(r.lotNumber)}</span>` : ''}</td>
      <td><span class="status-pill ${r.isPresent ? 'approved' : 'pending'}">${r.isPresent ? 'Present' : 'Not Checked In'}</span></td>
      <td style="font-size:0.82rem;color:#475569;">${r.isPresent ? `${esc(r.checkedInAt)}<br><small>${esc(r.operatorName)}</small>` : '<span style="color:#94A3B8;">Awaiting check-in</span>'}</td>
    </tr>
  `).join('');
};

window.exportAttendanceSummaryCSV = function() {
  const rows = getAttendanceSummaryRows();
  if (rows.length === 0) {
    return IndepUI.toast('No attendance rows to export for the current filters.', 'warning');
  }
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['Participant Name', 'Roll No', 'Role', 'Event', 'Department', 'Lot Number', 'Attendance Status', 'Checked In At', 'Operator'];
  const lines = [headers.join(',')];
  rows.forEach(r => {
    lines.push([
      csvEsc(r.participantName),
      csvEsc(r.rollNo),
      csvEsc(r.memberRole),
      csvEsc(r.eventName),
      csvEsc(r.departmentName),
      csvEsc(r.lotNumber),
      csvEsc(r.isPresent ? 'Present' : 'Not Checked In'),
      csvEsc(r.checkedInAt),
      csvEsc(r.operatorName)
    ].join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `indep2026-attendance-summary-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  IndepUI.toast('Attendance summary CSV exported!', 'success');
};

// -----------------------------------------------------------------------------
// 6. ANNOUNCEMENT MANAGEMENT
// -----------------------------------------------------------------------------
function renderAnnouncementModule() {
  const anns = IndepDataEngine.get('ANNOUNCEMENTS');
  const container = document.getElementById('announcementsListContainer');
  if (!container) return;

  container.innerHTML = anns.map(a => `
    <div style="background: #FFFFFF; border: 1px solid #E2ECF8; border-radius: 18px; padding: 20px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;">
      <div style="flex: 1;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
          <h4 style="font-size: 1.1rem; font-weight: 800; color: #0A1C3E;">${a.title}</h4>
          ${a.pinned ? '<span class="status-pill correction">📌 Pinned</span>' : ''}
          <span class="status-pill ${a.priority === 'high' ? 'rejected' : 'approved'}">${a.priority.toUpperCase()} Priority</span>
          <span class="status-pill pending">Target: ${a.target.toUpperCase()}</span>
        </div>
        <p style="color: #5E718D; font-size: 0.92rem;">${a.content}</p>
        <div style="font-size: 0.78rem; color: #8E9BAE; margin-top: 8px;">Published on ${a.createdAt} • Expires on ${a.expiresAt}</div>
      </div>
      <div>
        <button class="btn-icon delete" onclick="deleteAnnouncement('${a.id}')" title="Delete Announcement" aria-label="Delete">${IndepIcons.delete}</button>
      </div>
    </div>
  `).join('');
}

window.openCreateAnnouncementModal = async function() {
  const res = await IndepUI.formModal({
    title: 'Publish New Announcement',
    fields: [
      { name: 'title', label: 'Announcement Title', required: true },
      { name: 'content', label: 'Announcement Message', type: 'textarea', required: true },
      { name: 'priority', label: 'Priority', type: 'select', options: [{ value: 'normal', label: 'Normal' }, { value: 'high', label: 'High Priority' }], value: 'normal' },
      { name: 'target', label: 'Target Audience', type: 'select', options: [{ value: 'all', label: 'All (Landing + Portals)' }, { value: 'departments', label: 'Departments Only' }, { value: 'landing', label: 'Public Landing Page' }], value: 'all' }
    ],
    submitText: 'Publish Announcement'
  });
  if (!res || !res.title || !res.content) return;

  const anns = IndepDataEngine.get('ANNOUNCEMENTS');
  anns.unshift({
    id: 'ann_' + Date.now(),
    title: res.title,
    content: res.content,
    priority: res.priority || 'normal',
    target: res.target || 'all',
    targetDepts: [],
    pinned: res.priority === 'high',
    published: true,
    createdAt: new Date().toISOString().split('T')[0],
    expiresAt: '2026-01-30'
  });

  IndepDataEngine.set('ANNOUNCEMENTS', anns);
  IndepDataEngine.logActivity(`Published announcement: ${res.title}`, 'announcement', 'Administrator', 'admin');
  IndepDataEngine.pushNotification('New Announcement Published', res.title, res.target === 'departments' ? 'dept_cs' : 'all');
  renderAnnouncementModule();
  IndepUI.toast('Announcement published dynamically across portals!', 'success');
};

window.deleteAnnouncement = async function(annId) {
  const ok = await IndepUI.confirm({ title: 'Delete Announcement', message: 'Remove this announcement from all portals?', confirmText: 'Delete', danger: true });
  if (!ok) return;
  let anns = IndepDataEngine.get('ANNOUNCEMENTS');
  anns = anns.filter(a => a.id !== annId);
  IndepDataEngine.set('ANNOUNCEMENTS', anns);
  renderAnnouncementModule();
  IndepUI.toast('Announcement deleted.', 'info');
};

// -----------------------------------------------------------------------------
// 6B. JUDGE RUBRICS, OVERALL SCORES & SHIFT-WISE PRIZES
// -----------------------------------------------------------------------------
const DEFAULT_ADMIN_RUBRICS = [
  { id: 'crit_1', criterion: 'Creativity & Originality', maxScore: 25 },
  { id: 'crit_2', criterion: 'Presentation & Performance', maxScore: 25 },
  { id: 'crit_3', criterion: 'Theme & Content Relevance', maxScore: 25 },
  { id: 'crit_4', criterion: 'Overall Impact', maxScore: 25 }
];

function computeScoredEntriesWithPrizes() {
  const scores = IndepDataEngine.get('JUDGE_SCORES') || [];
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];

  const grouped = new Map();
  scores.forEach(s => {
    const key = `${s.eventId}::${s.registrationId}`;
    if (!grouped.has(key)) {
      const dept = depts.find(d => d.id === s.departmentId || d.name === s.departmentName);
      const shift = s.shift || (dept?.shift) || (String(dept?.username || '').startsWith('s2_') ? 'Shift II' : 'Shift I');
      grouped.set(key, {
        eventId: s.eventId,
        eventName: s.eventName,
        registrationId: s.registrationId,
        departmentId: s.departmentId,
        departmentName: s.departmentName,
        shift,
        lotNumber: s.lotNumber || '—',
        maxPossible: s.maxPossible || 100,
        judgeScores: [],
        judges: []
      });
    }
    const g = grouped.get(key);
    g.judgeScores.push(Number(s.totalScore) || 0);
    g.judges.push(`${s.judgeName || 'Judge'} (${s.totalScore})`);
  });

  const entries = Array.from(grouped.values()).map(g => {
    const avg = g.judgeScores.reduce((a, b) => a + b, 0) / Math.max(1, g.judgeScores.length);
    return { ...g, avgScore: Math.round(avg * 100) / 100, prizeRank: 0, prizeLabel: '—', prizePoints: 0 };
  });

  const buckets = new Map();
  entries.forEach(e => {
    const bk = `${e.eventId}::${e.shift}`;
    if (!buckets.has(bk)) buckets.set(bk, []);
    buckets.get(bk).push(e);
  });

  buckets.forEach(list => {
    list.sort((a, b) => b.avgScore - a.avgScore);
    const ptsMap = { 1: 5, 2: 3, 3: 1 };
    const lblMap = { 1: '1st Prize', 2: '2nd Prize', 3: '3rd Prize' };
    let prevScore = null;
    let currentRank = 0;
    list.forEach((item, idx) => {
      if (item.avgScore <= 0) return;
      if (prevScore === null || item.avgScore < prevScore) {
        currentRank = idx + 1;
        prevScore = item.avgScore;
      }
      if (currentRank <= 3) {
        item.prizeRank = currentRank;
        item.prizeLabel = lblMap[currentRank];
        item.prizePoints = ptsMap[currentRank];
      }
    });
  });

  return entries;
}

function renderJudgesModule() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const rubSel = document.getElementById('judgeAdminRubricEvent');
  const scrSel = document.getElementById('judgeAdminScoreEvent');
  if (rubSel) {
    const prev = rubSel.value;
    rubSel.innerHTML = events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  if (scrSel) {
    const prev = scrSel.value || 'all';
    scrSel.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  loadRubricsForEvent();
  renderConfiguredRubricsSummary();
  renderAdminJudgeDirectory();
  renderAdminJudgeScores();
}

function renderConfiguredRubricsSummary() {
  const listEl = document.getElementById('judgeConfiguredRubricsList');
  const badgeEl = document.getElementById('judgeConfiguredCountBadge');
  if (!listEl) return;
  const events = IndepDataEngine.get('EVENTS') || [];
  const allRubrics = IndepDataEngine.get('JUDGE_RUBRICS') || {};
  const configured = events.filter(e => Array.isArray(allRubrics[e.id]) && allRubrics[e.id].length > 0);
  if (badgeEl) badgeEl.innerText = `${configured.length} / ${events.length} Configured`;

  if (configured.length === 0) {
    listEl.innerHTML = '<span style="color:#8E9BAE;font-size:0.84rem;">No custom event rubrics saved yet (default 4 criteria = 100 pts applies until saved).</span>';
    return;
  }

  listEl.innerHTML = configured.map(e => {
    const crits = allRubrics[e.id];
    const maxPts = crits.reduce((s, c) => s + (parseInt(c.maxScore, 10) || 0), 0);
    return `
      <button type="button" onclick="const sel=document.getElementById('judgeAdminRubricEvent'); if(sel){sel.value='${e.id}'; loadRubricsForEvent();}" style="background:#EFF6FF;border:1px solid #BFDBFE;color:#0A1C3E;border-radius:10px;padding:6px 12px;font-size:0.82rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
        <span>${e.name}</span>
        <span style="color:#1A64F0;">(${crits.length} criteria • ${maxPts} pts)</span>
      </button>
    `;
  }).join('');
}

function renderAdminJudgeDirectory() {
  const tbody = document.getElementById('judgeAdminAllottedBody');
  if (!tbody) return;
  const judges = (IndepDataEngine.get('STAFF_USERS') || []).filter(s => s.role === 'judge');
  const events = IndepDataEngine.get('EVENTS') || [];

  if (judges.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:18px;color:#8E9BAE;">No judges created yet. Click "+ Add / Assign Judge" to create one.</td></tr>`;
    return;
  }

  tbody.innerHTML = judges.map(j => {
    const assigned = j.assignedEvents || [];
    const evNames = assigned.length === 0
      ? '<span class="status-pill approved">All Events</span>'
      : assigned.map(eid => {
          const ev = events.find(e => e.id === eid);
          return `<span class="status-pill correction" style="margin:2px;">${ev ? ev.name : eid}</span>`;
        }).join(' ');
    return `
      <tr>
        <td>
          <div style="font-weight:700;color:#0A1C3E;">${j.name}</div>
          <small style="font-family:monospace;color:#1A64F0;">${j.username}</small>
        </td>
        <td><span class="status-pill ${j.status === 'active' ? 'approved' : 'rejected'}">${j.status === 'active' ? 'Active' : 'Inactive'}</span></td>
        <td style="max-width:420px;">${evNames}</td>
        <td>
          <button type="button" class="btn btn-sm btn-secondary" onclick="openCreateStaffModal('${j.id}')">Edit Events</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.loadRubricsForEvent = function() {
  const evId = document.getElementById('judgeAdminRubricEvent')?.value;
  const container = document.getElementById('judgeRubricRows');
  if (!evId || !container) return;

  const allRubrics = IndepDataEngine.get('JUDGE_RUBRICS') || {};
  const list = (Array.isArray(allRubrics[evId]) && allRubrics[evId].length > 0) ? allRubrics[evId] : DEFAULT_ADMIN_RUBRICS;
  container.innerHTML = '';
  list.forEach(c => addRubricCriterionRow(c.criterion, c.maxScore, c.id));
  updateRubricTotalBadge();
};

function updateRubricTotalBadge() {
  const badge = document.getElementById('judgeAdminRubricTotalBadge');
  if (!badge) return;
  let total = 0;
  document.querySelectorAll('#judgeRubricRows .rubric-max-inp').forEach(inp => {
    total += parseInt(inp.value, 10) || 0;
  });
  badge.innerText = `Total: ${total} pts`;
}

window.addRubricCriterionRow = function(name = '', maxScore = 25, critId = '') {
  const container = document.getElementById('judgeRubricRows');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'rubric-row';
  row.style.cssText = 'display:flex;gap:10px;align-items:center;background:#F8FAFD;padding:8px 12px;border-radius:10px;border:1px solid #E2ECF8;';
  row.setAttribute('data-crit-id', critId || ('crit_' + Date.now() + '_' + Math.floor(Math.random() * 1000)));
  row.innerHTML = `
    <input type="text" class="form-input-text rubric-name-inp" value="${String(name).replace(/"/g, '&quot;')}" required style="flex:1;padding:6px 10px;font-size:0.86rem;">
    <input type="number" class="form-input-text rubric-max-inp" min="1" max="500" value="${parseInt(maxScore, 10) || 25}" required style="width:90px;padding:6px 10px;font-size:0.86rem;text-align:center;">
    <span style="font-size:0.8rem;color:#64748B;font-weight:700;">pts</span>
    <button type="button" class="btn-icon delete" onclick="this.parentElement.remove(); updateRubricTotalBadge();" title="Remove Criterion">✕</button>
  `;
  row.querySelector('.rubric-max-inp').addEventListener('input', updateRubricTotalBadge);
  container.appendChild(row);
  updateRubricTotalBadge();
};

window.saveEventRubrics = function() {
  const evId = document.getElementById('judgeAdminRubricEvent')?.value;
  if (!evId) return;
  const rows = document.querySelectorAll('#judgeRubricRows .rubric-row');
  const criteria = [];
  for (const r of rows) {
    const criterion = (r.querySelector('.rubric-name-inp')?.value || '').trim();
    const maxScore = parseInt(r.querySelector('.rubric-max-inp')?.value || '', 10);
    if (!criterion || isNaN(maxScore) || maxScore < 1) {
      return IndepUI.toast('Each rubric criterion needs a name and a max score of at least 1.', 'warning');
    }
    criteria.push({ id: r.getAttribute('data-crit-id'), criterion, maxScore });
  }
  if (criteria.length === 0) {
    return IndepUI.toast('Add at least one rubric criterion.', 'warning');
  }
  const allRubrics = IndepDataEngine.get('JUDGE_RUBRICS') || {};
  allRubrics[evId] = criteria;
  IndepDataEngine.set('JUDGE_RUBRICS', allRubrics);
  const ev = (IndepDataEngine.get('EVENTS') || []).find(e => e.id === evId);
  renderConfiguredRubricsSummary();
  IndepDataEngine.logActivity(`Admin updated judging rubrics for ${ev ? ev.name : evId}`, 'judge', 'Administrator', 'admin');
  IndepUI.toast(`Rubrics saved for ${ev ? ev.name : 'event'}!`, 'success');
};

window.renderAdminJudgeScores = function() {
  const evFilter = document.getElementById('judgeAdminScoreEvent')?.value || 'all';
  const shiftFilter = document.getElementById('judgeAdminScoreShift')?.value || 'all';
  const tbody = document.getElementById('judgeAdminScoresBody');
  const entries = computeScoredEntriesWithPrizes();

  if (tbody) {
    const filtered = entries.filter(e =>
      (evFilter === 'all' || e.eventId === evFilter) &&
      (shiftFilter === 'all' || e.shift === shiftFilter)
    ).sort((a, b) => {
      const evCmp = String(a.eventName).localeCompare(String(b.eventName));
      if (evCmp !== 0) return evCmp;
      if (a.shift !== b.shift) return a.shift.localeCompare(b.shift);
      return b.avgScore - a.avgScore;
    });

    tbody.innerHTML = filtered.length === 0
      ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#8E9BAE;">No judge scores recorded yet.</td></tr>`
      : filtered.map(e => `
          <tr>
            <td><strong>${e.eventName}</strong></td>
            <td><span class="status-pill correction">${e.lotNumber !== '—' ? 'Lot ' + e.lotNumber : '—'}</span></td>
            <td>${e.departmentName}</td>
            <td><span class="status-pill ${e.shift === 'Shift I' ? 'approved' : 'pending'}">${e.shift}</span></td>
            <td><strong style="color:#0A1C3E;">${e.avgScore} / ${e.maxPossible}</strong></td>
            <td>
              ${e.prizeRank > 0
                ? `<span class="status-pill approved">${e.prizeLabel} (${e.prizePoints} pts)</span>`
                : `<span style="color:#94A3B8;">—</span>`}
            </td>
            <td style="font-size:0.8rem;color:#475569;">${e.judges.join(', ')}</td>
          </tr>
        `).join('');
  }

  const renderTally = (shiftName, targetId) => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const byDept = new Map();
    entries.filter(e => e.shift === shiftName && e.prizeRank > 0).forEach(e => {
      if (!byDept.has(e.departmentName)) {
        byDept.set(e.departmentName, { name: e.departmentName, p1: 0, p2: 0, p3: 0, pts: 0 });
      }
      const d = byDept.get(e.departmentName);
      if (e.prizeRank === 1) d.p1++;
      if (e.prizeRank === 2) d.p2++;
      if (e.prizeRank === 3) d.p3++;
      d.pts += e.prizePoints;
    });
    const ranked = Array.from(byDept.values()).sort((a, b) => b.pts - a.pts || b.p1 - a.p1);
    el.innerHTML = ranked.length === 0
      ? `<tr><td colspan="6" style="text-align:center;padding:16px;color:#8E9BAE;">No prizes awarded yet for ${shiftName}.</td></tr>`
      : ranked.map((d, i) => `
          <tr>
            <td><strong>${i + 1}</strong></td>
            <td><strong>${d.name}</strong></td>
            <td>${d.p1}</td>
            <td>${d.p2}</td>
            <td>${d.p3}</td>
            <td><strong style="color:#1A64F0;">${d.pts}</strong></td>
          </tr>
        `).join('');
  };

  renderTally('Shift I', 'judgeShift1TallyBody');
  renderTally('Shift II', 'judgeShift2TallyBody');
};

window.exportJudgeScoresCSV = function() {
  const entries = computeScoredEntriesWithPrizes();
  if (entries.length === 0) return IndepUI.toast('No judge scores to export yet.', 'warning');
  const headers = ['Event', 'Lot No', 'Department', 'Shift', 'Score', 'Max Score', 'Prize', 'Championship Points', 'Judges'];
  const rows = entries.map(e => [
    e.eventName, e.lotNumber, e.departmentName, e.shift, e.avgScore, e.maxPossible, e.prizeLabel, e.prizePoints, e.judges.join('; ')
  ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
  downloadFile([headers.join(','), ...rows].join('\n'), 'indep2026-judge-scores.csv', 'text/csv');
};

// -----------------------------------------------------------------------------
// 6B. STAFF & ACCESS MANAGEMENT (Validators & Attendance Operators)
// -----------------------------------------------------------------------------
function renderStaffModule() {
  const staff = IndepDataEngine.get('STAFF_USERS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const roleFilter = document.getElementById('staffRoleFilter')?.value || 'all';
  const tbody = document.getElementById('staffTableBody');
  if (!tbody) return;

  const filtered = staff.filter(s => roleFilter === 'all' || s.role === roleFilter);
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No staff accounts found. Click "+ Create Staff Account" to add one.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(s => {
    const evNames = (s.assignedEvents || []).map(eid => {
      const ev = events.find(e => e.id === eid);
      return ev ? ev.name : eid;
    });
    const roleLabel = s.role === 'validator'
      ? 'Submission Validator'
      : (s.role === 'organiser' ? 'Organiser (View Only)' : (s.role === 'judge' ? 'Event Judge' : 'Attendance Operator'));
    const permSummary = s.role === 'validator'
      ? `Docs: ${(s.assignedDocTypes || ['all']).join(', ').toUpperCase()} • ${s.allowDownload ? 'Download Allowed' : 'View Only'}`
      : (s.role === 'organiser' ? 'Read-Only: Summary, Registrations, Submissions, Attendance' : (s.role === 'judge' ? 'Rubric Scoring for Assigned Events' : `Desk: ${s.deskName || 'Event Desk'}`));

    return `
      <tr>
        <td>
          <div style="font-weight:700;color:#0A1C3E;">${s.name}</div>
          <span class="status-pill ${s.role === 'validator' ? 'correction' : 'approved'}" style="font-size:0.72rem;margin-top:3px;">${roleLabel}</span>
        </td>
        <td>
          <div style="font-family:monospace;font-weight:700;color:#1A64F0;">${s.username}</div>
          <small style="color:#64748B;">Pass: ${s.password}</small>
        </td>
        <td style="font-size:0.82rem;max-width:220px;">${evNames.length ? evNames.join(', ') : '<span style="color:#8E9BAE;">None</span>'}</td>
        <td style="font-size:0.82rem;color:#475569;">${permSummary}</td>
        <td>
          <span class="status-pill ${s.status === 'active' ? 'active' : 'inactive'}">
            ${s.status === 'active' ? '● Active' : '○ Inactive'}
          </span>
        </td>
        <td>
          <div class="action-icons-row">
            <button class="btn-icon edit" onclick="openCreateStaffModal('${s.id}')" title="Edit Staff & Permissions" aria-label="Edit">${IndepIcons.edit}</button>
            <button class="btn-icon ${s.status === 'active' ? 'warn' : 'approve'}" onclick="toggleStaffStatus('${s.id}')" title="${s.status === 'active' ? 'Disable Account' : 'Enable Account'}" aria-label="Toggle Status">${IndepIcons.power}</button>
            <button class="btn-icon delete" onclick="deleteStaffUser('${s.id}')" title="Delete Staff Account" aria-label="Delete">${IndepIcons.delete}</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.toggleStaffRoleFields = function() {
  const role = document.getElementById('staffRole')?.value || 'validator';
  const valBox = document.getElementById('staffValidatorFields');
  const opBox = document.getElementById('staffOperatorFields');
  if (valBox) valBox.style.display = role === 'validator' ? 'block' : 'none';
  if (opBox) opBox.style.display = role === 'operator' ? 'block' : 'none';
};

window.openCreateStaffModal = function(staffId = null) {
  const modal = document.getElementById('createStaffModal');
  if (!modal) return;
  const events = IndepDataEngine.get('EVENTS') || [];
  const staffList = IndepDataEngine.get('STAFF_USERS') || [];
  const existing = staffId ? staffList.find(s => s.id === staffId) : null;

  document.getElementById('staffModalTitle').innerText = existing ? `Edit Staff — ${existing.name}` : 'Create Staff Account';
  const submitBtn = document.getElementById('staffModalSubmitBtn');
  if (submitBtn) submitBtn.innerText = existing ? 'Save Changes' : 'Create Staff Account';
  document.getElementById('editStaffId').value = existing ? existing.id : '';
  document.getElementById('staffName').value = existing ? existing.name : '';
  document.getElementById('staffRole').value = existing ? existing.role : 'validator';
  document.getElementById('staffUsername').value = existing ? existing.username : '';
  document.getElementById('staffPassword').value = existing ? existing.password : '';
  document.getElementById('staffDeskName').value = existing?.deskName || '';
  document.getElementById('staffAllowDownload').checked = existing ? existing.allowDownload !== false : true;

  const assignedEvs = existing ? (existing.assignedEvents || []) : events.map(e => e.id);
  const evContainer = document.getElementById('staffEventCheckboxes');
  if (evContainer) {
    evContainer.innerHTML = events.map(ev => `
      <label style="display:flex;align-items:center;gap:6px;font-size:0.82rem;cursor:pointer;">
        <input type="checkbox" class="staff-event-cb" value="${ev.id}" ${assignedEvs.includes(ev.id) ? 'checked' : ''}>
        <span>${ev.name}</span>
      </label>
    `).join('');
  }

  const assignedDocs = existing ? (existing.assignedDocTypes || ['all']) : ['audio', 'video', 'script', 'all'];
  document.querySelectorAll('.staff-doctype-cb').forEach(cb => {
    cb.checked = assignedDocs.includes(cb.value);
  });

  toggleStaffRoleFields();
  modal.classList.add('active');
};

window.closeCreateStaffModal = function() {
  document.getElementById('createStaffModal')?.classList.remove('active');
};

window.submitCreateStaff = function(e) {
  e.preventDefault();
  const editId = document.getElementById('editStaffId').value;
  const name = document.getElementById('staffName').value.trim();
  const role = document.getElementById('staffRole').value;
  const username = document.getElementById('staffUsername').value.trim().toLowerCase();
  const password = document.getElementById('staffPassword').value.trim();
  const deskName = document.getElementById('staffDeskName').value.trim();
  const allowDownload = document.getElementById('staffAllowDownload').checked;

  const assignedEvents = Array.from(document.querySelectorAll('.staff-event-cb:checked')).map(cb => cb.value);
  const assignedDocTypes = Array.from(document.querySelectorAll('.staff-doctype-cb:checked')).map(cb => cb.value);

  if (!name || !username || !password) {
    return IndepUI.toast('Name, username, and password are required.', 'error');
  }

  const staffList = IndepDataEngine.get('STAFF_USERS') || [];
  if (!editId && staffList.some(s => s.username.toLowerCase() === username)) {
    return IndepUI.toast(`Username "${username}" is already in use.`, 'error');
  }

  if (editId) {
    const target = staffList.find(s => s.id === editId);
    if (target) {
      target.name = name;
      target.role = role;
      target.username = username;
      target.password = password;
      target.assignedEvents = assignedEvents;
      target.assignedDocTypes = assignedDocTypes;
      target.allowDownload = allowDownload;
      target.deskName = deskName;
    }
    IndepDataEngine.logActivity(`Updated staff account: ${name} (${role})`, 'staff', 'Administrator', 'admin');
    IndepUI.toast(`Staff account "${name}" updated.`, 'success');
  } else {
    staffList.push({
      id: 'staff_' + Date.now(),
      username,
      password,
      name,
      role,
      status: 'active',
      assignedEvents,
      assignedDocTypes,
      allowDownload,
      deskName: deskName || 'Event Check-in Desk',
      createdAt: new Date().toISOString().split('T')[0]
    });
    IndepDataEngine.logActivity(`Created ${role} account: ${name} (${username})`, 'staff', 'Administrator', 'admin');
    IndepUI.toast(`Created ${role} account for ${name}!`, 'success');
  }

  IndepDataEngine.set('STAFF_USERS', staffList);
  closeCreateStaffModal();
  renderStaffModule();
};

window.toggleStaffStatus = function(staffId) {
  const staffList = IndepDataEngine.get('STAFF_USERS') || [];
  const s = staffList.find(item => item.id === staffId);
  if (s) {
    s.status = s.status === 'active' ? 'inactive' : 'active';
    IndepDataEngine.set('STAFF_USERS', staffList);
    IndepDataEngine.logActivity(`Staff ${s.name} status set to ${s.status}`, 'staff', 'Administrator', 'admin');
    renderStaffModule();
    IndepUI.toast(`${s.name} is now ${s.status}.`, 'info');
  }
};

window.deleteStaffUser = async function(staffId) {
  const ok = await IndepUI.confirm({ title: 'Remove Staff Account', message: 'Are you sure you want to delete this staff account?', confirmText: 'Delete', danger: true });
  if (!ok) return;
  let staffList = IndepDataEngine.get('STAFF_USERS') || [];
  staffList = staffList.filter(s => s.id !== staffId);
  IndepDataEngine.set('STAFF_USERS', staffList);
  renderStaffModule();
  IndepUI.toast('Staff account deleted.', 'info');
};

// -----------------------------------------------------------------------------
// 7. EVENT-WISE GALLERY MANAGEMENT
// -----------------------------------------------------------------------------
function renderGalleryModule() {
  const albums = (IndepDataEngine.get('GALLERY') || []).sort((a, b) => (a.displayOrder || 99) - (b.displayOrder || 99));
  const container = document.getElementById('galleryAlbumsAdminContainer');
  if (!container) return;

  if (albums.length === 0) {
    container.innerHTML = `<div class="ref-panel-box" style="text-align:center;color:#8E9BAE;padding:32px;">No event albums created yet. Click "+ Create Event Album" to begin.</div>`;
    return;
  }

  container.innerHTML = albums.map((alb, idx) => {
    const photos = alb.photos || [];
    const thumbsHtml = photos.map(p => `
      <div style="position:relative;width:110px;border-radius:12px;overflow:hidden;border:${alb.coverImage === p.src ? '2.5px solid #1A64F0' : '1px solid #E2ECF8'};background:#F8FAFD;flex-shrink:0;">
        <img src="${p.src}" style="width:100%;height:76px;object-fit:cover;display:block;">
        <div style="display:flex;justify-content:space-between;padding:4px 6px;font-size:0.68rem;background:#FFFFFF;">
          <button type="button" style="border:none;background:transparent;color:#1A64F0;font-weight:700;cursor:pointer;padding:0;" onclick="setAlbumCoverPhoto('${alb.id}','${p.id}')">${alb.coverImage === p.src ? '★ Cover' : 'Set Cover'}</button>
          <button type="button" style="border:none;background:transparent;color:#EF4444;font-weight:700;cursor:pointer;padding:0;" onclick="deletePhotoFromAlbum('${alb.id}','${p.id}')">✕</button>
        </div>
      </div>
    `).join('');

    return `
      <div class="ref-panel-box" style="padding:20px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
          <div style="display:flex;gap:14px;align-items:center;">
            <img src="${alb.coverImage || 'Img/landing_bg.jpeg'}" style="width:76px;height:58px;border-radius:12px;object-fit:cover;border:1px solid #E2ECF8;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="font-family:var(--font-display);font-size:1.12rem;font-weight:800;color:#0A1C3E;margin:0;">${alb.eventName}</h3>
                <span class="status-pill ${alb.published !== false ? 'approved' : 'inactive'}">${alb.published !== false ? 'Published' : 'Unpublished'}</span>
                <span class="status-pill correction">${photos.length} Photo${photos.length === 1 ? '' : 's'}</span>
                <span style="font-size:0.76rem;color:#64748B;font-weight:700;">Order #${alb.displayOrder || idx + 1}</span>
              </div>
              <p style="font-size:0.86rem;color:#5E718D;margin-top:4px;">${alb.description || 'No description provided.'}</p>
            </div>
          </div>

          <div class="action-icons-row">
            <button class="btn-icon view" onclick="addPhotosToAlbum('${alb.id}')" title="Upload More Photos" aria-label="Add Photos">${IndepIcons.camera}</button>
            <button class="btn-icon edit" onclick="editAlbumDetails('${alb.id}')" title="Edit Album Info & Order" aria-label="Edit Album">${IndepIcons.edit}</button>
            <button class="btn-icon ${alb.published !== false ? 'warn' : 'approve'}" onclick="toggleAlbumPublish('${alb.id}')" title="${alb.published !== false ? 'Unpublish Album' : 'Publish Album'}" aria-label="Toggle Publish">${IndepIcons.power}</button>
            <button class="btn-icon delete" onclick="deleteAlbum('${alb.id}')" title="Delete Album" aria-label="Delete Album">${IndepIcons.delete}</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;">
          ${thumbsHtml || '<div style="color:#8E9BAE;font-size:0.84rem;">No photos in this album yet.</div>'}
        </div>
      </div>
    `;
  }).join('');
}

window.openCreateAlbumModal = function() {
  const modal = document.getElementById('createAlbumModal');
  const select = document.getElementById('albumEventSelect');
  if (!modal || !select) return;

  const events = IndepDataEngine.get('EVENTS') || [];
  if (events.length === 0) {
    return IndepUI.toast('Please create at least one Event first before creating an Event Album.', 'warning', 'No Events Found');
  }
  select.innerHTML = events.map(e => `<option value="${e.id}" data-name="${e.name}">${e.name}</option>`).join('');
  modal.classList.add('active');
};

window.closeCreateAlbumModal = function() {
  document.getElementById('createAlbumModal')?.classList.remove('active');
};

async function uploadOrCompressGalleryPhoto(file) {
  try {
    const fd = new FormData();
    fd.append('folder', 'gallery');
    fd.append('file', file);
    const res = await fetch('api/upload.php?folder=gallery', { method: 'POST', body: fd });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const json = await res.json();
      if (json.success && json.url) return json.url;
    }
  } catch (err) {}
  return await IndepUI.readImageAsDataURL(file, 720);
}

window.submitCreateAlbum = async function(e) {
  e.preventDefault();
  const select = document.getElementById('albumEventSelect');
  const eventId = select.value;
  const eventName = select.options[select.selectedIndex]?.text || 'Festival Event';
  const displayOrder = parseInt(document.getElementById('albumDisplayOrder').value, 10) || 1;
  const description = document.getElementById('albumDescription').value.trim();
  const published = document.getElementById('albumPublished').checked;
  const allowDownload = document.getElementById('albumAllowDownload').checked;
  const filesInput = document.getElementById('albumPhotosInput');

  if (!filesInput.files || filesInput.files.length === 0) {
    return IndepUI.toast('Please select at least one photo to upload.', 'warning');
  }

  const photos = [];
  for (let i = 0; i < filesInput.files.length; i++) {
    const file = filesInput.files[i];
    try {
      const src = await uploadOrCompressGalleryPhoto(file);
      photos.push({
        id: 'p_' + Date.now() + '_' + i,
        src,
        caption: file.name.replace(/\.[^/.]+$/, ''),
        uploadedAt: new Date().toISOString().split('T')[0]
      });
    } catch (err) {
      // skip unreadable
    }
  }

  const albums = IndepDataEngine.get('GALLERY') || [];
  albums.push({
    id: 'alb_' + Date.now(),
    eventId,
    eventName,
    description: description || `Highlights from ${eventName}`,
    coverImage: photos[0]?.src || 'Img/landing_bg.jpeg',
    published,
    displayOrder,
    allowDownload,
    photos
  });

  IndepDataEngine.set('GALLERY', albums);
  IndepDataEngine.logActivity(`Created gallery album for "${eventName}" (${photos.length} photos)`, 'gallery', 'Administrator', 'admin');
  closeCreateAlbumModal();
  renderGalleryModule();
  IndepUI.toast(`Album "${eventName}" created with ${photos.length} photo(s)!`, 'success');
};

window.addPhotosToAlbum = function(albumId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.onchange = async () => {
    if (!input.files || input.files.length === 0) return;
    const albums = IndepDataEngine.get('GALLERY') || [];
    const alb = albums.find(a => a.id === albumId);
    if (!alb) return;
    if (!alb.photos) alb.photos = [];

    let added = 0;
    for (let i = 0; i < input.files.length; i++) {
      try {
        const src = await uploadOrCompressGalleryPhoto(input.files[i]);
        alb.photos.push({
          id: 'p_' + Date.now() + '_' + i,
          src,
          caption: input.files[i].name.replace(/\.[^/.]+$/, ''),
          uploadedAt: new Date().toISOString().split('T')[0]
        });
        added++;
      } catch (err) {}
    }

    if (!alb.coverImage && alb.photos[0]) alb.coverImage = alb.photos[0].src;
    IndepDataEngine.set('GALLERY', albums);
    IndepDataEngine.logActivity(`Added ${added} photo(s) to album "${alb.eventName}"`, 'gallery', 'Administrator', 'admin');
    renderGalleryModule();
    IndepUI.toast(`Uploaded ${added} photo(s) to ${alb.eventName}.`, 'success');
  };
  input.click();
};

window.setAlbumCoverPhoto = function(albumId, photoId) {
  const albums = IndepDataEngine.get('GALLERY') || [];
  const alb = albums.find(a => a.id === albumId);
  const photo = alb?.photos?.find(p => p.id === photoId);
  if (alb && photo) {
    alb.coverImage = photo.src;
    IndepDataEngine.set('GALLERY', albums);
    renderGalleryModule();
    IndepUI.toast('Album cover photo updated!', 'success');
  }
};

window.deletePhotoFromAlbum = function(albumId, photoId) {
  const albums = IndepDataEngine.get('GALLERY') || [];
  const alb = albums.find(a => a.id === albumId);
  if (!alb) return;
  alb.photos = (alb.photos || []).filter(p => p.id !== photoId);
  if (alb.photos.length > 0 && !alb.photos.some(p => p.src === alb.coverImage)) {
    alb.coverImage = alb.photos[0].src;
  }
  IndepDataEngine.set('GALLERY', albums);
  renderGalleryModule();
  IndepUI.toast('Photo removed from album.', 'info');
};

window.toggleAlbumPublish = function(albumId) {
  const albums = IndepDataEngine.get('GALLERY') || [];
  const alb = albums.find(a => a.id === albumId);
  if (alb) {
    alb.published = alb.published === false;
    IndepDataEngine.set('GALLERY', albums);
    IndepDataEngine.logActivity(`${alb.published ? 'Published' : 'Unpublished'} gallery album "${alb.eventName}"`, 'gallery', 'Administrator', 'admin');
    renderGalleryModule();
    IndepUI.toast(`Album "${alb.eventName}" is now ${alb.published ? 'Published' : 'Unpublished'}.`, 'info');
  }
};

window.editAlbumDetails = async function(albumId) {
  const albums = IndepDataEngine.get('GALLERY') || [];
  const alb = albums.find(a => a.id === albumId);
  if (!alb) return;

  const res = await IndepUI.formModal({
    title: `Edit Album — ${alb.eventName}`,
    fields: [
      { name: 'description', label: 'Album Description', type: 'textarea', value: alb.description || '', required: true },
      { name: 'displayOrder', label: 'Display Order', type: 'number', value: String(alb.displayOrder || 1), required: true }
    ],
    submitText: 'Update Album'
  });
  if (!res) return;

  alb.description = res.description;
  alb.displayOrder = parseInt(res.displayOrder, 10) || 1;
  IndepDataEngine.set('GALLERY', albums);
  renderGalleryModule();
  IndepUI.toast('Album details updated.', 'success');
};

window.deleteAlbum = async function(albumId) {
  const ok = await IndepUI.confirm({ title: 'Delete Event Album', message: 'Are you sure you want to delete this entire album and its photos?', confirmText: 'Delete Album', danger: true });
  if (!ok) return;
  let albums = IndepDataEngine.get('GALLERY') || [];
  albums = albums.filter(a => a.id !== albumId);
  IndepDataEngine.set('GALLERY', albums);
  renderGalleryModule();
  IndepUI.toast('Album deleted.', 'info');
};

// -----------------------------------------------------------------------------
// 8. REPORTS & ANALYTICS
// -----------------------------------------------------------------------------
function renderReportsModule() {
  const sel = document.getElementById('repEventSummarySelect');
  if (!sel) return;

  const events = (IndepDataEngine.get('EVENTS') || []).filter(e => (e.status || 'active') === 'active');
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const prevVal = sel.value;

  sel.innerHTML = '<option value="">-- Select Event --</option>' + events.map(ev => {
    const evAttCount = attendance.filter(a => a.eventId === ev.id || (!a.eventId && a.eventName === ev.name)).length;
    const tag = evAttCount > 0 ? `✓ Attendance Marked (${evAttCount})` : 'Pending Attendance';
    return `<option value="${ev.id}">${ev.name} — ${tag}</option>`;
  }).join('');

  if (prevVal && events.some(e => e.id === prevVal)) {
    sel.value = prevVal;
  } else {
    const firstMarked = events.find(ev => attendance.some(a => a.eventId === ev.id || (!a.eventId && a.eventName === ev.name)));
    if (firstMarked) sel.value = firstMarked.id;
  }

  renderEventWiseSummaryReport();
}

function buildEventWiseSummaryReportData(eventId) {
  const events = IndepDataEngine.get('EVENTS') || [];
  const ev = events.find(e => e.id === eventId);
  if (!ev) return null;

  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const eventAtt = attendance.filter(a => a.eventId === ev.id || (!a.eventId && a.eventName === ev.name));
  const hasAttendanceMarked = eventAtt.length > 0;

  if (!hasAttendanceMarked) {
    return {
      event: ev,
      hasAttendanceMarked: false,
      dateTimeText: [ev.date, ev.time].filter(Boolean).join(' • ') || '—',
      rows: [],
      summary: { present: 0, absent: 0, total: 0 }
    };
  }

  const parseLotNum = lot => {
    const m = String(lot || '').match(/\d+/);
    return m ? parseInt(m[0], 10) : 999999;
  };

  const rows = [];
  regs.forEach(r => {
    if (r.eventId !== ev.id && r.eventName !== ev.name) return;

    const rawLot = r.lotNumber || (IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(r.departmentId, ev.id) : '') || '';
    const lotStr = (rawLot && rawLot !== 'NP') ? String(rawLot) : '';

    const members = [];
    if (r.type === 'Individual' && r.participant) {
      members.push({
        name: r.participant.name || 'Participant',
        rollNo: (r.participant.rollNo || r.participant.roll || 'N/A').toUpperCase(),
        operatorRemark: r.participant.operatorRemark || null
      });
    } else {
      const list = r.members || r.participants || [];
      list.forEach(m => {
        members.push({
          name: m.name || 'Member',
          rollNo: (m.rollNo || m.roll || 'N/A').toUpperCase(),
          operatorRemark: m.operatorRemark || null
        });
      });
    }
    if (Array.isArray(r.accompanists)) {
      r.accompanists.forEach(acc => {
        members.push({
          name: acc.name || 'Accompanist',
          rollNo: (acc.rollNo || acc.roll || 'ACCOMP').toUpperCase(),
          operatorRemark: acc.operatorRemark || null
        });
      });
    }

    members.forEach(m => {
      const attRec = eventAtt.find(a =>
        (!a.registrationId || a.registrationId === r.id) &&
        String(a.rollNo || '').toUpperCase() === m.rollNo &&
        (!a.participantName || a.participantName === m.name)
      ) || eventAtt.find(a =>
        (!a.registrationId || a.registrationId === r.id) &&
        String(a.rollNo || '').toUpperCase() === m.rollNo
      );

      const status = attRec
        ? (String(attRec.status || 'Present').toLowerCase() === 'absent' ? 'Absent' : 'Present')
        : 'Absent';

      let remark = '';
      if (attRec && attRec.remarkType) {
        remark = attRec.remarkNote ? `${attRec.remarkType} — ${attRec.remarkNote}` : attRec.remarkType;
      } else if (m.operatorRemark && m.operatorRemark.type) {
        remark = m.operatorRemark.note ? `${m.operatorRemark.type} — ${m.operatorRemark.note}` : m.operatorRemark.type;
      }

      rows.push({
        lotNumber: lotStr,
        lotSort: parseLotNum(lotStr),
        participantName: m.name,
        registerNumber: m.rollNo,
        department: r.departmentName || '',
        status,
        remarks: remark
      });
    });
  });

  rows.sort((a, b) => {
    if (a.lotSort !== b.lotSort) return a.lotSort - b.lotSort;
    const deptCmp = a.department.localeCompare(b.department);
    return deptCmp !== 0 ? deptCmp : a.participantName.localeCompare(b.participantName);
  });

  const present = rows.filter(r => r.status === 'Present').length;
  const absent = rows.filter(r => r.status === 'Absent').length;

  return {
    event: ev,
    hasAttendanceMarked: true,
    dateTimeText: [ev.date, ev.time].filter(Boolean).join(' • ') || '—',
    rows,
    summary: { present, absent, total: rows.length }
  };
}

window.renderEventWiseSummaryReport = function() {
  const sel = document.getElementById('repEventSummarySelect');
  const notice = document.getElementById('repEventSummaryNotice');
  const wrap = document.getElementById('repEventSummaryPreviewWrap');
  const meta = document.getElementById('repEventSummaryMeta');
  const tbody = document.getElementById('repEventSummaryBody');
  const totals = document.getElementById('repEventSummaryTotals');
  const btns = ['btnExportEvSumExcel', 'btnExportEvSumCsv', 'btnExportEvSumPdf'].map(id => document.getElementById(id));

  if (!sel || !notice || !wrap) return;

  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const data = sel.value ? buildEventWiseSummaryReportData(sel.value) : null;

  if (!data) {
    notice.style.display = 'block';
    notice.innerHTML = 'Select an event above to view or export its Event-Wise Summary Report.';
    wrap.style.display = 'none';
    btns.forEach(b => { if (b) b.disabled = true; });
    return;
  }

  if (!data.hasAttendanceMarked) {
    notice.style.display = 'block';
    notice.innerHTML = `Attendance has not been marked for <strong>${esc(data.event.name)}</strong> yet. This report is only generated after attendance is marked.`;
    wrap.style.display = 'none';
    btns.forEach(b => { if (b) b.disabled = true; });
    return;
  }

  notice.style.display = 'none';
  wrap.style.display = 'block';
  btns.forEach(b => { if (b) b.disabled = false; });

  if (meta) {
    meta.innerHTML = `
      <div><strong>INDEP - 2026</strong> &nbsp;|&nbsp; <strong>Event:</strong> ${esc(data.event.name)}</div>
      <div><strong>Date &amp; Time:</strong> ${esc(data.dateTimeText)}</div>
    `;
  }

  if (tbody) {
    tbody.innerHTML = data.rows.length === 0
      ? `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No registered participants found for this event.</td></tr>`
      : data.rows.map(r => `
          <tr>
            <td><strong>${esc(r.lotNumber || '—')}</strong></td>
            <td><strong>${esc(r.participantName)}</strong></td>
            <td style="font-family:monospace;">${esc(r.registerNumber)}</td>
            <td>${esc(r.department)}</td>
            <td><span class="status-pill ${r.status === 'Present' ? 'approved' : 'rejected'}">${esc(r.status)}</span></td>
            <td>${esc(r.remarks || '—')}</td>
          </tr>
        `).join('');
  }

  if (totals) {
    totals.innerHTML = `
      <table class="portal-data-table" style="margin:0;">
        <thead><tr><th colspan="2" style="text-align:center;">Summary</th></tr></thead>
        <tbody>
          <tr><td><strong>Present</strong></td><td style="text-align:right;font-weight:800;color:#059669;">${data.summary.present}</td></tr>
          <tr><td><strong>Absent</strong></td><td style="text-align:right;font-weight:800;color:#DC2626;">${data.summary.absent}</td></tr>
          <tr style="background:#F8FAFD;"><td><strong>Total</strong></td><td style="text-align:right;font-weight:800;color:#0A1C3E;">${data.summary.total}</td></tr>
        </tbody>
      </table>
    `;
  }
};

window.exportEventWiseSummaryReport = function(format) {
  const sel = document.getElementById('repEventSummarySelect');
  const eventId = sel ? sel.value : '';
  if (!eventId) return IndepUI.toast('Please select an event first.', 'warning');

  const data = buildEventWiseSummaryReportData(eventId);
  if (!data) return IndepUI.toast('Selected event not found.', 'error');
  if (!data.hasAttendanceMarked) {
    return IndepUI.toast('Report can only be generated after attendance is marked for this event.', 'warning');
  }

  const safeSlug = data.event.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  if (format === 'excel') {
    const rowsHtml = data.rows.map(r => `
      <tr>
        <td style="text-align:center;">${esc(r.lotNumber)}</td>
        <td>${esc(r.participantName)}</td>
        <td>${esc(r.registerNumber)}</td>
        <td>${esc(r.department)}</td>
        <td style="text-align:center;">${esc(r.status)}</td>
        <td>${esc(r.remarks)}</td>
      </tr>
    `).join('');

    const xlsHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"><style>
        table { border-collapse: collapse; font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        th, td { border: 1px solid #000000; padding: 6px 10px; }
        .title { font-size: 14pt; font-weight: bold; text-align: center; background: #E2ECF8; }
        .meta { font-weight: bold; background: #F8FAFD; }
        .hdr { font-weight: bold; background: #0A1C3E; color: #FFFFFF; text-align: center; }
        .sumhdr { font-weight: bold; text-align: center; background: #E2ECF8; }
      </style></head>
      <body>
        <table>
          <tr><th colspan="6" class="title">INDEP - 2026</th></tr>
          <tr>
            <td colspan="3" class="meta">Event: ${esc(data.event.name)}</td>
            <td class="meta"></td>
            <td colspan="2" class="meta">Date &amp; Time: ${esc(data.dateTimeText)}</td>
          </tr>
          <tr>
            <th class="hdr">Lot Number</th>
            <th class="hdr">Participant Name</th>
            <th class="hdr">Register Number</th>
            <th class="hdr">Department</th>
            <th class="hdr">Status</th>
            <th class="hdr">Remarks</th>
          </tr>
          ${rowsHtml}
          <tr><td colspan="6" style="border:none;"></td></tr>
          <tr><td></td><td colspan="3" class="sumhdr">Summary</td><td colspan="2" style="border:none;"></td></tr>
          <tr><td></td><td colspan="2">Present</td><td style="text-align:center;font-weight:bold;">${data.summary.present}</td><td colspan="2" style="border:none;"></td></tr>
          <tr><td></td><td colspan="2">Absent</td><td style="text-align:center;font-weight:bold;">${data.summary.absent}</td><td colspan="2" style="border:none;"></td></tr>
          <tr><td></td><td colspan="2"><strong>Total</strong></td><td style="text-align:center;font-weight:bold;">${data.summary.total}</td><td colspan="2" style="border:none;"></td></tr>
        </table>
      </body>
      </html>
    `;
    downloadDataFile(xlsHtml, `indep2026-${safeSlug}-summary-report.xls`, 'application/vnd.ms-excel;charset=utf-8;');
    IndepUI.toast('Event-Wise Summary Report exported as Excel!', 'success');
    return;
  }

  if (format === 'csv') {
    const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      [csvEsc('INDEP - 2026')].join(','),
      [csvEsc(`Event: ${data.event.name}`), '', '', '', csvEsc(`Date & Time: ${data.dateTimeText}`)].join(','),
      ['Lot Number', 'Participant Name', 'Register Number', 'Department', 'Status', 'Remarks'].map(csvEsc).join(',')
    ];
    data.rows.forEach(r => {
      lines.push([r.lotNumber, r.participantName, r.registerNumber, r.department, r.status, r.remarks].map(csvEsc).join(','));
    });
    lines.push('');
    lines.push(['', csvEsc('Summary')].join(','));
    lines.push(['', csvEsc('Present'), '', data.summary.present].join(','));
    lines.push(['', csvEsc('Absent'), '', data.summary.absent].join(','));
    lines.push(['', csvEsc('Total'), '', data.summary.total].join(','));
    downloadDataFile(lines.join('\n'), `indep2026-${safeSlug}-summary-report.csv`, 'text/csv;charset=utf-8;');
    IndepUI.toast('Event-Wise Summary Report exported as CSV!', 'success');
    return;
  }

  // Print / PDF
  const w = window.open('', '_blank', 'width=960,height=720');
  if (!w) return IndepUI.toast('Please allow pop-ups to print the PDF report.', 'warning');
  const rowsHtml = data.rows.map(r => `
    <tr>
      <td style="text-align:center;">${esc(r.lotNumber || '—')}</td>
      <td>${esc(r.participantName)}</td>
      <td style="font-family:monospace;">${esc(r.registerNumber)}</td>
      <td>${esc(r.department)}</td>
      <td style="text-align:center;font-weight:700;color:${r.status === 'Present' ? '#059669' : '#DC2626'};">${esc(r.status)}</td>
      <td>${esc(r.remarks || '—')}</td>
    </tr>
  `).join('');

  w.document.write(`<!DOCTYPE html><html><head><title>INDEP - 2026 | ${esc(data.event.name)} Summary Report</title>
    <style>
      body { font-family: Arial, sans-serif; color: #0A1C3E; padding: 24px; }
      h1 { text-align: center; margin: 0 0 6px; font-size: 20px; }
      .meta { display: flex; justify-content: space-between; background: #F4F7FC; border: 1px solid #CBD5E1; padding: 10px 14px; margin-bottom: 14px; font-size: 13px; font-weight: 700; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid #CBD5E1; padding: 7px 9px; text-align: left; }
      th { background: #0A1C3E; color: #FFF; }
      .summary-table { width: 280px; margin-top: 18px; }
      .summary-table th { background: #E2ECF8; color: #0A1C3E; text-align: center; }
      .footer { margin-top: 24px; text-align: center; font-size: 11px; color: #64748B; }
    </style>
  </head><body>
    <h1>INDEP - 2026</h1>
    <div class="meta">
      <div>Event: ${esc(data.event.name)}</div>
      <div>Date &amp; Time: ${esc(data.dateTimeText)}</div>
    </div>
    <table>
      <thead><tr><th>Lot Number</th><th>Participant Name</th><th>Register Number</th><th>Department</th><th>Status</th><th>Remarks</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <table class="summary-table">
      <thead><tr><th colspan="2">Summary</th></tr></thead>
      <tbody>
        <tr><td>Present</td><td style="text-align:right;font-weight:700;">${data.summary.present}</td></tr>
        <tr><td>Absent</td><td style="text-align:right;font-weight:700;">${data.summary.absent}</td></tr>
        <tr><td><strong>Total</strong></td><td style="text-align:right;font-weight:700;">${data.summary.total}</td></tr>
      </tbody>
    </table>
    <div class="footer">Developed by FrontierWox Tech Private Limited</div>
    <script>window.onload = () => { window.print(); };</script>
  </body></html>`);
  w.document.close();
};

window.exportFestivalReport = function(format, reportType) {
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  if (format === 'csv') {
    const lines = [['RegistrationID', 'EventName', 'Department', 'LotNo', 'Type', 'ParticipantsCount', 'ParticipantNames', 'RollNumbers', 'Status'].join(',')];
    regs.forEach(r => {
      const pList = r.participants || r.members || (r.participant ? [r.participant] : []);
      const names = pList.map(p => p.name || '').filter(Boolean).join('; ');
      const rolls = pList.map(p => p.rollNo || p.roll || '').filter(Boolean).join('; ');
      const lot = r.lotNumber || (IndepDataEngine.getPresetLot ? IndepDataEngine.getPresetLot(r.departmentId, r.eventId) : '') || '';
      lines.push([
        csvEsc(r.id),
        csvEsc(r.eventName),
        csvEsc(r.departmentName),
        csvEsc(lot === 'NP' ? '' : lot),
        csvEsc(r.type),
        pList.length,
        csvEsc(names),
        csvEsc(rolls),
        csvEsc(r.status)
      ].join(','));
    });
    downloadDataFile(lines.join('\n'), `${reportType}_report.csv`, 'text/csv;charset=utf-8;');
  } else {
    let content = `INDEP 2026 - ${reportType.toUpperCase()} REPORT\nGenerated At: ${new Date().toLocaleString()}\n\n`;
    regs.forEach((r, idx) => {
      content += `${idx + 1}. [${r.id}] ${r.eventName} (Lot: ${r.lotNumber || '—'}) - ${r.departmentName} (${r.type}) -> Status: ${r.status}\n`;
    });
    downloadDataFile(content, `${reportType}_report.txt`, 'text/plain');
  }

  IndepUI.toast(`Report exported in ${format.toUpperCase()} format!`, 'success');
};

function downloadDataFile(data, filename, type) {
  const blob = new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// -----------------------------------------------------------------------------
// 9. WEBSITE & SYSTEM SETTINGS + DEVELOPER MODE
// -----------------------------------------------------------------------------
function renderDeveloperModeState() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const isDev = Boolean(settings.developerMode);
  const banner = document.getElementById('adminDevModeBanner');
  const badge = document.getElementById('devModeStatusBadge');
  const btn = document.getElementById('btnToggleDevMode');

  if (banner) banner.style.display = isDev ? 'flex' : 'none';
  if (badge) {
    badge.innerText = isDev ? 'Enabled (Logins Restricted)' : 'Disabled';
    badge.className = `status-pill ${isDev ? 'rejected' : 'approved'}`;
  }
  if (btn) {
    btn.innerText = isDev ? 'Disable Developer Mode' : 'Enable Developer Mode';
    btn.style.background = isDev ? 'linear-gradient(135deg,#EF4444,#DC2626)' : '';
  }
}

window.toggleDeveloperMode = function(forceVal = null) {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  settings.developerMode = forceVal !== null ? Boolean(forceVal) : !Boolean(settings.developerMode);
  IndepDataEngine.set('SETTINGS', settings);
  IndepDataEngine.logActivity(
    `Developer Mode ${settings.developerMode ? 'ENABLED (non-admin logins blocked)' : 'DISABLED (all logins active)'}`,
    'settings',
    'Administrator',
    'admin'
  );
  renderDeveloperModeState();
  IndepUI.toast(
    settings.developerMode
      ? 'Developer Mode ENABLED. Department, Validator & Operator logins are now blocked.'
      : 'Developer Mode DISABLED. All portal logins are active.',
    settings.developerMode ? 'warning' : 'success',
    'Developer Mode'
  );
};

window.toggleFirstLoginSetup = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  settings.requireFirstLoginSetup = !Boolean(settings.requireFirstLoginSetup);
  IndepDataEngine.set('SETTINGS', settings);
  IndepDataEngine.logActivity(
    `First-Login Department Setup Popup ${settings.requireFirstLoginSetup ? 'ENABLED' : 'DISABLED'}`,
    'settings',
    'Administrator',
    'admin'
  );
  renderFirstLoginSetupState();
  IndepUI.toast(
    settings.requireFirstLoginSetup
      ? 'First-Login Setup Popup ENABLED for departments.'
      : 'First-Login Setup Popup DISABLED.',
    settings.requireFirstLoginSetup ? 'info' : 'success'
  );
};

function renderFirstLoginSetupState() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const enabled = Boolean(settings.requireFirstLoginSetup);
  const badge = document.getElementById('firstLoginSetupBadge');
  const btn = document.getElementById('btnToggleFirstLoginSetup');
  if (badge) {
    badge.innerText = enabled ? 'Enabled' : 'Disabled';
    badge.className = `status-pill ${enabled ? 'approved' : 'rejected'}`;
  }
  if (btn) {
    btn.innerText = enabled ? 'Disable Setup Popup' : 'Enable Setup Popup';
  }
}

function renderSettingsModule() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const festTitle = document.getElementById('settingFestTitle') || document.getElementById('setFestTitle');
  const festTagline = document.getElementById('settingFestTagline') || document.getElementById('setFestTagline');
  const maxEvents = document.getElementById('settingMaxEvents') || document.getElementById('setMaxEventsStudent');
  const maxTeams = document.getElementById('settingMaxTeams') || document.getElementById('setMaxTeamsDept');
  const sysStatus = document.getElementById('settingSysStatus');
  const adminUserIdEl = document.getElementById('settingAdminUserId');

  if (festTitle) festTitle.value = settings.festivalTitle || 'INDEP 2026';
  if (festTagline) festTagline.value = settings.tagline || 'Where Talent Meets Celebration';
  if (maxEvents) maxEvents.value = settings.maxEventsPerStudent || 4;
  if (maxTeams) maxTeams.value = settings.maxTeamsPerEventPerDept || 1;
  if (sysStatus) sysStatus.value = settings.registrationLocked ? 'closed' : (settings.systemStatus || 'open');
  if (adminUserIdEl) adminUserIdEl.value = settings.adminUsername || 'admin';
  ['settingAdminCurPass', 'settingAdminNewPass', 'settingAdminConfirmPass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  renderDeveloperModeState();
  renderFirstLoginSetupState();
  loadBackupStorageStatus();
}

window.loadBackupStorageStatus = async function() {
  const box = document.getElementById('backupStorageStatusText');
  if (!box) return;
  try {
    const res = await fetch('api/backup.php?action=status', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const d = await res.json();
      if (d.success) {
        const freeGb = d.disk_free_mb !== null ? (d.disk_free_mb / 1024).toFixed(2) + ' GB free' : 'Available';
        box.innerHTML = `<strong>cPanel Storage:</strong> ${freeGb} &nbsp;|&nbsp; <strong>Uploads Used:</strong> ${d.uploads_mb} MB &nbsp;|&nbsp; <strong>Auto-Backups:</strong> ${d.backup_count} file(s) (Latest: ${d.latest_backup || 'Pending'})`;
        return;
      }
    }
  } catch (err) {}
  box.innerHTML = '<strong>Local Preview Mode:</strong> Daily auto-backup runs automatically on your live cPanel PHP/MySQL server. You can download a full JSON backup below.';
};

window.runServerBackupNow = async function() {
  try {
    const res = await fetch('api/backup.php?action=run', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const d = await res.json();
      if (d.success) {
        loadBackupStorageStatus();
        return IndepUI.toast(`Auto-backup created: ${d.backup_file}`, 'success');
      }
    }
  } catch (err) {}
  IndepUI.toast('Server auto-backup requires the live PHP/MySQL host. Use "Download Full Backup" for local export.', 'info');
};

window.checkDbConnectionAndSync = async function() {
  const box = document.getElementById('backupStorageStatusText');
  try {
    const res = await fetch('api/sync.php?action=health', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const d = await res.json();
      if (d.success && d.connected) {
        await IndepDataEngine.syncFromServer();
        const c = d.counts || {};
        const summary = `MySQL Connected (${d.database}) — Depts: ${c.DEPARTMENTS ?? 0}, Events: ${c.EVENTS ?? 0}, Regs: ${c.REGISTRATIONS ?? 0}, Submissions: ${c.SUBMISSIONS ?? 0}, Attendance: ${c.ATTENDANCE ?? 0}, Logs: ${c.ACTIVITIES ?? 0}`;
        if (box) box.innerHTML = `<strong>DB Health:</strong> ${summary}`;
        return IndepUI.toast(summary, 'success', 'Database Synced');
      }
    }
  } catch (err) {}
  IndepUI.toast('Live PHP/MySQL endpoint not reachable in this preview environment.', 'warning');
};

window.recoverServerDataNow = async function() {
  const box = document.getElementById('backupStorageStatusText');
  try {
    const res = await fetch('api/sync.php?action=recover_data', { method: 'POST', cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const d = await res.json();
      if (d.success) {
        await IndepDataEngine.syncFromServer();
        loadBackupStorageStatus();
        const msg = `Recovery complete: +${d.recovered_submissions} submissions (${d.orphan_files_recovered} from disk uploads), +${d.recovered_activities} activity logs across ${d.backups_scanned} backup(s). Total Submissions: ${d.total_submissions}.`;
        if (box) box.innerHTML = `<strong>Recovery Result:</strong> ${msg}`;
        return IndepUI.toast(msg, 'success', 'Data Recovery Complete');
      }
    }
  } catch (err) {}
  IndepUI.toast('Server data recovery requires the live PHP/MySQL host.', 'warning');
};

window.viewDatabaseAuditLogs = async function() {
  try {
    const res = await fetch('api/sync.php?action=db_logs', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const d = await res.json();
      if (d.success && Array.isArray(d.logs)) {
        const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const rows = d.logs.length > 0
          ? d.logs.map(l => `
              <tr>
                <td style="white-space:nowrap;font-size:0.78rem;color:#64748B;">${esc(l.created_at)}</td>
                <td><span class="status-pill approved" style="font-size:0.72rem;">${esc(l.action_type)}</span></td>
                <td style="font-weight:700;font-size:0.8rem;">${esc(l.collection_key || '—')}</td>
                <td style="font-size:0.78rem;">${esc(l.actor || '—')}<br><small style="color:#8E9BAE;">${esc(l.ip_address || '')}</small></td>
                <td style="font-size:0.8rem;">${esc(l.details || '')}</td>
              </tr>`).join('')
          : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#8E9BAE;">No database audit logs recorded yet.</td></tr>';
        const modal = document.createElement('div');
        modal.className = 'portal-modal-backdrop active';
        modal.innerHTML = `
          <div class="portal-modal-card" style="max-width:860px;width:95%;max-height:85vh;display:flex;flex-direction:column;">
            <div class="portal-modal-header">
              <h3 style="margin:0;font-family:var(--font-display);font-size:1.2rem;color:#0A1C3E;">MySQL Database Audit Logs (Latest 150)</h3>
              <button type="button" style="border:none;background:transparent;font-size:1.3rem;cursor:pointer;" onclick="this.closest('.portal-modal-backdrop').remove()">✕</button>
            </div>
            <div style="overflow:auto;flex:1;margin-top:10px;">
              <table class="portal-data-table">
                <thead><tr><th>Time</th><th>Action</th><th>Table / Key</th><th>Actor / IP</th><th>Details</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          </div>`;
        document.body.appendChild(modal);
        return;
      }
    }
  } catch (err) {}
  IndepUI.toast('MySQL DB audit log viewer requires the live PHP/MySQL host.', 'info');
};

window.downloadFullBackup = function() {
  if (IndepDataEngine._dbConnected) {
    window.location.href = 'api/backup.php?action=download';
    return;
  }
  const keys = ['DEPARTMENTS', 'EVENTS', 'REGISTRATIONS', 'SUBMISSIONS', 'ANNOUNCEMENTS', 'GALLERY', 'STAFF_USERS', 'ATTENDANCE', 'NOTIFICATIONS', 'ACTIVITIES', 'SETTINGS'];
  const collections = {};
  keys.forEach(k => { collections[k] = IndepDataEngine.get(k); });
  const blob = new Blob([JSON.stringify({ generated_at: new Date().toISOString(), collections }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `indep2026-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  IndepUI.toast('Full JSON backup downloaded!', 'success');
};

window.saveWebsiteSettings = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const festTitle = document.getElementById('settingFestTitle') || document.getElementById('setFestTitle');
  const festTagline = document.getElementById('settingFestTagline') || document.getElementById('setFestTagline');

  if (festTitle) settings.festivalTitle = festTitle.value.trim();
  if (festTagline) settings.tagline = festTagline.value.trim();

  IndepDataEngine.set('SETTINGS', settings);
  IndepDataEngine.logActivity('Admin updated website branding content', 'settings', 'Administrator', 'admin');
  IndepUI.toast('Website branding settings updated successfully!', 'success');
};

window.saveRuleSettings = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const maxEvents = document.getElementById('settingMaxEvents') || document.getElementById('setMaxEventsStudent');
  const maxTeams = document.getElementById('settingMaxTeams') || document.getElementById('setMaxTeamsDept');
  const sysStatus = document.getElementById('settingSysStatus');

  if (maxEvents) settings.maxEventsPerStudent = parseInt(maxEvents.value, 10) || 4;
  if (maxTeams) settings.maxTeamsPerEventPerDept = parseInt(maxTeams.value, 10) || 1;
  if (sysStatus) {
    settings.systemStatus = sysStatus.value;
    settings.registrationLocked = sysStatus.value === 'closed';
  }

  IndepDataEngine.set('SETTINGS', settings);
  IndepDataEngine.logActivity(
    settings.registrationLocked ? 'Admin froze/locked all event registrations' : 'Admin updated festival registration rule limits (Registrations Open)',
    'settings',
    'Administrator',
    'admin'
  );
  IndepUI.toast(settings.registrationLocked ? 'Rules saved — Registrations are now FROZEN.' : 'Festival registration rules saved successfully!', 'success');
};

window.saveAdminCredentials = function() {
  const settings = IndepDataEngine.get('SETTINGS') || {};
  const currentUserId = String(settings.adminUsername || 'admin').trim();
  const currentPass = String(settings.adminPassword || 'indep@2026').trim();

  const newUserId = (document.getElementById('settingAdminUserId')?.value || '').trim();
  const curPassInput = (document.getElementById('settingAdminCurPass')?.value || '').trim();
  const newPass = (document.getElementById('settingAdminNewPass')?.value || '').trim();
  const confirmPass = (document.getElementById('settingAdminConfirmPass')?.value || '').trim();

  if (!newUserId || /\s/.test(newUserId)) {
    return IndepUI.toast('Please enter a valid Admin User ID without spaces.', 'error');
  }
  if (curPassInput !== currentPass) {
    return IndepUI.toast('Current password is incorrect.', 'error');
  }
  if (newPass) {
    if (newPass.length < 6) {
      return IndepUI.toast('New password must be at least 6 characters long.', 'warning');
    }
    if (newPass !== confirmPass) {
      return IndepUI.toast('New password and confirmation do not match.', 'error');
    }
  } else if (newUserId.toLowerCase() === currentUserId.toLowerCase()) {
    return IndepUI.toast('Enter a new User ID or a new password to update.', 'warning');
  }

  settings.adminUsername = newUserId;
  if (newPass) settings.adminPassword = newPass;
  IndepDataEngine.set('SETTINGS', settings);

  const curUser = IndepDataEngine.getCurrentUser();
  if (curUser && curUser.role === 'admin') {
    curUser.username = newUserId;
    IndepDataEngine.setCurrentUser(curUser);
  }

  ['settingAdminCurPass', 'settingAdminNewPass', 'settingAdminConfirmPass'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  IndepDataEngine.logActivity(`Admin updated login credentials (User ID: ${newUserId})`, 'security', 'Administrator', 'admin');
  IndepUI.toast('Admin User ID & Password updated! Use the new credentials on your next login.', 'success');
};

function parseLotSortValue(lotNo) {
  const raw = String(lotNo || '').trim();
  if (!raw || raw === '—') return [999999, 'zzz'];
  const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  return [isNaN(num) ? 999998 : num, raw.toLowerCase()];
}

window.printStageCallSheet = function() {
  const eventFilter = document.getElementById('regEventFilter')?.value || 'all';
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];

  const list = regs.filter(r => eventFilter === 'all' || r.eventId === eventFilter || r.eventName === eventFilter);
  if (list.length === 0) {
    return IndepUI.toast('No registrations found for the selected event filter.', 'warning');
  }

  const attMap = {};
  attendance.forEach(a => { if (a.registrationId) attMap[a.registrationId] = a.status || 'Checked In'; });

  list.sort((a, b) => {
    const evCmp = String(a.eventName || '').localeCompare(String(b.eventName || ''));
    if (evCmp !== 0) return evCmp;
    const [na, sa] = parseLotSortValue(a.lotNumber);
    const [nb, sb] = parseLotSortValue(b.lotNumber);
    return na !== nb ? na - nb : sa.localeCompare(sb);
  });

  const evObj = eventFilter !== 'all' ? events.find(e => e.id === eventFilter || e.name === eventFilter) : null;
  const titleText = evObj ? `${evObj.name} — Stage Call Sheet` : 'INDEP 2026 — Master Stage Call Sheet';
  const subText = evObj ? `${evObj.date || ''} • ${evObj.time || ''} • ${evObj.venue || ''}` : `All Filtered Events (${list.length} entries)`;

  const rowsHtml = list.map((r, idx) => {
    const lot = r.lotNumber ? `Lot ${r.lotNumber}` : '—';
    let participantsHtml = '';
    let accHtml = '—';
    if (r.type === 'Individual') {
      const p = r.participant || {};
      participantsHtml = `<strong>${p.name || '—'}</strong> <small>(${p.rollNo || '—'})</small>`;
    } else {
      const members = r.members || [];
      const regMem = members.filter(m => m.role !== 'Accompanist');
      const accMem = members.filter(m => m.role === 'Accompanist');
      participantsHtml = `<strong>${r.teamName || 'Team'}</strong><br><small>${regMem.map(m => `${m.name} (${m.rollNo})${m.role === 'Leader' ? ' [L]' : ''}`).join(', ')}</small>`;
      if (accMem.length > 0) accHtml = accMem.map(m => `${m.name} (${m.rollNo})`).join(', ');
    }
    const checkStatus = attMap[r.id] || 'Pending';
    return `
      <tr>
        <td style="font-weight:800;white-space:nowrap;">${lot}</td>
        <td>${r.eventName || '—'}</td>
        <td>${r.departmentName || '—'}</td>
        <td>${participantsHtml}</td>
        <td>${accHtml}</td>
        <td>${checkStatus}</td>
        <td style="width:90px;"></td>
      </tr>
    `;
  }).join('');

  const w = window.open('', '_blank', 'width=1000,height=720');
  if (!w) return IndepUI.toast('Please allow pop-ups to print the stage sheet.', 'warning');
  w.document.write(`<!DOCTYPE html><html><head><title>${titleText}</title>
    <style>
      body{font-family:Arial,sans-serif;color:#0F172A;padding:20px;font-size:12px;}
      h1{font-size:18px;margin:0 0 4px;} .sub{color:#475569;margin-bottom:14px;font-size:12px;}
      table{width:100%;border-collapse:collapse;} th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:top;}
      th{background:#0A1C3E;color:#fff;font-size:11px;} tr:nth-child(even) td{background:#F8FAFC;}
      @media print{body{padding:0;}}
    </style></head><body>
    <h1>${titleText}</h1>
    <div class="sub">${subText} • Generated: ${new Date().toLocaleString()}</div>
    <table><thead><tr><th>Lot No</th><th>Event</th><th>Team / Dept</th><th>Participants</th><th>Accompanists</th><th>Check-In</th><th>Stage Sign</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <div style="margin-top:16px;padding-top:10px;border-top:1px solid #CBD5E1;text-align:center;font-size:11px;color:#475569;font-weight:600;">Developed by FrontierWox Tech Private Limited</div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`);
  w.document.close();
};

window.openStageAudioQueueModal = async function() {
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const regById = {};
  regs.forEach(r => { regById[r.id] = r; });

  const audioSubs = subs.filter(s => {
    const ext = (s.fileName || '').split('.').pop().toLowerCase();
    const ft = (s.fileType || '').toLowerCase();
    return ['mp3', 'wav', 'ogg'].includes(ext) || ft.startsWith('audio/');
  });

  if (audioSubs.length === 0) {
    return IndepUI.toast('No audio (MP3/WAV) submissions found yet.', 'info');
  }

  const enriched = await Promise.all(audioSubs.map(async s => {
    const reg = regById[s.registrationId] || {};
    const lotRaw = reg.lotNumber || '—';
    const resolvedUrl = (s.fileUrl && window.IndepUI && IndepUI.resolveFileUrl) ? await IndepUI.resolveFileUrl(s.fileUrl) : (s.fileUrl || '');
    const ext = (s.fileName || 'track.mp3').split('.').pop().toLowerCase();
    const safeDept = String(s.departmentName || s.department || 'Team').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeEv = String(s.eventName || s.event || 'Event').replace(/[^a-zA-Z0-9_-]/g, '_');
    const dlName = `Lot_${lotRaw === '—' ? 'NA' : lotRaw}_${safeDept}_${safeEv}.${ext}`;
    return { s, lotRaw, resolvedUrl, dlName };
  }));

  enriched.sort((a, b) => {
    const evCmp = String(a.s.eventName || '').localeCompare(String(b.s.eventName || ''));
    if (evCmp !== 0) return evCmp;
    const [na, sa] = parseLotSortValue(a.lotRaw);
    const [nb, sb] = parseLotSortValue(b.lotRaw);
    return na !== nb ? na - nb : sa.localeCompare(sb);
  });

  const itemsHtml = enriched.map(({ s, lotRaw, resolvedUrl, dlName }) => `
    <div style="background:#0A1C3E;color:#FFFFFF;border-radius:12px;padding:12px 14px;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
        <div>
          <span style="background:#1D4ED8;color:#fff;padding:2px 8px;border-radius:999px;font-size:0.74rem;font-weight:800;margin-right:6px;">LOT ${lotRaw}</span>
          <strong>${s.eventName || s.event}</strong> — ${s.departmentName || s.department}
          <div style="font-size:0.78rem;color:#93C5FD;margin-top:2px;">${s.fileName} • Status: ${s.status}</div>
        </div>
        ${resolvedUrl ? `<a href="${resolvedUrl}" download="${dlName}" class="btn btn-sm btn-primary" style="text-decoration:none;">Download (${dlName})</a>` : '<span style="font-size:0.76rem;color:#FDE68A;">No audio data</span>'}
      </div>
      ${resolvedUrl ? `<audio controls preload="metadata" src="${resolvedUrl}" style="width:100%;height:36px;"></audio>` : ''}
    </div>
  `).join('');

  IndepUI.infoModal({
    title: 'Stage Audio Cue Queue (Sorted by Lot Number)',
    html: `<p style="font-size:0.84rem;color:#475569;margin-bottom:12px;">Audio tracks are ordered by Event and Lot Number for backstage sound desk playback.</p>${itemsHtml}`
  });
};

window.saveSystemSettings = function(e) {
  if (e) e.preventDefault();
  window.saveWebsiteSettings();
  window.saveRuleSettings();
};

window.syncAllToDatabase = async function() {
  IndepUI.toast('Syncing all local data to MySQL tables...', 'info', 'Database Sync');
  const res = await IndepDataEngine.pushAllToServer();
  if (res.synced === res.total) {
    IndepUI.toast(`All ${res.synced} tables synced to MySQL successfully!`, 'success', 'Database Synced');
  } else if (res.error) {
    IndepUI.toast(`Sync error: ${res.error}`, 'error', 'Database Error');
  } else {
    IndepUI.toast('PHP/MySQL backend not detected on this server (running in local mode).', 'warning', 'Local Mode');
  }
};

window.resetAllPortalData = async function() {
  const ok = await IndepUI.confirm({
    title: 'Reset All Portal Data',
    message: 'This will permanently clear all departments, events, registrations, submissions, staff accounts, albums, and attendance records. Continue?',
    confirmText: 'Reset Everything',
    danger: true
  });
  if (!ok) return;
  const adminUser = IndepDataEngine.getCurrentUser();
  IndepDataEngine.resetAllData();
  if (adminUser) IndepDataEngine.setCurrentUser(adminUser);
  IndepUI.toast('All portal data has been reset cleanly.', 'success', 'Data Reset');
  renderDashboard();
};

function renderNotifications() {
  const notifs = IndepDataEngine.get('NOTIFICATIONS') || [];
  const container = document.getElementById('notifItemsContainer');
  const dot = document.getElementById('notifBadgeDot');

  if (dot) dot.style.display = notifs.length > 0 ? 'block' : 'none';

  if (container) {
    if (notifs.length === 0) {
      container.innerHTML = '<div style="color: #8E9BAE; padding: 12px; text-align: center; font-size: 0.85rem;">No alerts at this time.</div>';
      return;
    }
    container.innerHTML = notifs.slice(0, 6).map(n => `
      <div style="padding: 10px; background: #F8FAFD; border-radius: 10px; border: 1px solid #E2ECF8; font-size: 0.84rem;">
        <div style="font-weight: 700; color: #0A1C3E;">${n.title || n.text || 'Alert'}</div>
        <div style="font-size: 0.8rem; color: #5E718D; margin-top: 2px;">${n.message || n.text || ''}</div>
        <div style="font-size: 0.72rem; color: #8E9BAE; margin-top: 4px;">${n.time || ''}</div>
      </div>
    `).join('');
  }
}

window.addEventListener('indep:db-synced', () => {
  if (document.querySelector('.portal-modal-backdrop.active')) return;
  const activeMod = document.querySelector('.portal-module-view.active');
  if (activeMod && activeMod.id !== 'mod-settings') {
    window._indepSyncingFromTab = true;
    try { renderActiveModule(activeMod.id); } finally { window._indepSyncingFromTab = false; }
  }
  renderNotifications();
  renderDeveloperModeState();
});

setInterval(() => {
  if (!document.hidden && !document.querySelector('.portal-modal-backdrop.active')) {
    IndepDataEngine.syncFromServer();
  }
}, 20000);
