// Fallback category mapping if CATEGORIES table isn't joined
const CATEGORY_FALLBACK = {
  C001: 'Main Course',
  C002: 'Sides & Snacks',
  C003: 'Beverages',
  C004: 'Desserts'
};

// Load all menu items (Retrieve)
async function loadMenuInventory() {
  const tbody = document.getElementById('menu-inventory-body');
  if (!tbody) return;

  try {
    // 1. Fetch categories if CATEGORIES table exists
    let categoryMap = { ...CATEGORY_FALLBACK };
    const { data: catData } = await supabaseClient
      .from('CATEGORIES')
      .select('categoryID, categoryName');

    if (catData && catData.length > 0) {
      catData.forEach(c => {
        if (c.categoryID && c.categoryName) {
          categoryMap[c.categoryID] = c.categoryName;
        }
      });
    }

    // 2. Fetch all rows from MENU_ITEMS ordered by itemID
    const { data: items, error } = await supabaseClient
      .from('MENU_ITEMS')
      .select('*')
      .order('itemID', { ascending: true });

    if (error) throw error;

    if (!items || items.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="empty-state">No menu items found. Click "+ Add New Dish" to create one.</td></tr>';
      return;
    }

    // 3. Render table rows
    tbody.innerHTML = items
      .map(item => {
        const categoryLabel =
          categoryMap[item.categoryID] || item.categoryID || 'Uncategorized';
        const priceFormatted = `RM ${Number(item.unitPrice || 0).toFixed(2)}`;
        const stockText = item.stockStatus || 'Available';
        const isAvailable = stockText.toLowerCase() === 'available';

        return `
          <tr>
            <td class="item-id-cell">${item.itemID}</td>
            <td>${item.itemName}</td>
            <td>${categoryLabel}</td>
            <td>${priceFormatted}</td>
            <td class="${isAvailable ? 'stock-available' : 'stock-unavailable'}">
              ${stockText}
            </td>
            <td>
              <div class="action-links">
                <a href="edit_menu.html?itemID=${encodeURIComponent(item.itemID)}" class="btn-edit">Edit</a>
                <button
                  type="button"
                  class="btn-delete"
                  onclick="confirmDeleteDish('${item.itemID}', '${String(item.itemName).replace(/'/g, "\\'")}')"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    console.error('Error loading menu inventory:', err);
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Failed to load menu items: ${err.message}</td></tr>`;
  }
}

// Delete Confirmation & Execution (Delete)
async function confirmDeleteDish(itemID, itemName) {
  const confirmed = confirm(
    `Are you sure you want to delete "${itemName}" (${itemID})?\nThis action cannot be undone.`
  );
  if (!confirmed) return;

  try {
    const { error } = await supabaseClient
      .from('MENU_ITEMS')
      .delete()
      .eq('itemID', itemID);

    if (error) throw error;

    alert(`Menu item "${itemName}" (${itemID}) has been deleted.`);
    loadMenuInventory(); // Refresh table immediately
  } catch (err) {
    console.error('Error deleting menu item:', err);
    alert(`Failed to delete menu item: ${err.message}`);
  }
}

document.addEventListener('DOMContentLoaded', loadMenuInventory);