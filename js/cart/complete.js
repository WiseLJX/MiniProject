const now = new Date().toISOString();

async function generateNextOrderID() {
  const { data, error } = await supabaseClient
    .from('ORDERS')
    .select('orderID');

  if (error) {
    console.error('Failed to check history orderID:', error);
    throw new Error('Failed to fetch last orderID: ' + error.message);
  }

  let maxNum = 0;

  // if dont have order data just create a new one first
  if (data && data.length > 0) {
    data.forEach(row => {
      if (row.orderID && row.orderID.startsWith('ORD')) {
        const numPart = parseInt(row.orderID.replace('ORD', ''), 10);
        if (!isNaN(numPart) && numPart < 100000 && numPart > maxNum) {
          maxNum = numPart;
        }
      }
    });
  }

  const nextNum = maxNum + 1;
  return 'ORD' + String(nextNum).padStart(3, '0');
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
    const sharedOrderID = await generateNextOrderID();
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

    const currentOrderData = {
      orderID: sharedOrderID,
      orderDateTime: now,
      itemsSummary: cart.map(item => `${item.dishName || item.itemID} (x${item.qty})`).join(', '),
      subtotalAmt: Number(subTotal.toFixed(2)),
      orderStatus: 'Pending'
    };

    localStorage.setItem('qeats_active_order', JSON.stringify(currentOrderData));

    const localHistory = JSON.parse(localStorage.getItem('qeats_order_history')) || [];
    localHistory.unshift(currentOrderData);
    localStorage.setItem('qeats_order_history', JSON.stringify(localHistory))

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