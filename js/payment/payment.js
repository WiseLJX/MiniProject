let targetOrder = null;
let payableAmount = 0;

// 1. Load the final payable amount (uses discounted finalPayable if promo was applied, otherwise original subtotalAmt)
function loadPaymentDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const urlOrderID = urlParams.get('orderID');

  const activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
  const historyList = JSON.parse(localStorage.getItem('qeats_order_history')) || [];

  // Prioritize the order number passed via URL; otherwise, use the current activeOrder
  if (urlOrderID) {
    targetOrder = historyList.find(o => o.orderID === urlOrderID) || activeOrder;
  } else {
    targetOrder = activeOrder;
  }

  // Merge latest discounted fields from activeOrder if it matches the target order
  if (targetOrder && activeOrder && targetOrder.orderID === activeOrder.orderID) {
    targetOrder = { ...targetOrder, ...activeOrder };
  }

  // Extract final payable amount (discounted price first, fallback to original subtotal)
  payableAmount = targetOrder
    ? Number(targetOrder.finalPayable ?? targetOrder.subtotalAmt ?? targetOrder.totalAmount ?? 0)
    : 0;

  const formattedRM = `RM ${payableAmount.toFixed(2)}`;

  const payableEl = document.getElementById('payableAmount');
  const btnAmountEl = document.getElementById('btnAmount');
  if (payableEl) payableEl.textContent = formattedRM;
  if (btnAmountEl) btnAmountEl.textContent = formattedRM;
}

// 2. Generate sequential paymentID (e.g., PAY001, PAY002...)
async function generateNextPaymentID() {
  const { data, error } = await supabaseClient
    .from('PAYMENTS')
    .select('paymentID');

  if (error) {
    console.error('Failed to fetch existing paymentIDs:', error);
    return `PAY${String(Date.now()).slice(-4)}`;
  }

  let maxNum = 0;
  (data || []).forEach(row => {
    const match = String(row.paymentID || '').match(/^PAY(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  return `PAY${String(maxNum + 1).padStart(3, '0')}`;
}

// 3. Generate unique receiptRefNo (e.g., RCP-20261210-1234)
function generateReceiptRefNo() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `RCP-${yyyy}${mm}${dd}-${randomDigits}`;
}

// 4. Click "Pay Now" -> Insert into PAYMENTS -> Clear tracking caches -> Redirect to Invoice/Home
async function handlePaymentSubmit() {
  if (!targetOrder || payableAmount <= 0) {
    alert('No confirmed order found to pay (Total is RM 0.00). Please confirm your order first!');
    return;
  }

  const selectedRadio = document.querySelector('input[name="paymentMethod"]:checked');
  const paymentMethod = selectedRadio ? selectedRadio.value : 'E-Wallet';

  const payBtn = document.getElementById('payNowBtn');
  if (payBtn) {
    payBtn.disabled = true;
    payBtn.textContent = 'Processing Payment...';
  }

  try {
    const newPaymentID = await generateNextPaymentID();
    const receiptRefNo = generateReceiptRefNo();
    const paymentDate = new Date().toISOString();

    const paymentPayload = {
      paymentID: newPaymentID,
      orderID: targetOrder.orderID,
      paymentMethod: paymentMethod,
      paidAmount: Number(payableAmount.toFixed(2)),
      paymentDate: paymentDate,
      paymentStatus: 'Paid',
      receiptRefNo: receiptRefNo
    };

    // Insert payment record into Supabase PAYMENTS table
    const { error: insertError } = await supabaseClient
      .from('PAYMENTS')
      .insert([paymentPayload]);

    if (insertError) {
      throw new Error(insertError.message);
    }

    // Save receipt info temporarily so the invoice page can read it immediately
    localStorage.setItem('qeats_latest_invoice', JSON.stringify({
      ...paymentPayload,
      subtotalAmt: Number(targetOrder.subtotalAmt || payableAmount),
      discountAmt: Number(targetOrder.discountAmt || 0),
      appliedPromoCode: targetOrder.appliedPromoCode || null
    }));

    // Clear active order tracking & applied voucher caches after payment succeeds
    localStorage.removeItem('qeats_active_order');
    localStorage.removeItem('qeats_order_history');
    localStorage.removeItem('qeats_last_order_id');
    localStorage.removeItem('qeats_payment_order_id');
    localStorage.removeItem('qeats_selected_voucher');

    alert(`Payment of RM ${payableAmount.toFixed(2)} via ${paymentMethod} successful!\nReceipt Ref: ${receiptRefNo}`);

    // Redirect to invoice page (change path if your invoice file has a different name)
    window.location.href = `../modules/invoice.html?paymentID=${newPaymentID}`;
  } catch (err) {
    console.error('Payment error:', err);
    alert('Payment failed: ' + err.message);
    if (payBtn) {
      payBtn.disabled = false;
      payBtn.innerHTML = `Pay Now (<span id="btnAmount">RM ${payableAmount.toFixed(2)}</span>)`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadPaymentDetails();

  const payBtn = document.getElementById('payNowBtn');
  if (payBtn) {
    payBtn.addEventListener('click', handlePaymentSubmit);
  }
});