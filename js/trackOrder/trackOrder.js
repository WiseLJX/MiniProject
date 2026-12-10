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

let currentChannel = null;

function updateTrackerUI(order) {
  if (!order) return;

  const displayOrderEl = document.getElementById('displayOrderID');
  if (displayOrderEl) displayOrderEl.textContent = order.orderID;

  const rawDate = order.orderDate || order.created_at || order.orderDateTime;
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

  const historyList = JSON.parse(localStorage.getItem('qeats_order_history')) || [];

  if (historyList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#64748B;">No active orders yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = historyList.map(order => `
    <tr>
      <td><strong>${order.orderID}</strong></td>
      <td>${order.itemsSummary || '-'}</td>
      <td>RM ${Number(order.subtotalAmt || order.totalAmount || 0).toFixed(2)}</td>
      <td>${order.orderStatus || 'Pending'}</td>
      <td>
        <button type="button" onclick="switchTrackedOrder('${order.orderID}')" style="padding:5px 12px; cursor:pointer; border-radius:4px; border:1px solid #CBD5E1; background:#F8FAFC;">
          Track
        </button>
      </td>
    </tr>
  `).join('');
}

function subscribeToOrder(orderID) {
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
        const newStatus = payload.new.orderStatus;

        const activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
        if (activeOrder && activeOrder.orderID === orderID) {
          activeOrder.orderStatus = newStatus;
          localStorage.setItem('qeats_active_order', JSON.stringify(activeOrder));
          updateTrackerUI(activeOrder);
        }

        const historyList = JSON.parse(localStorage.getItem('qeats_order_history')) || [];
        const target = historyList.find(o => o.orderID === orderID);
        if (target) {
          target.orderStatus = newStatus;
          localStorage.setItem('qeats_order_history', JSON.stringify(historyList));
          loadOrderHistory();
        }
      }
    )
    .subscribe();
}

async function initTrackOrder() {
  loadOrderHistory();

  let activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
  const savedOrderID = localStorage.getItem('qeats_last_order_id');

  if (activeOrder) {
    updateTrackerUI(activeOrder);
  }

  const targetID = activeOrder?.orderID || savedOrderID;
  if (!targetID) return;

  const { data, error } = await supabaseClient
    .from('ORDERS')
    .select('*')
    .eq('orderID', targetID)
    .single();

  if (!error && data) {
    activeOrder = { ...(activeOrder || {}), ...data };
    localStorage.setItem('qeats_active_order', JSON.stringify(activeOrder));
    updateTrackerUI(activeOrder);
    subscribeToOrder(activeOrder.orderID);
  }
}

async function switchTrackedOrder(orderID) {
  const historyList = JSON.parse(localStorage.getItem('qeats_order_history')) || [];
  const selected = historyList.find(o => o.orderID === orderID);
  if (selected) {
    localStorage.setItem('qeats_active_order', JSON.stringify(selected));
    updateTrackerUI(selected);
    subscribeToOrder(selected.orderID);
  }
}

function goToPaymentPage() {
  const activeOrder = JSON.parse(localStorage.getItem('qeats_active_order'));
  const orderID = activeOrder ? activeOrder.orderID : (localStorage.getItem('qeats_last_order_id') || '');

  if (!orderID) {
    alert('No active order found to pay.');
    return;
  }

  localStorage.setItem('qeats_payment_order_id', orderID);
  window.location.href = `../../modules/payment.html?orderID=${orderID}`;
}

document.addEventListener('DOMContentLoaded', initTrackOrder);