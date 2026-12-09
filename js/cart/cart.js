let cart = JSON.parse(localStorage.getItem('qeats_cart')) || [];

window.addEventListener('DOMContentLoaded', () => {
  renderCart();

  const proceedBtn = document.getElementById('proceed-to-payment');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      if (cart.length === 0) {
        alert('Your cart is empty! Please add some food first.');
        return;
      }
      // 直接跳转到付款页面（此时保留 localStorage 数据，供付款页读取）
      window.location.href = '../modules/payment.html';
    });
  }
});

function renderCart() {
  const tbody = document.getElementById("cart-tbody");
  const totalEl = document.getElementById('cartTotal');

  if (!tbody) return;
  tbody.innerHTML = "";
  let total = 0;

  if (cart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Your shopping cart is empty.</td></tr>';
    if (totalEl) totalEl.textContent = 'Total: RM 0.00';
    return
  } else {
    cart.forEach((item, index) => {
      const unitPrice = Number(item.unitPrice);
      const subtotal = unitPrice * item.qty;
      total += subtotal;

      const row = document.createElement('tr');
      tbody.innerHTML += `
        <tr class="cart-card">
          <td>${item.itemName}</td>
          <td>${unitPrice.toFixed(2)}</td>
          <td>
            <button type="button" class="btn-blue" onclick="updateQty(${index}, -1)">-</button>
            <span>${item.qty}</span>
            <button type="button" class="btn-blue" onclick="updateQty(${index}, 1)" ${item.qty >= 50 ? 'disabled' : ''}>+</button>
          </td>
          <td>${subtotal.toFixed(2)}</td>
          <td>
            <button type="button" class="btn-red" onclick="removeCartItem(${index})">Remove</button>
          </td>
        </tr>
      `;
      tbody.appendChild(row);
    });
    if (totalEl) {
      totalEl.textContent = `Total: RM ${total.toFixed(2)}`;
    }
  }
}

function updateQty(index, delta) {
  const newQty = cart[index].qty + delta;

  if (newQty > 50) {
    alert('Maximum quantity allowed per item is 50.');
    return;
  }

  if (cart[index].qty <= 0) {
    cart.splice(index, 1); // Automatically removed when it reaches 0
  } else {
    cart[index].qty = newQty;
  }
  syncCart();
}

function removeCartItem(index) {
  const removedName = cart[index].itemName;
  cart.splice(index, 1);
  syncCart();
  if (typeof showMsg === 'function') {
    showMsg("Success: Removed " + removedName + " from cart.", "success");
  }
}

//  Synchronously update localStorage, the table, and the numbers in the navigation bar
function syncCart() {
  localStorage.setItem('qeats_cart', JSON.stringify(cart));
  renderCart();
  if (typeof updateCartCount === 'function') {
    updateCartCount();
  }
}