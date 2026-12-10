// Format ISO timestamp into "DD/MM/YYYY HH:mm" (e.g., 12/11/2026 12:31)
function formatInvoiceDate(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function formatRM(value) {
  return `RM ${Number(value || 0).toFixed(2)}`;
}

async function loadInvoiceData() {
  const urlParams = new URLSearchParams(window.location.search);
  const urlPaymentID = urlParams.get('paymentID');
  let orderID = urlParams.get('orderID');

  let paymentRecord = null;
  let orderRecord = null;
  let promoCode = null;
  let customerName = 'Guest Customer';

  try {
    // 1. Fetch payment record from Supabase PAYMENTS table
    if (urlPaymentID) {
      const { data: payData, error: payErr } = await supabaseClient
        .from('PAYMENTS')
        .select('*')
        .eq('paymentID', urlPaymentID)
        .maybeSingle();

      if (!payErr && payData) {
        paymentRecord = payData;
        if (!orderID) orderID = payData.orderID;
      }
    } else if (orderID) {
      const { data: payData } = await supabaseClient
        .from('PAYMENTS')
        .select('*')
        .eq('orderID', orderID)
        .order('paymentDate', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (payData) paymentRecord = payData;
    }

    if (!orderID) {
      document.getElementById('invoice-items-body').innerHTML =
        '<tr><td colspan="4" class="loading-row">No invoice record found.</td></tr>';
      return;
    }

    // Route "Back to Home" button directly to Mandatory Review page with orderID
    const backHomeBtn = document.querySelector('.btn-primary');
    if (backHomeBtn) {
      backHomeBtn.href = `../modules/review_order.html?orderID=${encodeURIComponent(orderID)}`;
    }

    // 2. Fetch order details from ORDERS table
    const { data: ordData, error: ordErr } = await supabaseClient
      .from('ORDERS')
      .select('*')
      .eq('orderID', orderID)
      .maybeSingle();

    if (!ordErr && ordData) {
      orderRecord = ordData;
      if (ordData.customerName) customerName = ordData.customerName;

      // Lookup customer full name from CUSTOMERS or USERS
      const lookupID = ordData.customerID || ordData.userID;
      if (lookupID && !ordData.customerName) {
        const { data: custData } = await supabaseClient
          .from('CUSTOMERS')
          .select('*')
          .eq('customerID', lookupID)
          .maybeSingle();

        if (custData) {
          customerName =
            custData.customerName ||
            custData.fullName ||
            custData.name ||
            customerName;
        }
      }

      // Fetch promoCode from PROMOTIONS table using ORDERS.promoID
      if (ordData.promoID) {
        const { data: promoData } = await supabaseClient
          .from('PROMOTIONS')
          .select('promoCode')
          .eq('promoID', ordData.promoID)
          .maybeSingle();

        if (promoData?.promoCode) {
          promoCode = promoData.promoCode;
        }
      }
    }

    // 3. Fetch ordered items from ORDER_ITEMS joined with MENU_ITEMS
    const { data: orderItems, error: itemsErr } = await supabaseClient
      .from('ORDER_ITEMS')
      .select(`
        quantity,
        unitPrice,
        lineSubtotal,
        itemID,
        MENU_ITEMS (
          itemName,
          unitPrice
        )
      `)
      .eq('orderID', orderID);

    // 4. Populate header & metadata
    document.getElementById('receiptRefNo').textContent =
      paymentRecord?.receiptRefNo || '-';
    document.getElementById('orderID').textContent = orderID;
    document.getElementById('customerName').textContent = customerName;
    document.getElementById('paymentDate').textContent = formatInvoiceDate(
      paymentRecord?.paymentDate || orderRecord?.orderDateTime
    );
    document.getElementById('paymentMethod').textContent =
      paymentRecord?.paymentMethod || 'E-Wallet';

    // 5. Render order items table
    const tbody = document.getElementById('invoice-items-body');
    let calculatedSubtotal = 0;

    if (!itemsErr && orderItems && orderItems.length > 0) {
      tbody.innerHTML = orderItems
        .map(row => {
          const itemName = row.MENU_ITEMS?.itemName || row.itemID || 'Menu Item';
          const qty = Number(row.quantity || 1);
          const price = Number(row.unitPrice ?? row.MENU_ITEMS?.unitPrice ?? 0);
          const lineTotal = Number(row.lineSubtotal ?? row.subtotal ?? price * qty);
          calculatedSubtotal += lineTotal;

          return `
            <tr>
              <td class="col-desc">${itemName}</td>
              <td class="col-qty">${qty}</td>
              <td class="col-price">${formatRM(price)}</td>
              <td class="col-total">${formatRM(lineTotal)}</td>
            </tr>
          `;
        })
        .join('');
    } else {
      tbody.innerHTML =
        '<tr><td colspan="4" class="loading-row">No item breakdown available for this order.</td></tr>';
    }

    // 6. Populate Subtotal, Promo Discount, and Paid Total
    const subtotalAmt = Number(orderRecord?.subtotalAmt ?? calculatedSubtotal);
    const discountAmt = Number(orderRecord?.discountAmt ?? 0);
    const paidTotal = Number(
      paymentRecord?.paidAmount ??
      orderRecord?.totalAmt ??
      Math.max(0, subtotalAmt - discountAmt)
    );

    document.getElementById('subtotalAmt').textContent = formatRM(subtotalAmt);
    document.getElementById('paidTotalAmt').textContent = formatRM(paidTotal);

    const discountRow = document.getElementById('discountRow');
    if (discountAmt > 0) {
      discountRow.style.display = 'block';
      document.getElementById('appliedPromoCode').textContent =
        promoCode || 'PROMO';
      document.getElementById('discountAmt').textContent = formatRM(discountAmt);
    } else {
      discountRow.style.display = 'none';
    }
  } catch (err) {
    console.error('Failed to load invoice:', err);
  }
}

document.addEventListener('DOMContentLoaded', loadInvoiceData);