/**
 * INDEP 2026 - Shared Dynamic UI System
 * Replaces native alert/confirm/prompt with Glassmorphic Toasts & Modals
 * Provides shared Activity Log View & Image Compression helpers
 */

(function () {
  function ensureContainers() {
    if (!document.getElementById('indepToastContainer')) {
      const tc = document.createElement('div');
      tc.id = 'indepToastContainer';
      tc.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:10px;max-width:380px;width:calc(100% - 40px);pointer-events:none;';
      document.body.appendChild(tc);
    }
    if (!document.getElementById('indepDynamicModal')) {
      const m = document.createElement('div');
      m.id = 'indepDynamicModal';
      m.className = 'portal-modal-backdrop';
      m.style.zIndex = '9998';
      m.innerHTML = `
        <div class="portal-modal-box" style="max-width:640px;">
          <div class="portal-modal-header">
            <h3 id="indepDynModalTitle" style="font-family:var(--font-display);font-size:1.15rem;font-weight:800;color:#0A1C3E;margin:0;"></h3>
            <button type="button" id="indepDynModalClose" class="portal-modal-close">✕</button>
          </div>
          <div class="portal-modal-body" id="indepDynModalBody" style="padding:24px 28px;"></div>
          <div class="portal-modal-footer" id="indepDynModalFooter" style="padding:16px 28px;"></div>
        </div>
      `;
      document.body.appendChild(m);
    }
  }

  const IndepUI = {
    toast(message, type = 'info', title = null) {
      ensureContainers();
      const container = document.getElementById('indepToastContainer');
      const colors = {
        success: { bg: '#ECFDF5', border: '#10B981', text: '#065F46', icon: '✔', label: title || 'Success' },
        error:   { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B', icon: '✕', label: title || 'Action Blocked' },
        warning: { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E', icon: '⚠', label: title || 'Notice' },
        info:    { bg: '#EFF6FF', border: '#1A64F0', text: '#1E3A8A', icon: 'ℹ', label: title || 'Notification' }
      };
      const cfg = colors[type] || colors.info;

      const el = document.createElement('div');
      el.style.cssText = `
        pointer-events:auto;
        background:rgba(255,255,255,0.96);
        backdrop-filter:blur(16px);
        -webkit-backdrop-filter:blur(16px);
        border:1.5px solid ${cfg.border};
        border-left:5px solid ${cfg.border};
        border-radius:14px;
        padding:12px 16px;
        box-shadow:0 14px 32px rgba(11,37,98,0.18);
        display:flex;
        align-items:flex-start;
        gap:12px;
        animation:indepToastIn 0.25s ease forwards;
      `;
      el.innerHTML = `
        <span style="width:26px;height:26px;border-radius:50%;background:${cfg.bg};color:${cfg.text};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.85rem;flex-shrink:0;">${cfg.icon}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:800;font-size:0.86rem;color:#0A1C3E;">${cfg.label}</div>
          <div style="font-size:0.84rem;color:#475569;margin-top:2px;line-height:1.4;word-break:break-word;">${message}</div>
        </div>
        <button type="button" style="border:none;background:transparent;color:#94A3B8;cursor:pointer;font-size:1rem;padding:0 2px;">✕</button>
      `;

      const closeBtn = el.querySelector('button');
      const remove = () => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(20px)';
        el.style.transition = 'all 0.2s ease';
        setTimeout(() => el.remove(), 200);
      };
      closeBtn.onclick = remove;
      container.appendChild(el);
      setTimeout(remove, 4200);
    },

    confirm({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = {}) {
      ensureContainers();
      return new Promise(resolve => {
        const modal = document.getElementById('indepDynamicModal');
        const titleEl = document.getElementById('indepDynModalTitle');
        const bodyEl = document.getElementById('indepDynModalBody');
        const footerEl = document.getElementById('indepDynModalFooter');
        const closeBtn = document.getElementById('indepDynModalClose');

        titleEl.textContent = title;
        bodyEl.innerHTML = `<p style="color:#334155;font-size:0.95rem;line-height:1.55;margin:0;">${message}</p>`;
        footerEl.innerHTML = `
          <button type="button" class="btn btn-secondary" id="indepConfirmCancel">${cancelText}</button>
          <button type="button" class="btn btn-primary" id="indepConfirmOk" style="${danger ? 'background:linear-gradient(135deg,#EF4444,#DC2626);box-shadow:0 4px 12px rgba(220,38,38,0.28);' : ''}">${confirmText}</button>
        `;

        const cleanup = (val) => {
          modal.classList.remove('active');
          resolve(val);
        };

        closeBtn.onclick = () => cleanup(false);
        document.getElementById('indepConfirmCancel').onclick = () => cleanup(false);
        document.getElementById('indepConfirmOk').onclick = () => cleanup(true);
        modal.classList.add('active');
      });
    },

    formModal({ title = 'Enter Details', message = '', fields = [], submitText = 'Save' } = {}) {
      ensureContainers();
      return new Promise(resolve => {
        const modal = document.getElementById('indepDynamicModal');
        const titleEl = document.getElementById('indepDynModalTitle');
        const bodyEl = document.getElementById('indepDynModalBody');
        const footerEl = document.getElementById('indepDynModalFooter');
        const closeBtn = document.getElementById('indepDynModalClose');

        titleEl.textContent = title;
        const fieldsHtml = fields.map(f => {
          if (f.type === 'textarea') {
            return `
              <div class="form-group-block">
                <label class="form-label-bold">${f.label} ${f.required ? '<span style="color:#EF4444">*</span>' : ''}</label>
                <textarea id="dyn_f_${f.name}" class="form-input-text" rows="3" ${f.required ? 'required' : ''}>${f.value || ''}</textarea>
              </div>
            `;
          }
          if (f.type === 'select') {
            const opts = (f.options || []).map(o => {
              const val = typeof o === 'object' ? o.value : o;
              const lbl = typeof o === 'object' ? o.label : o;
              return `<option value="${val}" ${val === f.value ? 'selected' : ''}>${lbl}</option>`;
            }).join('');
            return `
              <div class="form-group-block">
                <label class="form-label-bold">${f.label}</label>
                <select id="dyn_f_${f.name}" class="form-input-text">${opts}</select>
              </div>
            `;
          }
          return `
            <div class="form-group-block">
              <label class="form-label-bold">${f.label} ${f.required ? '<span style="color:#EF4444">*</span>' : ''}</label>
              <input type="${f.type || 'text'}" id="dyn_f_${f.name}" class="form-input-text" value="${f.value || ''}" ${f.required ? 'required' : ''}>
            </div>
          `;
        }).join('');

        bodyEl.innerHTML = `
          ${message ? `<p style="color:#5E718D;font-size:0.88rem;margin-bottom:14px;">${message}</p>` : ''}
          <form id="indepDynForm">${fieldsHtml}</form>
        `;
        footerEl.innerHTML = `
          <button type="button" class="btn btn-secondary" id="indepFormCancel">Cancel</button>
          <button type="submit" form="indepDynForm" class="btn btn-primary">${submitText}</button>
        `;

        const cleanup = (val) => {
          modal.classList.remove('active');
          resolve(val);
        };

        closeBtn.onclick = () => cleanup(null);
        document.getElementById('indepFormCancel').onclick = () => cleanup(null);
        document.getElementById('indepDynForm').onsubmit = (e) => {
          e.preventDefault();
          const result = {};
          fields.forEach(f => {
            const input = document.getElementById(`dyn_f_${f.name}`);
            result[f.name] = input ? input.value.trim() : '';
          });
          cleanup(result);
        };
        modal.classList.add('active');
      });
    },

    infoModal({ title = 'Details', html = '', maxWidth = '620px' } = {}) {
      ensureContainers();
      const modal = document.getElementById('indepDynamicModal');
      const box = modal.querySelector('.portal-modal-box');
      box.style.maxWidth = maxWidth;
      document.getElementById('indepDynModalTitle').textContent = title;
      document.getElementById('indepDynModalBody').innerHTML = html;
      document.getElementById('indepDynModalFooter').innerHTML = `
        <button type="button" class="btn btn-primary" id="indepInfoCloseBtn">Close</button>
      `;
      const close = () => {
        modal.classList.remove('active');
        box.style.maxWidth = '520px';
      };
      document.getElementById('indepDynModalClose').onclick = close;
      document.getElementById('indepInfoCloseBtn').onclick = close;
      modal.classList.add('active');
    },

    readImageAsDataURL(file, maxWidth = 960) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.onload = (e) => {
          const img = new Image();
          img.onerror = () => resolve(e.target.result);
          img.onload = () => {
            const scale = Math.min(1, maxWidth / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    },

    renderLogView(containerId, { roleFilter = 'all', searchId = null } = {}) {
      const container = document.getElementById(containerId);
      if (!container) return;

      const activities = IndepDataEngine.get('ACTIVITIES') || [];
      const query = searchId ? (document.getElementById(searchId)?.value || '').toLowerCase() : '';

      const filtered = activities.filter(a => {
        const matchRole = roleFilter === 'all' || (a.role || '').toLowerCase() === roleFilter.toLowerCase();
        const matchQuery = !query || (a.text || '').toLowerCase().includes(query) || (a.actor || '').toLowerCase().includes(query) || (a.type || '').toLowerCase().includes(query);
        return matchRole && matchQuery;
      });

      if (filtered.length === 0) {
        container.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px;color:#8E9BAE;">No activity logs recorded yet.</td></tr>`;
        return;
      }

      container.innerHTML = filtered.map(a => `
        <tr>
          <td style="white-space:nowrap;font-size:0.82rem;color:#64748B;">${a.time || '—'}</td>
          <td>
            <div style="font-weight:700;color:#0A1C3E;">${a.actor || 'System'}</div>
            <span class="status-pill active" style="font-size:0.7rem;padding:2px 8px;margin-top:2px;">${(a.role || 'system').toUpperCase()}</span>
          </td>
          <td><span class="status-pill correction" style="font-size:0.74rem;">${(a.type || 'general').toUpperCase()}</span></td>
          <td style="font-size:0.88rem;color:#1E293B;">${a.text}</td>
        </tr>
      `).join('');
    },

    _openMediaDb() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error('No IndexedDB'));
        const req = indexedDB.open('indep2026_media', 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('files')) {
            req.result.createObjectStore('files');
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },

    async saveLocalFile(file) {
      try {
        const db = await this._openMediaDb();
        const key = 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        await new Promise((resolve, reject) => {
          const tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').put(file, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return 'idb://' + key;
      } catch (err) {
        return '';
      }
    },

    async resolveFileUrl(fileUrl) {
      if (!fileUrl || !String(fileUrl).startsWith('idb://')) return fileUrl || '';
      try {
        const key = String(fileUrl).slice(6);
        const db = await this._openMediaDb();
        const blob = await new Promise((resolve, reject) => {
          const tx = db.transaction('files', 'readonly');
          const req = tx.objectStore('files').get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
        return blob ? URL.createObjectURL(blob) : '';
      } catch (err) {
        return '';
      }
    }
  };

  // Inject toast keyframes once
  if (!document.getElementById('indepToastKeyframes')) {
    const style = document.createElement('style');
    style.id = 'indepToastKeyframes';
    style.textContent = `@keyframes indepToastIn { from { opacity:0; transform:translateX(24px); } to { opacity:1; transform:translateX(0); } }`;
    document.head.appendChild(style);
  }

  window.IndepIcons = {
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    delete: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
    approve: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    reject: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
    view: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
    warn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
    key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>`,
    power: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path><line x1="12" y1="2" x2="12" y2="12"></line></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>`,
    undo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"></polyline><path d="M20 20v-7a4 4 0 0 0-4-4H4"></path></svg>`,
    calendar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    mapPin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`,
    users: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
    paperclip: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>`,
    fileText: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`,
    award: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>`
  };

  window.IndepUI = IndepUI;

  // Responsive Mobile Sidebar Drawer
  document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.portal-sidebar');
    const topbar = document.querySelector('.portal-topbar');
    if (!sidebar || !topbar) return;

    let backdrop = document.querySelector('.portal-sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'portal-sidebar-backdrop';
      document.body.appendChild(backdrop);
    }

    if (!topbar.querySelector('.portal-mobile-menu-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'portal-mobile-menu-btn';
      btn.setAttribute('aria-label', 'Toggle navigation menu');
      btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
      topbar.insertBefore(btn, topbar.firstChild);

      const closeMenu = () => {
        sidebar.classList.remove('mobile-open');
        backdrop.classList.remove('open');
      };

      btn.addEventListener('click', () => {
        const isOpen = sidebar.classList.toggle('mobile-open');
        backdrop.classList.toggle('open', isOpen);
      });

      backdrop.addEventListener('click', closeMenu);
      sidebar.querySelectorAll('.sidebar-nav-link').forEach(link => {
        link.addEventListener('click', () => {
          if (window.innerWidth <= 900) closeMenu();
        });
      });
    }
  });
})();
