async function loadKitchenOrders() {
  const container = document.getElementById('kitchenOrdersList');
  if (!container) return;

  // 1. 从 ORDERS 获取所有订单及 orderStatus
  const { data: orders, error } = await supabaseClient
    .from('ORDERS')
    .select('*')
    .order('orderDate', { ascending: false });

  if (error) {
    container.innerHTML = `<p style="color:red;">Error: ${error.message}</p>`;
    return;
  }

  // 2. 从 ORDER_ITEMS 获取每单的菜品明细供厨师查看
  const { data: allItems } = await supabaseClient
    .from('ORDER_ITEMS')
    .select('*');

  const itemsByOrder = {};
  (allItems || []).forEach(item => {
    if (!itemsByOrder[item.orderID]) itemsByOrder[item.orderID] = [];
    itemsByOrder[item.orderID].push(item);
  });

  const stages = ['Pending', 'Preparing', 'Ready', 'Completed'];

  container.innerHTML = (orders || []).map(order => {
    const items = itemsByOrder[order.orderID] || [];
    const itemsHtml = items.map(i =>
      `<li>Item: <strong>${i.itemID}</strong> × ${i.quantity} (Remark: ${i.specialRemark || '-'})</li>`
    ).join('');

    const buttonsHtml = stages.map(stage => `
      <button 
        class="stage-btn ${order.orderStatus === stage ? 'current' : ''}" 
        onclick="updateOrderStage('${order.orderID}', '${stage}')">
        ${stage}
      </button>
    `).join('');

    return `
      <div class="order-card">
        <div class="order-top">
          <div>
            <strong>Order #${order.orderID}</strong>
            <span style="color:#64748B; margin-left:10px;">Customer: ${order.userID}</span>
          </div>
          <span>Status: <strong>${order.orderStatus}</strong></span>
        </div>
        <ul class="items-list">${itemsHtml || '<li>No items</li>'}</ul>
        <div class="stage-buttons">${buttonsHtml}</div>
      </div>
    `;
  }).join('');
}

// 厨房点击按钮，直接更新 ORDERS 表的 orderStatus
async function updateOrderStage(orderID, newStage) {
  const { error } = await supabaseClient
    .from('ORDERS')
    .update({ orderStatus: newStage })
    .eq('orderID', orderID);

  if (error) {
    alert('Failed to update orderStatus: ' + error.message);
    return;
  }

  loadKitchenOrders();
}

document.addEventListener('DOMContentLoaded', () => {
  loadKitchenOrders();

  // 厨房端也实时监听 ORDERS 表，有新单进来自动刷新列表
  supabaseClient
    .channel('kitchen-orders-watch')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ORDERS' }, () => {
      loadKitchenOrders();
    })
    .subscribe();
});