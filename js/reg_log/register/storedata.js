const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const registerForm = document.getElementById('register-card');

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Get references to the input fields and error message elements
  const emailInput = document.getElementById('email');
  const emailError = document.getElementById('email-repeat-error');
  const phoneInput = document.getElementById('phone');
  const phoneError = document.getElementById('phone-error');
  const passwordInput = document.getElementById('password');
  const passwordMismatchError = document.getElementById('password-mismatch-error');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const passwordError = document.getElementById('password-error');
  const confirmPasswordError = document.getElementById('confirm-password-error');

  // Trim the input values to remove leading and trailing whitespace
  const fullName = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  emailInput.classList.remove('input-error');
  emailError.style.display = 'none';

  const { data: latestUser } = await supabaseClient
  .from('USERS')
  .select('userID')
  .like('userID', 'U%')
  .order('userID', { ascending: false })
  .limit(1);

  let newUserId = 'U001'; // if no users exist, start with U001

  if (latestUser && latestUser.length > 0) {
    const lastId = latestUser[0].userID;        // example: "U009"
    const numPart = parseInt(lastId.replace(/\D/g, ''), 10); // extract the numeric part and convert to integer -> 9
    const nextNum = numPart + 1;                // increment the number -> 10
    // pad the number with leading zeros to ensure it's 3 digits and prepend 'U' -> "U010"
    newUserId = 'U' + String(nextNum).padStart(3, '0'); 
  }

  // Check if the email already exists in the USERS table
  const { data: existingUsers, error: checkError } = await supabaseClient
    .from('USERS')
    .select('email')
    .eq('email', email);
  
    // If the email already exists, show an error message and stop the registration process
  if (existingUsers && existingUsers.length > 0) {
    emailInput.classList.add('email-repeat');  // email input box turns red
    emailError.style.display = 'block';       // show the error message
    emailInput.focus();                       // cursor returns to email input field
    emailInput.value = '';                    // clear the email input field
    return;                                   // stop further execution, do not write to database
  }

  if (phone.length > 11 || phone.length < 10 || !/^\d+$/.test(phone)) {
    phoneInput.classList.add('phone-error');  // phone input box turns red
    phoneError.style.display = 'block';
    phoneError.textContent = 'Error: Please enter a valid phone number (10-11 digits).'; // show the error message
    phoneInput.focus();
    phoneInput.value = '';
    return;
  }

  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    passwordInput.classList.add('password-wrong');
    confirmPasswordInput.classList.add('password-wrong');
    passwordError.style.display = 'block'; // show the error message
    passwordInput.focus();                  // cursor returns to password input field
    passwordInput.value = '';                // clear the password input field
    confirmPasswordInput.value = '';                // clear the confirm password input field
    return;
  }

  if (password !== confirmPassword) {
    passwordInput.classList.add('password-mismatch');
    confirmPasswordInput.classList.add('password-mismatch');
    passwordMismatchError.style.display = 'block'; // show the error message
    confirmPasswordError.style.display = 'block'; // show the error message
    passwordInput.focus();                  // cursor returns to password input field
    passwordInput.value = '';                // clear the password input field
    confirmPasswordInput.value = '';                // clear the confirm password input field
    return;
  }

  const { data, error } = await supabaseClient
    .from('USERS') 
    .insert([
      {
        userID: newUserId,
        fullName: fullName,
        email: email,
        phoneNo: phone,
        passwordHash: btoa(password),
        accountStatus: 'Active',
        createdAt: new Date().toISOString() // Store the current date and time in ISO format
      }
    ]);

  if (error) {
    console.error('Supabase warning:', error);
    alert('Register Fail: ' + error.message);
  } else {
    alert('Register Success! Data has been stored in Supabase');
    window.location.href = '../modules/login.html'; // Redirect to login page after successful registration
  }
});

// when user starts typing in the email field, remove the error message and red border
document.getElementById('email').addEventListener('input', () => {
  document.getElementById('email').classList.remove('email-repeat');
  document.getElementById('email-repeat-error').style.display = 'none';
});

document.getElementById('phone').addEventListener('input', () => {
  document.getElementById('phone').classList.remove('phone-error');
  document.getElementById('phone-error').style.display = 'none';
});

document.getElementById('password').addEventListener('input', () => {
  document.getElementById('password').classList.remove('password-wrong');
  document.getElementById('confirmPassword').classList.remove('password-wrong');
  document.getElementById('password-error').style.display = 'none';
  document.getElementById('confirm-password-error').style.display = 'none';
});

document.getElementById('confirmPassword').addEventListener('input', () => {
  document.getElementById('password').classList.remove('password-mismatch');
  document.getElementById('password-error').style.display = 'none';
  document.getElementById('password-mismatch-error').style.display = 'none';
});

document.getElementById('confirmPassword').addEventListener('input', () => {
  document.getElementById('confirmPassword').classList.remove('password-mismatch');
  document.getElementById('confirm-password-error').style.display = 'none';
  document.getElementById('password-mismatch-error').style.display = 'none';
});