const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const foodGrid = document.getElementById('food-grid');

//  read MENU_ITEMS and show menu
async function showMenu() {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('*');

  if (error) {
    console.error('Failed to read data:', error);
    foodGrid.innerHTML = '<p>Failed to load the menu, please check the console for error messages.</p>';
    return;
  }

  foodGrid.innerHTML = data.map(item => `
    <div class="food-card">
      <div class="food-img">
        <img src="${item.imageURL}" alt="${item.itemName}">
      </div>
      <h2 class="food-name">${item.itemName}</h2>
      <p class="price">RM ${Number(item.unitPrice).toFixed(2)} • ⭐ ${item.averageRating}</p>
      <button type="button" class="add-to-cart" data-id="${item.itemID}">
        Add to Cart
      </button>
    </div>
  `).join('');
}

// when open page load show menu
showMenu();