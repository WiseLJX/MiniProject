const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginForm = document.getElementById('login-card');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Trim the input values to remove leading and trailing whitespace
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const passwordHash = btoa(password); // Hash the password using Base64 encoding

  // Get references to the input fields and error message elements
  const emailInput = document.getElementById('email');
  const emailError = document.getElementById('email-not-found-error');
  const passwordInput = document.getElementById('password');
  const passwordError = document.getElementById('password-wrong-error');

  // Check if the email exists in the USERS table
  const { data: existingUsers, error: checkError } = await supabaseClient
    .from('USERS')
    .select('*')
    .eq('email', email)

  if (checkError) {
    console.error('Database error:', checkError);
    return;
  }
  
  // If the email does not exist, show an error message and stop the login process
  if (!existingUsers || existingUsers.length === 0) {
    emailInput.classList.add('email-not-found');  // email input box turns red
    emailError.style.display = 'block';           // show the error message
    emailInput.focus();                             // cursor returns to email input field
    emailInput.value = '';                          // clear the email input field
    return;                                   // stop further execution, do not proceed with login
  }

  const user = existingUsers[0];
  if (user.passwordHash !== passwordHash) {
    passwordInput.classList.add('password-wrong');
    passwordError.style.display = 'block';
    passwordInput.focus();
    passwordInput.value = '';
    return;
  }

  const userID = user.userID.trim().toUpperCase();

  sessionStorage.setItem('currentUserID', userID);

  if (userID.startsWith('A')) {
    sessionStorage.setItem('userRole', 'admin');
    window.location.href = '../modules/admin/admin-dashboard.html';
  } else {
    sessionStorage.setItem('userRole', 'user');
    window.location.href = '../modules/home.html';
  }
  
});

document.getElementById('email').addEventListener('input', () => {
  document.getElementById('email').classList.remove('email-not-found');
  document.getElementById('email-not-found-error').style.display = 'none';
});

document.getElementById('password').addEventListener('input', () => {
  document.getElementById('password').classList.remove('password-wrong');
  document.getElementById('password-wrong-error').style.display = 'none';
});

