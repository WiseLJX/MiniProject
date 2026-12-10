const forgotForm = document.getElementById('forgot-password-card');

forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Retrieve and trim form inputs
  const emailInput = document.getElementById('reset-email');
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');

  const emailError = document.getElementById('reset-email-error');
  const mismatchError = document.getElementById('password-mismatch-error');
  const resetBtn = document.getElementById('resetBtn');

  const email = emailInput.value.trim();
  const newPassword = newPasswordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  // Reset previous validation states
  emailInput.classList.remove('email-not-found');
  emailError.style.display = 'none';
  confirmPasswordInput.classList.remove('password-wrong');
  mismatchError.style.display = 'none';

  // 1. Validate that both password fields match
  if (newPassword !== confirmPassword) {
    confirmPasswordInput.classList.add('password-wrong');
    mismatchError.style.display = 'block';
    confirmPasswordInput.focus();
    confirmPasswordInput.value = '';
    return;
  }

  resetBtn.disabled = true;
  resetBtn.textContent = 'Updating...';

  try {
    // 2. Verify whether the registered email exists in the USERS table
    const { data: existingUsers, error: fetchError } = await supabaseClient
      .from('USERS')
      .select('userID, email, accountStatus')
      .eq('email', email);

    if (fetchError) {
      throw fetchError;
    }

    if (!existingUsers || existingUsers.length === 0) {
      emailInput.classList.add('email-not-found');
      emailError.style.display = 'block';
      emailInput.focus();
      return;
    }

    const user = existingUsers[0];

    // Prevent password reset for deactivated accounts
    if (user.accountStatus && user.accountStatus.toLowerCase() !== 'active') {
      alert('This account is deactivated. Please contact admin for assistance.');
      return;
    }

    // 3. Encode the new password using Base64 to match checkAcc.js login logic
    const newPasswordHash = btoa(newPassword);

    // 4. Update passwordHash in Supabase USERS table
    const { error: updateError } = await supabaseClient
      .from('USERS')
      .update({ passwordHash: newPasswordHash })
      .eq('userID', user.userID);

    if (updateError) {
      throw updateError;
    }

    alert('Password reset successfully! Please log in with your new password.');
    window.location.href = '../modules/login.html';
  } catch (err) {
    console.error('Password reset error:', err);
    alert('Failed to reset password: ' + err.message);
  } finally {
    resetBtn.disabled = false;
    resetBtn.textContent = 'Reset Password';
  }
});

// Clear email error styling when the user types again
document.getElementById('reset-email').addEventListener('input', () => {
  document.getElementById('reset-email').classList.remove('email-not-found');
  document.getElementById('reset-email-error').style.display = 'none';
});

// Clear password mismatch error styling when the user types again
document.getElementById('confirm-password').addEventListener('input', () => {
  document.getElementById('confirm-password').classList.remove('password-wrong');
  document.getElementById('password-mismatch-error').style.display = 'none';
});