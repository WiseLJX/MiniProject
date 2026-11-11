// 获取元素
const getOtpBtn = document.querySelector('.get-otp');
const otpModal = document.getElementById('otpModal');
const closeModal = document.getElementById('closeModal');
const otpInputs = document.querySelectorAll('.otp-input');

//1. 点击获取验证码按钮显示弹窗
getOtpBtn.addEventListener('click', () => {
  otpModal.classList.add('active');
  if (otpInputs.length > 0) {
    otpInputs[0].focus(); // 自动聚焦第一个数字框
  }
});

// 2. 点击关闭按钮收起弹窗
closeModal.addEventListener('click', () => {
  otpModal.classList.remove('active');
});

// 3. 点击弹窗外部阴影区域也能收起弹窗
otpModal.addEventListener('click', (e) => {
  if (e.target === otpModal) {
    otpModal.classList.remove('active');
  }
});

// 4. 输入数字时自动跳转到下一个输入框（体验优化）
otpInputs.forEach((input, index) => {
  input.addEventListener('input', (e) => {
    if (e.target.value && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus(); // 输入数字后跳到下一个
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !e.target.value && index > 0) {
      otpInputs[index - 1].focus(); // 按 Backspace 删除时倒退回上一个
    }
  });
});