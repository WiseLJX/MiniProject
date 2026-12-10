let loadedPromotions = [];

// Format expiry date to DD/MM/YYYY
function formatPromoDate(rawDate) {
  if (!rawDate) return '-';
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return String(rawDate);
  return d.toLocaleDateString('en-GB');
}

// Check if the promotion is active and within the valid date range
function isPromoValid(promo) {
  if (promo.promoStatus && String(promo.promoStatus).trim().toLowerCase() !== 'active') {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (promo.startDate) {
    const start = new Date(promo.startDate);
    start.setHours(0, 0, 0, 0);
    if (!isNaN(start.getTime()) && today < start) return false;
  }

  if (promo.expiryDate) {
    const exp = new Date(promo.expiryDate);
    exp.setHours(23, 59, 59, 999);
    if (!isNaN(exp.getTime()) && today > exp) return false;
  }

  return true;
}

// Fetch promotions from Supabase PROMOTIONS table and render voucher cards
async function loadPromotions() {
  const grid = document.getElementById('promoGrid');
  if (!grid) return;

  grid.innerHTML = `<p style="color:#64748B;">Loading vouchers...</p>`;

  const { data, error } = await supabaseClient
    .from('PROMOTIONS')
    .select('promoID, promoCode, description, discountRate, minSpend, startDate, expiryDate, promoStatus');

  if (error) {
    console.error('Failed to load PROMOTIONS:', error);
    grid.innerHTML = `<p style="color:#DC2626;">Error loading vouchers: ${error.message}</p>`;
    return;
  }

  loadedPromotions = (data || []).filter(isPromoValid);

  if (loadedPromotions.length === 0) {
    grid.innerHTML = `<p style="color:#64748B;">No active promo vouchers available right now.</p>`;
    return;
  }

  grid.innerHTML = loadedPromotions.map((promo, index) => {
    const rate = Number(promo.discountRate || 0);
    const minSpend = Number(promo.minSpend || 0).toFixed(2);
    const expText = formatPromoDate(promo.expiryDate);

    return `
      <div class="voucher-card">
        <div class="voucher-info">
          <span class="voucher-badge">${rate}% OFF</span>
          <h3 class="voucher-code-title">Code: ${promo.promoCode}</h3>
          ${promo.description ? `<p class="voucher-desc">${promo.description}</p>` : ''}
          <p class="voucher-meta">Min Spend: RM ${minSpend} &bull; Exp: ${expText}</p>
        </div>
        <button type="button" class="use-code-btn" onclick="handleUseCode(${index})">
          Use Code
        </button>
      </div>
    `;
  }).join('');
}

// Save selected voucher to localStorage and redirect to applyPromo.html
function handleUseCode(index) {
  const selectedPromo = loadedPromotions[index];
  if (!selectedPromo) return;

  localStorage.setItem('qeats_selected_voucher', JSON.stringify(selectedPromo));
  window.location.href = '../modules/applyVouvher.html';
}

document.addEventListener('DOMContentLoaded', loadPromotions);