const now = new Date().toISOString();

async function generateNextOrderID() {
  const { data, error } = await supabaseClient
    .from('ORDERS')
    .select('orderID');

  if (error) {
    console.error('Failed to check history orderID:', error);
    throw new Error('Failed to fetch last orderID: ' + error.message);
  }

  // if dont have order data just create a new one first
  if (!data || data.length === 0) {
    return 'ORD1001';
  }

  // Iterate through all orderIDs, extract the numeric portions, and identify the true maximum (this avoids the pitfall where "ORD9" > "ORD10" during string-based sorting)
  let prefix = 'ORD'; // default start

  data.forEach(row => {
    if (!row.orderID) return;
    // Match a prefix consisting of letters followed by a number—for example, "ORD1005" -> prefix "ORD", number 1005
    const match = String(row.orderID).match(/^([A-Za-z_-]*)(\d+)$/);
    if (match) {
      const currentNum = parseInt(match[2], 10);
      if (currentNum > maxNum) {
        maxNum = currentNum;
        prefix = match[1] || 'ORD';
      }
    }
  });

  // If the existing data does not contain a matching purely numeric suffix, use a timestamp as a fallback.
  if (maxNum === 0) {
    return 'ORD' + Date.now();
  }

  // Maintain the original zero-padding (e.g., "O005" becomes "O006" after incrementing by 1; "ORD1005" becomes "ORD1006" after incrementing by 1).
  const sampleId = data.find(r => r.orderID && r.orderID.endsWith(String(maxNum)))?.orderID || '';
  const numPartLength = sampleId.replace(prefix, '').length;
  const nextNumStr = String(maxNum + 1).padStart(numPartLength, '0');

  return `${prefix}${nextNumStr}`;
}

// 2. Main workflow when the "Complete" button is clicked
async function handleCompleteOrder() {
  const cart = JSON.parse(localStorage.getItem('qeats_cart')) || [];
  if (cart.length === 0) {
    alert('Your cart is empty!');
    return;
  }

  // Prevent duplicate submissions caused by users rapidly double-clicking a button.
  const completeBtn = document.getElementById('complete-order-btn');
  if (completeBtn) completeBtn.disabled = true;

  try {
    // Detect the last orderID and generate a brand-new orderID.
    const sharedOrderID = 'ORD' + Date.now();
    const currentUserID = localStorage.getItem('userID') || 'U001';

    const subTotal = cart.reduce(
      (sum, item) => sum + Number(item.unitPrice) * Number(item.qty),
      0
    );

    
    // insert into the main order table (ORDERS) to satisfy foreign key constraints.
    const { error: orderError } = await supabaseClient
      .from('ORDERS')
      .insert([{
        orderID: sharedOrderID,
        userID: currentUserID,
        orderDateTime: now,
        subtotalAmt:Number(subTotal.toFixed(2)),
        orderStatus: 'Pending'
      }]);

    if (orderError) {
      console.error('Failed to insert the main order:', orderError);
      alert('Failed to create order: ' + orderError.message);
      return;
    }

    // Assemble the `order_item` detail array (all food items share the same `newOrderID`, while their respective `itemID`s remain unchanged).
    const orderItemsPayload = cart.map(item => {
      const price = Number(item.unitPrice);
      const qty = Number(item.qty);
      return {
        orderID: sharedOrderID,
        itemID: item.itemID,
        quantity: qty,
        unitPrice: price,
        lineSubtotal: Number((price * qty).toFixed(2)),
        specialRemark: '-'
      };
    });

    // Perform a batch insert into the `order_item` table (ensure you verify the case sensitivity of your table name).
    const { error: itemsError } = await supabaseClient
      .from('ORDER_ITEMS')
      .insert(orderItemsPayload);

    if (itemsError) {
      console.error('Failed to write order details:', itemsError);
      alert('Failed to save order items: ' + itemsError.message);
      return;
    }

    // Save the newly generated orderID for subsequent order tracking, and clear the shopping cart.
    localStorage.setItem('qeats_last_order_id', sharedOrderID);
    localStorage.removeItem('qeats_cart');

    alert(`Order placed successfully! Your Order ID is ${sharedOrderID}`);
    window.location.href = '../modules/trackOrder.html';

  } catch (err) {
    console.error('Order placement error:', err);
    alert(err.message || 'An unexpected error occurred.');
  } finally {
    if (completeBtn) completeBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const completeBtn = document.getElementById('complete-order-btn');
  if (completeBtn) {
    completeBtn.addEventListener('click', handleCompleteOrder);
  }
});