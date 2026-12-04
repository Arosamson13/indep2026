/**
 * INDEP 2026 - Organiser (Read-Only Monitor) Controller
 * View-only access to Summary, Registration Details, Submissions, and Attendance.
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = IndepDataEngine.getCurrentUser();
  if (!user || (user.role !== 'organiser' && user.role !== 'admin')) {
    window.location.href = 'login.html';
    return;
  }

  const nameEl = document.getElementById('orgUserName');
  if (nameEl) nameEl.innerText = user.name || 'Organiser';

  const navLinks = document.querySelectorAll('.sidebar-nav-link[data-target]');
  const modules = document.querySelectorAll('.portal-module-view');

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('data-target');
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      modules.forEach(m => m.classList.toggle('active', m.id === targetId));
      renderOrgModule(targetId);
    });
  });

  renderOrgSummary();
});

function renderOrgModule(id) {
  switch (id) {
    case 'mod-org-summary': renderOrgSummary(); break;
    case 'mod-org-registrations': renderOrgRegistrations(); break;
    case 'mod-org-submissions': renderOrgSubmissions(); break;
    case 'mod-org-attendance': renderOrgAttendance(); break;
  }
}

function renderOrgSummary() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const attd = IndepDataEngine.get('ATTENDANCE') || [];

  document.getElementById('orgStatRegs').innerText = regs.length;
  document.getElementById('orgStatEvents').innerText = events.length;
  document.getElementById('orgStatSubs').innerText = subs.length;
  document.getElementById('orgStatAttd').innerText = attd.length;

  const tbody = document.getElementById('orgSummaryTableBody');
  if (!tbody) return;
  if (events.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#8E9BAE;padding:24px;">No events published yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = events.map(ev => {
    const evRegs = regs.filter(r => r.eventId === ev.id || r.eventName === ev.name).length;
    const evSubs = subs.filter(s => s.eventId === ev.id || s.eventName === ev.name).length;
    return `
      <tr>
        <td><strong>${ev.name}</strong></td>
        <td><span class="status-pill approved">${ev.category}</span> <span class="status-pill pending">${ev.participationType}</span></td>
        <td>${ev.date || '—'} • ${ev.time || ''}<br><small style="color:#64748B;">${ev.venue || ''}</small></td>
        <td><strong>${evRegs}</strong></td>
        <td><strong>${evSubs}</strong></td>
      </tr>
    `;
  }).join('');
}

window.renderOrgRegistrations = function() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const regs = IndepDataEngine.get('REGISTRATIONS') || [];

  const evSel = document.getElementById('orgRegEventFilter');
  if (evSel) {
    const prev = evSel.value || 'all';
    evSel.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  const deptSel = document.getElementById('orgRegDeptFilter');
  if (deptSel) {
    const prev = deptSel.value || 'all';
    deptSel.innerHTML = '<option value="all">All Teams</option>' +
      depts.map(d => `<option value="${d.id}" ${prev === d.id ? 'selected' : ''}>${d.name}</option>`).join('');
  }

  const q = (document.getElementById('orgRegSearch')?.value || '').toLowerCase();
  const evF = evSel?.value || 'all';
  const deptF = deptSel?.value || 'all';

  const filtered = regs.filter(r => {
    const pList = r.participants || r.members || (r.participant ? [r.participant] : []);
    const pText = pList.map(p => `${p.name || ''} ${p.rollNo || p.roll || ''}`).join(' ').toLowerCase();
    const matchQ = !q || (r.id || '').toLowerCase().includes(q) || (r.departmentName || '').toLowerCase().includes(q) || (r.lotNumber || '').toLowerCase().includes(q) || pText.includes(q);
    const matchEv = evF === 'all' || r.eventId === evF || r.eventName === evF;
    const matchDept = deptF === 'all' || r.departmentId === deptF || r.departmentName === deptF;
    return matchQ && matchEv && matchDept;
  });

  const tbody = document.getElementById('orgRegsTableBody');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#8E9BAE;padding:24px;">No registrations match the selected filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const pList = r.participants || r.members || (r.participant ? [r.participant] : []);
    const primary = r.teamName || (pList[0] ? pList[0].name : 'Participant');
    return `
      <tr>
        <td><strong style="color:#0A1C3E;">${r.id}</strong><br><small style="color:#8E9BAE;">${r.date || ''}</small></td>
        <td>
          <strong style="color:#1A64F0;">${r.eventName}</strong><br>
          ${r.lotNumber ? `<span class="status-pill approved">Lot: ${r.lotNumber}</span>` : ''}
        </td>
        <td>${r.departmentName}</td>
        <td><strong>${primary}</strong><br><small style="color:#8E9BAE;">${pList.length} Participant(s)</small></td>
        <td><span class="status-pill approved">${r.status || 'Registered'}</span></td>
        <td><button type="button" class="btn-icon view" onclick="viewOrgRegDetails('${r.id}')" title="View Details">${IndepIcons.view}</button></td>
      </tr>
    `;
  }).join('');
};

window.viewOrgRegDetails = function(regId) {
  const r = (IndepDataEngine.get('REGISTRATIONS') || []).find(x => x.id === regId);
  if (!r) return;
  const pList = r.participants || r.members || (r.participant ? [r.participant] : []);
  IndepUI.infoModal({
    title: `Registration Details — ${r.id}`,
    html: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#F8FAFD;padding:12px;border-radius:12px;font-size:0.86rem;margin-bottom:14px;">
        <div><strong>Event:</strong> ${r.eventName}</div>
        <div><strong>Team:</strong> ${r.departmentName}</div>
        <div><strong>Lot Number:</strong> ${r.lotNumber || '—'}</div>
        ${r.teamLeaderContact ? `<div><strong>Leader Contact:</strong> ${r.teamLeaderContact}</div>` : ''}
      </div>
      <table class="portal-data-table">
        <thead><tr><th>#</th><th>Name</th><th>Roll No</th><th>Role</th></tr></thead>
        <tbody>
          ${pList.map((p, i) => `<tr><td>${i + 1}</td><td><strong>${p.name}</strong></td><td style="font-family:monospace;">${p.rollNo || p.roll || '—'}</td><td>${p.role || 'Participant'}</td></tr>`).join('')}
        </tbody>
      </table>
    `
  });
};

window.renderOrgSubmissions = function() {
  const events = (IndepDataEngine.get('EVENTS') || []).filter(e => e.docFormatRequired && String(e.docFormatRequired).toLowerCase() !== 'none');
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const evSel = document.getElementById('orgSubEventFilter');
  if (evSel) {
    const prev = evSel.value || 'all';
    evSel.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  const evF = evSel?.value || 'all';
  const filtered = evF === 'all' ? subs : subs.filter(s => s.eventId === evF || s.eventName === (events.find(e => e.id === evF)?.name));
  const tbody = document.getElementById('orgSubsTableBody');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#8E9BAE;padding:24px;">No submissions found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td><strong>${s.fileName}</strong><br><small style="color:#8E9BAE;">${s.format || ''} • ${s.fileSize || ''}</small></td>
      <td>${s.eventName || s.event}</td>
      <td>${s.departmentName || s.department}</td>
      <td>${s.version || 'v1'} (${s.submittedAt || s.date || ''})</td>
      <td><span class="status-pill ${s.status === 'Approved' ? 'approved' : 'pending'}">${s.status}</span></td>
      <td><button type="button" class="btn-icon view" onclick="previewOrgSubmission('${s.id}')" title="View">${IndepIcons.view}</button></td>
    </tr>
  `).join('');
};

window.previewOrgSubmission = function(subId) {
  const sub = (IndepDataEngine.get('SUBMISSIONS') || []).find(s => s.id === subId);
  if (!sub) return;
  const ext = (sub.fileName || '').split('.').pop().toLowerCase();
  const ft = (sub.fileType || '').toLowerCase();
  const isPdf = ext === 'pdf' || ft.includes('pdf');
  const isAudio = ['mp3', 'wav', 'ogg'].includes(ext) || ft.startsWith('audio/');
  const isVideo = ['mp4', 'webm'].includes(ext) || ft.startsWith('video/');
  const isUrl = (sub.format || '').toUpperCase() === 'URL' || ft === 'text/url' || /^https?:\/\//i.test(sub.fileUrl || '');

  let html = '';
  if (isUrl && sub.fileUrl) {
    html = `<div style="background:#0A1C3E;color:#fff;border-radius:14px;padding:16px;margin-bottom:12px;"><div style="word-break:break-all;margin-bottom:10px;">${sub.fileUrl}</div><a href="${sub.fileUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" style="text-decoration:none;">Open Submitted Link</a></div>`;
  } else if (sub.fileUrl && isPdf) {
    html = `<iframe src="${sub.fileUrl}" style="width:100%;height:460px;border:1px solid #D6E4F8;border-radius:12px;margin-bottom:12px;"></iframe>`;
  } else if (sub.fileUrl && isAudio) {
    html = `<div style="background:#0A1C3E;color:#fff;border-radius:14px;padding:16px;margin-bottom:12px;"><audio controls style="width:100%;"><source src="${sub.fileUrl}" type="${sub.fileType || 'audio/mpeg'}"></audio></div>`;
  } else if (sub.fileUrl && isVideo) {
    html = `<div style="background:#0A1C3E;color:#fff;border-radius:14px;padding:14px;margin-bottom:12px;"><video controls style="width:100%;max-height:360px;"><source src="${sub.fileUrl}" type="${sub.fileType || 'video/mp4'}"></video></div>`;
  } else {
    html = `<div style="background:#0A1C3E;color:#fff;border-radius:14px;padding:16px;text-align:center;margin-bottom:12px;"><strong>${sub.fileName}</strong></div>`;
  }

  IndepUI.infoModal({ title: `Submission View — ${sub.fileName}`, html: html + `<div><strong>Remarks:</strong> ${sub.remarks || 'None'}</div>` });
};

window.renderOrgAttendance = function() {
  const events = IndepDataEngine.get('EVENTS') || [];
  const attd = IndepDataEngine.get('ATTENDANCE') || [];
  const evSel = document.getElementById('orgAttdEventFilter');
  if (evSel) {
    const prev = evSel.value || 'all';
    evSel.innerHTML = '<option value="all">All Events</option>' +
      events.map(e => `<option value="${e.id}" ${prev === e.id ? 'selected' : ''}>${e.name}</option>`).join('');
  }
  const evF = evSel?.value || 'all';
  const filtered = evF === 'all' ? attd : attd.filter(a => a.eventId === evF || a.eventName === (events.find(e => e.id === evF)?.name));
  const tbody = document.getElementById('orgAttdTableBody');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#8E9BAE;padding:24px;">No attendance check-ins recorded yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(a => `
    <tr>
      <td><strong>${a.participantName}</strong><br><small style="color:#64748B;">${a.memberRole || 'Participant'}</small></td>
      <td style="font-family:monospace;font-weight:700;color:#1A64F0;">${a.rollNo}</td>
      <td>${a.eventName}</td>
      <td>${a.departmentName}</td>
      <td>${a.checkedInAt || ''}</td>
      <td>${a.operatorName || a.operatorUsername || 'Desk'}</td>
    </tr>
  `).join('');
};

window.addEventListener('indep:db-synced', () => {
  const active = document.querySelector('.portal-module-view.active');
  if (active) renderOrgModule(active.id);
});
