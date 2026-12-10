const HOME_PAGE_URL = '../modules/home.html';

let pendingDishes = [];
let currentIndex = 0;
let selectedRating = 5;
let targetOrderID = null;
let orderDateFormatted = '';
let currentUserID = 'U001';

function formatShortDate(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

async function generateNextReviewID() {
  const { data, error } = await supabaseClient
    .from('REVIEWS')
    .select('reviewID');

  if (error) {
    return `REV${String(Date.now()).slice(-4)}`;
  }

  let maxNum = 0;
  (data || []).forEach(r => {
    const match = String(r.reviewID || '').match(/^REV(\d+)$/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });

  return `REV${String(maxNum + 1).padStart(3, '0')}`;
}

function updateStarUI(score) {
  selectedRating = score;
  document.getElementById('scoreText').textContent = `(${score} / 5)`;
  document.querySelectorAll('.star-btn').forEach(btn => {
    const btnScore = Number(btn.dataset.score);
    btn.classList.toggle('active', btnScore <= score);
  });
}

function renderCurrentDish() {
  if (currentIndex >= pendingDishes.length) {
    alert('Thank you! All items from your order have been reviewed.');
    window.location.replace(HOME_PAGE_URL);
    return;
  }

  const dish = pendingDishes[currentIndex];
  document.getElementById('reviewProgressText').textContent =
    `Mandatory Order Review: Please rate all dishes before returning Home (${currentIndex + 1} of ${pendingDishes.length})`;

  document.getElementById('reviewDishName').textContent = dish.itemName;
  document.getElementById('reviewOrderMeta').textContent =
    `Ordered on ${orderDateFormatted} • Order #${targetOrderID}`;

  const thumbBox = document.getElementById('dishThumbBox');
  if (dish.imageURL) {
    thumbBox.innerHTML = `<img src="${dish.imageURL}" alt="${dish.itemName}" />`;
  } else {
    thumbBox.textContent = 'Dish';
  }

  updateStarUI(5);
  document.getElementById('reviewComment').value = '';

  const submitBtn = document.getElementById('submitReviewBtn');
  submitBtn.disabled = false;
  submitBtn.textContent =
    currentIndex === pendingDishes.length - 1
      ? 'Submit Review & Return Home'
      : 'Submit Review & Next Dish';
}

async function initMandatoryReview() {
  const urlParams = new URLSearchParams(window.location.search);
  targetOrderID = urlParams.get('orderID');

  if (!targetOrderID) {
    window.location.replace(HOME_PAGE_URL);
    return;
  }

  try {
    // 1. Fetch ORDERS row to get userID & orderDateTime
    const { data: orderRow } = await supabaseClient
      .from('ORDERS')
      .select('*')
      .eq('orderID', targetOrderID)
      .maybeSingle();

    orderDateFormatted = formatShortDate(orderRow?.orderDateTime);
    currentUserID = orderRow?.userID || orderRow?.customerID || 'U001';

    // 2. Fetch all ordered items from ORDER_ITEMS
    const { data: orderItems, error: itemsErr } = await supabaseClient
      .from('ORDER_ITEMS')
      .select('itemID')
      .eq('orderID', targetOrderID);

    if (itemsErr) throw itemsErr;

    const uniqueItemIDs = [
      ...new Set((orderItems || []).map(i => i.itemID).filter(Boolean))
    ];

    if (uniqueItemIDs.length === 0) {
      window.location.replace(HOME_PAGE_URL);
      return;
    }

    // 3. Check REVIEWS table for items already reviewed in this order
    const { data: existingReviews } = await supabaseClient
      .from('REVIEWS')
      .select('itemID')
      .eq('orderID', targetOrderID);

    const reviewedSet = new Set((existingReviews || []).map(r => r.itemID));
    const unreviewedItemIDs = uniqueItemIDs.filter(id => !reviewedSet.has(id));

    if (unreviewedItemIDs.length === 0) {
      window.location.replace(HOME_PAGE_URL);
      return;
    }

    // 4. Fetch dish names & images from MENU_ITEMS
    const { data: menuRows } = await supabaseClient
      .from('MENU_ITEMS')
      .select('itemID, itemName, imageURL')
      .in('itemID', unreviewedItemIDs);

    const menuLookup = {};
    (menuRows || []).forEach(m => {
      menuLookup[m.itemID] = m;
    });

    pendingDishes = unreviewedItemIDs.map(id => ({
      itemID: id,
      itemName: menuLookup[id]?.itemName || id,
      imageURL: menuLookup[id]?.imageURL || ''
    }));

    currentIndex = 0;
    renderCurrentDish();
  } catch (err) {
    console.error('Failed to load order items for review:', err);
    alert('Error loading review items: ' + err.message);
  }
}

async function handleReviewSubmit(e) {
  e.preventDefault();

  const commentText = document.getElementById('reviewComment').value.trim();
  if (!commentText) {
    alert('Please write a short review comment before submitting.');
    return;
  }

  const dish = pendingDishes[currentIndex];
  const submitBtn = document.getElementById('submitReviewBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const newReviewID = await generateNextReviewID();

    const { error } = await supabaseClient.from('REVIEWS').insert([
      {
        reviewID: newReviewID,
        userID: currentUserID,
        itemID: dish.itemID,
        orderID: targetOrderID,
        ratingScore: selectedRating,
        commentText: commentText,
        reviewDate: new Date().toISOString()
      }
    ]);

    if (error) throw error;

    currentIndex += 1;
    renderCurrentDish();
  } catch (err) {
    console.error('Failed to submit review:', err);
    alert('Failed to submit review: ' + err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Review';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.star-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateStarUI(Number(btn.dataset.score));
    });
  });

  const form = document.getElementById('mandatory-review-form');
  if (form) {
    form.addEventListener('submit', handleReviewSubmit);
  }

  initMandatoryReview();
});