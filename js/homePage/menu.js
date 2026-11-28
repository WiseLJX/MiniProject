const SUPABASE_URL = 'https://oxjzyyknyqtlmjneyvcz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ps9RLEusmLlAxdojEMtRVw_orYykr78';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const foodGrid = document.getElementById('food-grid');

// 2. 读取 MENU_ITEMS 表并渲染到页面上
async function showMenu() {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('*');

  if (error) {
    console.error('读取数据失败:', error);
    foodGrid.innerHTML = '<p>加载菜单失败，请检查控制台报错。</p>';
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

// 页面加载时执行
showMenu();