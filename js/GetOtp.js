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

otpInputs.forEach((input, index) => {
  // 1. 输入数字后，自动跳到下一个格子
  input.addEventListener('input', (e) => {
    if (e.target.value && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
  });

  // 2. 按退格键 (Backspace) 删除时，自动倒退回上一个格子
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !e.target.value && index > 0) {
      otpInputs[index - 1].focus();
    }
  });

  // 3. 增强体验：支持用户直接复制粘贴 4 位验证码（自动填满所有格子）
  input.addEventListener('paste', (e) => {
    e.preventDefault();
    const pasteData = (e.clipboardData || window.clipboardData).getData('text').trim();
    
    // 如果粘贴的是纯数字
    if (/^\d+$/.test(pasteData)) {
      const digits = pasteData.split('');
      otpInputs.forEach((inp, i) => {
        if (digits[i]) {
          inp.value = digits[i];
        }
      });
      // 粘贴后自动聚焦到最后一个格子
      const lastIndex = Math.min(digits.length - 1, otpInputs.length - 1);
      if (lastIndex >= 0) otpInputs[lastIndex].focus();
    }
  });
});