let cart = JSON.parse(localStorage.getItem('qeats_cart'));
if (!Array.isArray(cart)) {
  cart = [];
}

document.addEventListener('click', async function (e) {
  const btn = e.target.closest('.add-to-cart');
  if (!btn) return; 

  const itemData = {
    itemID: btn.dataset.id,
    itemName: btn.dataset.name,
    unitPrice: Number(btn.dataset.price)
  };

  if (!itemData.itemID) {
    console.error('The `data-id` attribute was not found on the button! The button HTML is:', btn);
    return;
  }

    addToCart(itemData);
});

function addToCart(data) {
  if (Array.isArray(data)) {
    data = data[0];
  }

  if (!data || !data.itemID) {
    console.error('The provided data is invalid.:', data);
    return;
  }

  // If dish is already in cart, add to its quantity
  const existing = cart.find(item => item.itemID === data.itemID);
  if (existing) {
    if (existing.qty >= 99) {
      alert(`Maximum quantity for ${data.itemName} is 99.`);
      return; // just go out, and no add one more
    }
    existing.qty += 1;
  } else {
    cart.push({ 
      itemID: data.itemID,
      itemName: data.itemName, 
      unitPrice: Number(data.unitPrice), 
      qty: 1 
    });
  }
  saveData();
  if (typeof updateCartCount === 'function') {
    updateCartCount();
  }
  if (typeof showMsg === 'function') {
    showMsg(`Success: Added 1x ${data.itemName} to your cart.`, "success");
  }
}

function saveData() {
  localStorage.setItem('qeats_cart', JSON.stringify(cart));
}