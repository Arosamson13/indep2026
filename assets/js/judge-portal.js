/**
 * INDEP 2026 - Event Judge Evaluation Portal
 */

const DEFAULT_JUDGE_RUBRICS = [
  { id: 'crit_1', criterion: 'Creativity & Originality', maxScore: 25 },
  { id: 'crit_2', criterion: 'Presentation & Performance', maxScore: 25 },
  { id: 'crit_3', criterion: 'Theme & Content Relevance', maxScore: 25 },
  { id: 'crit_4', criterion: 'Overall Impact', maxScore: 25 }
];

document.addEventListener('DOMContentLoaded', () => {
  const user = IndepDataEngine.getCurrentUser();
  if (!user || user.role !== 'judge') {
    window.location.href = 'login.html';
    return;
  }

  document.getElementById('judgeWelcomeTitle').innerText = `Welcome, ${user.name || 'Judge'}!`;
  const initials = (user.name || 'JG').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('judgeAvatarBadge').innerText = initials;

  const navLinks = document.querySelectorAll('.sidebar-nav-link');
  const modules = document.querySelectorAll('.portal-module-view');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('data-target');
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      modules.forEach(m => m.classList.remove('active'));
      const targetMod = document.getElementById(targetId);
      if (targetMod) targetMod.classList.add('active');
      renderJudgeModule(targetId);
    });
  });

  renderJudgeDashboard();
  window.addEventListener('indep:db-synced', () => {
    const active = document.querySelector('.portal-module-view.active');
    if (active) renderJudgeModule(active.id);
  });
});

window.judgeLogout = async function() {
  const ok = await IndepUI.confirm({ title: 'Logout Confirmation', message: 'Log out of Judge Evaluation Portal?', confirmText: 'Logout', danger: true });
  if (!ok) return;
  const u = IndepDataEngine.getCurrentUser();
  IndepDataEngine.logActivity(`Judge ${u?.name || ''} logged out`, 'auth', u?.name || 'Judge', 'judge');
  IndepDataEngine.setCurrentUser(null);
  window.location.href = 'login.html';
};

function renderJudgeModule(id) {
  if (id === 'mod-judge-dashboard') renderJudgeDashboard();
  if (id === 'mod-judge-evaluate') renderJudgeEvaluate();
}

function getJudgeAssignedEvents() {
  const user = IndepDataEngine.getCurrentUser();
  const events = IndepDataEngine.get('EVENTS') || [];
  const assigned = user?.assignedEvents || [];
  if (assigned.length === 0) return events;
  return events.filter(e => assigned.includes(e.id));
}

function getEventRubrics(eventId) {
  const allRubrics = IndepDataEngine.get('JUDGE_RUBRICS') || {};
  const list = allRubrics[eventId];
  return (Array.isArray(list) && list.length > 0) ? list : DEFAULT_JUDGE_RUBRICS;
}

function resolveDeptShift(deptId, deptName) {
  const depts = IndepDataEngine.get('DEPARTMENTS') || [];
  const d = depts.find(x => x.id === deptId || x.name === deptName);
  if (d && d.shift) return d.shift;
  if (d && d.username) {
    if (String(d.username).startsWith('s1_')) return 'Shift I';
    if (String(d.username).startsWith('s2_')) return 'Shift II';
  }
  if (/shift\s*ii/i.test(deptName || '')) return 'Shift II';
  return 'Shift I';
}

function isRegistrationMarkedPresent(reg) {
  const attendance = IndepDataEngine.get('ATTENDANCE') || [];
  return attendance.some(a =>
    a.registrationId === reg.id &&
    (!a.eventId || a.eventId === reg.eventId) &&
    (!a.status || String(a.status).toLowerCase() === 'present')
  );
}

function renderJudgeDashboard() {
  const user = IndepDataEngine.getCurrentUser();
  const events = getJudgeAssignedEvents();
  const evIds = new Set(events.map(e => e.id));
  const regs = (IndepDataEngine.get('REGISTRATIONS') || []).filter(r => evIds.has(r.eventId) && isRegistrationMarkedPresent(r));
  const scores = (IndepDataEngine.get('JUDGE_SCORES') || []).filter(s => s.judgeId === user.id || s.judgeUsername === user.username);
  const scoredKeys = new Set(scores.map(s => `${s.eventId}::${s.registrationId}`));

  const scoredCount = regs.filter(r => scoredKeys.has(`${r.eventId}::${r.id}`)).length;
  const pendingCount = Math.max(0, regs.length - scoredCount);

  document.getElementById('judgeStatEvents').innerText = events.length;
  document.getElementById('judgeStatEntries').innerText = regs.length;
  document.getElementById('judgeStatScored').innerText = scoredCount;
  document.getElementById('judgeStatPending').innerText = pendingCount;

  const listEl = document.getElementById('judgeAssignedEventsList');
  if (listEl) {
    listEl.innerHTML = events.map(ev => {
      const evRegs = regs.filter(r => r.eventId === ev.id);
      const evScored = evRegs.filter(r => scoredKeys.has(`${ev.id}::${r.id}`)).length;
      const rubrics = getEventRubrics(ev.id);
      const maxPts = rubrics.reduce((sum, c) => sum + (parseInt(c.maxScore, 10) || 0), 0);
      return `
        <div class="ref-event-item">
          <div class="ref-event-thumb">★</div>
          <div class="ref-event-meta">
            <div class="ref-event-name">${ev.name}</div>
            <div class="ref-event-date">${ev.category} • ${ev.venue} • Max Score: ${maxPts} • Scored: ${evScored}/${evRegs.length}</div>
          </div>
          <button class="btn btn-sm btn-primary" onclick="openJudgeEvent('${ev.id}')">Evaluate</button>
        </div>
      `;
    }).join('') || '<div style="color:#8E9BAE;padding:14px;text-align:center;">No events assigned yet. Contact Admin.</div>';
  }
}

window.openJudgeEvent = function(eventId) {
  document.querySelector('[data-target="mod-judge-evaluate"]')?.click();
  const sel = document.getElementById('judgeEventSelect');
  if (sel) {
    sel.value = eventId;
    renderJudgeEvaluate();
  }
};

window.renderJudgeEvaluate = function() {
  const user = IndepDataEngine.getCurrentUser();
  const events = getJudgeAssignedEvents();
  const sel = document.getElementById('judgeEventSelect');
  if (!sel) return;

  const prev = sel.value;
  sel.innerHTML = events.map(ev => `<option value="${ev.id}" ${prev === ev.id ? 'selected' : ''}>${ev.name}</option>`).join('');
  const activeEvId = sel.value || (events[0] ? events[0].id : '');
  const ev = events.find(e => e.id === activeEvId);

  const rubricsBar = document.getElementById('judgeRubricsSummaryBar');
  const tbody = document.getElementById('judgeEntriesBody');
  if (!ev || !tbody) return;

  const rubrics = getEventRubrics(ev.id);
  const maxTotal = rubrics.reduce((sum, c) => sum + (parseInt(c.maxScore, 10) || 0), 0);
  if (rubricsBar) {
    rubricsBar.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div><strong style="color:#0A1C3E;">Rubrics (${ev.name}):</strong> ${rubrics.map(c => `<span class="status-pill correction" style="margin-left:4px;">${c.criterion} (${c.maxScore})</span>`).join(' ')}</div>
        <strong style="color:#1A64F0;">Total Max: ${maxTotal} pts</strong>
      </div>
    `;
  }

  const shiftFilter = document.getElementById('judgeShiftFilter')?.value || 'all';
  const q = (document.getElementById('judgeSearchInput')?.value || '').toLowerCase();
  const regs = (IndepDataEngine.get('REGISTRATIONS') || []).filter(r =>
    (r.eventId === ev.id || r.eventName === ev.name) && isRegistrationMarkedPresent(r)
  );
  const scores = IndepDataEngine.get('JUDGE_SCORES') || [];

  const filtered = regs.filter(r => {
    const shift = resolveDeptShift(r.departmentId, r.departmentName);
    const matchShift = shiftFilter === 'all' || shift === shiftFilter;
    const matchQ = !q || (r.departmentName || '').toLowerCase().includes(q) || (r.lotNumber || '').toLowerCase().includes(q) || (r.teamName || '').toLowerCase().includes(q);
    return matchShift && matchQ;
  }).sort((a, b) => {
    const na = parseInt(String(a.lotNumber || '999999').replace(/[^0-9]/g, ''), 10) || 999999;
    const nb = parseInt(String(b.lotNumber || '999999').replace(/[^0-9]/g, ''), 10) || 999999;
    return na - nb;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#8E9BAE;">No entries marked Present by the Attendance Operator yet for this event/shift.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const shift = resolveDeptShift(r.departmentId, r.departmentName);
    const existing = scores.find(s => s.eventId === ev.id && s.registrationId === r.id && (s.judgeId === user.id || s.judgeUsername === user.username));
    const names = r.type === 'Individual'
      ? `${r.participant?.name || '—'} (${r.participant?.rollNo || '—'})`
      : `<strong>${r.teamName || 'Team'}</strong> (${(r.members || []).length} members)`;
    return `
      <tr>
        <td><span class="status-pill correction" style="font-weight:800;">${r.lotNumber ? 'Lot ' + r.lotNumber : '—'}</span></td>
        <td><strong>${r.departmentName}</strong></td>
        <td><span class="status-pill ${shift === 'Shift I' ? 'approved' : 'pending'}">${shift}</span></td>
        <td style="font-size:0.84rem;">${names}</td>
        <td>
          ${existing
            ? `<strong style="color:#059669;font-size:0.95rem;">${existing.totalScore} / ${existing.maxPossible}</strong>`
            : `<span style="color:#94A3B8;">Not Scored</span>`}
        </td>
        <td>
          <button type="button" class="btn btn-sm btn-primary" onclick="openScoreEntryModal('${ev.id}', '${r.id}')">
            ${existing ? 'Edit Score' : 'Enter Score'}
          </button>
        </td>
      </tr>
    `;
  }).join('');
};

window.openScoreEntryModal = function(eventId, regId) {
  const user = IndepDataEngine.getCurrentUser();
  const ev = (IndepDataEngine.get('EVENTS') || []).find(e => e.id === eventId);
  const reg = (IndepDataEngine.get('REGISTRATIONS') || []).find(r => r.id === regId);
  if (!ev || !reg) return;

  const rubrics = getEventRubrics(ev.id);
  const maxTotal = rubrics.reduce((sum, c) => sum + (parseInt(c.maxScore, 10) || 0), 0);
  const scores = IndepDataEngine.get('JUDGE_SCORES') || [];
  const existing = scores.find(s => s.eventId === ev.id && s.registrationId === reg.id && (s.judgeId === user.id || s.judgeUsername === user.username));
  const prevCrit = existing?.criteriaScores || {};
  const shift = resolveDeptShift(reg.departmentId, reg.departmentName);

  const modal = document.createElement('div');
  modal.className = 'portal-modal-backdrop active';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="portal-modal-box" style="max-width:560px;">
      <div class="portal-modal-header">
        <div>
          <div class="portal-modal-title">Score Entry — ${ev.name}</div>
          <small style="color:#1A64F0;font-weight:700;">${reg.lotNumber ? 'Lot ' + reg.lotNumber + ' • ' : ''}${reg.departmentName} (${shift})</small>
        </div>
        <button type="button" class="portal-modal-close" id="closeJudgeScoreModal">&times;</button>
      </div>
      <form id="judgeScoreForm">
        <div class="portal-modal-body">
          ${rubrics.map(c => {
            const val = prevCrit[c.id] !== undefined ? prevCrit[c.id] : '';
            return `
              <div class="form-group-block" style="display:flex;justify-content:space-between;align-items:center;gap:12px;background:#F8FAFD;padding:10px 14px;border-radius:10px;border:1px solid #E2ECF8;">
                <div>
                  <div style="font-weight:700;color:#0A1C3E;font-size:0.9rem;">${c.criterion}</div>
                  <small style="color:#64748B;">Max Score: ${c.maxScore}</small>
                </div>
                <input type="number" class="form-input-text judge-crit-input" data-crit-id="${c.id}" data-max="${c.maxScore}" min="0" max="${c.maxScore}" step="0.5" value="${val}" required style="width:100px;text-align:center;font-weight:800;">
              </div>
            `;
          }).join('')}
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#EFF6FF;border-radius:10px;margin-bottom:12px;">
            <strong style="color:#0A1C3E;">Total Score</strong>
            <strong id="judgeModalTotalDisplay" style="color:#1A64F0;font-size:1.1rem;">0 / ${maxTotal}</strong>
          </div>
          <div class="form-group-block">
            <label class="form-label-bold">Judge Remarks (Optional)</label>
            <textarea id="judgeScoreRemarks" class="form-input-text" rows="2">${existing?.remarks || ''}</textarea>
          </div>
        </div>
        <div class="portal-modal-footer">
          <button type="button" class="btn btn-secondary" id="cancelJudgeScoreModal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Score</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  const recalc = () => {
    let total = 0;
    modal.querySelectorAll('.judge-crit-input').forEach(inp => {
      total += parseFloat(inp.value) || 0;
    });
    modal.querySelector('#judgeModalTotalDisplay').innerText = `${total} / ${maxTotal}`;
  };
  modal.querySelectorAll('.judge-crit-input').forEach(inp => inp.addEventListener('input', recalc));
  recalc();

  const close = () => modal.remove();
  modal.querySelector('#closeJudgeScoreModal').onclick = close;
  modal.querySelector('#cancelJudgeScoreModal').onclick = close;

  modal.querySelector('#judgeScoreForm').onsubmit = (e) => {
    e.preventDefault();
    const criteriaScores = {};
    let totalScore = 0;
    for (const inp of modal.querySelectorAll('.judge-crit-input')) {
      const cid = inp.getAttribute('data-crit-id');
      const maxS = parseFloat(inp.getAttribute('data-max')) || 0;
      const val = parseFloat(inp.value);
      if (isNaN(val) || val < 0 || val > maxS) {
        return IndepUI.toast(`Score must be between 0 and ${maxS}.`, 'error');
      }
      criteriaScores[cid] = val;
      totalScore += val;
    }

    const latestScores = IndepDataEngine.get('JUDGE_SCORES') || [];
    const idx = latestScores.findIndex(s => s.eventId === ev.id && s.registrationId === reg.id && (s.judgeId === user.id || s.judgeUsername === user.username));
    const entry = {
      id: idx >= 0 ? latestScores[idx].id : 'SCR-' + Date.now(),
      eventId: ev.id,
      eventName: ev.name,
      registrationId: reg.id,
      departmentId: reg.departmentId,
      departmentName: reg.departmentName,
      shift,
      lotNumber: reg.lotNumber || '',
      judgeId: user.id || '',
      judgeUsername: user.username || '',
      judgeName: user.name || 'Judge',
      criteriaScores,
      totalScore: Math.round(totalScore * 100) / 100,
      maxPossible: maxTotal,
      remarks: modal.querySelector('#judgeScoreRemarks').value.trim(),
      scoredAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    if (idx >= 0) latestScores[idx] = entry;
    else latestScores.push(entry);

    IndepDataEngine.set('JUDGE_SCORES', latestScores);
    IndepDataEngine.logActivity(`Judge ${user.name} scored ${reg.departmentName} (Lot ${reg.lotNumber || '—'}) in ${ev.name}: ${entry.totalScore}/${maxTotal}`, 'judge', user.name, 'judge');
    close();
    renderJudgeEvaluate();
    renderJudgeDashboard();
    IndepUI.toast(`Score saved: ${entry.totalScore} / ${maxTotal}`, 'success');
  };
};
