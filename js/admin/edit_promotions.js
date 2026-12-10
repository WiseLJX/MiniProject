// Convert "DD/MM/YYYY" or "YYYY-MM-DD" into ISO "YYYY-MM-DD" for Supabase date column
function normalizeDateForDB(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // DD/MM/YYYY -> YYYY-MM-DD
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    return `${year}-${month}-${day}`;
  }

  return trimmed;
}

// Determine promoStatus based on expiryDate
function computePromoStatus(expiryDateISO) {
  if (!expiryDateISO) return 'Active';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateISO);
  if (!isNaN(exp.getTime()) && exp < today) {
    return 'Expired';
  }
  return 'Active';
}

// Generate next sequential promoID (e.g., P001 -> P002)
async function generateNextPromoID() {
  const { data, error } = await supabaseClient
    .from('PROMOTIONS')
    .select('promoID');

  if (error || !data || data.length === 0) {
    return 'P001';
  }

  let maxNum = 0;
  data.forEach(row => {
    const match = String(row.promoID || '').match(/^P(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  return `P${String(maxNum + 1).padStart(3, '0')}`;
}

// Helper to find input element by multiple possible IDs or names
function getFieldValue(selectors) {
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) return el.value;
  }
  return '';
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (!form) return;

  const promoCodeInput = document.querySelector('#promoCode, input[name="promoCode"]');

  // Auto-fill existing details when admin types an existing promoCode and leaves the input
  if (promoCodeInput) {
    promoCodeInput.addEventListener('blur', async () => {
      const code = promoCodeInput.value.trim().toUpperCase();
      if (!code) return;

      const { data } = await supabaseClient
        .from('PROMOTIONS')
        .select('*')
        .ilike('promoCode', code)
        .maybeSingle();

      if (data) {
        const discountEl = document.querySelector('#discountRate, input[name="discountRate"]');
        const minSpendEl = document.querySelector('#minSpend, input[name="minSpend"]');
        const startEl = document.querySelector('#startDate, input[name="startDate"]');
        const expiryEl = document.querySelector('#expiryDate, input[name="expiryDate"]');

        if (discountEl && !discountEl.value) discountEl.value = data.discountRate ?? '';
        if (minSpendEl && !minSpendEl.value) minSpendEl.value = data.minSpend ?? '';
        if (startEl && !startEl.value && data.startDate) startEl.value = data.startDate;
        if (expiryEl && !expiryEl.value && data.expiryDate) expiryEl.value = data.expiryDate;
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const promoCode = getFieldValue(['#promoCode', 'input[name="promoCode"]']).trim().toUpperCase();
    const rawDiscount = getFieldValue(['#discountRate', 'input[name="discountRate"]']);
    const rawMinSpend = getFieldValue(['#minSpend', 'input[name="minSpend"]']);
    const rawStartDate = getFieldValue(['#startDate', 'input[name="startDate"]']);
    const rawExpiryDate = getFieldValue(['#expiryDate', 'input[name="expiryDate"]']);
    const customDescription = getFieldValue(['#description', 'textarea[name="description"]', 'input[name="description"]']).trim();

    if (!promoCode) {
      alert('Please enter a Promo Code.');
      return;
    }

    const discountRate = parseFloat(rawDiscount);
    const minSpend = parseFloat(rawMinSpend);

    if (isNaN(discountRate) || discountRate <= 0 || discountRate > 100) {
      alert('Please enter a valid Discount Rate (1 - 100%).');
      return;
    }

    if (isNaN(minSpend) || minSpend < 0) {
      alert('Please enter a valid Minimum Spend (RM).');
      return;
    }

    const startDate = normalizeDateForDB(rawStartDate);
    const expiryDate = normalizeDateForDB(rawExpiryDate);

    if (startDate && expiryDate && expiryDate < startDate) {
      alert('Expiry Date cannot be earlier than Start Date.');
      return;
    }

    const saveBtn = form.querySelector('button[type="submit"], button');
    const originalBtnText = saveBtn ? saveBtn.textContent : 'Save Promo Code';
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }

    try {
      // 1. Check if promoCode already exists in PROMOTIONS
      const { data: existingPromo, error: fetchError } = await supabaseClient
        .from('PROMOTIONS')
        .select('*')
        .ilike('promoCode', promoCode)
        .maybeSingle();

      if (fetchError) throw fetchError;

      const promoStatus = computePromoStatus(expiryDate);
      const description =
        customDescription ||
        `${discountRate}% OFF with min spend RM ${minSpend.toFixed(2)}`;

      if (existingPromo) {
        // 2A. Code exists -> UPDATE discountRate, minSpend, startDate, expiryDate, promoStatus
        const updatePayload = {
          discountRate,
          minSpend,
          promoStatus,
          description
        };
        if (startDate) updatePayload.startDate = startDate;
        if (expiryDate) updatePayload.expiryDate = expiryDate;

        const { error: updateError } = await supabaseClient
          .from('PROMOTIONS')
          .update(updatePayload)
          .eq('promoID', existingPromo.promoID);

        if (updateError) throw updateError;

        alert(`Promo code "${promoCode}" (${existingPromo.promoID}) updated successfully!`);
      } else {
        // 2B. New code -> INSERT new row
        const newPromoID = await generateNextPromoID();
        const { error: insertError } = await supabaseClient
          .from('PROMOTIONS')
          .insert([
            {
              promoID: newPromoID,
              promoCode,
              description,
              discountRate,
              minSpend,
              startDate,
              expiryDate,
              promoStatus
            }
          ]);

        if (insertError) throw insertError;

        alert(`New promo code "${promoCode}" (${newPromoID}) added successfully!`);
        form.reset();
      }
    } catch (err) {
      console.error('Error saving promotion:', err);
      alert(`Failed to save promo code: ${err.message}`);
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = originalBtnText;
      }
    }
  });
});