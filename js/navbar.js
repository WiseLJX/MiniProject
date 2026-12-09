function updateCartCount() {
  let cart = JSON.parse(localStorage.getItem('qeats_cart'));
  if (!Array.isArray(cart)) {
    cart = [];
  }
  const cartCountSpan = document.getElementById('cart-count');
  
  if (cartCountSpan) {
    const totalItems = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    cartCountSpan.textContent = totalItems;
  }
}

window.addEventListener('DOMContentLoaded', updateCartCount);

window.addEventListener('storage', (e) => {
  if (e.key === 'qeats_cart') {
    updateCartCount();
  }
});