// Auto-login if "Remember Me" was previously checked
window.addEventListener('DOMContentLoaded', () => {
  const rememberedUserID = localStorage.getItem('currentUserID');
  const rememberedRole = localStorage.getItem('currentUserRole');

  if (rememberedUserID) {
    // Restore sessionStorage so other pages (profile, order, etc.) work seamlessly
    sessionStorage.setItem('currentUserID', rememberedUserID);
    if (rememberedRole) sessionStorage.setItem('currentUserRole', rememberedRole);

    // Redirect straight to Home (or Admin dashboard if admin)
    if (rememberedRole && rememberedRole.toLowerCase() === 'admin') {
      window.location.replace('../modules/admin_dashboard.html');
    } else {
      window.location.replace('../modules/home.html');
    }
  }
});

const loginForm = document.getElementById('login-card');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const emailInput = document.getElementById('email').value.trim();
  const passwordInput = document.getElementById('password').value;
  const rememberCheckbox = document.getElementById('rememberMe');
  const isRemembered = rememberCheckbox ? rememberCheckbox.checked : false;

  try {
    const { data: user, error } = await supabaseClient
      .from('USERS')
      .select('*')
      .eq('email', emailInput)
      .eq('password', passwordInput)
      .maybeSingle();

    if (error) throw error;

    if (!user) {
      alert('Invalid email or password. Please try again.');
      return;
    }

    if (user.accountStatus && user.accountStatus.toLowerCase() !== 'active') {
      alert('Your account is inactive or deactivated. Please contact admin.');
      return;
    }

    // Always save to sessionStorage for active tab session
    sessionStorage.setItem('currentUserID', user.userID);
    sessionStorage.setItem('currentUserName', user.fullName || '');
    if (user.role) sessionStorage.setItem('currentUserRole', user.role);

    // Save to localStorage ONLY when Remember Me is checked
    if (isRemembered) {
      localStorage.setItem('currentUserID', user.userID);
      localStorage.setItem('currentUserName', user.fullName || '');
      if (user.role) localStorage.setItem('currentUserRole', user.role);
    } else {
      localStorage.removeItem('currentUserID');
      localStorage.removeItem('currentUserName');
      localStorage.removeItem('currentUserRole');
    }

    // Redirect based on role
    if (user.role && user.role.toLowerCase() === 'admin') {
      window.location.href = '../modules/admin_dashboard.html';
    } else {
      window.location.href = '../modules/home.html';
    }
  } catch (err) {
    console.error('Login error:', err);
    alert('Login failed: ' + err.message);
  }
});