let targetOrder = null;
let payableAmount = 0;

// 1. Load the final payable amount (uses discounted finalPayable if promo was applied, otherwise original subtotalAmt)
function loadPaymentDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const urlOrderID = urlParams.get('orderID');

  const activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
  const historyList = JSON.parse(localStorage.getItem('qeats_order_history')) || [];
  const savedVoucher = JSON.parse(localStorage.getItem('qeats_selected_voucher'));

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

  // Also merge selected voucher cache if present
  if (targetOrder && savedVoucher) {
    targetOrder.appliedPromoCode =
      targetOrder.appliedPromoCode || savedVoucher.promoCode || savedVoucher.code || null;
    targetOrder.promoID =
      targetOrder.promoID || savedVoucher.promoID || null;
    if (savedVoucher.discountAmt != null && targetOrder.discountAmt == null) {
      targetOrder.discountAmt = Number(savedVoucher.discountAmt);
    }
  }

  // Extract final payable amount (discounted price first, fallback to original subtotal)
  const subtotal = Number(targetOrder?.subtotalAmt ?? targetOrder?.totalAmount ?? 0);
  const discount = Number(targetOrder?.discountAmt ?? 0);

  payableAmount = targetOrder
    ? Number(targetOrder.finalPayable ?? Math.max(0, subtotal - discount))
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

// 4. Lookup promoID from PROMOTIONS table using promoCode (so ORDERS.promoID foreign key is valid)
async function resolvePromoDetails(orderObj, subtotalAmt) {
  const savedVoucher = JSON.parse(localStorage.getItem('qeats_selected_voucher'));
  const promoCode = (
    orderObj.appliedPromoCode ||
    savedVoucher?.promoCode ||
    savedVoucher?.code ||
    ''
  ).trim().toUpperCase();

  let promoID = orderObj.promoID || savedVoucher?.promoID || null;
  let discountAmt = Number(orderObj.discountAmt ?? savedVoucher?.discountAmt ?? 0);

  if (promoCode) {
    const { data: promoRow, error } = await supabaseClient
      .from('PROMOTIONS')
      .select('promoID, promoCode, discountRate, minSpend')
      .ilike('promoCode', promoCode)
      .maybeSingle();

    if (!error && promoRow) {
      promoID = promoRow.promoID;
      // Recalculate discountAmt from PROMOTIONS.discountRate if discountAmt wasn't already set
      if (discountAmt <= 0 && promoRow.discountRate) {
        discountAmt = Number(((subtotalAmt * Number(promoRow.discountRate)) / 100).toFixed(2));
      }
    }
  }

  return {
    promoID: promoID || null,
    promoCode: promoCode || null,
    discountAmt: Number(discountAmt.toFixed(2))
  };
}

// 5. Click "Pay Now" -> Insert into PAYMENTS -> Update ORDERS -> Clear caches -> Redirect to Invoice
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
    const subtotalAmt = Number(
      Number(targetOrder.subtotalAmt ?? targetOrder.totalAmount ?? payableAmount).toFixed(2)
    );

    // Fetch matching promoID and discountAmt from PROMOTIONS
    const { promoID, promoCode, discountAmt } = await resolvePromoDetails(targetOrder, subtotalAmt);
    const finalTotalAmt = Number(Math.max(0, subtotalAmt - discountAmt).toFixed(2));

    const newPaymentID = await generateNextPaymentID();
    const receiptRefNo = generateReceiptRefNo();
    const paymentDate = new Date().toISOString();

    const paymentPayload = {
      paymentID: newPaymentID,
      orderID: targetOrder.orderID,
      paymentMethod: paymentMethod,
      paidAmount: finalTotalAmt,
      paymentDate: paymentDate,
      paymentStatus: 'Paid',
      receiptRefNo: receiptRefNo
    };

    // Step A: Insert payment record into Supabase PAYMENTS table
    const { error: insertError } = await supabaseClient
      .from('PAYMENTS')
      .insert([paymentPayload]);

    if (insertError) {
      throw new Error(`PAYMENTS insert failed: ${insertError.message}`);
    }

    // Step B: Update ORDERS table with promoID, discountAmt, and totalAmt
    const { error: orderUpdateError } = await supabaseClient
      .from('ORDERS')
      .update({
        promoID: promoID,
        discountAmt: discountAmt,
        totalAmt: finalTotalAmt
      })
      .eq('orderID', targetOrder.orderID);

    if (orderUpdateError) {
      throw new Error(`ORDERS update failed: ${orderUpdateError.message}`);
    }

    // Save receipt info temporarily so the invoice page can read it immediately
    localStorage.setItem('qeats_latest_invoice', JSON.stringify({
      ...paymentPayload,
      subtotalAmt: subtotalAmt,
      discountAmt: discountAmt,
      totalAmt: finalTotalAmt,
      promoID: promoID,
      appliedPromoCode: promoCode
    }));

    // Clear active order tracking & applied voucher caches after payment succeeds
    localStorage.removeItem('qeats_active_order');
    localStorage.removeItem('qeats_order_history');
    localStorage.removeItem('qeats_last_order_id');
    localStorage.removeItem('qeats_payment_order_id');
    localStorage.removeItem('qeats_selected_voucher');

    alert(`Payment of RM ${finalTotalAmt.toFixed(2)} via ${paymentMethod} successful!\nReceipt Ref: ${receiptRefNo}`);

    // Redirect to invoice page
    const paidOrderID = targetOrder.orderID;
    window.location.href = `../modules/invoice.html?paymentID=${encodeURIComponent(newPaymentID)}&orderID=${encodeURIComponent(paidOrderID)}`;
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