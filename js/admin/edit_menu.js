// Map HTML <select> values to database categoryID foreign keys
const CATEGORY_MAP = {
  main: 'CAT01',
  dessert: 'CAT02',
  beverages: 'CAT03'
};

const REVERSE_CATEGORY_MAP = {
  CAT01: 'main',
  CAT02: 'dessert',
  CAT03: 'beverages'
};

// Check if URL has ?itemID=M3001 for Edit mode
const urlParams = new URLSearchParams(window.location.search);
const editingItemID = urlParams.get('itemID');

// Generate next sequential itemID (e.g., M3001 -> M3002)
async function generateNextItemID() {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('itemID');

  if (error || !data || data.length === 0) {
    return 'M3001';
  }

  let maxNum = 3000;
  data.forEach(row => {
    const match = String(row.itemID || '').match(/^M(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  return `M${maxNum + 1}`;
}

// Load existing item into form if editing
async function loadItemForEdit(itemID) {
  const { data, error } = await supabaseClient
    .from('MENU_ITEMS')
    .select('*')
    .eq('itemID', itemID)
    .single();

  if (error || !data) {
    console.error('Failed to load menu item for editing:', error);
    return;
  }

  document.getElementById('itemName').value = data.itemName || '';
  document.getElementById('category-choice').value =
    REVERSE_CATEGORY_MAP[data.categoryID] || '';
  document.getElementById('unitPrice').value = data.unitPrice ?? '';
  document.getElementById('description').value = data.description || '';

  const stockCheckbox = document.getElementById('check-status');
  const statusText = String(data.stockStatus || '').trim().toLowerCase();
  stockCheckbox.checked = statusText === 'available' || statusText === 'in stock';

  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) saveBtn.textContent = `Update Menu Item (${itemID})`;
}

// Update stock status label next to checkbox
function updateStockLabel() {
  const checkbox = document.getElementById('check-status');
  const labelEl = document.querySelector('.th-row .status');
  if (checkbox && labelEl) {
    labelEl.textContent = `Stock Status: ${checkbox.checked ? 'Available' : 'Out of Stock'}`;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('edit-menu-card');
  const stockCheckbox = document.getElementById('check-status');

  updateStockLabel();
  if (stockCheckbox) {
    stockCheckbox.addEventListener('change', updateStockLabel);
  }

  // If ?itemID=... is present in URL, load existing item details
  if (editingItemID) {
    await loadItemForEdit(editingItemID);
  }

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const itemName = document.getElementById('itemName').value.trim();
    const categoryKey = document.getElementById('category-choice').value;
    const unitPrice = parseFloat(document.getElementById('unitPrice').value);
    const description = document.getElementById('description').value.trim();
    const isAvailable = document.getElementById('check-status').checked;

    if (!itemName) {
      alert('Please enter an Item Name.');
      return;
    }

    if (!categoryKey) {
      alert('Please choose a Category.');
      return;
    }

    if (isNaN(unitPrice) || unitPrice < 0) {
      alert('Please enter a valid Unit Price.');
      return;
    }

    const categoryID = CATEGORY_MAP[categoryKey] || 'CAT01';
    const stockStatus = isAvailable ? 'Available' : 'Out of Stock';

    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }

    try {
      if (editingItemID) {
        // UPDATE existing menu item
        const { error } = await supabaseClient
          .from('MENU_ITEMS')
          .update({
            categoryID,
            itemName,
            description,
            unitPrice,
            stockStatus
          })
          .eq('itemID', editingItemID);

        if (error) throw error;
        alert(`Menu item "${itemName}" (${editingItemID}) updated successfully!`);
      } else {
        // INSERT new menu item
        const newItemID = await generateNextItemID();
        const { error } = await supabaseClient
          .from('MENU_ITEMS')
          .insert([
            {
              itemID: newItemID,
              categoryID,
              itemName,
              description,
              unitPrice,
              averageRating: 5.0,
              stockStatus
            }
          ]);

        if (error) throw error;
        alert(`Menu item "${itemName}" (${newItemID}) saved successfully!`);
        form.reset();
        document.getElementById('check-status').checked = true;
        updateStockLabel();
      }
    } catch (err) {
      console.error('Error saving menu item:', err);
      alert(`Failed to save menu item: ${err.message}`);
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = editingItemID
          ? `Update Menu Item (${editingItemID})`
          : 'Save Menu Item';
      }
    }
  });
});