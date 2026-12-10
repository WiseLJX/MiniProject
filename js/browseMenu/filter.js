const foodGrid = document.getElementById('food-grid');
const filterButtons = document.querySelectorAll('.category-btn');
const searchInput = document.getElementById('dishesInput');

let allMenuItems = []; // store whole data from MENU_ITEMS
let categoryMap = {}; // store CATEGORIES lookup map keyed by categoryID
let currentCategory = 'all';

// Helper: Determine high-level filter group ('main', 'dessert', 'beverages') using CATEGORIES metadata + categoryID
function resolveCategoryGroup(categoryID) {
  const cat = categoryMap[categoryID] || {};
  const text = `${cat.categoryName || ''} ${cat.description || ''}`.toLowerCase();

  // Check beverages keywords from CATEGORIES description/name or CAT16-CAT25
  const beverageKeywords = ['tea', 'coffee', 'kopi', 'teh', 'drink', 'juice', 'syrup', 'sirap', 'barley', 'milo', 'cham', 'beverage'];
  if (
    beverageKeywords.some(kw => text.includes(kw)) ||
    ['CAT16', 'CAT17', 'CAT18', 'CAT19', 'CAT20', 'CAT21', 'CAT22', 'CAT23', 'CAT24', 'CAT25'].includes(categoryID)
  ) {
    return 'beverages';
  }

  // Check dessert keywords from CATEGORIES description/name or CAT08/CAT12/CAT14/CAT15
  const dessertKeywords = ['dessert', 'shaved-ice', 'shaved ice', 'pudding', 'custard', 'tart', 'cendol', 'kacang'];
  if (
    dessertKeywords.some(kw => text.includes(kw)) ||
    ['CAT08', 'CAT12', 'CAT14', 'CAT15'].includes(categoryID)
  ) {
    return 'dessert';
  }

  return 'main';
}

// From Supabase read both CATEGORIES and MENU_ITEMS tables
async function loadMenu() {
  const [menuRes, catRes] = await Promise.all([
    supabaseClient.from('MENU_ITEMS').select('*'),
    supabaseClient.from('CATEGORIES').select('categoryID, categoryName, description, displayStatus')
  ]);

  if (menuRes.error) {
    console.error('Failed to read MENU_ITEMS:', menuRes.error);
    return;
  }

  if (catRes.error) {
    console.error('Failed to read CATEGORIES:', catRes.error);
  } else if (catRes.data) {
    categoryMap = {};
    catRes.data.forEach(cat => {
      categoryMap[cat.categoryID] = cat;
    });
  }

  // Only keep items whose category is not hidden/unavailable in CATEGORIES
  allMenuItems = (menuRes.data || []).filter(item => {
    const cat = categoryMap[item.categoryID];
    if (!cat || !cat.displayStatus) return true;
    return String(cat.displayStatus).trim().toLowerCase() === 'available';
  });

  filterMenu();
}

// Convert data into HTML cards and insert them into the webpage
function renderCards(items) {
  if (!foodGrid) return;

  if (items.length === 0) {
    foodGrid.innerHTML = `<p style="text-align:center; color:#64748B; grid-column:1/-1;">No dishes found.</p>`;
    return;
  }

  foodGrid.innerHTML = items.map(item => {
    const statusText = String(item.stockStatus || '');
    const isAvail = statusText.toLowerCase() === 'available';
    const cat = categoryMap[item.categoryID];
    const categoryLabel = cat ? cat.categoryName : item.categoryID;

    return `
      <div class="food-card" data-category-id="${item.categoryID || ''}">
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

        <button type="button" class="add-to-cart" data-id="${item.itemID}" data-name="${item.itemName}" data-price="${item.unitPrice}" ${isAvail ? '' : 'disabled'}>
          ${isAvail ? 'Add to Cart' : 'Unavailable'}
        </button>
      </div>
    `;
  }).join('');
}

// Filtering via CATEGORIES table + category buttons + search box integration
function filterMenu() {
  const searchText = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const activeFilter = (currentCategory || 'all').toLowerCase();

  const filtered = allMenuItems.filter(item => {
    const cat = categoryMap[item.categoryID] || {};
    const itemGroup = resolveCategoryGroup(item.categoryID);

    // Supports 'all', group filters ('main' / 'dessert' / 'beverages'), exact categoryID ('CAT01'), or categoryName
    const matchesCategory =
      activeFilter === 'all' ||
      itemGroup === activeFilter ||
      String(item.categoryID || '').toLowerCase() === activeFilter ||
      String(cat.categoryName || '').toLowerCase() === activeFilter;

    // Search matches itemName, categoryName, or category description from CATEGORIES
    const searchableText = `${item.itemName || ''} ${cat.categoryName || ''} ${cat.description || ''}`.toLowerCase();
    const matchesSearch = !searchText || searchableText.includes(searchText);

    return matchesCategory && matchesSearch;
  });

  renderCards(filtered);
}

// Bind button click event
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    currentCategory = button.getAttribute('data-filter') || 'all';
    filterMenu();
  });
});

// Bind search box input events
if (searchInput) {
  searchInput.addEventListener('input', filterMenu);
}

// When page opens auto load the menu
loadMenu();