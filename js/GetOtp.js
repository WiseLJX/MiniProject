// get otp modal
const getOtpBtn = document.querySelector('#getOtp');
const otpModal = document.getElementById('otpModal');
const closeModal = document.getElementById('closeModal');
const otpInputs = document.querySelectorAll('.otp-input');

// country code select
const countrySelect = document.querySelector('.phone-code');
const phoneInput = document.getElementById('phoneInput');
const verifyBtn = document.getElementById('verifyBtn');
const otpDesc = document.querySelector('.otp-desc');

// Initialize the country code select with default value
let generatedOtp = "";

//1. click the "Get OTP" button to show the modal and generate OTP
getOtpBtn.addEventListener('click', (e) => {
  e.preventDefault(); // Prevent form submission

  // Get the selected country code and phone number
  const code = countrySelect ? countrySelect.value : '+60';
  const number = phoneInput.value.trim();

  // Validate the phone number input
  if (!number) {
    alert("Please enter your phone number first!");
    return;
  } else if (number.length < 6 || number.length > 15) {
    alert("Please enter a valid phone number (6-15 digits)!");
    return;
  }

  // Generate a random 6-digit OTP
  generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  otpInputs.forEach(input => input.value = "");

  // Display the OTP description with the generated OTP
  if (otpDesc) {
    otpDesc.textContent = `Sent to ${code} ${number} (Demo OTP: ${generatedOtp})`;
  }

  // Alert the user with the generated OTP for demo purposes
  alert(`【QEats】Your verification code is: ${generatedOtp}`);
  otpModal.classList.add('active');
  if (otpInputs.length > 0) otpInputs[0].focus();
})

// 2. click the close button to hide the modal
closeModal.addEventListener('click', () => {
  otpModal.classList.remove('active');
});

// 3. click the modal overlay to hide the modal
otpModal.addEventListener('click', (e) => {
  if (e.target === otpModal) {
    otpModal.classList.remove('active');
  }
});

// 4. entering OTP logic
otpInputs.forEach((input, index) => {
  input.addEventListener('input', (e) => {
    if (e.target.value && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus(); // 输入数字后跳到下一个
    }
  });

  // 4. press Backspace to go back to the previous input box if the current one is empty
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !e.target.value && index > 0) {
      otpInputs[index - 1].focus(); // 按 Backspace 删除时倒退回上一个
    }
  });
});

// 5. paste event to handle pasting OTP
otpInputs.forEach((input, index) => {
  // 1. enter number and automatically jump to the next input box
  input.addEventListener('input', (e) => {
    if (e.target.value && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
  });

  // 2. press Backspace to go back to the previous input box if the current one is empty
input.addEventListener('keydown', (e) => {
  if (e.key === 'Backspace' && !e.target.value && index > 0) {
    otpInputs[index - 1].focus();
  }
});

  // 3. paste event to handle pasting OTP
input.addEventListener('paste', (e) => {
  e.preventDefault();
  const pasteData = (e.clipboardData || window.clipboardData).getData('text').trim();
    
  // Check if the pasted data is a string of digits
  if (/^\d+$/.test(pasteData)) {
    const digits = pasteData.split('');
    otpInputs.forEach((inp, i) => {
      if (digits[i]) {
        inp.value = digits[i];
      }
    });
    // Focus on the last filled input box after pasting
    const lastIndex = Math.min(digits.length - 1, otpInputs.length - 1);
    if (lastIndex >= 0) otpInputs[lastIndex].focus();
  }
});
});

// 5. click the "Verify" button to check the OTP
verifyBtn.addEventListener('click', () => {
  let userEnteredOtp = "";
  otpInputs.forEach(input => {
    userEnteredOtp += input.value;
  });

  // check if the user has entered a complete 6-digit OTP
  if (userEnteredOtp.length < 6) {
    alert("Please enter the complete 6-digit OTP!");
    return;
  }

  // Compare the user-entered OTP with the generated OTP
  if (userEnteredOtp === generatedOtp) {
    alert("Login successful! Welcome to QEats.");
    otpModal.classList.remove('active');

    // Redirect to the home.html page after successful login
    window.location.href = "home.html";

  } else {
    alert("Incorrect OTP code, please try again!");
    otpInputs.forEach(input => input.value = "");
    otpInputs[0].focus();
  }
});