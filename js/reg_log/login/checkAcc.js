// Auto-login on page load if "Remember Me" was previously checked
window.addEventListener('DOMContentLoaded', () => {
  const rememberedUserID = localStorage.getItem('currentUserID');
  const rememberedRole = localStorage.getItem('userRole');

  if (rememberedUserID) {
    const cleanID = rememberedUserID.trim().toUpperCase();
    sessionStorage.setItem('currentUserID', cleanID);

    // Redirect automatically based on userID prefix
    if (cleanID.startsWith('A')) {
      sessionStorage.setItem('userRole', rememberedRole || 'admin');
      window.location.replace('../modules/admin/edit_menu.html');
    } else if (cleanID.startsWith('U')) {
      sessionStorage.setItem('userRole', rememberedRole || 'user');
      window.location.replace('../modules/home.html');
    } else if (cleanID.startsWith('K')) {
      sessionStorage.setItem('userRole', rememberedRole || 'kitchen');
      window.location.replace('../modules/kitchen/edit_status.html');
    }
  }
});

const loginForm = document.getElementById('login-card');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Trim the input values to remove leading and trailing whitespace
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const passwordHash = btoa(password); // Hash the password using Base64 encoding
  const isRemembered = document.getElementById('rememberMe')?.checked || false;

  // Get references to the input fields and error message elements
  const emailInput = document.getElementById('email');
  const emailError = document.getElementById('email-not-found-error');
  const passwordInput = document.getElementById('password');
  const passwordError = document.getElementById('password-wrong-error');

  // Check if the email exists in the USERS table
  const { data: existingUsers, error: checkError } = await supabaseClient
    .from('USERS')
    .select('*')
    .eq('email', email);

  if (checkError) {
    console.error('Database error:', checkError);
    return;
  }

  // If the email does not exist, show an error message and stop the login process
  if (!existingUsers || existingUsers.length === 0) {
    emailInput.classList.add('email-not-found');  // Email input box turns red
    emailError.style.display = 'block';           // Show the error message
    emailInput.focus();                           // Cursor returns to email input field
    emailInput.value = '';                        // Clear the email input field
    return;                                       // Stop further execution
  }

  // Verify the hashed password
  const user = existingUsers[0];
  if (user.passwordHash !== passwordHash) {
    passwordInput.classList.add('password-wrong');
    passwordError.style.display = 'block';
    passwordInput.focus();
    passwordInput.value = '';
    return;
  }

  // Determine user role and target redirect URL from userID prefix
  const userID = user.userID.trim().toUpperCase();
  let role = '';
  let redirectUrl = '';

  if (userID.startsWith('A')) {
    role = 'admin';
    redirectUrl = '../modules/admin/edit_menu.html';
  } else if (userID.startsWith('U')) {
    role = 'user';
    redirectUrl = '../modules/home.html';
  } else if (userID.startsWith('K')) {
    role = 'kitchen';
    redirectUrl = '../modules/kitchen/edit_status.html';
  }

  // Save active session to sessionStorage
  sessionStorage.setItem('currentUserID', userID);
  if (role) sessionStorage.setItem('userRole', role);

  // Persist credentials in localStorage only if "Remember Me" is checked
  if (isRemembered) {
    localStorage.setItem('currentUserID', userID);
    if (role) localStorage.setItem('userRole', role);
  } else {
    localStorage.removeItem('currentUserID');
    localStorage.removeItem('userRole');
  }

  // Redirect user to their designated portal
  if (redirectUrl) {
    window.location.href = redirectUrl;
  }
});

// Clear email validation errors on user input
document.getElementById('email').addEventListener('input', () => {
  document.getElementById('email').classList.remove('email-not-found');
  document.getElementById('email-not-found-error').style.display = 'none';
});

// Clear password validation errors on user input
document.getElementById('password').addEventListener('input', () => {
  document.getElementById('password').classList.remove('password-wrong');
  document.getElementById('password-wrong-error').style.display = 'none';
});