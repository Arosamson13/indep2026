/**
 * INDEP 2026 - Unified Auth Controller
 * Automatically detects user role (Admin, Department, Validator, Operator)
 * and redirects to the corresponding dashboard.
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const loginAlert = document.getElementById('loginAlert');
  const alertText = document.getElementById('alertText');
  const submitBtn = document.getElementById('submitLoginBtn');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const togglePassBtn = document.getElementById('togglePasswordBtn');
  const devModeBanner = document.getElementById('devModeLoginBanner');

  // Check Developer Mode status on load
  const settings = (typeof IndepDataEngine !== 'undefined') ? IndepDataEngine.get('SETTINGS') : {};
  if (devModeBanner && settings && settings.developerMode) {
    devModeBanner.style.display = 'block';
  }

  // Toggle Password Visibility
  if (togglePassBtn && passwordInput) {
    togglePassBtn.addEventListener('click', () => {
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      togglePassBtn.innerHTML = type === 'password'
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
    });
  }

  // Unified Auth Submit Handler
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const username = usernameInput.value.trim();
      const password = passwordInput.value.trim();

      if (!username || !password) {
        showAlert('Please enter both username and password.', 'error');
        return;
      }

      const originalBtnText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg class="spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 0.8s linear infinite;">
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
          <path d="M12 2a10 10 0 0 1 10 10"></path>
        </svg>
        Authenticating...
      `;

      try {
        // Fast auth sync if not yet connected; also re-verify against server if local check fails
        let dbSynced = Boolean(typeof IndepDataEngine !== 'undefined' && IndepDataEngine._dbConnected);
        if (!dbSynced && typeof IndepDataEngine !== 'undefined') {
          dbSynced = IndepDataEngine.syncAuthFromServer
            ? await IndepDataEngine.syncAuthFromServer()
            : await IndepDataEngine.syncFromServer();
        }

        const resolveCredentials = () => {
          const curSettings = (typeof IndepDataEngine !== 'undefined') ? IndepDataEngine.get('SETTINGS') : {};
          const isDevMode = Boolean(curSettings && curSettings.developerMode);
          let user = null;
          let target = 'admin-dashboard.html';
          let disabledMsg = '';

          // 1. Check Admin credentials
          const adminUser = String((curSettings && curSettings.adminUsername) || 'admin').trim();
          const adminPass = String((curSettings && curSettings.adminPassword) || 'indep@2026').trim();
          if (username.toLowerCase() === adminUser.toLowerCase() && password === adminPass) {
            user = { username: adminUser, role: 'admin', name: 'Administrator', title: 'Central Admin' };
            target = 'admin-dashboard.html';
          }

          // 2. Check Department credentials
          if (!user && typeof IndepDataEngine !== 'undefined') {
            const depts = IndepDataEngine.get('DEPARTMENTS') || [];
            const matchedDept = depts.find(d =>
              String(d.username || '').trim().toLowerCase() === username.toLowerCase() &&
              String(d.tempPassword ?? d.password ?? '').trim() === password
            );
            if (matchedDept) {
              if (matchedDept.status !== 'active') {
                disabledMsg = 'This department account is currently deactivated. Please contact Admin.';
              } else {
                user = {
                  username: String(matchedDept.username).trim(),
                  role: 'department',
                  departmentId: matchedDept.id,
                  departmentName: matchedDept.name,
                  code: matchedDept.code
                };
                target = 'dept-dashboard.html';
              }
            }
          }

          // 3. Check Staff credentials
          if (!user && !disabledMsg && typeof IndepDataEngine !== 'undefined') {
            const staffList = IndepDataEngine.get('STAFF_USERS') || [];
            const matchedStaff = staffList.find(s =>
              String(s.username || '').trim().toLowerCase() === username.toLowerCase() &&
              String(s.password || '').trim() === password
            );
            if (matchedStaff) {
              if (matchedStaff.status !== 'active') {
                disabledMsg = 'This staff account is currently disabled. Please contact Admin.';
              } else {
                user = {
                  id: matchedStaff.id,
                  username: String(matchedStaff.username).trim(),
                  name: matchedStaff.name,
                  role: matchedStaff.role,
                  assignedEvents: matchedStaff.assignedEvents || [],
                  assignedDocTypes: matchedStaff.assignedDocTypes || [],
                  allowDownload: matchedStaff.allowDownload !== false,
                  deskName: matchedStaff.deskName || ''
                };
                target = matchedStaff.role === 'validator'
                  ? 'validator-dashboard.html'
                  : (matchedStaff.role === 'organiser'
                      ? 'organiser-dashboard.html'
                      : (matchedStaff.role === 'judge' ? 'judge-dashboard.html' : 'operator-dashboard.html'));
              }
            }
          }

          return { user, target, disabledMsg, isDevMode };
        };

        let authRes = resolveCredentials();
        if (!authRes.user && !authRes.disabledMsg && typeof IndepDataEngine !== 'undefined' && IndepDataEngine.syncAuthFromServer) {
          const freshSynced = await IndepDataEngine.syncAuthFromServer();
          if (freshSynced) {
            dbSynced = true;
            authRes = resolveCredentials();
          }
        }

        const { user: authenticatedUser, target: redirectTarget, disabledMsg: accountDisabledMsg, isDevMode } = authRes;

        if (accountDisabledMsg) {
          showAlert(accountDisabledMsg, 'error');
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
          return;
        }

        if (authenticatedUser) {
          if (isDevMode && authenticatedUser.role !== 'admin') {
            showAlert('Developer Mode is currently enabled by Admin. Non-admin logins are temporarily disabled.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
            return;
          }

          if (typeof IndepDataEngine !== 'undefined') {
            IndepDataEngine.setCurrentUser(authenticatedUser);
            IndepDataEngine.logActivity(
              `${authenticatedUser.name || authenticatedUser.departmentName} logged in successfully`,
              'auth',
              authenticatedUser.name || authenticatedUser.departmentName,
              authenticatedUser.role
            );
          }

          showAlert(`Welcome, ${authenticatedUser.name || authenticatedUser.departmentName}! Redirecting...`, 'success');
          submitBtn.innerHTML = `Authenticated`;
          submitBtn.classList.add('btn-success');
          setTimeout(() => {
            window.location.href = redirectTarget;
          }, 100);
        } else {
          const deptsCount = (typeof IndepDataEngine !== 'undefined' && Array.isArray(IndepDataEngine.get('DEPARTMENTS')))
            ? IndepDataEngine.get('DEPARTMENTS').length
            : 0;
          if (!dbSynced && deptsCount === 0) {
            showAlert('Database server unreachable. Department accounts require PHP/MySQL on the live server.', 'error');
          } else {
            showAlert('Invalid username or password. Please try again.', 'error');
          }
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        }
      } catch (err) {
        showAlert('An error occurred during authentication. Please retry.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    });
  }

  function showAlert(message, type) {
    if (!loginAlert || !alertText) return;
    alertText.innerText = message;
    loginAlert.className = `login-alert alert-${type}`;
    loginAlert.style.display = 'flex';
  }

  window.addEventListener('indep:db-synced', () => {
    const s = (typeof IndepDataEngine !== 'undefined') ? IndepDataEngine.get('SETTINGS') : {};
    if (devModeBanner) {
      devModeBanner.style.display = (s && s.developerMode) ? 'block' : 'none';
    }
  });
});
