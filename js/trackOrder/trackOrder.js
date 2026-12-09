const STATUS_CONFIG = {
  Pending: {
    stepIndex: 1,
    badgeText: 'Status: Pending',
    hint: 'Order received! Waiting for kitchen staff to accept and start preparing.'
  },
  Preparing: {
    stepIndex: 2,
    badgeText: 'Status: Preparing',
    hint: 'Kitchen staff are currently cooking your meal. Please wait for pickup alert.'
  },
  Ready: {
    stepIndex: 3,
    badgeText: 'Status: Ready for Pickup',
    hint: 'Your order is ready! Please collect your meal at the counter.'
  },
  Completed: {
    stepIndex: 4,
    badgeText: 'Status: Completed',
    hint: 'Order completed. Thank you for dining with Q-EATS!'
  }
};

let currentTrackedOrderID = null;

function updateTrackerUI(order) {
  if (!order) return;

  console.log('Currently tracked order data:', order);

  const displayOrderEl = document.getElementById('displayOrderID');
  if (displayOrderEl) displayOrderEl.textContent = order.orderID;

  const rawDate = order.orderDate || order.created_at || order.orderTime || order.date;
  const subInfoEl = document.getElementById('orderSubInfo') || document.querySelector('.order-sub');

  if (subInfoEl) {
    if (rawDate) {
      const dateObj = new Date(rawDate);

      if (!isNaN(dateObj.getTime())) {
        const formattedTime = dateObj.toLocaleString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
        subInfoEl.textContent = `Placed on ${formattedTime} • Table / Pickup`;
      } else {
        subInfoEl.textContent = `Placed on ${rawDate} • Table / Pickup`;
      }
    } else {
      subInfoEl.textContent = `Placed just now • Table / Pickup`;
    }
  }

  const status = order.orderStatus || 'Pending';
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;

  const badgeEl = document.getElementById('statusBadge');
  const hintEl = document.getElementById('statusHint');
  if (badgeEl) badgeEl.textContent = config.badgeText;
  if (hintEl) hintEl.textContent = config.hint;

  for (let i = 1; i <= 4; i++) {
    const stepEl = document.getElementById(`step${i}`);
    if (!stepEl) continue;

    stepEl.classList.remove('done', 'active');
    if (i < config.stepIndex) {
      stepEl.classList.add('done');
    } else if (i === config.stepIndex) {
      stepEl.classList.add('active'); 
    }
  }
}

function subscribeToOrder(orderID) {
  // If other orders were previously being monitored, cancel the old subscriptions first.
  if (currentChannel) {
    supabaseClient.removeChannel(currentChannel);
  }

  currentChannel = supabaseClient
    .channel(`orders-status-${orderID}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'ORDERS',
        filter: `orderID=eq.${orderID}`
      },
      (payload) => {
        // After the kitchen updates the orderStatus, refresh the progress bar and the history list below in real time.
        updateTrackerUI(payload.new);
        loadOrderHistory();
      }
    )
    .subscribe();
}

// Fetch the latest orders upon page load (and render the historical order table, `orderBody`)
async function initTrackOrder() {
  const savedOrderID = localStorage.getItem('qeats_last_order_id');
  const currentUserID = localStorage.getItem('userID');

  let query = supabaseClient.from('ORDERS').select('*');

  if (savedOrderID) {
    query = query.eq('orderID', savedOrderID);
  } else if (currentUserID) {
    query = query.eq('userID', currentUserID).order('orderDate', { ascending: false }).limit(1);
  } else {
    query = query.order('orderDate', { ascending: false }).limit(1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Failed to read ORDERS:', error);
    return;
  }

  if (data && data.length > 0) {
    const activeOrder = data[0];
    updateTrackerUI(activeOrder);
    subscribeToOrder(activeOrder.orderID);
  }

  loadOrderHistory();
}

// Load historical orders into the table (#orderBody); click "Track" to toggle tracking for any order.
async function loadOrderHistory() {
  const tbody = document.getElementById('orderBody');
  if (!tbody) return;

  const currentUserID = localStorage.getItem('userID');
  let query = supabaseClient.from('ORDERS').select('*').order('orderDate', { ascending: false });
  if (currentUserID) {
    query = query.eq('userID', currentUserID);
  }

  const { data: orders, error } = await query;
  if (error || !orders) return;

  // Also, query the ORDER_ITEMS table to calculate the number of items for each order.
  const { data: allItems } = await supabaseClient.from('ORDER_ITEMS').select('*');
  const itemSummaryMap = {};
  (allItems || []).forEach(item => {
    if (!itemSummaryMap[item.orderID]) itemSummaryMap[item.orderID] = [];
    itemSummaryMap[item.orderID].push(`${item.itemID} (x${item.quantity})`);
  });

  tbody.innerHTML = orders.map(order => `
    <tr>
      <td><strong>${order.orderID}</strong></td>
      <td>${(itemSummaryMap[order.orderID] || []).join(', ') || '-'}</td>
      <td>RM ${Number(order.totalAmount || 0).toFixed(2)}</td>
      <td>${order.orderStatus}</td>
      <td>
        <button type="button" onclick="switchTrackedOrder('${order.orderID}')" style="padding:5px 12px; cursor:pointer;">
          Track
        </button>
      </td>
    </tr>
  `).join('');
}

async function switchTrackedOrder(orderID) {
  localStorage.setItem('qeats_last_order_id', orderID);
  const { data } = await supabaseClient.from('ORDERS').select('*').eq('orderID', orderID).single();
  if (data) {
    updateTrackerUI(data);
    subscribeToOrder(data.orderID);
  }
}

document.addEventListener('DOMContentLoaded', initTrackOrder);