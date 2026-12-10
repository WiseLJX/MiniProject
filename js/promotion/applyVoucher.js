let activeOrder = null;
let baseSubtotal = 0;
let currentDiscount = 0;
let finalPayable = 0;

function renderPriceSummary() {
  finalPayable = Math.max(0, baseSubtotal - currentDiscount);

  document.getElementById('subtotalText').textContent = `RM ${baseSubtotal.toFixed(2)}`;
  document.getElementById('discountText').textContent = `- RM ${currentDiscount.toFixed(2)}`;
  document.getElementById('finalTotalText').textContent = `RM ${finalPayable.toFixed(2)}`;
}

// Validate and apply the selected PROMOTIONS object
function applyVoucherObject(promo) {
  const banner = document.getElementById('promoSuccessBanner');

  // 1. Alert user to confirm order first if subtotal is 0
  if (baseSubtotal <= 0) {
    alert('Subtotal is RM 0.00. Please confirm your order first before applying a promo code!');
    if (banner) banner.style.display = 'none';
    currentDiscount = 0;
    renderPriceSummary();
    return false;
  }

  // 2. Check minimum spend requirement
  const minSpend = Number(promo.minSpend || 0);
  if (baseSubtotal < minSpend) {
    alert(`Minimum spend of RM ${minSpend.toFixed(2)} is required to use code ${promo.promoCode}.`);
    if (banner) banner.style.display = 'none';
    currentDiscount = 0;
    renderPriceSummary();
    return false;
  }

  // 3. Calculate percentage discount based on discountRate
  const rate = Number(promo.discountRate || 0);
  let discount = (baseSubtotal * rate) / 100;
  discount = Math.min(discount, baseSubtotal);

  currentDiscount = Number(discount.toFixed(2));

  if (banner) {
    banner.style.display = 'block';
    banner.textContent = `✓ Promo ${promo.promoCode} applied! You saved RM ${currentDiscount.toFixed(2)} (${rate}% discount).`;
  }

  renderPriceSummary();

  // Save promoID, discountAmt, and finalPayable into active order cache for payment.js
  if (activeOrder) {
    activeOrder.promoID = promo.promoID;
    activeOrder.appliedPromoCode = promo.promoCode;
    activeOrder.discountAmt = currentDiscount;
    activeOrder.finalPayable = finalPayable;
    localStorage.setItem('qeats_active_order', JSON.stringify(activeOrder));
  }

  return true;
}

// Handle manual promo code entry and Apply button click
async function handleManualApply() {
  if (baseSubtotal <= 0) {
    alert('Please confirm your order first before applying a promo code!');
    return;
  }

  const inputEl = document.getElementById('promoCodeInput');
  const codeText = (inputEl?.value || '').trim().toUpperCase();

  if (!codeText) {
    alert('Please enter a promo code.');
    return;
  }

  const { data, error } = await supabaseClient
    .from('PROMOTIONS')
    .select('promoID, promoCode, description, discountRate, minSpend, startDate, expiryDate, promoStatus')
    .ilike('promoCode', codeText);

  if (error || !data || data.length === 0) {
    alert(`Invalid promo code "${codeText}".`);
    return;
  }

  const matched = data[0];

  if (String(matched.promoStatus || '').trim().toLowerCase() !== 'active') {
    alert(`Promo code "${matched.promoCode}" is currently inactive.`);
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (matched.expiryDate && today > new Date(matched.expiryDate)) {
    alert(`Promo code "${matched.promoCode}" has expired.`);
    return;
  }

  localStorage.setItem('qeats_selected_voucher', JSON.stringify(matched));
  applyVoucherObject(matched);
}

// Initialize Apply Promo page on load
function initApplyPromoPage() {
  activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
  baseSubtotal = activeOrder
    ? Number(activeOrder.subtotalAmt || activeOrder.totalAmount || 0)
    : 0;

  renderPriceSummary();

  if (baseSubtotal <= 0) {
    alert('No confirmed order found (Total is RM 0.00). Please confirm your order first!');
    return;
  }

  const savedVoucher = JSON.parse(localStorage.getItem('qeats_selected_voucher'));
  if (savedVoucher) {
    const inputEl = document.getElementById('promoCodeInput');
    if (inputEl) {
      inputEl.value = savedVoucher.promoCode || '';
    }
    applyVoucherObject(savedVoucher);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initApplyPromoPage();

  const applyBtn = document.getElementById('applyPromoBtn');
  if (applyBtn) applyBtn.addEventListener('click', handleManualApply);

  const proceedBtn = document.getElementById('proceedBtn');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      if (baseSubtotal <= 0) {
        alert('Please confirm your order first!');
        return;
      }
      window.location.href = '../modules/payment.html';
    });
  }
});