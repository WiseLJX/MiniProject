let cart = JSON.parse(localStorage.getItem('qeats_cart')) || [];

window.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
});

document.addEventListener('click', async function (e) {
  const btn = e.target.closest('.add-to-cart');
  if (!btn) return; 

  const foodId = btn.dataset.id;

  // Prevent users from rapid-fire clicking by temporarily disabling the button.
  btn.disabled = true;

  try {
    const { data: foodDetail, error } = await supabaseClient
      .from('MENU_ITEMS')
      .select('*')
      .eq('itemID', foodId)
      .single();

    if (error || !foodDetail) {
      console.error('Failed to fetch the food detail:', error);
      return;
    }

    addToCart(foodDetail);
    
  } finally {
    btn.disabled = false;
  }
});

function addToCart(data) {
  // If dish is already in cart, add to its quantity
  const existing = cart.find(item => item.name === data.itemID);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name: foodName, price: price, qty: qty });
  }

  saveData();
  updateCartCount();
  if (typeof renderCart === 'function') {
    renderCart();
  }
  if (typeof showMsg === 'function') {
    showMsg(`Success: Added 1x ${data.itemName} to your cart.`, "success");
  }
}

function saveData() {
  localStorage.setItem('qeats_cart', JSON.stringify(cart));
}

function updateCartCount() {
  const cartCountSpan = document.getElementById('cart-count');
  if (cartCountSpan) {
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    cartCountSpan.textContent = totalItems;
  }
}