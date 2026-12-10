const profileDetails = document.getElementById('profile-details');

// Helper: Retrieve active userID from sessionStorage or localStorage (for Remember Me)
function getActiveUserID() {
  const id = sessionStorage.getItem('currentUserID') || localStorage.getItem('currentUserID');
  if (id) {
    sessionStorage.setItem('currentUserID', id); // Sync back to sessionStorage
  }
  return id;
}

// Fetch and display the user's profile information when the page loads
window.addEventListener('DOMContentLoaded', async () => {
  const userID = getActiveUserID();

  // Redirect to login page if no active user session is found
  if (!userID) {
    window.location.href = '../modules/login.html';
    return;
  }

  // Query user profile details from the USERS table in Supabase
  const { data: userProfile, error } = await supabaseClient
    .from('USERS')
    .select('*')
    .eq('userID', userID)
    .single();

  if (error || !userProfile) {
    console.error('Failed to fetch user profile:', error);
    return;
  } else {
    renderProfilePage(userProfile);
  }
});

// Helper: Extract uppercase initials from the last two words of fullName
function getInitials(fullName) {
  const parts = (fullName || '').trim().split(/\s+/);
  return parts.slice(-2).map(word => word[0] || '').join('').toUpperCase();
}

// Render the profile summary card and the editable profile form
function renderProfilePage(data) {
  const lastTwoParts = getInitials(data.fullName);

  profileDetails.innerHTML = `
    <div class="profile-card">
      <h2 class="profile-name" id="card-initials">${lastTwoParts}</h2>
      <p class="profile-fullname" id="card-fullname">${data.fullName || ''}</p>
      <p class="profile-email">${data.email || ''}</p>
      <p class="status">${data.accountStatus || ''} Status</p>
    </div>

    <form class="edit-profile-form" id="edit-profile-form">
      <h2 class="Edittitle">Edit Profile Information</h2>
      <h2 class="name">Full Name</h2>
      <input class="fullName" type="text" id="edit-fullName" name="fullName" value="${data.fullName || ''}" required>
      <h2 class="phone">Phone Number</h2>
      <input class="edit-phone" type="tel" id="edit-phone" name="phone" value="${data.phoneNo || ''}" required>
      <br />
      <div class="btn-row">
        <button type="submit" class="save-button" id="save-profile-btn">Save Changes</button>
        <button type="button" class="logout-button" onclick="logout()">Log Out</button>
      </div>   
      <h2 class="danger-zone">Danger Zone</h2>
      <button type="button" class="deactivate-button">Deactivate Account</button>
    </form>
  `;

  // Attach form submit listener to save profile updates to Supabase
  const editForm = document.getElementById('edit-profile-form');
  if (editForm) {
    editForm.addEventListener('submit', handleSaveProfile);
  }
}

// Handle saving updated fullName and phoneNo to Supabase USERS table
async function handleSaveProfile(e) {
  e.preventDefault();

  const userID = getActiveUserID();
  if (!userID) {
    window.location.href = '../modules/login.html';
    return;
  }

  const updatedFullName = document.getElementById('edit-fullName').value.trim();
  const updatedPhoneNo = document.getElementById('edit-phone').value.trim();

  if (!updatedFullName || !updatedPhoneNo) {
    alert('Please fill in both Full Name and Phone Number.');
    return;
  }

  const saveBtn = document.getElementById('save-profile-btn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    // Update user record in Supabase USERS table
    const { data, error } = await supabaseClient
      .from('USERS')
      .update({
        fullName: updatedFullName,
        phoneNo: updatedPhoneNo
      })
      .eq('userID', userID)
      .select()
      .single();

    if (error) throw error;

    // Immediately update the profile card UI without reloading the page
    const cardInitialsEl = document.getElementById('card-initials');
    const cardFullnameEl = document.getElementById('card-fullname');
    if (cardInitialsEl) cardInitialsEl.textContent = getInitials(updatedFullName);
    if (cardFullnameEl) cardFullnameEl.textContent = updatedFullName;

    // Sync cached fullName in both sessionStorage and localStorage
    sessionStorage.setItem('currentUserName', updatedFullName);
    if (localStorage.getItem('currentUserID')) {
      localStorage.setItem('currentUserName', updatedFullName);
    }

    alert('Profile updated successfully!');
  } catch (err) {
    console.error('Failed to update profile:', err);
    alert('Failed to save changes: ' + err.message);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
  }
}

// Clear both sessionStorage and localStorage on logout, then redirect to login
async function logout() {
  sessionStorage.removeItem('currentUserID');
  sessionStorage.removeItem('currentUserName');
  sessionStorage.removeItem('userRole');

  localStorage.removeItem('currentUserID');
  localStorage.removeItem('currentUserName');
  localStorage.removeItem('userRole');

  window.location.href = '../modules/login.html';
}