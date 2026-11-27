const filterButtons = document.querySelectorAll('.category-btn');
const foodCards = document.querySelectorAll('.food-card');
const searchInput = document.getElementById('dishesInput');

let currentCategory = 'all';

function filterMenu() {
  const searchText = searchInput ? searchInput.value.toLowerCase().trim() : '';

  foodCards.forEach(card => {
    const cardCategory = card.getAttribute('data-category');
    const foodName = card.querySelector('.food-name').textContent.toLowerCase();

    const matchesCategory = (currentCategory === 'all' || cardCategory === currentCategory);
    const matchesSearch = foodName.includes(searchText);

    if (matchesCategory && matchesSearch) {
      card.classList.remove('hide');
    } else {
      card.classList.add('hide');
    }
  });
}

// 1. 点击分类按钮触发
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');

    currentCategory = button.getAttribute('data-filter');
    filterMenu();
  });
});

// 2. 在搜索框打字时实时触发
if (searchInput) {
  searchInput.addEventListener('input', filterMenu);
}