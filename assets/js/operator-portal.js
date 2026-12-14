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
  return (user && Array.isArray(user.assignedEvents)) ? user.assignedEvents : [];
}

function getAssignedRegistrations() {
  const assignedEvs = getAssignedEventIds();
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  return regs.filter(r => assignedEvs.length === 0 || assignedEvs.includes(r.eventId));
}

function parseLotSortValue(lotStr) {
  const s = String(lotStr || '').trim();
  if (!s) return { num: Number.MAX_SAFE_INTEGER, raw: '' };
  const m = s.match(/(\d+)/);
  if (m) return { num: parseInt(m[1], 10), raw: s };
  return { num: Number.MAX_SAFE_INTEGER - 1, raw: s };
}

function compareByLotNumber(a, b) {
  const la = parseLotSortValue(a.lotNumber);
  const lb = parseLotSortValue(b.lotNumber);
  if (la.num !== lb.num) return la.num - lb.num;
  if (la.raw !== lb.raw) return la.raw.localeCompare(lb.raw);
  return String(a.eventName || '').localeCompare(String(b.eventName || ''));
}

function flattenCheckinRoster(regs) {
  const rows = [];
  regs.forEach(r => {
    const presetLot = (IndepDataEngine.getPresetLot && r.departmentId && r.eventId) ? IndepDataEngine.getPresetLot(r.departmentId, r.eventId) : '';
    const lotNumber = r.lotNumber || (presetLot && presetLot !== 'NP' ? presetLot : '');
    const members = r.participants || r.members || (r.participant ? [r.participant] : []);
    members.forEach(m => {
      rows.push({
        registrationId: r.id,
        eventId: r.eventId,
        eventName: r.eventName,
        departmentName: r.departmentName,
        regType: r.type,
        teamName: r.teamName || '',
        lotNumber,
        regStatus: r.status,
        participantName: m.name,
        rollNo: (m.roll || m.rollNo || 'N/A').toUpperCase(),
        memberRole: m.role || (r.type === 'Individual' ? 'Solo Participant' : 'Team Member'),
        operatorRemark: m.operatorRemark || null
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
        lotNumber,
        regStatus: r.status,
        participantName: acc.name,
        rollNo: (acc.roll || acc.rollNo || 'ACCOMP').toUpperCase(),
        memberRole: `Accompanist (${acc.instrument || 'Crew'})`,
        operatorRemark: acc.operatorRemark || null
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
  const presentCount = myAttendance.filter(a => !a.status || a.status === 'Present').length;

  document.getElementById('opStatEvents').innerText = myEvents.length;
  document.getElementById('opStatRoster').innerText = roster.length;
  document.getElementById('opStatCheckedIn').innerText = presentCount;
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
      (item.lotNumber || '').toLowerCase().includes(query) ||
      item.departmentName.toLowerCase().includes(query);
    return matchEv && matchQ;
  }).sort(compareByLotNumber);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:#8E9BAE;">No participants match your search in assigned events.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => {
    const checked = attendance.find(a =>
      a.registrationId === item.registrationId &&
      a.eventId === item.eventId &&
      a.rollNo.toUpperCase() === item.rollNo.toUpperCase() &&
      a.participantName === item.participantName
    );

    const checkedStatus = checked ? (checked.status || 'Present') : '';
    const isPresent = checkedStatus === 'Present';
    const isAbsent = checkedStatus === 'Absent';

    return `
      <tr>
        <td>
          <div style="font-family:monospace;font-weight:700;color:#1A64F0;">${item.registrationId}</div>
          <small style="color:#8E9BAE;">${item.regType}${item.teamName ? ` • ${item.teamName}` : ''}</small>
        </td>
        <td style="white-space:nowrap;">
          <span class="status-pill correction" style="font-weight:800;">${item.lotNumber ? item.lotNumber : '—'}</span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-weight:700;color:#0A1C3E;">${item.participantName}</span>
            <button type="button" class="btn btn-sm btn-outline" style="padding:2px 8px;font-size:0.72rem;font-weight:700;" onclick="openOperatorRemarkModal('${item.registrationId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}')">Remarks</button>
          </div>
          <small style="font-family:monospace;color:#475569;">Roll: ${item.rollNo}</small>
          ${item.operatorRemark ? `<div style="margin-top:3px;"><span class="status-pill correction" style="font-size:0.7rem;padding:2px 7px;">${item.operatorRemark.type}${item.operatorRemark.note ? `: ${item.operatorRemark.note}` : ''}</span></div>` : ''}
        </td>
        <td>
          <span class="status-pill ${item.memberRole.includes('Accompanist') ? 'pending' : (item.memberRole.includes('Leader') ? 'approved' : 'correction')}">${item.memberRole}</span>
        </td>
        <td>
          <div style="font-weight:600;color:#0A1C3E;">${item.eventName}</div>
          <small style="color:#64748B;">${item.departmentName}</small>
        </td>
        <td>
          ${isPresent
            ? `<span class="status-pill approved">✔ Present (${checked.checkedInAt})</span>`
            : (isAbsent
              ? `<span class="status-pill rejected">✕ Absent (${checked.checkedInAt})</span>`
              : `<span class="status-pill pending">Not Checked In</span>`)
          }
        </td>
        <td>
          <div class="action-icons-row">
            <button class="btn-icon view" onclick="verifyParticipantDetails('${item.registrationId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}')" title="Verify College ID Card" aria-label="Verify ID">${IndepIcons.view}</button>
            ${isPresent
              ? `<button class="btn-icon warn" onclick="markParticipantStatus('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}', 'Present')" title="Present — Click to Undo" aria-label="Undo Present">${IndepIcons.undo}</button>`
              : `<button class="btn-icon approve" onclick="markParticipantStatus('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}', 'Present')" title="Mark Present" aria-label="Mark Present">${IndepIcons.approve}</button>`
            }
            ${isAbsent
              ? `<button class="btn-icon warn" onclick="markParticipantStatus('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}', 'Absent')" title="Absent — Click to Undo" aria-label="Undo Absent">${IndepIcons.undo}</button>`
              : `<button class="btn-icon reject" onclick="markParticipantStatus('${item.registrationId}', '${item.eventId}', '${item.rollNo}', '${item.participantName.replace(/'/g, "\\'")}', '${item.memberRole.replace(/'/g, "\\'")}', 'Absent')" title="Mark Absent" aria-label="Mark Absent">${IndepIcons.reject}</button>`
            }
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.markParticipantStatus = function(regId, eventId, rollNo, participantName, memberRole, targetStatus = 'Present') {
  const user = IndepDataEngine.getCurrentUser() || { name: 'Operator', username: 'operator' };
  let attendance = IndepDataEngine.get('ATTENDANCE') || [];

  const existingIdx = attendance.findIndex(a =>
    a.registrationId === regId &&
    a.eventId === eventId &&
    a.rollNo.toUpperCase() === rollNo.toUpperCase() &&
    a.participantName === participantName
  );

  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const reg = regs.find(r => r.id === regId);
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + now.toISOString().split('T')[0];

  if (existingIdx !== -1) {
    const cur = attendance[existingIdx];
    const curStatus = cur.status || 'Present';
    if (curStatus === targetStatus) {
      attendance.splice(existingIdx, 1);
      IndepDataEngine.set('ATTENDANCE', attendance);
      IndepDataEngine.logActivity(
        `Undid ${targetStatus} for ${participantName} (${rollNo}) in ${cur.eventName}`,
        'attendance',
        user.name,
        'operator'
      );
      renderCheckinRoster();
      renderOperatorDashboard();
      renderAttendanceHistory();
      return IndepUI.toast(
        `${targetStatus} undone for ${participantName} (${rollNo}).`,
        'warning',
        'Attendance Undone'
      );
    }
    cur.status = targetStatus;
    cur.checkedInAt = timeStr;
    cur.operatorUsername = user.username;
    cur.operatorName = user.name;
  } else {
    attendance.unshift({
      id: 'att_' + Date.now(),
      registrationId: regId,
      eventId,
      eventName: reg ? reg.eventName : 'Event',
      departmentName: reg ? reg.departmentName : 'Department',
      participantName,
      rollNo: rollNo.toUpperCase(),
      memberRole,
      status: targetStatus,
      checkedInAt: timeStr,
      operatorUsername: user.username,
      operatorName: user.name
    });
  }

  IndepDataEngine.set('ATTENDANCE', attendance);
  IndepDataEngine.logActivity(
    `Marked ${participantName} (${rollNo}, ${memberRole}) as ${targetStatus.toUpperCase()} for ${reg ? reg.eventName : 'Event'}`,
    'attendance',
    user.name,
    'operator'
  );

  renderCheckinRoster();
  renderOperatorDashboard();
  renderAttendanceHistory();
  IndepUI.toast(`${participantName} (${rollNo}) marked ${targetStatus.toUpperCase()}!`, targetStatus === 'Present' ? 'success' : 'warning', targetStatus === 'Present' ? 'Check-In Recorded' : 'Marked Absent');
};

window.toggleParticipantAttendance = function(regId, eventId, rollNo, participantName, memberRole) {
  return window.markParticipantStatus(regId, eventId, rollNo, participantName, memberRole, 'Present');
};

window.openSpotRegistrationModal = function() {
  const user = IndepDataEngine.getCurrentUser() || { name: 'Operator', username: 'operator' };
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = (IndepDataEngine.get('DEPARTMENTS') || []).filter(d => (d.status || 'active') === 'active');
  const assignedEvs = getAssignedEventIds();
  const availEvents = events.filter(e => assignedEvs.length === 0 || assignedEvs.includes(e.id));

  if (availEvents.length === 0) {
    return IndepUI.toast('No assigned events available for spot registration.', 'warning');
  }

  const escHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const preselectedEv = document.getElementById('opEventFilter')?.value;
  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:540px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Spot Add Participant (Manual Entry)</div>
        <button type="button" class="portal-modal-close" id="closeOpSpotModal">&times;</button>
      </div>
      <div class="portal-modal-body">
        <form id="opSpotForm">
          <div class="form-group-block" style="margin-bottom:12px;">
            <label class="form-label-bold">Event *</label>
            <select id="opSpotEvent" class="form-input-text" required>
              ${availEvents.map(e => `<option value="${escHtml(e.id)}" ${preselectedEv === e.id ? 'selected' : ''}>${escHtml(e.name)} (${escHtml(e.participationType || 'Individual')})</option>`).join('')}
            </select>
          </div>
          <div class="form-group-block" style="margin-bottom:12px;">
            <label class="form-label-bold">Department *</label>
            <select id="opSpotDept" class="form-input-text" required>
              <option value="">-- Select Department --</option>
              ${depts.map(d => `<option value="${escHtml(d.id)}">${escHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-row-2" style="margin-bottom:12px;">
            <div>
              <label class="form-label-bold">Lot Number *</label>
              <input type="text" id="opSpotLot" class="form-input-text" required style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()">
            </div>
            <div>
              <label class="form-label-bold">Role *</label>
              <select id="opSpotRole" class="form-input-text" required>
                <option value="Solo Participant">Solo Participant</option>
                <option value="Team Member">Team Member</option>
                <option value="Leader">Leader</option>
                <option value="Accompanist">Accompanist</option>
              </select>
            </div>
          </div>
          <div class="form-row-2" style="margin-bottom:12px;">
            <div>
              <label class="form-label-bold">Participant Full Name *</label>
              <input type="text" id="opSpotName" class="form-input-text" required>
            </div>
            <div>
              <label class="form-label-bold">Register / Roll No *</label>
              <input type="text" id="opSpotRoll" class="form-input-text" required style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()">
            </div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:0.86rem;cursor:pointer;margin-bottom:16px;">
            <input type="checkbox" id="opSpotMarkPresent" checked> Mark as Present immediately
          </label>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-secondary" id="cancelOpSpotModal">Cancel</button>
            <button type="submit" class="btn btn-primary">Add Participant</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const evSel = modal.querySelector('#opSpotEvent');
  const deptSel = modal.querySelector('#opSpotDept');
  const lotInp = modal.querySelector('#opSpotLot');
  const roleSel = modal.querySelector('#opSpotRole');

  const syncPresetLotAndRole = () => {
    const ev = availEvents.find(e => e.id === evSel.value);
    if (ev) {
      roleSel.value = ev.participationType === 'Team' ? 'Team Member' : 'Solo Participant';
    }
    if (deptSel.value && evSel.value && IndepDataEngine.getPresetLot) {
      const preset = IndepDataEngine.getPresetLot(deptSel.value, evSel.value);
      if (preset && preset !== 'NP') {
        lotInp.value = preset;
      }
    }
  };
  evSel.onchange = syncPresetLotAndRole;
  deptSel.onchange = syncPresetLotAndRole;
  syncPresetLotAndRole();

  const close = () => modal.remove();
  modal.querySelector('#closeOpSpotModal').onclick = close;
  modal.querySelector('#cancelOpSpotModal').onclick = close;

  modal.querySelector('#opSpotForm').onsubmit = async (evObj) => {
    evObj.preventDefault();
    const eventId = evSel.value;
    const deptId = deptSel.value;
    const lotNumber = lotInp.value.trim().toUpperCase();
    const role = roleSel.value;
    const name = modal.querySelector('#opSpotName').value.trim();
    const rollNo = modal.querySelector('#opSpotRoll').value.trim().toUpperCase();
    const markPresent = Boolean(modal.querySelector('#opSpotMarkPresent').checked);

    if (!eventId || !deptId || !lotNumber || !name || !rollNo) {
      return IndepUI.toast('Please fill in all required fields.', 'warning');
    }

    const ev = availEvents.find(e => e.id === eventId);
    const dept = depts.find(d => d.id === deptId);
    if (!ev || !dept) return;

    const regs = IndepDataEngine.get('REGISTRATIONS') || [];
    let targetReg = regs.find(r => r.eventId === eventId && (r.departmentId === deptId || r.departmentName === dept.name));

    if (targetReg) {
      if (role === 'Accompanist') {
        targetReg.accompanists = Array.isArray(targetReg.accompanists) ? targetReg.accompanists : [];
        targetReg.accompanists.push({ name, rollNo, instrument: 'Spot Entry', spotAdded: true });
      } else if (targetReg.type === 'Team') {
        targetReg.members = Array.isArray(targetReg.members) ? targetReg.members : [];
        targetReg.members.push({ name, rollNo, role, spotAdded: true });
      } else {
        targetReg = null;
      }
    }

    if (!targetReg) {
      const isTeam = ev.participationType === 'Team';
      targetReg = {
        id: 'REG-SPOT-' + Date.now().toString().slice(-6),
        eventId: ev.id,
        eventName: ev.name,
        category: ev.category,
        type: isTeam ? 'Team' : 'Individual',
        lotNumber,
        departmentId: dept.id,
        departmentName: dept.name,
        date: new Date().toISOString().split('T')[0],
        status: 'Registered',
        spotRegistration: true,
        ...(isTeam
          ? {
              teamName: `${dept.name.replace(/^Department of\s+/i, '')} (Spot)`,
              members: role === 'Accompanist' ? [] : [{ name, rollNo, role, spotAdded: true }],
              accompanists: role === 'Accompanist' ? [{ name, rollNo, instrument: 'Spot Entry', spotAdded: true }] : []
            }
          : {
              participant: { name, rollNo, year: 'Spot', phone: '' }
            }),
        submissionStatus: (ev.docFormatRequired && ev.docFormatRequired !== 'None') ? 'Pending' : 'Not Required'
      };
    } else if (!targetReg.lotNumber && lotNumber) {
      targetReg.lotNumber = lotNumber;
    }

    await IndepDataEngine.upsertItem('REGISTRATIONS', targetReg);
    IndepDataEngine.logActivity(
      `Operator ${user.name} spot-added ${name} (${rollNo}) for ${dept.name} in ${ev.name} (Lot ${lotNumber})`,
      'registration',
      user.name,
      'operator'
    );

    if (markPresent) {
      const memberRoleLabel = role === 'Accompanist' ? 'Accompanist (Spot Entry)' : role;
      window.markParticipantStatus(targetReg.id, ev.id, rollNo, name, memberRoleLabel, 'Present');
    } else {
      renderCheckinRoster();
      renderOperatorDashboard();
      renderAttendanceHistory();
    }

    close();
    IndepUI.toast(`${name} (${rollNo}) added to ${ev.name} (Lot ${lotNumber})!`, 'success', 'Spot Participant Added');
  };
};

window.openOperatorRemarkModal = function(regId, rollNo, participantName, memberRole) {
  const user = IndepDataEngine.getCurrentUser() || { name: 'Operator', username: 'operator' };
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const reg = regs.find(r => r.id === regId);
  if (!reg) return;

  const escHtml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:520px;">
      <div class="portal-modal-header">
        <div class="portal-modal-title">Participant Remarks — ${escHtml(reg.eventName)}</div>
        <button type="button" class="portal-modal-close" id="closeOpRemarkModal">&times;</button>
      </div>
      <div class="portal-modal-body">
        <div style="background:#F8FAFD;border:1px solid #E2ECF8;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:0.84rem;">
          <div><strong>Current Participant:</strong> ${escHtml(participantName)} (${escHtml(rollNo)})</div>
          <div><strong>Department:</strong> ${escHtml(reg.departmentName)} &nbsp;•&nbsp; <strong>Role:</strong> ${escHtml(memberRole)}</div>
        </div>
        <form id="opRemarkForm">
          <div class="form-group-block" style="margin-bottom:12px;">
            <label class="form-label-bold">Remark Type *</label>
            <select id="opRemarkType" class="form-input-text" required>
              <option value="Name correction">Name correction</option>
              <option value="Registration number correction">Registration number correction</option>
              <option value="Participant change">Participant change</option>
            </select>
          </div>
          <div id="opNameCorrectionFields">
            <div class="form-group-block" style="margin-bottom:12px;">
              <label class="form-label-bold">Corrected Name *</label>
              <input type="text" id="opRemarkCorrectedName" class="form-input-text" value="${escHtml(participantName)}" required>
            </div>
          </div>
          <div id="opRegNoCorrectionFields" style="display:none;">
            <div class="form-group-block" style="margin-bottom:12px;">
              <label class="form-label-bold">Corrected Register / Roll No *</label>
              <input type="text" id="opRemarkCorrectedRoll" class="form-input-text" value="${escHtml(rollNo)}" style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()">
            </div>
          </div>
          <div id="opParticipantChangeFields" style="display:none;">
            <div class="form-group-block" style="margin-bottom:12px;">
              <label class="form-label-bold">New Participant Name *</label>
              <input type="text" id="opRemarkNewName" class="form-input-text">
            </div>
            <div class="form-group-block" style="margin-bottom:12px;">
              <label class="form-label-bold">New Register / Roll No *</label>
              <input type="text" id="opRemarkNewRoll" class="form-input-text" style="text-transform:uppercase;" oninput="this.value=this.value.toUpperCase()">
            </div>
          </div>
          <div class="form-group-block" style="margin-bottom:16px;">
            <label class="form-label-bold">Mention / Remarks Note</label>
            <textarea id="opRemarkNote" class="form-input-text" rows="2"></textarea>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-secondary" id="cancelOpRemarkModal">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Remark &amp; Update</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const typeSel = modal.querySelector('#opRemarkType');
  const ncBox = modal.querySelector('#opNameCorrectionFields');
  const rcBox = modal.querySelector('#opRegNoCorrectionFields');
  const pcBox = modal.querySelector('#opParticipantChangeFields');
  const ncName = modal.querySelector('#opRemarkCorrectedName');
  const rcRoll = modal.querySelector('#opRemarkCorrectedRoll');
  const pcName = modal.querySelector('#opRemarkNewName');
  const pcRoll = modal.querySelector('#opRemarkNewRoll');

  const syncMode = () => {
    const mode = typeSel.value;
    const isName = mode === 'Name correction';
    const isRegNo = mode === 'Registration number correction';
    const isChange = mode === 'Participant change';
    ncBox.style.display = isName ? 'block' : 'none';
    rcBox.style.display = isRegNo ? 'block' : 'none';
    pcBox.style.display = isChange ? 'block' : 'none';
    ncName.required = isName;
    rcRoll.required = isRegNo;
    pcName.required = isChange;
    pcRoll.required = isChange;
  };
  typeSel.onchange = syncMode;
  syncMode();

  const close = () => modal.remove();
  modal.querySelector('#closeOpRemarkModal').onclick = close;
  modal.querySelector('#cancelOpRemarkModal').onclick = close;

  modal.querySelector('#opRemarkForm').onsubmit = async (ev) => {
    ev.preventDefault();
    const remarkType = typeSel.value;
    const note = modal.querySelector('#opRemarkNote').value.trim();
    const newName = (remarkType === 'Participant change' ? pcName.value : (remarkType === 'Name correction' ? ncName.value : participantName)).trim();
    const newRoll = (remarkType === 'Participant change' ? pcRoll.value : (remarkType === 'Registration number correction' ? rcRoll.value : rollNo)).trim().toUpperCase();

    if (!newName || !newRoll) {
      return IndepUI.toast('Please enter the required participant details.', 'warning');
    }

    const latestRegs = IndepDataEngine.get('REGISTRATIONS') || [];
    const targetReg = latestRegs.find(r => r.id === regId);
    if (!targetReg) return close();

    const remarkObj = {
      type: remarkType,
      originalName: participantName,
      originalRoll: rollNo,
      updatedName: newName,
      updatedRoll: newRoll,
      note,
      updatedBy: user.name || user.username || 'Operator',
      updatedAt: new Date().toLocaleString()
    };

    const matchMember = (m) => m && String(m.name || '') === participantName && String(m.rollNo || m.roll || 'N/A').toUpperCase() === rollNo.toUpperCase();
    let updated = false;
    if (targetReg.type === 'Individual' && targetReg.participant && matchMember(targetReg.participant)) {
      targetReg.participant.name = newName;
      targetReg.participant.rollNo = newRoll;
      targetReg.participant.operatorRemark = remarkObj;
      updated = true;
    }
    ['members', 'participants', 'accompanists'].forEach(listKey => {
      if (Array.isArray(targetReg[listKey])) {
        targetReg[listKey].forEach(m => {
          if (matchMember(m)) {
            m.name = newName;
            if (m.rollNo !== undefined || m.roll === undefined) m.rollNo = newRoll;
            if (m.roll !== undefined) m.roll = newRoll;
            m.operatorRemark = remarkObj;
            updated = true;
          }
        });
      }
    });

    if (!updated) {
      return IndepUI.toast('Could not locate participant record in registration.', 'error');
    }

    targetReg.operatorRemarks = Array.isArray(targetReg.operatorRemarks) ? targetReg.operatorRemarks : [];
    targetReg.operatorRemarks.unshift(remarkObj);
    await IndepDataEngine.upsertItem('REGISTRATIONS', targetReg);

    const attd = IndepDataEngine.get('ATTENDANCE') || [];
    let attChanged = false;
    attd.forEach(a => {
      if (a.registrationId === regId && a.eventId === targetReg.eventId && String(a.rollNo || '').toUpperCase() === rollNo.toUpperCase() && a.participantName === participantName) {
        a.participantName = newName;
        a.rollNo = newRoll;
        a.remarkType = remarkType;
        a.remarkNote = note;
        attChanged = true;
      }
    });
    if (attChanged) {
      IndepDataEngine.set('ATTENDANCE', attd);
    }

    IndepDataEngine.logActivity(
      `Operator ${user.name} recorded ${remarkType} in ${targetReg.eventName}: ${participantName} (${rollNo}) -> ${newName} (${newRoll})${note ? ` [${note}]` : ''}`,
      'attendance',
      user.name,
      'operator'
    );

    close();
    renderCheckinRoster();
    renderOperatorDashboard();
    renderAttendanceHistory();
    IndepUI.toast(`${remarkType} saved for ${targetReg.eventName}!`, 'success');
  };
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
      <td><span class="status-pill ${(a.status || 'Present') === 'Absent' ? 'rejected' : 'approved'}">${a.status || 'Present'}</span></td>
    </tr>
  `).join('');
}

window.exportAttendanceCSV = function() {
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const assignedEvs = getAssignedEventIds();
  const myAttendance = attendance.filter(a => assignedEvs.length === 0 || assignedEvs.includes(a.eventId));
  if (myAttendance.length === 0) return IndepUI.toast('No attendance records to export.', 'warning');
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  let csv = 'Timestamp,RegistrationID,LotNo,Participant,RollNo,Role,Event,Department,Operator,Remarks\n';
  myAttendance.forEach(a => {
    const regObj = regs.find(r => r.id === a.registrationId) || {};
    const lot = regObj.lotNumber || (IndepDataEngine.getPresetLot && regObj.departmentId ? (IndepDataEngine.getPresetLot(regObj.departmentId, a.eventId) || '') : '');
    const rem = a.remarkType ? `${a.remarkType}${a.remarkNote ? ': ' + a.remarkNote : ''}` : '';
    csv += [
      csvEsc(a.checkedInAt), csvEsc(a.registrationId), csvEsc(lot === 'NP' ? '' : lot), csvEsc(a.participantName),
      csvEsc(a.rollNo), csvEsc(a.memberRole), csvEsc(a.eventName),
      csvEsc(a.departmentName), csvEsc(a.operatorName), csvEsc(rem)
    ].join(',') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `indep2026_attendance_log_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  IndepUI.toast('Attendance history exported as CSV.', 'success');
};

window.exportAttendancePDF = function() {
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const assignedEvs = getAssignedEventIds();
  const myAttendance = attendance.filter(a => assignedEvs.length === 0 || assignedEvs.includes(a.eventId));
  if (myAttendance.length === 0) return IndepUI.toast('No attendance records to export.', 'warning');
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rowsHtml = myAttendance.map((a, idx) => {
    const regObj = regs.find(r => r.id === a.registrationId) || {};
    const lot = regObj.lotNumber || (IndepDataEngine.getPresetLot && regObj.departmentId ? (IndepDataEngine.getPresetLot(regObj.departmentId, a.eventId) || '') : '');
    return `
    <tr>
      <td>${idx + 1}</td>
      <td>${esc(a.checkedInAt)}</td>
      <td>${esc(a.registrationId)}</td>
      <td style="font-weight:700;">${esc(lot && lot !== 'NP' ? lot : '—')}</td>
      <td><strong>${esc(a.participantName)}</strong><br><small>${esc(a.rollNo)} • ${esc(a.memberRole)}</small></td>
      <td>${esc(a.eventName)}<br><small>${esc(a.departmentName)}</small></td>
      <td>${esc(a.operatorName)}</td>
      <td>Present</td>
    </tr>`;
  }).join('');
  const w = window.open('', '_blank', 'width=980,height=720');
  if (!w) return IndepUI.toast('Please allow pop-ups to export PDF.', 'warning');
  w.document.write(`<!DOCTYPE html><html><head><title>INDEP 2026 Attendance History</title>
    <style>body{font-family:Arial,sans-serif;color:#0F172A;padding:20px;font-size:12px;}h1{font-size:18px;margin:0 0 4px;}.sub{color:#475569;margin-bottom:14px;font-size:12px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:top;}th{background:#0A1C3E;color:#fff;font-size:11px;}tr:nth-child(even) td{background:#F8FAFC;}@media print{body{padding:0;}}</style>
    </head><body>
    <h1>INDEP 2026 — Attendance History Report</h1>
    <div class="sub">Generated: ${new Date().toLocaleString()} • Total Present: ${myAttendance.length}</div>
    <table><thead><tr><th>#</th><th>Timestamp</th><th>Reg ID</th><th>Lot No</th><th>Participant &amp; Roll No</th><th>Event &amp; Department</th><th>Operator</th><th>Status</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <div style="margin-top:16px;padding-top:10px;border-top:1px solid #CBD5E1;text-align:center;font-size:11px;color:#475569;font-weight:600;">Developed by FrontierWox Tech Private Limited</div>
    <script>window.onload=function(){window.print();};</script></body></html>`);
  w.document.close();
};

function getFilteredOperatorRosterWithStatus() {
  const regs = getAssignedRegistrations();
  const roster = flattenCheckinRoster(regs);
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  const evFilter = document.getElementById('opEventFilter')?.value || 'all';
  const query = (document.getElementById('opSearchInput')?.value || '').toLowerCase();
  const filtered = roster.filter(item => {
    const matchEv = evFilter === 'all' || item.eventId === evFilter;
    const matchQ = !query || item.participantName.toLowerCase().includes(query) || item.rollNo.toLowerCase().includes(query) || item.registrationId.toLowerCase().includes(query) || (item.lotNumber || '').toLowerCase().includes(query) || item.departmentName.toLowerCase().includes(query);
    return matchEv && matchQ;
  });
  return filtered.map(item => {
    const checked = attendance.find(a =>
      a.registrationId === item.registrationId &&
      a.eventId === item.eventId &&
      a.rollNo.toUpperCase() === item.rollNo.toUpperCase() &&
      a.participantName === item.participantName
    );
    const regObj = regs.find(r => r.id === item.registrationId) || {};
    return { ...item, lotNumber: item.lotNumber || regObj.lotNumber || '', checked: checked || null };
  }).sort(compareByLotNumber);
}

window.exportOperatorRosterCSV = function() {
  const rows = getFilteredOperatorRosterWithStatus();
  if (rows.length === 0) return IndepUI.toast('No participants match the current filter.', 'warning');
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Reg ID', 'Event', 'Lot No', 'Department', 'Participant Name', 'Roll No', 'Role', 'Attendance Status', 'Checked-In At', 'Remarks'].join(',')];
  rows.forEach(r => {
    const rem = r.operatorRemark ? `${r.operatorRemark.type}${r.operatorRemark.note ? ': ' + r.operatorRemark.note : ''}` : '';
    lines.push([
      csvEsc(r.registrationId), csvEsc(r.eventName), csvEsc(r.lotNumber), csvEsc(r.departmentName),
      csvEsc(r.participantName), csvEsc(r.rollNo), csvEsc(r.memberRole),
      csvEsc(r.checked ? (r.checked.status || 'Present') : 'Not Checked In'),
      csvEsc(r.checked ? r.checked.checkedInAt : ''),
      csvEsc(rem)
    ].join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `indep2026_operator_roster_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  IndepUI.toast(`Exported ${rows.length} participant(s) to CSV.`, 'success');
};

window.exportOperatorRosterPDF = function() {
  const rows = getFilteredOperatorRosterWithStatus();
  if (rows.length === 0) return IndepUI.toast('No participants match the current filter.', 'warning');
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rowsHtml = rows.map((r, idx) => {
    const rem = r.operatorRemark ? `${r.operatorRemark.type}${r.operatorRemark.note ? ': ' + r.operatorRemark.note : ''}` : '—';
    return `<tr>
      <td>${idx + 1}</td>
      <td>${esc(r.registrationId)}</td>
      <td style="font-weight:700;">${esc(r.lotNumber || '—')}</td>
      <td><strong>${esc(r.eventName)}</strong></td>
      <td>${esc(r.departmentName)}</td>
      <td><strong>${esc(r.participantName)}</strong><br><small>${esc(r.rollNo)} • ${esc(r.memberRole)}</small></td>
      <td>${r.checked ? `${esc(r.checked.status || 'Present')} (${esc(r.checked.checkedInAt)})` : 'Not Checked In'}</td>
      <td>${esc(rem)}</td>
    </tr>`;
  }).join('');
  const w = window.open('', '_blank', 'width=1000,height=720');
  if (!w) return IndepUI.toast('Please allow pop-ups to export PDF.', 'warning');
  w.document.write(`<!DOCTYPE html><html><head><title>INDEP 2026 Participant Check-In Sheet</title>
    <style>body{font-family:Arial,sans-serif;color:#0F172A;padding:20px;font-size:12px;}h1{font-size:18px;margin:0 0 4px;}.sub{color:#475569;margin-bottom:14px;font-size:12px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:top;}th{background:#0A1C3E;color:#fff;font-size:11px;}tr:nth-child(even) td{background:#F8FAFC;}@media print{body{padding:0;}}</style>
    </head><body>
    <h1>INDEP 2026 — Participant Check-In &amp; Attendance Sheet</h1>
    <div class="sub">Generated: ${new Date().toLocaleString()} • Total Listed: ${rows.length} • Present: ${rows.filter(r => r.checked).length}</div>
    <table><thead><tr><th>#</th><th>Reg ID</th><th>Lot No</th><th>Event</th><th>Department</th><th>Participant &amp; Roll No</th><th>Attendance</th><th>Remarks</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <div style="margin-top:16px;padding-top:10px;border-top:1px solid #CBD5E1;text-align:center;font-size:11px;color:#475569;font-weight:600;">Developed by FrontierWox Tech Private Limited</div>
    <script>window.onload=function(){window.print();};</script></body></html>`);
  w.document.close();
};

window.addEventListener('indep:db-synced', () => {
  populateOperatorEventFilters();
  const activeMod = document.querySelector('.portal-module-view.active');
  if (activeMod) renderOperatorModule(activeMod.id);
});
