/**
 * INDEP 2026 - Submission Validator Portal Controller
 * Restricted access: assigned events & document types only
 */

document.addEventListener('DOMContentLoaded', () => {
  let user = IndepDataEngine.getCurrentUser();
  if (!user || user.role !== 'validator') {
    window.location.href = 'login.html';
    return;
  }

  // Refresh latest permissions from STAFF_USERS
  const latestStaff = (IndepDataEngine.get('STAFF_USERS') || []).find(s => s.username === user.username);
  if (latestStaff) {
    user = { ...user, ...latestStaff };
    IndepDataEngine.setCurrentUser(user);
  }

  const nameEl = document.getElementById('valWelcomeText');
  const avatarEl = document.getElementById('valAvatarBadge');
  if (nameEl) nameEl.innerText = `Welcome back, ${user.name}!`;
  if (avatarEl) {
    const initials = (user.name || 'SV').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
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
      renderValidatorModule(targetId);
    });
  });

  renderValidatorDashboard();
});

function getAssignedSubmissions() {
  const user = IndepDataEngine.getCurrentUser();
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const events = IndepDataEngine.get('EVENTS') || [];
  const assignedEvs = user.assignedEvents || [];
  const assignedDocs = user.assignedDocTypes || ['all'];

  return subs.filter(s => {
    const evId = s.eventId || (events.find(e => e.name === (s.eventName || s.event))?.id || '');
    const matchEvent = assignedEvs.length === 0 || assignedEvs.includes(evId);
    const cat = ((s.fileCategory || s.fileType || s.format || '')).toLowerCase();
    const matchDoc = assignedDocs.includes('all') ||
      (assignedDocs.includes('audio') && (cat.includes('audio') || cat.includes('mp3') || cat.includes('wav'))) ||
      (assignedDocs.includes('video') && (cat.includes('video') || cat.includes('mp4'))) ||
      (assignedDocs.includes('script') && (cat.includes('script') || cat.includes('pdf') || cat.includes('doc')));
    return matchEvent && matchDoc;
  });
}

function renderValidatorModule(moduleId) {
  switch (moduleId) {
    case 'mod-val-dashboard': renderValidatorDashboard(); break;
    case 'mod-val-submissions': renderValidatorSubmissions(); break;
  }
}

function renderValidatorDashboard() {
  const user = IndepDataEngine.getCurrentUser();
  const events = IndepDataEngine.get('EVENTS') || [];
  const assignedEvObjs = events.filter(e => (user.assignedEvents || []).includes(e.id));
  const mySubs = getAssignedSubmissions();

  document.getElementById('valStatEvents').innerText = assignedEvObjs.length;
  document.getElementById('valStatPending').innerText = mySubs.filter(s => s.status === 'Pending').length;
  document.getElementById('valStatApproved').innerText = mySubs.filter(s => s.status === 'Approved').length;
  document.getElementById('valStatCorrection').innerText = mySubs.filter(s => s.status === 'Correction Required' || s.status === 'Rejected').length;

  const permBox = document.getElementById('valPermissionsBox');
  if (permBox) {
    permBox.innerHTML = `
      <div style="margin-bottom:10px;">
        <strong>Assigned Events (${assignedEvObjs.length}):</strong><br>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
          ${assignedEvObjs.map(e => `<span class="status-pill correction">${e.name}</span>`).join('') || '<span style="color:#8E9BAE;">No events assigned</span>'}
        </div>
      </div>
      <div>
        <strong>Allowed Document Types:</strong>
        <span class="status-pill active" style="margin-left:6px;">${(user.assignedDocTypes || ['all']).join(', ').toUpperCase()}</span>
        <span class="status-pill ${user.allowDownload !== false ? 'approved' : 'pending'}" style="margin-left:6px;">
          ${user.allowDownload !== false ? '⬇ Downloads Permitted' : '👁 Preview Only'}
        </span>
      </div>
    `;
  }

  const queueBox = document.getElementById('valPendingQueueBox');
  if (queueBox) {
    const pending = mySubs.filter(s => s.status === 'Pending' || s.status === 'Correction Required');
    queueBox.innerHTML = pending.slice(0, 4).map(s => `
      <div class="ref-event-item">
        <div class="ref-event-thumb">📄</div>
        <div class="ref-event-meta">
          <div class="ref-event-name">${s.fileName}</div>
          <div class="ref-event-date">${s.eventName || s.event} • ${s.departmentName || s.department}</div>
        </div>
        <button class="btn btn-sm btn-primary" onclick="document.querySelector('[data-target=mod-val-submissions]').click()">Review</button>
      </div>
    `).join('') || '<div style="color:#8E9BAE;padding:14px;text-align:center;">All assigned submissions are reviewed!</div>';
  }
}

function renderValidatorSubmissions() {
  const user = IndepDataEngine.getCurrentUser();
  const subs = getAssignedSubmissions();
  const statusFilter = document.getElementById('valStatusFilter')?.value || 'all';
  const query = (document.getElementById('valSearchInput')?.value || '').toLowerCase();
  const tbody = document.getElementById('valSubmissionsBody');
  if (!tbody) return;

  const filtered = subs.filter(s => {
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchQuery = !query || (s.fileName || '').toLowerCase().includes(query) || (s.eventName || s.event || '').toLowerCase().includes(query) || (s.departmentName || s.department || '').toLowerCase().includes(query);
    return matchStatus && matchQuery;
  }).sort((a, b) => {
    const ta = new Date(a.submittedAt || a.date || 0).getTime() || 0;
    const tb = new Date(b.submittedAt || b.date || 0).getTime() || 0;
    return ta - tb;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No matching submissions in your assigned queue.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((s, idx) => `
    <tr>
      <td>
        <div style="font-weight:700;color:#0A1C3E;"><span class="status-pill correction" style="font-size:0.7rem;padding:2px 7px;margin-right:6px;">#${idx + 1}</span>${s.fileName}</div>
        <small style="color:#8E9BAE;">${s.fileSize || '—'} • ${s.fileCategory || s.format || 'Document'}</small>
      </td>
      <td>${s.eventName || s.event}</td>
      <td>${s.departmentName || s.department}</td>
      <td>
        <strong>v${s.versions ? s.versions.length : (s.version || 1)}</strong>
        <div style="font-size:0.76rem;color:#8E9BAE;">${s.submittedAt || s.date}</div>
      </td>
      <td>
        <span class="status-pill ${s.status === 'Approved' ? 'approved' : (s.status === 'Correction Required' ? 'correction' : (s.status === 'Rejected' ? 'rejected' : 'pending'))}">${s.status}</span>
      </td>
      <td>
        <div class="action-icons-row">
          <button class="btn-icon view" onclick="valPreviewSubmission('${s.id}')" title="Preview / Play File" aria-label="Preview">${IndepIcons.view}</button>
          ${user.allowDownload !== false ? `<button class="btn-icon edit" onclick="valDownloadSubmission('${s.id}')" title="Download File" aria-label="Download">${IndepIcons.download}</button>` : ''}
          <button class="btn-icon approve" onclick="valSetStatus('${s.id}', 'Approved')" title="Approve Submission" aria-label="Approve">${IndepIcons.approve}</button>
          <button class="btn-icon warn" onclick="valRequestCorrection('${s.id}')" title="Request Correction" aria-label="Request Correction">${IndepIcons.warn}</button>
          <button class="btn-icon reject" onclick="valRejectSubmission('${s.id}')" title="Reject Submission" aria-label="Reject">${IndepIcons.reject}</button>
        </div>
      </td>
    </tr>
  `).join('');
}

window.valPreviewSubmission = function(subId) {
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (!sub) return;

  const versionsHtml = (sub.versions || []).map(v => `
    <div style="padding:8px 10px;background:#F8FAFD;border-radius:8px;border:1px solid #E2ECF8;font-size:0.82rem;margin-bottom:6px;">
      <strong>v${v.version}:</strong> ${v.fileName} <span style="color:#8E9BAE;">(${v.submittedAt})</span><br>
      <span style="color:#475569;">Remarks: ${v.remarks || '—'}</span>
    </div>
  `).join('');

  IndepUI.infoModal({
    title: `File Preview — ${sub.fileName}`,
    html: `
      <div style="background:#092868;color:#FFFFFF;border-radius:14px;padding:18px;text-align:center;margin-bottom:14px;">
        <div style="font-size:2rem;margin-bottom:6px;">${(sub.fileType || '').includes('audio') ? '🎵' : ((sub.fileType || '').includes('video') ? '🎬' : '📄')}</div>
        <div style="font-weight:700;">${sub.fileName}</div>
        <div style="font-size:0.8rem;color:#93C5FD;margin-top:4px;">${sub.fileCategory || sub.format || 'File'} • ${sub.fileSize || 'Ready'}</div>
      </div>
      <div style="font-size:0.86rem;margin-bottom:10px;"><strong>Current Remarks:</strong> ${sub.remarks || 'None'}</div>
      <div style="font-weight:700;font-size:0.88rem;color:#0A1C3E;margin-bottom:6px;">Previous Submission Versions</div>
      ${versionsHtml || '<div style="font-size:0.84rem;color:#64748B;">Initial version (v1).</div>'}
    `
  });
};

window.valDownloadSubmission = function(subId) {
  const user = IndepDataEngine.getCurrentUser();
  if (user.allowDownload === false) {
    return IndepUI.toast('Downloads are disabled for your validator account.', 'error');
  }
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (!sub) return;
  const blob = new Blob([`INDEP 2026 Submission File\nFile: ${sub.fileName}\nEvent: ${sub.eventName || sub.event}\nDepartment: ${sub.departmentName || sub.department}\n`], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = sub.fileName + '.txt';
  a.click();
  IndepDataEngine.logActivity(`Validator downloaded submission "${sub.fileName}"`, 'submission', user.name, 'validator');
  IndepUI.toast(`Downloaded ${sub.fileName}.`, 'success');
};

window.valSetStatus = async function(subId, status) {
  const user = IndepDataEngine.getCurrentUser();
  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (!sub) return;

  sub.status = status;
  sub.remarks = status === 'Approved' ? `Approved by Validator (${user.name})` : sub.remarks;
  await IndepDataEngine.upsertItem('SUBMISSIONS', sub);
  IndepDataEngine.logActivity(`Validator ${user.name} marked "${sub.fileName}" as ${status}`, 'submission', user.name, 'validator');
  IndepDataEngine.pushNotification(`Submission ${status}`, `Your file ${sub.fileName} was marked ${status} by ${user.name}.`, sub.departmentId || 'all');
  renderValidatorDashboard();
  renderValidatorSubmissions();
  IndepUI.toast(`Submission marked as ${status}.`, 'success');
};

window.valRequestCorrection = async function(subId) {
  const user = IndepDataEngine.getCurrentUser();
  const res = await IndepUI.formModal({
    title: 'Request Submission Correction',
    fields: [{ name: 'remark', label: 'Correction Remarks', type: 'textarea', required: true }],
    submitText: 'Send Correction Request'
  });
  if (!res || !res.remark) return;

  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (sub) {
    sub.status = 'Correction Required';
    sub.remarks = `${res.remark} — [${user.name}]`;
    await IndepDataEngine.upsertItem('SUBMISSIONS', sub);
    IndepDataEngine.logActivity(`Validator ${user.name} requested correction on "${sub.fileName}": ${res.remark}`, 'submission', user.name, 'validator');
    IndepDataEngine.pushNotification('Correction Required', `Remark on ${sub.fileName}: ${res.remark}`, sub.departmentId || 'all');
    renderValidatorDashboard();
    renderValidatorSubmissions();
    IndepUI.toast('Correction request sent to Department!', 'warning');
  }
};

window.valRejectSubmission = async function(subId) {
  const user = IndepDataEngine.getCurrentUser();
  const res = await IndepUI.formModal({
    title: 'Reject Submission',
    fields: [{ name: 'reason', label: 'Rejection Reason', type: 'textarea', required: true }],
    submitText: 'Reject Submission'
  });
  if (!res || !res.reason) return;

  const subs = IndepDataEngine.get('SUBMISSIONS') || [];
  const sub = subs.find(s => s.id === subId);
  if (sub) {
    sub.status = 'Rejected';
    sub.remarks = `Rejected: ${res.reason} — [${user.name}]`;
    await IndepDataEngine.upsertItem('SUBMISSIONS', sub);
    IndepDataEngine.logActivity(`Validator ${user.name} rejected "${sub.fileName}": ${res.reason}`, 'submission', user.name, 'validator');
    IndepDataEngine.pushNotification('Submission Rejected', `${sub.fileName}: ${res.reason}`, sub.departmentId || 'all');
    renderValidatorDashboard();
    renderValidatorSubmissions();
    IndepUI.toast('Submission rejected.', 'error');
  }
};

window.addEventListener('indep:db-synced', () => {
  const activeMod = document.querySelector('.portal-module-view.active');
  if (activeMod) renderValidatorModule(activeMod.id);
});

setInterval(() => {
  if (!document.hidden && !document.querySelector('.portal-modal-backdrop.active')) {
    IndepDataEngine.syncFromServer();
  }
}, 20000);
