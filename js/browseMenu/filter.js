// supabase's url and key
const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const foodGrid = document.getElementById('food-grid');
const filterButtons = document.querySelectorAll('.category-btn');
const searchInput = document.getElementById('dishesInput');

let allMenuItems = []; // store whole data from the supabase
let currentCategory = 'all';

// from Supabase read MENU_ITEMS table's data
async function loadMenu() {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('*');

  if (error) {
    console.error('Read failed:', error);
    return;
  }

  allMenuItems = data;
  renderCards(allMenuItems);
}

// Convert data into HTML cards and insert them into the webpage
function renderCards(items) {
  foodGrid.innerHTML = items.map(item => {
    const statusText = String(item.stockStatus || '');
    const isAvail = statusText.toLowerCase() === 'available';

    return `
      <div class="food-card">
        <div class="food-img">
          <img src="${item.imageURL}" alt="${item.itemName}">
        </div>
        <h2 class="food-name">${item.itemName}</h2>
        
        <div class="price-row">
          <p class="price ${isAvail ? '' : 'sold-out'}">
            RM ${Number(item.unitPrice).toFixed(2)}
          </p>
          <span class="status-badge ${isAvail ? 'available' : 'out-of-stock'}">
            ${isAvail ? 'Available' : 'Out of Stock'}
          </span>
        </div>

        <button type="button" class="add-to-cart" data-id="${item.itemID}" ${isAvail ? '' : 'disabled'}>
          ${isAvail ? 'Add to Cart' : 'Unavailable'}
        </button>
      </div>
    `;
  }).join('');
}

// Filtering via category buttons + search box integration
function filterMenu() {
  const searchText = searchInput ? searchInput.value.toLowerCase().trim() : '';

  const filtered = allMenuItems.filter(item => {
    const desserts = ['CAT08', 'CAT12', 'CAT14', 'CAT15'];
    const beverages = ['CAT16', 'CAT17', 'CAT18', 'CAT19', 'CAT20', 'CAT21', 'CAT22', 'CAT23', 'CAT24', 'CAT25'];

    let itemType = 'main';
    if (desserts.includes(item.categoryID)) {
      itemType = 'dessert';
    } else if (beverages.includes(item.categoryID)) {
      itemType = 'beverages';
    }

    const matchesCategory = (currentCategory === 'all' || itemType === currentCategory);
    const matchesSearch = item.itemName.toLowerCase().includes(searchText);
    return matchesCategory && matchesSearch;
  });

  renderCards(filtered);
}

// Bind button click event
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    currentCategory = button.getAttribute('data-filter');
    filterMenu();
  });
});

// Bind search box input events
if (searchInput) {
  searchInput.addEventListener('input', filterMenu);
}

// when page open auto load the menu
loadMenu();