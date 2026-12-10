let allOrders = [];
let allOrderItems = [];
let allMenuItems = [];
let activeFilter = 'ALL';

const STATUS_STAGES = ['Pending', 'Preparing', 'Ready', 'Completed'];

// Format timestamp or plain time string cleanly
function formatOrderTime(rawTime) {
  if (!rawTime) return '-';
  const str = String(rawTime).trim();
  const d = new Date(str);
  if (!isNaN(d.getTime()) && str.includes('-')) {
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  return str;
}

// Get CSS badge class matching the current orderStatus
function getStatusBadgeClass(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'pending') return 'status-pending';
  if (s === 'preparing') return 'status-preparing';
  if (s === 'ready') return 'status-ready';
  if (s === 'completed' || s === 'complete') return 'status-completed';
  return 'status-pending';
}

// Resolve food name from ORDER_ITEMS or linked MENU table
function resolveItemName(item) {
  if (item.itemName) return item.itemName;
  if (item.foodName) return item.foodName;
  if (item.menuName) return item.menuName;
  if (item.name) return item.name;

  const refID = item.itemID || item.menuID || item.foodID;
  if (refID && allMenuItems.length > 0) {
    const matchedMenu = allMenuItems.find(
      m => (m.itemID || m.menuID || m.foodID || m.id) === refID
    );
    if (matchedMenu) {
      return (
        matchedMenu.itemName ||
        matchedMenu.foodName ||
        matchedMenu.menuName ||
        matchedMenu.name ||
        refID
      );
    }
    return refID;
  }

  return 'Item';
}

// Fetch ORDERS, ORDER_ITEMS, and MENU from Supabase
async function fetchKitchenOrders() {
  const grid = document.getElementById('ordersGrid');
  if (!grid) return;

  grid.innerHTML = `<p style="color:#64748B;">Loading orders from kitchen queue...</p>`;

  const [ordersRes, itemsRes, menuRes] = await Promise.all([
    supabaseClient.from('ORDERS').select('*'),
    supabaseClient.from('ORDER_ITEMS').select('*'),
    supabaseClient.from('MENU_ITEMS').select('*')
  ]);

  if (ordersRes.error) {
    console.error('Failed to fetch ORDERS:', ordersRes.error);
    grid.innerHTML = `<p style="color:#DC2626;">Error loading orders: ${ordersRes.error.message}</p>`;
    return;
  }

  allOrders = (ordersRes.data || []).sort((a, b) =>
    String(b.orderID || '').localeCompare(String(a.orderID || ''))
  );
  allOrderItems = itemsRes.data || [];
  allMenuItems = menuRes.data || [];

  // Log sample rows in console to verify exact column names if needed
  console.log('Sample ORDER:', allOrders[0]);
  console.log('Sample ORDER_ITEM:', allOrderItems[0]);
  console.log('Sample MENU:', allMenuItems[0]);

  renderOrdersGrid();
}

// Render order cards based on selected status filter
function renderOrdersGrid() {
  const grid = document.getElementById('ordersGrid');
  if (!grid) return;

  const filtered = allOrders.filter(order => {
    if (activeFilter === 'ALL') return true;
    const current = String(order.orderStatus || 'Pending').trim().toLowerCase();
    const target = activeFilter.toLowerCase();
    if (target === 'completed') {
      return current === 'completed' || current === 'complete';
    }
    return current === target;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="color:#64748B;">No orders found under "${activeFilter}".</p>`;
    return;
  }

  grid.innerHTML = filtered.map(order => {
    const orderID = order.orderID;
    const currentStatus = order.orderStatus || 'Pending';
    const badgeClass = getStatusBadgeClass(currentStatus);
    const amount = Number(order.subtotalAmt ?? order.totalAmount ?? 0).toFixed(2);

    const rawOrderTime =
      order.orderDate ||
      order.orderTime ||
      order.orderDateTime ||
      order.dateTime ||
      order.created_at;
    const orderTime = formatOrderTime(rawOrderTime);

    const items = allOrderItems.filter(item => item.orderID === orderID);
    const itemsHtml = items.length > 0
      ? `<ul>${items.map(i => `<li>${resolveItemName(i)} &times; ${i.quantity || i.qty || 1}</li>`).join('')}</ul>`
      : `<span style="color:#64748B;">No item details listed</span>`;

    const buttonsHtml = STATUS_STAGES.map(stage => {
      const isCurrent =
        currentStatus.trim().toLowerCase() === stage.toLowerCase() ||
        (stage === 'Completed' && currentStatus.trim().toLowerCase() === 'complete');

      return `
        <button
          type="button"
          class="stage-btn ${isCurrent ? 'current' : ''}"
          ${isCurrent ? 'disabled' : ''}
          onclick="updateOrderStatus('${orderID}', '${stage}')"
        >
          ${isCurrent ? `✓ ${stage}` : stage}
        </button>
      `;
    }).join('');

    return `
      <div class="order-card">
        <div>
          <div class="card-top">
            <span class="order-id">Order #${orderID}</span>
            <span class="status-pill ${badgeClass}">${currentStatus}</span>
          </div>

          <div class="order-meta" style="margin-top: 12px;">
            <div><strong>Customer:</strong> ${order.userID || 'Guest'}</div>
            <div><strong>Time:</strong> ${orderTime}</div>
            <div><strong>Total:</strong> RM ${amount}</div>
          </div>

          <div class="order-items-box" style="margin-top: 12px;">
            <strong>Order Items:</strong>
            ${itemsHtml}
          </div>
        </div>

        <div class="status-actions">
          ${buttonsHtml}
        </div>
      </div>
    `;
  }).join('');
}

// Update orderStatus in Supabase ORDERS table
async function updateOrderStatus(orderID, newStatus) {
  const { error } = await supabaseClient
    .from('ORDERS')
    .update({ orderStatus: newStatus })
    .eq('orderID', orderID);

  if (error) {
    console.error('Failed to update orderStatus:', error);
    alert(`Failed to update status for #${orderID}: ${error.message}`);
    return;
  }

  const target = allOrders.find(o => o.orderID === orderID);
  if (target) {
    target.orderStatus = newStatus;
  }

  renderOrdersGrid();
}

document.addEventListener('DOMContentLoaded', () => {
  fetchKitchenOrders();

  // Refresh button handler
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', fetchKitchenOrders);
  }

  // Filter tab click handlers
  const filterButtons = document.querySelectorAll('#filterTabs .filter-btn');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter') || 'ALL';
      renderOrdersGrid();
    });
  });
});