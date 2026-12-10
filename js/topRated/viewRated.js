let allLoadedReviews = [];
let userMap = {};
let menuMap = {};
let filterItemID = null;

// Format date into "DD/MM/YYYY" (e.g., 12/11/2026)
function formatReviewDate(rawDate) {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return String(rawDate);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// Render filled & empty stars (e.g., 5 -> ★★★★★)
function renderStars(score) {
  const safeScore = Math.max(0, Math.min(5, Math.round(Number(score || 0))));
  return '&#9733;'.repeat(safeScore) + '&#9734;'.repeat(5 - safeScore);
}

// Lookup user names by userID from USERS (with fallback to CUSTOMERS if named differently)
async function buildUserMap(userIDs) {
  const map = {};
  if (!userIDs || userIDs.length === 0) return map;

  // Try USERS table first
  const { data: usersData, error: usersErr } = await supabaseClient
    .from('USERS')
    .select('*')
    .in('userID', userIDs);

  if (!usersErr && usersData && usersData.length > 0) {
    usersData.forEach(u => {
      const id = u.userID;
      const name = u.fullName || u.userName || u.name || u.customerName || id;
      if (id) map[id] = name;
    });
    return map;
  }

  // Fallback: try CUSTOMERS table in case userID points to customerID/userID
  const { data: custData } = await supabaseClient
    .from('CUSTOMERS')
    .select('*');

  (custData || []).forEach(c => {
    const id = c.userID || c.customerID;
    const name = c.fullName || c.customerName || c.name || id;
    if (id && userIDs.includes(id)) {
      map[id] = name;
    }
  });

  return map;
}

// Render sorted review cards and average score
function renderReviews(sortBy = 'highest') {
  const container = document.getElementById('reviewsListContainer');
  const avgEl = document.getElementById('avgRatingValue');
  if (!container) return;

  if (!allLoadedReviews || allLoadedReviews.length === 0) {
    if (avgEl) avgEl.textContent = '0.00';
    container.innerHTML =
      '<div class="review-card empty-card">No customer reviews yet.</div>';
    return;
  }

  // Calculate average ratingScore
  const totalScore = allLoadedReviews.reduce(
    (sum, r) => sum + Number(r.ratingScore || 0),
    0
  );
  const avgScore = totalScore / allLoadedReviews.length;
  if (avgEl) avgEl.textContent = avgScore.toFixed(2);

  // Sort copy of reviews
  const sorted = [...allLoadedReviews].sort((a, b) => {
    if (sortBy === 'lowest') {
      return Number(a.ratingScore || 0) - Number(b.ratingScore || 0);
    }
    if (sortBy === 'newest') {
      return new Date(b.reviewDate || 0) - new Date(a.reviewDate || 0);
    }
    // Default: 'highest'
    return Number(b.ratingScore || 0) - Number(a.ratingScore || 0);
  });

  container.innerHTML = sorted
    .map(rev => {
      const reviewerName = userMap[rev.userID] || rev.userID || 'Verified Customer';
      const dishName = menuMap[rev.itemID] || '';
      const dateStr = formatReviewDate(rev.reviewDate);
      const comment = rev.commentText || 'No written comment provided.';

      // Only show dish badge when viewing all dishes together
      const dishBadgeHTML =
        !filterItemID && dishName
          ? `<span class="dish-badge">${dishName}</span>`
          : '';

      return `
        <article class="review-card">
          <div class="review-card-top">
            <div class="reviewer-info">
              <span class="reviewer-name">${reviewerName}</span>
              ${dishBadgeHTML}
            </div>
            <div class="rating-and-date">
              <span class="review-stars">${renderStars(rev.ratingScore)}</span>
              ${dateStr ? `(${dateStr})` : ''}
            </div>
          </div>
          <p class="review-comment">${comment}</p>
        </article>
      `;
    })
    .join('');
}

async function initTopRatedPage() {
  const urlParams = new URLSearchParams(window.location.search);
  filterItemID = urlParams.get('itemID');

  const titleEl = document.getElementById('dishReviewTitle');

  try {
    // 1. Fetch MENU_ITEMS to get dish names
    const { data: menuRows } = await supabaseClient
      .from('MENU_ITEMS')
      .select('itemID, itemName');

    (menuRows || []).forEach(m => {
      menuMap[m.itemID] = m.itemName;
    });

    if (filterItemID && menuMap[filterItemID] && titleEl) {
      titleEl.textContent = `${menuMap[filterItemID]} Reviews`;
    } else if (titleEl) {
      titleEl.textContent = 'Top Rated Dish Reviews';
    }

    // 2. Query REVIEWS table (filtered by itemID if provided in URL)
    let query = supabaseClient.from('REVIEWS').select('*');
    if (filterItemID) {
      query = query.eq('itemID', filterItemID);
    }

    const { data: reviews, error } = await query;
    if (error) throw error;

    allLoadedReviews = reviews || [];

    // 3. Extract unique userIDs and lookup their full names
    const uniqueUserIDs = [
      ...new Set(allLoadedReviews.map(r => r.userID).filter(Boolean))
    ];
    userMap = await buildUserMap(uniqueUserIDs);

    // 4. Initial render sorted by Highest Rating
    renderReviews('highest');
  } catch (err) {
    console.error('Error loading reviews:', err);
    const container = document.getElementById('reviewsListContainer');
    if (container) {
      container.innerHTML = `<div class="review-card empty-card">Failed to load reviews: ${err.message}</div>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTopRatedPage();

  const sortSelect = document.getElementById('sortReviewsSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      renderReviews(e.target.value);
    });
  }
});