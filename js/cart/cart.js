const cartDetail = document.getElementById('cartDetails')

// Save all arrays and counters to browser storage
function saveData() {
  localStorage.setItem("qeats_cart", JSON.stringify(cart));
  localStorage.setItem("qeats_orders", JSON.stringify(orders));
  localStorage.setItem("qeats_payments", JSON.stringify(payments));
  localStorage.setItem("qeats_order_no", orderCounter);
  localStorage.setItem("qeats_pay_no", payCounter);
}

window.addEventListener('DOMContentLoaded', async () => {

  // use the userID to fetch the user's profile information from the USERS table in Supabase
  const { data: userProfile, error } = await supabaseClient
    .from('ORDERS')
    .select('*')
    .eq('userID', userID)
    .single(); // .single() ensures we get a single object instead of an array

  if (error || !userProfile) {
    console.error('Failed to fetch user profile:', error);
    return;
  }else {
    // if the profile data is successfully fetched, call the profile function to display it
    profile(userProfile);
    editProfile(userProfile);
  }
});


<table>
          <thead class="cart-card">
            <tr>
              <th>Dish Name</th>
              <th>Unit Price (RM)</th>
              <th>Quantity</th>
              <th>Subtotal (RM)</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            
          </tbody>
        </table>