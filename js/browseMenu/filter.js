// 1. 填入你的 Supabase 信息
const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const foodGrid = document.getElementById('food-grid');
const filterButtons = document.querySelectorAll('.category-btn');
const searchInput = document.getElementById('dishesInput');

let allMenuItems = []; // 存放从数据库拉取的所有菜品
let currentCategory = 'all';

// 2. 从 Supabase 读取 MENU_ITEMS 表的数据
async function loadMenu() {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('*');

  if (error) {
    console.error('读取失败:', error);
    return;
  }

  allMenuItems = data;
  renderCards(allMenuItems); // 拿到数据后立刻画到网页上
}

// 3. 把数据变成 HTML 卡片并放进网页
function renderCards(items) {
  foodGrid.innerHTML = items.map(item => {
    // 统一转成小写并去掉首尾空格来判断，防止大小写拼写差异（比如 'available' 或 'Available'）
    const statusText = (item.stockStatus || '').trim();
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

// 4. 分类按钮 + 搜索框联动过滤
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

// 绑定按钮点击事件
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    currentCategory = button.getAttribute('data-filter');
    filterMenu();
  });
});

// 绑定搜索框输入事件
if (searchInput) {
  searchInput.addEventListener('input', filterMenu);
}

// 页面打开时自动加载菜单
loadMenu();