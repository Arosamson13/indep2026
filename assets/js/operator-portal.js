/**
 * INDEP 2026 - Attendance Operator Portal Controller
 * Restricted access: assigned events only
 * Supports search, QR scan check-in, individual/team-member/accompanist check-in, duplicate prevention
 */

document.addEventListener('DOMContentLoaded', () => {
  let user = IndepDataEngine.getCurrentUser();
  if (!user || user.role !== 'operator') {
    window.location.href = 'login.html';
    return;
  }

  const latestStaff = (IndepDataEngine.get('STAFF_USERS') || []).find(s => s.username === user.username);
  if (latestStaff) {
    user = { ...user, ...latestStaff };
    IndepDataEngine.setCurrentUser(user);
  }

  const nameEl = document.getElementById('opWelcomeText');
  const deskEl = document.getElementById('opDeskBadge');
  const avatarEl = document.getElementById('opAvatarBadge');
  if (nameEl) nameEl.innerText = `Welcome back, ${user.name}! (${user.deskName || 'Event Desk'})`;
  if (deskEl) deskEl.innerText = user.deskName || 'Event Check-in Desk';
  if (avatarEl) {
    const initials = (user.name || 'OP').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    avatarEl.innerText = initials;
  }

  const navLinks = document.querySelectorAll('.sidebar-nav-link[data-target]');
  const modules = document.querySelectorAll('.portal-module-view');

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('data-target');
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      modules.forEach(m => m.classList.toggle('active', m.id === targetId));
      renderOperatorModule(targetId);
    });
  });

  populateOperatorEventFilters();
  renderOperatorDashboard();
  renderCheckinRoster();
});

function getAssignedEventIds() {
  const user = IndepDataEngine.getCurrentUser();
  return user.assignedEvents || [];
}

function getAssignedRegistrations() {
  const assignedEvs = getAssignedEventIds();
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  return regs.filter(r => assignedEvs.length === 0 || assignedEvs.includes(r.eventId));
}

function flattenCheckinRoster(regs) {
  const rows = [];
  regs.forEach(r => {
    const members = r.participants || r.members || (r.participant ? [r.participant] : []);
    members.forEach(m => {
      rows.push({
        registrationId: r.id,
        eventId: r.eventId,
        eventName: r.eventName,
        departmentName: r.departmentName,
        regType: r.type,
        teamName: r.teamName || '',
        regStatus: r.status,
        participantName: m.name,
        rollNo: (m.roll || m.rollNo || 'N/A').toUpperCase(),
        memberRole: m.role || (r.type === 'Individual' ? 'Solo Participant' : 'Team Member')
      });
    });

    (r.accompanists || []).forEach(acc => {
      rows.push({
        registrationId: r.id,
        eventId: r.eventId,
        eventName: r.eventName,
        departmentName: r.departmentName,
        regType: r.type,
        teamName: r.teamName || '',
        regStatus: r.status,
        participantName: acc.name,
        rollNo: (acc.roll || acc.rollNo || 'ACCOMP').toUpperCase(),
        memberRole: `Accompanist (${acc.instrument || 'Crew'})`
      });
    });
  });
  return rows;
}

function populateOperatorEventFilters() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const assignedEvs = getAssignedEventIds();
  const myEvents = events.filter(e => assignedEvs.length === 0 || assignedEvs.includes(e.id));

  const sel = document.getElementById('opEventFilter');
  if (sel) {
    sel.innerHTML = '<option value="all">All Assigned Events</option>' +
      myEvents.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
  }
}

function renderOperatorModule(moduleId) {
  switch (moduleId) {
    case 'mod-op-dashboard': renderOperatorDashboard(); break;
    case 'mod-op-checkin': renderCheckinRoster(); break;
    case 'mod-op-history': renderAttendanceHistory(); break;
  }
}

function renderOperatorDashboard() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const assignedEvs = getAssignedEventIds();
  const myEvents = events.filter(e => assignedEvs.length === 0 || assignedEvs.includes(e.id));
  const regs = getAssignedRegistrations();
  const roster = flattenCheckinRoster(regs);
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const myAttendance = attendance.filter(a => assignedEvs.length === 0 || assignedEvs.includes(a.eventId));

  document.getElementById('opStatEvents').innerText = myEvents.length;
  document.getElementById('opStatRoster').innerText = roster.length;
  document.getElementById('opStatCheckedIn').innerText = myAttendance.length;
  document.getElementById('opStatPending').innerText = Math.max(0, roster.length - myAttendance.length);

  const evBox = document.getElementById('opAssignedEventsBox');
  if (evBox) {
    evBox.innerHTML = myEvents.map(ev => `
      <div class="ref-event-item">
        <div class="ref-event-thumb">🎪</div>
        <div class="ref-event-meta">
          <div class="ref-event-name">${ev.name}</div>
          <div class="ref-event-date">${ev.date} • ${ev.time} • ${ev.venue}</div>
        </div>
        <button class="btn btn-sm btn-primary" onclick="jumpToEventCheckin('${ev.id}')">Open Desk</button>
      </div>
    `).join('') || '<div style="color:#8E9BAE;padding:12px;">No events assigned.</div>';
  }

  const recentBox = document.getElementById('opRecentCheckinsBox');
  if (recentBox) {
    recentBox.innerHTML = myAttendance.slice(0, 5).map(a => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #EDF3FA;">
        <div>
          <div style="font-weight:700;font-size:0.88rem;color:#0A1C3E;">${a.participantName} <small style="color:#1A64F0;">(${a.rollNo})</small></div>
          <div style="font-size:0.76rem;color:#64748B;">${a.eventName} • ${a.memberRole}</div>
        </div>
        <span class="status-pill approved">${a.checkedInAt}</span>
      </div>
    `).join('') || '<div style="color:#8E9BAE;padding:14px;text-align:center;">No check-ins recorded yet.</div>';
  }
}

window.jumpToEventCheckin = function(eventId) {
  document.querySelector('.sidebar-nav-link[data-target="mod-op-checkin"]')?.click();
  const sel = document.getElementById('opEventFilter');
  if (sel) {
    sel.value = eventId;
    renderCheckinRoster();
  }
};

function renderCheckinRoster() {
  const regs = getAssignedRegistrations();
  const roster = flattenCheckinRoster(regs);
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const evFilter = document.getElementById('opEventFilter')?.value || 'all';
  const query = (document.getElementById('opSearchInput')?.value || '').toLowerCase();
  const tbody = document.getElementById('opCheckinBody');
  if (!tbody) return;

  const filtered = roster.filter(item => {
    const matchEv = evFilter === 'all' || item.eventId === evFilter;
    const matchQ = !query ||
      item.participantName.toLowerCase().includes(query) ||
      item.rollNo.toLowerCase().includes(query) ||
      item.registrationId.toLowerCase().includes(query) ||
      item.departmentName.toLowerCase().includes(query);
    return matchEv && matchQ;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No participants match your search in assigned events.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => {
    const checked = attendance.find(a =>
      a.registrationId === item.registrationId &&
      a.eventId === item.eventId &&
      a.rollNo.toUpperCase() === item.rollNo.toUpperCase() &&
      a.participantName === item.participantName
    );

    return `
      <tr>
        <td>
          <div style="font-family:monospace;font-weight:700;color:#1A64F0;">${item.registrationId}</div>
          <small style="color:#8E9BAE;">${item.regType}${item.teamName ? ` • ${item.teamName}` : ''}</small>
        </td>
        <td>
          <div style="font-weight:700;color:#0A1C3E;">${item.participantName}</div>
          <small style="font-family:monospace;color:#475569;">Roll: ${item.rollNo}</small>
        </td>
        <td>
          <span class="status-pill ${item.memberRole.includes('Accompanist') ? 'pending' : (item.memberRole.includes('Leader') ? 'approved' : 'correction')}">${item.memberRole}</span>
        </td>
        <td>
          <div style="font-weight:600;color:#0A1C3E;">${item.eventName}</div>
          <small style="color:#64748B;">${item.departmentName}</small>
        </td>
        <td>
          ${checked
            ? `<span class="status-pill approved">✔ Checked In (${checked.checkedInAt})</span>`
            : `<span class="status-pill pending">Not Checked In</span>`
          }
        </td>
        <td>
          <div class="action-icons-row">
            <button class="btn-icon view" onclick="verifyParticipantDetails('${item.registrationId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}')" title="Verify College ID Card" aria-label="Verify ID">${IndepIcons.view}</button>
            ${checked
              ? `<button class="btn-icon warn" onclick="toggleParticipantAttendance('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}')" title="Present — Click to Undo" aria-label="Undo Attendance">${IndepIcons.undo}</button>`
              : `<button class="btn-icon approve" onclick="toggleParticipantAttendance('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}')" title="Mark Present" aria-label="Mark Present">${IndepIcons.approve}</button>`
            }
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.toggleParticipantAttendance = function(regId, eventId, rollNo, participantName, memberRole) {
  const user = IndepDataEngine.getCurrentUser();
  let attendance = IndepDataEngine.get('ATTENDANCE') || [];

  const existingIdx = attendance.findIndex(a =>
    a.registrationId === regId &&
    a.eventId === eventId &&
    a.rollNo.toUpperCase() === rollNo.toUpperCase() &&
    a.participantName === participantName
  );

  // If already marked Present -> UNDO on click
  if (existingIdx !== -1) {
    const removed = attendance[existingIdx];
    attendance.splice(existingIdx, 1);
    IndepDataEngine.set('ATTENDANCE', attendance);
    IndepDataEngine.logActivity(
      `Undid attendance for ${participantName} (${rollNo}) in ${removed.eventName}`,
      'attendance',
      user.name,
      'operator'
    );
    renderCheckinRoster();
    renderOperatorDashboard();
    renderAttendanceHistory();
    return IndepUI.toast(
      `Attendance undone for ${participantName} (${rollNo}). You can mark them again anytime.`,
      'warning',
      'Check-In Undone'
    );
  }

  // Otherwise -> Mark Present
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const reg = regs.find(r => r.id === regId);
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + now.toISOString().split('T')[0];

  const record = {
    id: 'att_' + Date.now(),
    registrationId: regId,
    eventId,
    eventName: reg ? reg.eventName : 'Event',
    departmentName: reg ? reg.departmentName : 'Department',
    participantName,
    rollNo: rollNo.toUpperCase(),
    memberRole,
    checkedInAt: timeStr,
    operatorUsername: user.username,
    operatorName: user.name
  };

  attendance.unshift(record);
  IndepDataEngine.set('ATTENDANCE', attendance);
  IndepDataEngine.logActivity(
    `Verified ID & checked in ${participantName} (${rollNo}, ${memberRole}) for ${record.eventName}`,
    'attendance',
    user.name,
    'operator'
  );

  renderCheckinRoster();
  renderOperatorDashboard();
  renderAttendanceHistory();
  IndepUI.toast(`${participantName} (${rollNo}) marked PRESENT! Click again to undo if needed.`, 'success', 'Check-In Recorded');
};

window.verifyParticipantDetails = function(regId, rollNo, participantName = '') {
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const reg = regs.find(r => r.id === regId);
  if (!reg) return;

  const list = flattenCheckinRoster([reg]);
  const target = list.find(i =>
    i.rollNo.toUpperCase() === rollNo.toUpperCase() &&
    (!participantName || i.participantName === participantName)
  ) || list[0];
  if (!target) return;

  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const isPresent = attendance.some(a =>
    a.registrationId === reg.id &&
    a.eventId === reg.eventId &&
    a.rollNo.toUpperCase() === target.rollNo.toUpperCase() &&
    a.participantName === target.participantName
  );

  IndepUI.infoModal({
    title: `College ID Card Verification — ${reg.id}`,
    html: `
      <div style="background:linear-gradient(135deg,#F0F6FF 0%,#E2EDFC 100%);border:1.5px solid #BFDBFE;border-radius:16px;padding:18px;font-size:0.9rem;line-height:1.7;margin-bottom:14px;">
        <div style="font-weight:800;color:#092868;font-size:1rem;margin-bottom:8px;">🪪 Verify Against Student College ID Card</div>
        <div><strong>Full Name:</strong> ${target.participantName}</div>
        <div><strong>ID Card / Roll No:</strong> <span style="font-family:monospace;color:#1A64F0;font-weight:800;font-size:1rem;">${target.rollNo}</span></div>
        <div><strong>Department:</strong> ${reg.departmentName}</div>
        <div><strong>Event:</strong> ${reg.eventName}</div>
        <div><strong>Role:</strong> ${target.memberRole}</div>
        <div><strong>Registration Status:</strong> <span class="status-pill ${reg.status === 'Approved' ? 'approved' : 'pending'}">${reg.status}</span></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" class="btn btn-primary" onclick="toggleParticipantAttendance('${target.registrationId}','${target.eventId}','${target.rollNo}','${target.participantName.replace(/'/g, "\\'")}','${target.memberRole.replace(/'/g, "\\'")}'); document.getElementById('indepDynamicModal').classList.remove('active');">
          ${isPresent ? '↺ Undo Check-In' : '✔ ID Matches — Mark Present'}
        </button>
      </div>
    `
  });
};

function renderAttendanceHistory() {
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const assignedEvs = getAssignedEventIds();
  const myAttendance = attendance.filter(a => assignedEvs.length === 0 || assignedEvs.includes(a.eventId));
  const tbody = document.getElementById('opHistoryBody');
  if (!tbody) return;

  if (myAttendance.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No attendance records yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = myAttendance.map(a => `
    <tr>
      <td style="white-space:nowrap;font-size:0.82rem;color:#027A48;font-weight:700;">${a.checkedInAt}</td>
      <td><span style="font-family:monospace;font-weight:700;color:#1A64F0;">${a.registrationId}</span></td>
      <td>
        <div style="font-weight:700;color:#0A1C3E;">${a.participantName}</div>
        <small style="color:#64748B;">${a.rollNo} • ${a.memberRole}</small>
      </td>
      <td>
        <div>${a.eventName}</div>
        <small style="color:#8E9BAE;">${a.departmentName}</small>
      </td>
      <td>
        <div style="font-weight:600;">${a.operatorName}</div>
        <small style="color:#8E9BAE;">@${a.operatorUsername}</small>
      </td>
      <td><span class="status-pill approved">Present</span></td>
    </tr>
  `).join('');
}

window.exportAttendanceCSV = function() {
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  let csv = 'Timestamp,RegistrationID,Participant,RollNo,Role,Event,Department,Operator\n';
  attendance.forEach(a => {
    csv += `"${a.checkedInAt}","${a.registrationId}","${a.participantName}","${a.rollNo}","${a.memberRole}","${a.eventName}","${a.departmentName}","${a.operatorName}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'indep2026_attendance_log.csv';
  a.click();
  IndepUI.toast('Attendance history exported as CSV.', 'success');
};

window.addEventListener('indep:db-synced', () => {
  populateOperatorEventFilters();
  const activeMod = document.querySelector('.portal-module-view.active');
  if (activeMod) renderOperatorModule(activeMod.id);
});
